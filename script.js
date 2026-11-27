/* =====================================================
   BARBEARIA 87 CLUB — INTERATIVIDADE & GOOGLE AGENDA
   ===================================================== */

/**
 * CONFIGURAÇÃO DO GOOGLE AGENDA
 * -----------------------------------------------------
 * 1) calendarEmail: e-mail Google da barbearia (ex: 'barbearia87club@gmail.com').
 *    Quando preenchido, o link do Google Agenda já inclui a barbearia como convidada.
 * 2) appsScriptUrl: URL do Web App do Google Apps Script (arquivo google-apps-script/Code.gs).
 *    Quando preenchida, o site consulta horários ocupados reais no Google Agenda
 *    e cria os eventos automaticamente na agenda da barbearia sem sair do site!
 *    Veja o passo a passo completo em CONFIGURAR_GOOGLE_AGENDA.md.
 */
const GOOGLE_CALENDAR_CONFIG = {
  businessName: 'Barbearia 87 Club',
  location: 'Rua São João del-Rei, 124 - Loja 3, Bosque dos Eucaliptos, São José dos Campos - SP, 12233-190',
  timeZone: 'America/Sao_Paulo',
  calendarEmail: '',
  appsScriptUrl: '',
  slotStepMinutes: 30
};

/**
 * Profissionais da barbearia (edite os nomes conforme a equipe real)
 */
const BARBERS = [
  { id: 'qualquer', name: 'Qualquer barbeiro disponível' },
  { id: 'barbeiro-1', name: 'Barbeiro Titular — 87 Club' },
  { id: 'barbeiro-2', name: 'Especialista em Fade & Barba' }
];

/**
 * Cardápio oficial com valores pesquisados do Fresha da Barbearia 87 Club
 */
const SERVICES = [
  {
    id: 'corte-cabelo',
    name: 'Corte de Cabelo (Degradê / Social)',
    category: 'cabelo',
    price: 45,
    duration: '40 min',
    durationMinutes: 40,
    popular: true,
    badge: 'Mais pedido',
    desc: 'Degradê navalhado, mid/low fade ou corte social clássico, finalizado com pomada profissional.'
  },
  {
    id: 'corte-barba',
    name: 'Corte da Barba',
    category: 'barba',
    price: 40,
    duration: '30 min',
    durationMinutes: 30,
    popular: false,
    desc: 'Modelagem completa, alinhamento na navalha e hidratação com óleo e pós-barba calmante.'
  },
  {
    id: 'combo-cabelo-barba',
    name: 'Combo 87 Club (Cabelo + Barba)',
    category: 'combos',
    price: 80,
    duration: '1h 10min',
    durationMinutes: 70,
    popular: true,
    badge: 'Melhor custo-benefício',
    desc: 'Nosso combo assinatura: corte completo à sua escolha + barba modelada na navalha.'
  },
  {
    id: 'raspagem-cabeca',
    name: 'Raspagem da Cabeça',
    category: 'cabelo',
    price: 40,
    duration: '30 min',
    durationMinutes: 30,
    popular: false,
    desc: 'Raspagem uniforme na máquina ou navalha com cuidado especial para o couro cabeludo.'
  },
  {
    id: 'sobrancelha',
    name: 'Sobrancelha (Navalha / Linha)',
    category: 'barba',
    price: 20,
    duration: '15 min',
    durationMinutes: 15,
    popular: false,
    desc: 'Limpeza e alinhamento natural das sobrancelhas com precisão na navalha ou linha.'
  },
  {
    id: 'hidratacao',
    name: 'Hidratação Capilar',
    category: 'tratamentos',
    price: 40,
    duration: '30 min',
    durationMinutes: 30,
    popular: false,
    desc: 'Reposição de nutrientes para fios ressecados, devolvendo maciez, brilho e caimento natural.'
  },
  {
    id: 'barboterapia',
    name: 'Barboterapia & Alinhamento',
    category: 'tratamentos',
    price: 160,
    duration: '50 min',
    durationMinutes: 50,
    popular: true,
    badge: 'Experiência Premium',
    desc: 'Tratamento completo de barboterapia (com ozônio) e disciplinador redutor de volume.'
  },
  {
    id: 'luzes-masculinas',
    name: 'Luzes Masculinas',
    category: 'tratamentos',
    price: 100,
    duration: '1h 20min',
    durationMinutes: 80,
    popular: false,
    desc: 'Iluminação sob medida com proteção dos fios e matização para um resultado natural e moderno.'
  },
  {
    id: 'platinado-nevou',
    name: 'Platinado (Nevou)',
    category: 'tratamentos',
    price: 160,
    duration: '2h',
    durationMinutes: 120,
    popular: false,
    badge: 'Destaque',
    desc: 'Descoloração global e matização profissional para um platinado uniforme e saudável.'
  }
];

