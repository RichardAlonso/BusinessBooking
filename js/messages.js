// The texts a business sends its clients. Pure and DOM-free.

/** What the messages say until the owner writes their own. Keep in step with DEFAULT_TEMPLATES in the server's src/booking.js. */
export const DEFAULT_TEMPLATES = {
  confirmation: {
    en: "Hi {client}! You're booked at {business} with {staff} on {date} at {time} for {service}. See, change or cancel your visit: {manageLink}",
    es: '¡Hola {client}! Tu cita en {business} con {staff} es el {date} a las {time} para {service}. Ver, cambiar o cancelar tu cita: {manageLink}'
  },
  reminder: {
    en: 'Hi {client}! Reminder: {business} with {staff} on {date} at {time} for {service}. Please confirm, reschedule or cancel here: {manageLink}',
    es: '¡Hola {client}! Recordatorio: {business} con {staff} el {date} a las {time} para {service}. Confirma, reprograma o cancela aquí: {manageLink}'
  },
  review: {
    en: 'Hi {client}! Thank you for visiting {business}. How was it with {staff}? Leave a quick review: {manageLink}',
    es: '¡Hola {client}! Gracias por visitar {business}. ¿Cómo te fue con {staff}? Déjanos una reseña: {manageLink}'
  }
};

export const TEMPLATE_KINDS = Object.keys(DEFAULT_TEMPLATES);
export const PLACEHOLDERS = ['client', 'business', 'date', 'time', 'staff', 'service', 'manageLink'];
export const MAX_TEMPLATE = 1000;

/** The owner's text, or ours if they have not written one. */
export const templateText = (templates, kind, lang) => {
  const l = lang === 'es' ? 'es' : 'en';
  return String(templates?.[kind]?.[l] || '').trim() || DEFAULT_TEMPLATES[kind][l];
};

/** Fill in the blanks. Unknown ones stay as typed, so a typo is visible in the preview. */
export const fillTemplate = (text, vars) =>
  String(text).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m)).trim();

/** Save one text. An empty one, or one equal to ours, is not stored: the business then follows our wording. */
export function setTemplate(templates, kind, lang, text) {
  const v = String(text || '').slice(0, MAX_TEMPLATE);
  const all = structuredClone(templates || {});
  const mine = { ...all[kind] };
  if (!v.trim() || v.trim() === DEFAULT_TEMPLATES[kind][lang]) delete mine[lang];
  else mine[lang] = v;
  if (Object.keys(mine).length) all[kind] = mine;
  else delete all[kind];
  return all;
}

/** Where a visit stands: 'client_cancelled', 'confirmed', 'reminded', 'none', or null when it no longer matters. */
export function reminderState(a, todayStr) {
  if (!a || a.kind === 'block') return null;
  if (a.status === 'cancelled') return a.chg === 'cancelled' ? 'client_cancelled' : null;
  if (a.status !== 'confirmed' || a.date < todayStr) return null;
  if (a.okAt) return 'confirmed';
  return a.remAt ? 'reminded' : 'none';
}
