/* =====================================================
   BARBEARIA 87 CLUB — INTERATIVIDADE & INTEGRAÇÃO FRESHA
   ===================================================== */

const FRESHA_URL = 'https://www.fresha.com/pt/a/barbearia-87-club-sao-paulo-rua-sao-joao-del-rei-124-m07l6kd7';

const SERVICES = [
  {
    id: 'corte-cabelo',
    name: 'Corte de Cabelo (Degradê / Social)',
    category: 'cabelo',
    price: 45,
    duration: '40 min',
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
    popular: false,
    desc: 'Modelagem completa, alinhamento na navalha e hidratação com óleo e pós-barba calmante.'
  },
  {
    id: 'combo-cabelo-barba',
    name: 'Combo 87 Club (Cabelo + Barba)',
    category: 'combos',
    price: 80,
    duration: '1h 10min',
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
    popular: false,
    desc: 'Raspagem uniforme na máquina ou navalha com cuidado especial para o couro cabeludo.'
  },
  {
    id: 'sobrancelha',
    name: 'Sobrancelha na Navalha',
    category: 'barba',
    price: 20,
    duration: '15 min',
    popular: false,
    desc: 'Limpeza e alinhamento natural das sobrancelhas com precisão na navalha.'
  },
  {
    id: 'hidratacao',
    name: 'Hidratação Capilar',
    category: 'tratamentos',
    price: 40,
    duration: '30 min',
    popular: false,
    desc: 'Reposição de nutrientes para fios ressecados, devolvendo maciez, brilho e caimento natural.'
  },
  {
    id: 'barboterapia',
    name: 'Barboterapia & Alinhamento',
    category: 'tratamentos',
    price: 160,
    duration: '50 min',
    popular: true,
    badge: 'Experiência Premium',
    desc: 'Tratamento completo de barboterapia e disciplinador redutor de volume para barba alinhada e macia.'
  },
  {
    id: 'luzes-masculinas',
    name: 'Luzes Masculinas',
    category: 'tratamentos',
    price: 100,
    duration: '1h 20min',
    popular: false,
    desc: 'Iluminação sob medida com proteção dos fios e matização para um resultado natural e moderno.'
  },
  {
    id: 'platinado-nevou',
    name: 'Platinado (Nevou)',
    category: 'tratamentos',
    price: 160,
    duration: '2h',
    popular: false,
    badge: 'Destaque',
    desc: 'Descoloração global e matização profissional para um platinado uniforme e saudável.'
  }
];

// Elementos principais
const header = document.getElementById('header');
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');
const servicesGrid = document.getElementById('servicesGrid');

// Formatação de moeda
function formatBRL(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// =====================================================
// 1. STATUS DINÂMICO DE FUNCIONAMENTO (HORÁRIOS FRESHA)
// =====================================================
function updateOpenStatus() {
  const pill = document.getElementById('heroOpenStatus');
  if (!pill) return;

  const now = new Date();
  const day = now.getDay(); // 0=Dom, 1=Seg, 2..5=Ter-Sex, 6=Sab
  const hour = now.getHours() + now.getMinutes() / 60;

  let isOpen = false;
  // Segunda (1) e Sábado (6): 09:00-13:00 e 14:00-18:00
  if (day === 1 || day === 6) {
    isOpen = (hour >= 9 && hour < 13) || (hour >= 14 && hour < 18);
  }
  // Terça a Sexta (2..5): 09:00-13:00 e 14:00-19:00
  else if (day >= 2 && day <= 5) {
    isOpen = (hour >= 9 && hour < 13) || (hour >= 14 && hour < 19);
  }

  const textEl = pill.querySelector('.status-text');
  pill.classList.remove('is-open', 'is-closed');
  if (isOpen) {
    pill.classList.add('is-open');
    textEl.textContent = 'Aberto agora • Agende pelo Fresha';
  } else {
    pill.classList.add('is-closed');
    textEl.textContent = 'Fechado agora • Agenda Fresha 24h';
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
        <a href="${FRESHA_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">
          Agendar no Fresha
        </a>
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
// 3. GALERIA: FILTROS & LIGHTBOX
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
  if (e.key === 'Escape' && lightbox.classList.contains('open')) {
    closeLightbox();
  }
});

// =====================================================
// 4. NAVEGAÇÃO MOBILE, SCROLL & REVEAL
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