/**
 * Horários de funcionamento por dia da semana (0=Dom .. 6=Sáb)
 * Cada bloco é [horaInicio, horaFim] em horas inteiras.
 */
const BUSINESS_HOURS = {
  0: [], // Domingo fechado
  1: [[9, 13], [14, 18]], // Segunda
  2: [[9, 13], [14, 19]], // Terça
  3: [[9, 13], [14, 19]], // Quarta
  4: [[9, 13], [14, 19]], // Quinta
  5: [[9, 13], [14, 19]], // Sexta
  6: [[9, 13], [14, 18]]  // Sábado
};

const STORAGE_KEY = 'barbearia87club_bookings_v1';

// Estado do Agendamento
const bookingState = {
  selectedServiceIds: new Set(['corte-cabelo']),
  selectedBarberId: 'qualquer',
  selectedDate: '',
  selectedTime: '',
  remoteBusyIntervals: [],
  lastConfirmedBooking: null
};

// Elementos principais
const header = document.getElementById('header');
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');
const servicesGrid = document.getElementById('servicesGrid');

// Elementos do Modal de Agendamento
const bookingModal = document.getElementById('bookingModal');
const bookingClose = document.getElementById('bookingClose');
const bookingForm = document.getElementById('bookingForm');
const bookingServicePicker = document.getElementById('bookingServicePicker');
const bookingBarber = document.getElementById('bookingBarber');
const bookingDate = document.getElementById('bookingDate');
const bookingTimeSlots = document.getElementById('bookingTimeSlots');
const slotsStatus = document.getElementById('slotsStatus');
const bookingSummary = document.getElementById('bookingSummary');
const bookingError = document.getElementById('bookingError');
const bookingSubmitBtn = document.getElementById('bookingSubmitBtn');
const bookingSuccess = document.getElementById('bookingSuccess');
const successSubtitle = document.getElementById('successSubtitle');
const successDetails = document.getElementById('successDetails');
const googleCalendarBtn = document.getElementById('googleCalendarBtn');
const downloadIcsBtn = document.getElementById('downloadIcsBtn');
const newBookingBtn = document.getElementById('newBookingBtn');
const bookingNewPanel = document.getElementById('bookingNewPanel');
const bookingHistoryPanel = document.getElementById('bookingHistoryPanel');
const bookingHistoryList = document.getElementById('bookingHistoryList');
const savedBookingsCount = document.getElementById('savedBookingsCount');
const clientNameInput = document.getElementById('clientName');
const clientPhoneInput = document.getElementById('clientPhone');
const clientEmailInput = document.getElementById('clientEmail');
const clientNotesInput = document.getElementById('clientNotes');

