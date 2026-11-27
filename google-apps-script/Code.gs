/**
 * BARBEARIA 87 CLUB — BACKEND GRATUITO NO GOOGLE APPS SCRIPT
 * Integração direta com o Google Agenda (Google Calendar)
 *
 * Como usar: veja o arquivo CONFIGURAR_GOOGLE_AGENDA.md
 */

// Deixe 'primary' para usar a agenda principal da conta Google da barbearia,
// ou informe o ID de uma agenda específica (ex: 'abc123@group.calendar.google.com').
const CALENDAR_ID = 'primary';
const TIMEZONE = 'America/Sao_Paulo';

function doGet(e) {
  try {
    const action = (e.parameter.action || '').trim();
    if (action === 'busy') {
      const dateStr = e.parameter.date; // formato YYYY-MM-DD
      if (!dateStr) {
        return jsonResponse({ ok: false, error: 'Parâmetro date é obrigatório.' });
      }

      const [year, month, day] = dateStr.split('-').map(Number);
      const startOfDay = new Date(year, month - 1, day, 0, 0, 0);
      const endOfDay = new Date(year, month - 1, day, 23, 59, 59);

      const calendar = CalendarApp.getCalendarById(CALENDAR_ID) || CalendarApp.getDefaultCalendar();
      const events = calendar.getEvents(startOfDay, endOfDay);

      const busy = events
        .filter((ev) => !ev.isAllDayEvent())
        .map((ev) => ({
          start: Utilities.formatDate(ev.getStartTime(), TIMEZONE, 'HH:mm'),
          end: Utilities.formatDate(ev.getEndTime(), TIMEZONE, 'HH:mm')
        }));

      return jsonResponse({ ok: true, date: dateStr, busy });
    }

    return jsonResponse({ ok: true, status: 'Barbearia 87 Club — API Google Agenda ativa' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (payload.action !== 'create') {
      return jsonResponse({ ok: false, error: 'Ação inválida.' });
    }

    const [year, month, day] = payload.date.split('-').map(Number);
    const [hour, minute] = payload.time.split(':').map(Number);
    const durationMinutes = Number(payload.durationMinutes) || 40;

    const startTime = new Date(year, month - 1, day, hour, minute, 0);
    const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

    const calendar = CalendarApp.getCalendarById(CALENDAR_ID) || CalendarApp.getDefaultCalendar();

    // Evita conflito caso outro cliente tenha acabado de reservar o mesmo horário
    const conflicts = calendar.getEvents(startTime, endTime).filter((ev) => !ev.isAllDayEvent());
    if (conflicts.length > 0) {
      return jsonResponse({
        ok: false,
        error: 'Este horário acabou de ser reservado. Por favor, escolha outro horário disponível.'
      });
    }

    const title = `${payload.servicesText} — ${payload.clientName}`;
    const description = [
      `Serviço(s): ${payload.servicesText}`,
      `Valor estimado: R$ ${Number(payload.totalPrice).toFixed(2).replace('.', ',')}`,
      `Duração: ${durationMinutes} min`,
      `Barbeiro: ${payload.barberName || 'Qualquer disponível'}`,
      `Cliente: ${payload.clientName}`,
      `WhatsApp/Telefone: ${payload.clientPhone}`,
      payload.clientEmail ? `E-mail: ${payload.clientEmail}` : '',
      payload.notes ? `Observações: ${payload.notes}` : ''
    ].filter(Boolean).join('\n');

    const options = {
      description,
      location: payload.location || 'Rua São João del-Rei, 124 - Loja 3, Bosque dos Eucaliptos, São José dos Campos - SP'
    };

    if (payload.clientEmail) {
      options.guests = payload.clientEmail;
      options.sendInvites = true;
    }

    const event = calendar.createEvent(title, startTime, endTime, options);

    return jsonResponse({
      ok: true,
      eventId: event.getId(),
      message: 'Agendamento gravado no Google Agenda com sucesso!'
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