// =====================================================
// UTILITÁRIOS DE FORMATAÇÃO & DATA
// =====================================================
function formatBRL(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

function formatDateISO(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
}

function parseDateISO(isoStr) {
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateBR(isoStr) {
  if (!isoStr) return '';
  const dateObj = parseDateISO(isoStr);
  return dateObj.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function formatDuration(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m} min`;
}

function getNextOpenDateISO() {
  const d = new Date();
  // Se hoje for domingo ou já passou do horário de fechamento, avança para o próximo dia útil
  for (let i = 0; i < 8; i++) {
    const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    const blocks = BUSINESS_HOURS[candidate.getDay()] || [];
    if (blocks.length > 0) {
      if (i === 0) {
        const lastEndHour = blocks[blocks.length - 1][1];
        const nowMinutes = d.getHours() * 60 + d.getMinutes();
        if (nowMinutes + 45 < lastEndHour * 60) {
          return formatDateISO(candidate);
        }
      } else {
        return formatDateISO(candidate);
      }
    }
  }
  return formatDateISO(d);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =====================================================
// 1. STATUS DINÂMICO DE FUNCIONAMENTO
// =====================================================
function updateOpenStatus() {
  const pill = document.getElementById('heroOpenStatus');
  if (!pill) return;

  const now = new Date();
  const blocks = BUSINESS_HOURS[now.getDay()] || [];
  const hour = now.getHours() + now.getMinutes() / 60;

  const isOpen = blocks.some(([start, end]) => hour >= start && hour < end);

  const textEl = pill.querySelector('.status-text');
  pill.classList.remove('is-open', 'is-closed');
  if (isOpen) {
    pill.classList.add('is-open');
    textEl.textContent = 'Aberto agora • Agende online';
  } else {
    pill.classList.add('is-closed');
    textEl.textContent = 'Fechado agora • Agenda online 24h';
  }
}

// =====================================================
// 2. RENDERIZAR SERVIÇOS & FILTROS
// =====================================================
function renderServices(filter = 'todos') {
  const filtered = filter === 'todos'
    ? SERVICES
    : SERVICES.filter((s) => s.category === filter);

  servicesGrid.innerHTML = filtered.map((service) => `
    <article class="service-card ${service.popular ? 'popular' : ''}">
      <div>
        ${service.badge ? `<span class="service-badge">${service.badge}</span>` : ''}
        <div class="service-top">
          <h3 class="service-name">${service.name}</h3>
          <span class="service-price">${formatBRL(service.price)}</span>
        </div>
        <p class="service-desc">${service.desc}</p>
      </div>
      <div class="service-footer">
        <span class="service-duration">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          ${service.duration}
        </span>
        <button type="button" class="btn btn-sm btn-outline" data-open-booking="${service.id}">
          Agendar
        </button>
      </div>
    </article>
  `).join('');
}

document.querySelectorAll('[data-service-filter]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-service-filter]').forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    renderServices(tab.dataset.serviceFilter);
  });
});

// =====================================================
// 3. SISTEMA DE AGENDAMENTO + GOOGLE AGENDA
// =====================================================
function getSavedBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBookings(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignora falha de storage em modo privado restrito
  }
  updateSavedBookingsBadge();
}

function updateSavedBookingsBadge() {
  if (!savedBookingsCount) return;
  const list = getSavedBookings();
  savedBookingsCount.textContent = String(list.length);
}

function getSelectedServices() {
  return SERVICES.filter((s) => bookingState.selectedServiceIds.has(s.id));
}

function getTotals() {
  const list = getSelectedServices();
  const totalPrice = list.reduce((acc, s) => acc + s.price, 0);
  const totalDuration = list.reduce((acc, s) => acc + s.durationMinutes, 0);
  return { list, totalPrice, totalDuration };
}

function renderBarberOptions() {
  if (!bookingBarber) return;
  bookingBarber.innerHTML = BARBERS.map(
    (b) => `<option value="${b.id}">${escapeHtml(b.name)}</option>`
  ).join('');
  bookingBarber.value = bookingState.selectedBarberId;
}

function renderServicePicker() {
  if (!bookingServicePicker) return;
  bookingServicePicker.innerHTML = SERVICES.map((s) => {
    const selected = bookingState.selectedServiceIds.has(s.id);
    return `
      <button type="button" class="service-option ${selected ? 'selected' : ''}" data-pick-service="${s.id}" aria-pressed="${selected}">
        <span>
          <span class="service-option-name">${escapeHtml(s.name)}</span>
          <span class="service-option-meta">${s.duration}</span>
        </span>
        <span class="service-option-price">${formatBRL(s.price)}</span>
      </button>
    `;
  }).join('');
}

async function fetchRemoteBusySlots(dateISO) {
  bookingState.remoteBusyIntervals = [];
  if (!GOOGLE_CALENDAR_CONFIG.appsScriptUrl || !dateISO) return;

  if (slotsStatus) slotsStatus.textContent = 'Sincronizando Google Agenda...';
  try {
    const url = `${GOOGLE_CALENDAR_CONFIG.appsScriptUrl}?action=busy&date=${encodeURIComponent(dateISO)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha ao consultar agenda');
    const data = await res.json();
    if (Array.isArray(data.busy)) {
      bookingState.remoteBusyIntervals = data.busy.map((item) => ({
        start: timeToMinutes(item.start),
        end: timeToMinutes(item.end)
      }));
    }
    if (slotsStatus) slotsStatus.textContent = 'Google Agenda sincronizado ✓';
  } catch {
    if (slotsStatus) slotsStatus.textContent = 'Agenda local ativa';
  }
}

function getLocalBusyIntervals(dateISO, barberId) {
  return getSavedBookings()
    .filter((b) => b.date === dateISO && (barberId === 'qualquer' || b.barberId === 'qualquer' || b.barberId === barberId))
    .map((b) => ({
      start: timeToMinutes(b.time),
      end: timeToMinutes(b.time) + b.durationMinutes
    }));
}

function renderTimeSlots() {
  if (!bookingTimeSlots) return;

  const dateISO = bookingState.selectedDate;
  if (!dateISO) {
    bookingTimeSlots.innerHTML = '<div class="time-slots-empty">Escolha uma data para ver os horários.</div>';
    return;
  }

  const dateObj = parseDateISO(dateISO);
  const blocks = BUSINESS_HOURS[dateObj.getDay()] || [];
  if (blocks.length === 0) {
    bookingState.selectedTime = '';
    bookingTimeSlots.innerHTML = '<div class="time-slots-empty">Aos domingos estamos fechados. Escolha uma data de segunda a sábado.</div>';
    updateBookingSummary();
    return;
  }

  const { totalDuration } = getTotals();
  const effectiveDuration = Math.max(totalDuration || 30, 15);
  const step = GOOGLE_CALENDAR_CONFIG.slotStepMinutes;

  const now = new Date();
  const isToday = dateISO === formatDateISO(now);
  const minNowMinutes = now.getHours() * 60 + now.getMinutes() + 15;

  const busyIntervals = [
    ...getLocalBusyIntervals(dateISO, bookingState.selectedBarberId),
    ...bookingState.remoteBusyIntervals
  ];

  const slots = [];
  blocks.forEach(([startHour, endHour]) => {
    const blockStart = startHour * 60;
    const blockEnd = endHour * 60;

    for (let t = blockStart; t + effectiveDuration <= blockEnd; t += step) {
      const slotEnd = t + effectiveDuration;
      const isPast = isToday && t < minNowMinutes;
      const isConflict = busyIntervals.some((busy) => t < busy.end && slotEnd > busy.start);

      slots.push({
        time: minutesToTime(t),
        disabled: isPast || isConflict,
        reason: isPast ? 'Horário já passou' : isConflict ? 'Horário ocupado' : ''
      });
    }
  });

  if (slots.length === 0) {
    bookingState.selectedTime = '';
    bookingTimeSlots.innerHTML = '<div class="time-slots-empty">Não há horários disponíveis para essa duração neste dia.</div>';
    updateBookingSummary();
    return;
  }

  // Limpa seleção se o horário antes selecionado ficou indisponível
  const stillAvailable = slots.some((s) => s.time === bookingState.selectedTime && !s.disabled);
  if (!stillAvailable) {
    bookingState.selectedTime = '';
  }

  bookingTimeSlots.innerHTML = slots.map((slot) => {
    const isSelected = bookingState.selectedTime === slot.time;
    return `
      <button
        type="button"
        class="time-slot ${isSelected ? 'selected' : ''} ${slot.disabled ? 'disabled' : ''}"
        data-time-slot="${slot.time}"
        ${slot.disabled ? 'disabled' : ''}
        title="${slot.reason}"
        role="radio"
        aria-checked="${isSelected}"
      >
        ${slot.time}
      </button>
    `;
  }).join('');

  if (slotsStatus && !GOOGLE_CALENDAR_CONFIG.appsScriptUrl) {
    const freeCount = slots.filter((s) => !s.disabled).length;
    slotsStatus.textContent = `${freeCount} horário(s) livre(s)`;
  }

  updateBookingSummary();
}

function updateBookingSummary() {
  if (!bookingSummary) return;
  const { list, totalPrice, totalDuration } = getTotals();

  if (list.length === 0) {
    bookingSummary.innerHTML = 'Selecione pelo menos um serviço acima para calcular o valor e a duração.';
    return;
  }

  const serviceNames = list.map((s) => escapeHtml(s.name)).join(' + ');
  const barberObj = BARBERS.find((b) => b.id === bookingState.selectedBarberId) || BARBERS[0];
  const dateLabel = bookingState.selectedDate ? formatDateBR(bookingState.selectedDate) : 'Não definida';

  let timeLabel = 'Escolha um horário';
  if (bookingState.selectedTime) {
    const endMinutes = timeToMinutes(bookingState.selectedTime) + totalDuration;
    timeLabel = `${bookingState.selectedTime} às ${minutesToTime(endMinutes)}`;
  }

  bookingSummary.innerHTML = `
    <div class="summary-grid">
      <div class="summary-row"><span>Serviço(s):</span><strong>${serviceNames}</strong></div>
      <div class="summary-row"><span>Barbeiro:</span><strong>${escapeHtml(barberObj.name)}</strong></div>
      <div class="summary-row"><span>Data e horário:</span><strong>${dateLabel} • ${timeLabel}</strong></div>
      <div class="summary-row"><span>Duração estimada:</span><strong>${formatDuration(totalDuration)}</strong></div>
      <div class="summary-row summary-total"><span>Total a pagar na barbearia:</span><strong>${formatBRL(totalPrice)}</strong></div>
    </div>
  `;
}

function formatGoogleDateTime(dateISO, timeStr, addMinutes = 0) {
  const [y, m, d] = dateISO.split('-').map(Number);
  const totalMins = timeToMinutes(timeStr) + addMinutes;
  const dt = new Date(y, m - 1, d, Math.floor(totalMins / 60), totalMins % 60, 0);
  return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;
}

function buildGoogleCalendarUrl(booking) {
  const startStr = formatGoogleDateTime(booking.date, booking.time, 0);
  const endStr = formatGoogleDateTime(booking.date, booking.time, booking.durationMinutes);

  const title = `${booking.servicesText} — ${GOOGLE_CALENDAR_CONFIG.businessName}`;
  const detailsLines = [
    `Agendamento confirmado na ${GOOGLE_CALENDAR_CONFIG.businessName}`,
    '',
    `Serviço(s): ${booking.servicesText}`,
    `Valor estimado: ${formatBRL(booking.totalPrice)}`,
    `Duração: ${formatDuration(booking.durationMinutes)}`,
    `Barbeiro: ${booking.barberName}`,
    `Cliente: ${booking.clientName}`,
    `WhatsApp/Telefone: ${booking.clientPhone}`,
    booking.clientEmail ? `E-mail: ${booking.clientEmail}` : '',
    booking.notes ? `Observações: ${booking.notes}` : '',
    '',
    `Endereço: ${GOOGLE_CALENDAR_CONFIG.location}`
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startStr}/${endStr}`,
    ctz: GOOGLE_CALENDAR_CONFIG.timeZone,
    details: detailsLines.join('\n'),
    location: GOOGLE_CALENDAR_CONFIG.location
  });

  if (GOOGLE_CALENDAR_CONFIG.calendarEmail) {
    params.append('add', GOOGLE_CALENDAR_CONFIG.calendarEmail);
  }
  if (booking.clientEmail) {
    params.append('add', booking.clientEmail);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(booking) {
  const startStr = formatGoogleDateTime(booking.date, booking.time, 0);
  const endStr = formatGoogleDateTime(booking.date, booking.time, booking.durationMinutes);
  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;

  const description = [
    `Serviço(s): ${booking.servicesText}`,
    `Valor: ${formatBRL(booking.totalPrice)}`,
    `Barbeiro: ${booking.barberName}`,
    `Cliente: ${booking.clientName} (${booking.clientPhone})`,
    booking.notes ? `Obs.: ${booking.notes}` : ''
  ].filter(Boolean).join('\\n');

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Barbearia 87 Club//Agendamento Online//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.id}@barbearia87club.com.br`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=${GOOGLE_CALENDAR_CONFIG.timeZone}:${startStr}`,
    `DTEND;TZID=${GOOGLE_CALENDAR_CONFIG.timeZone}:${endStr}`,
    `SUMMARY:${booking.servicesText} - ${GOOGLE_CALENDAR_CONFIG.businessName}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${GOOGLE_CALENDAR_CONFIG.location}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Lembrete: seu horário na Barbearia 87 Club é em 30 minutos!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `agendamento-87club-${booking.date}-${booking.time.replace(':', 'h')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function showBookingError(msg) {
  if (!bookingError) return;
  if (!msg) {
    bookingError.hidden = true;
    bookingError.textContent = '';
    return;
  }
  bookingError.textContent = msg;
  bookingError.hidden = false;
}

function switchBookingTab(tabName) {
  document.querySelectorAll('[data-booking-tab]').forEach((btn) => {
    const active = btn.dataset.bookingTab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if (tabName === 'new') {
    bookingNewPanel.hidden = false;
    bookingHistoryPanel.hidden = true;
  } else {
    bookingNewPanel.hidden = true;
    bookingHistoryPanel.hidden = false;
    renderBookingHistory();
  }
}

function renderBookingHistory() {
  if (!bookingHistoryList) return;
  const list = getSavedBookings();

  if (list.length === 0) {
    bookingHistoryList.innerHTML = `
      <div class="history-empty">
        Você ainda não tem agendamentos salvos neste navegador.<br />
        Clique em <strong>Novo Agendamento</strong> para reservar seu horário.
      </div>
    `;
    return;
  }

  bookingHistoryList.innerHTML = list.map((b) => `
    <article class="history-card">
      <div class="history-card-top">
        <h4 class="history-card-title">${escapeHtml(b.servicesText)}</h4>
        <span class="history-card-price">${formatBRL(b.totalPrice)}</span>
      </div>
      <div class="history-card-meta">
        <span><strong>Data:</strong> ${formatDateBR(b.date)} das ${b.time} às ${minutesToTime(timeToMinutes(b.time) + b.durationMinutes)}</span>
        <span><strong>Barbeiro:</strong> ${escapeHtml(b.barberName)}</span>
        <span><strong>Cliente:</strong> ${escapeHtml(b.clientName)} • ${escapeHtml(b.clientPhone)}</span>
      </div>
      <div class="history-card-actions">
        <a href="${b.googleCalendarUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">
          Abrir no Google Agenda
        </a>
        <button type="button" class="btn btn-sm btn-outline" data-download-history-ics="${b.id}">
          Baixar .ics
        </button>
        <button type="button" class="btn btn-sm btn-danger-ghost" data-cancel-booking="${b.id}">
          Cancelar
        </button>
      </div>
    </article>
  `).join('');
}

async function openBookingModal(preselectServiceId = null) {
  if (!bookingModal) return;

  if (preselectServiceId && SERVICES.some((s) => s.id === preselectServiceId)) {
    bookingState.selectedServiceIds = new Set([preselectServiceId]);
  } else if (bookingState.selectedServiceIds.size === 0) {
    bookingState.selectedServiceIds = new Set(['corte-cabelo']);
  }

  const minDate = formatDateISO(new Date());
  if (!bookingState.selectedDate || bookingState.selectedDate < minDate) {
    bookingState.selectedDate = getNextOpenDateISO();
  }

  bookingDate.min = minDate;
  bookingDate.value = bookingState.selectedDate;

  bookingForm.hidden = false;
  bookingSuccess.hidden = true;
  showBookingError('');
  switchBookingTab('new');

  renderServicePicker();
  renderBarberOptions();

  bookingModal.classList.add('open');
  bookingModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  await fetchRemoteBusySlots(bookingState.selectedDate);
  renderTimeSlots();
}

function closeBookingModal() {
  if (!bookingModal) return;
  bookingModal.classList.remove('open');
  bookingModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

// Máscara simples de telefone BR
if (clientPhoneInput) {
  clientPhoneInput.addEventListener('input', (e) => {
    let digits = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (digits.length > 6) {
      digits = `(${digits.slice(0, 2)}) ${digits.slice(2, digits.length - 4)}-${digits.slice(-4)}`;
    } else if (digits.length > 2) {
      digits = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }
    e.target.value = digits;
  });
}

// Delegação de cliques para abrir o modal (inclusive nos cards renderizados dinamicamente)
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-open-booking]');
  if (trigger) {
    const serviceId = trigger.getAttribute('data-open-booking') || null;
    openBookingModal(serviceId);
    return;
  }

  const pickServiceBtn = e.target.closest('[data-pick-service]');
  if (pickServiceBtn) {
    const id = pickServiceBtn.getAttribute('data-pick-service');
    if (bookingState.selectedServiceIds.has(id)) {
      bookingState.selectedServiceIds.delete(id);
    } else {
      bookingState.selectedServiceIds.add(id);
    }
    renderServicePicker();
    renderTimeSlots();
    showBookingError('');
    return;
  }

  const slotBtn = e.target.closest('[data-time-slot]');
  if (slotBtn && !slotBtn.disabled) {
    bookingState.selectedTime = slotBtn.getAttribute('data-time-slot');
    renderTimeSlots();
    showBookingError('');
    return;
  }

  const tabBtn = e.target.closest('[data-booking-tab]');
  if (tabBtn) {
    switchBookingTab(tabBtn.getAttribute('data-booking-tab'));
    return;
  }

  const cancelBtn = e.target.closest('[data-cancel-booking]');
  if (cancelBtn) {
    const id = cancelBtn.getAttribute('data-cancel-booking');
    const updated = getSavedBookings().filter((b) => b.id !== id);
    saveBookings(updated);
    renderBookingHistory();
    renderTimeSlots();
    return;
  }

  const historyIcsBtn = e.target.closest('[data-download-history-ics]');
  if (historyIcsBtn) {
    const id = historyIcsBtn.getAttribute('data-download-history-ics');
    const found = getSavedBookings().find((b) => b.id === id);
    if (found) downloadIcsFile(found);
  }
});

if (bookingBarber) {
  bookingBarber.addEventListener('change', (e) => {
    bookingState.selectedBarberId = e.target.value;
    renderTimeSlots();
  });
}

if (bookingDate) {
  bookingDate.addEventListener('change', async (e) => {
    bookingState.selectedDate = e.target.value;
    bookingState.selectedTime = '';
    await fetchRemoteBusySlots(bookingState.selectedDate);
    renderTimeSlots();
    showBookingError('');
  });
}

if (bookingClose) {
  bookingClose.addEventListener('click', closeBookingModal);
}

if (bookingModal) {
  bookingModal.addEventListener('click', (e) => {
    if (e.target === bookingModal) closeBookingModal();
  });
}

if (downloadIcsBtn) {
  downloadIcsBtn.addEventListener('click', () => {
    if (bookingState.lastConfirmedBooking) {
      downloadIcsFile(bookingState.lastConfirmedBooking);
    }
  });
}

if (newBookingBtn) {
  newBookingBtn.addEventListener('click', () => {
    bookingState.selectedTime = '';
    bookingForm.hidden = false;
    bookingSuccess.hidden = true;
    showBookingError('');
    renderTimeSlots();
  });
}

if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showBookingError('');

    const { list, totalPrice, totalDuration } = getTotals();
    if (list.length === 0) {
      showBookingError('Selecione pelo menos um serviço para continuar.');
      return;
    }

    if (!bookingState.selectedDate) {
      showBookingError('Escolha uma data válida para o agendamento.');
      return;
    }

    const dayBlocks = BUSINESS_HOURS[parseDateISO(bookingState.selectedDate).getDay()] || [];
    if (dayBlocks.length === 0) {
      showBookingError('Aos domingos a barbearia está fechada. Escolha outra data.');
      return;
    }

    if (!bookingState.selectedTime) {
      showBookingError('Escolha um horário disponível.');
      return;
    }

    const clientName = clientNameInput.value.trim();
    const clientPhone = clientPhoneInput.value.trim();
    const clientEmail = clientEmailInput.value.trim();
    const notes = clientNotesInput.value.trim();

    if (clientName.length < 2) {
      showBookingError('Informe seu nome completo.');
      clientNameInput.focus();
      return;
    }

    if (clientPhone.replace(/\D/g, '').length < 10) {
      showBookingError('Informe um número de WhatsApp ou telefone válido com DDD.');
      clientPhoneInput.focus();
      return;
    }

    const barberObj = BARBERS.find((b) => b.id === bookingState.selectedBarberId) || BARBERS[0];

    const booking = {
      id: `87c-${Date.now()}`,
      services: list.map((s) => ({ id: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes })),
      servicesText: list.map((s) => s.name).join(' + '),
      totalPrice,
      durationMinutes: totalDuration,
      barberId: barberObj.id,
      barberName: barberObj.name,
      date: bookingState.selectedDate,
      time: bookingState.selectedTime,
      clientName,
      clientPhone,
      clientEmail,
      notes,
      syncedWithGoogle: false
    };

    booking.googleCalendarUrl = buildGoogleCalendarUrl(booking);

    const originalBtnHtml = bookingSubmitBtn.innerHTML;
    bookingSubmitBtn.disabled = true;
    bookingSubmitBtn.textContent = 'Agendando no Google Agenda...';

    // Se o Google Apps Script estiver configurado, grava diretamente no Google Agenda da barbearia
    if (GOOGLE_CALENDAR_CONFIG.appsScriptUrl) {
      try {
        const res = await fetch(GOOGLE_CALENDAR_CONFIG.appsScriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'create',
            ...booking,
            location: GOOGLE_CALENDAR_CONFIG.location,
            timeZone: GOOGLE_CALENDAR_CONFIG.timeZone
          })
        });
        const data = await res.json();
        if (data && data.ok) {
          booking.syncedWithGoogle = true;
          if (data.eventUrl) booking.googleCalendarUrl = data.eventUrl;
        } else if (data && data.error) {
          showBookingError(data.error);
          bookingSubmitBtn.disabled = false;
          bookingSubmitBtn.innerHTML = originalBtnHtml;
          await fetchRemoteBusySlots(bookingState.selectedDate);
          renderTimeSlots();
          return;
        }
      } catch {
        // Fallback: segue com confirmação local + link oficial do Google Agenda
      }
    }

    const existing = getSavedBookings();
    saveBookings([booking, ...existing]);
    bookingState.lastConfirmedBooking = booking;

    const endTime = minutesToTime(timeToMinutes(booking.time) + booking.durationMinutes);
    successSubtitle.textContent = booking.syncedWithGoogle
      ? 'Seu horário foi gravado automaticamente no Google Agenda da Barbearia 87 Club! Você também pode abrir o evento na sua agenda.'
      : 'Horário pré-reservado! Clique no botão abaixo para salvar o evento diretamente no Google Agenda.';

    successDetails.innerHTML = `
      <div><strong>Serviço(s):</strong> ${escapeHtml(booking.servicesText)}</div>
      <div><strong>Data e Horário:</strong> ${formatDateBR(booking.date)} • ${booking.time} às ${endTime} (${formatDuration(booking.durationMinutes)})</div>
      <div><strong>Barbeiro:</strong> ${escapeHtml(booking.barberName)}</div>
      <div><strong>Cliente:</strong> ${escapeHtml(booking.clientName)} • ${escapeHtml(booking.clientPhone)}</div>
      <div><strong>Valor estimado:</strong> ${formatBRL(booking.totalPrice)}</div>
    `;

    googleCalendarBtn.href = booking.googleCalendarUrl;

    bookingForm.hidden = true;
    bookingSuccess.hidden = false;
    bookingSubmitBtn.disabled = false;
    bookingSubmitBtn.innerHTML = originalBtnHtml;
  });
}

// =====================================================
// 4. GALERIA: FILTROS & LIGHTBOX
// =====================================================
const galleryItems = document.querySelectorAll('.gallery-item');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxDesc = document.getElementById('lightboxDesc');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('[data-gallery-filter]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-gallery-filter]').forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    const category = tab.dataset.galleryFilter;
    galleryItems.forEach((item) => {
      if (category === 'todos' || item.dataset.category === category) {
        item.classList.remove('hidden');
      } else {
        item.classList.add('hidden');
      }
    });
  });
});

galleryItems.forEach((item) => {
  item.addEventListener('click', () => {
    const img = item.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxTitle.textContent = item.dataset.title || '';
    lightboxDesc.textContent = item.dataset.desc || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  });
});

function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (lightbox.classList.contains('open')) closeLightbox();
    if (bookingModal && bookingModal.classList.contains('open')) closeBookingModal();
  }
});

// =====================================================
// 5. NAVEGAÇÃO MOBILE, SCROLL & REVEAL
// =====================================================
menuToggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

nav.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
});

window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 24);
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// Ano atual no rodapé
const yearEl = document.getElementById('currentYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Inicialização
updateOpenStatus();
renderServices('todos');
updateSavedBookingsBadge();
