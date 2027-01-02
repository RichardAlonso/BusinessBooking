// Bilingual ListoBook SaaS Marketing & Pricing Page controller.
// Imports canonical plan tiers from ./plans.js and 8 business verticals from ./presets.js.
import { PLANS, PLAN_ORDER, GATED_FEATURES, FEATURE_LABELS } from './plans.js';
import { PRESETS } from './presets.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COPY = {
  en: {
    title: 'ListoBook — Bilingual Booking, Calendar & Reminders for Local Businesses',
    desc: 'Your own English & Spanish booking page, live Apple/Google calendar sync, automated 24h reminders, and zero marketplace commissions.',
    navFeat: 'Features', navDemos: 'Live Demos', navPricing: 'Pricing', navFaq: 'FAQ',
    navLogin: 'Sign in', navStart: 'Start free',
    heroEye: 'Built for independent salons, barbershops, spas & clinics',
    heroH1: 'Your booking page, calendar & reminders—with 0% booking commission.',
    heroSub: 'Give clients a fast English & Spanish booking link under your own brand, automate 24-hour reminders and waitlist fills, and sync your team’s schedule to Apple or Google Calendar in minutes.',
    ctaTrial: 'Start 14-day free trial', ctaDemos: 'Try live demos',
    trust: ['0% marketplace commission', 'Bilingual EN / ES built in', 'Live in under 2 minutes'],
    pvSlotLbl: 'Available times today', pvRem: '24h email & WhatsApp reminders on', pvOpen: 'Launch full demo →',
    featEye: 'Why businesses switch',
    featH2: 'Everything you need to stay booked—without paying a middleman.',
    featSub: 'No marketplace listing fees, no client poaching, and no bloated per-staff surcharges.',
    pillars: [
      { n: '01', h: 'Keep 100% of every appointment', p: 'Share your own direct link, printable QR code, or embeddable website widget. Clients book with you—never routed to a competitor.' },
      { n: '02', h: 'Bilingual English & Spanish from day one', p: 'Your storefront, booking confirmations, 24h reminders, and 1-tap client reschedule links automatically speak each client’s language.' },
      { n: '03', h: 'Daily automation that prevents no-shows', p: 'Send automatic 24-hour email reminders, sync live schedules to Apple/Google Calendar via .ics feeds, and auto-alert waitlisted clients when a spot opens.' },
      { n: '04', h: 'Retention tools built right in', p: 'Boost ticket value with service add-ons, combos, prepaid packages, loyalty perks, gift cards, promo codes, quiet-hours offers, and POS payroll closeout.' }
    ],
    demosEye: 'Interactive sandboxes',
    demosH2: 'Try ListoBook tailored to your industry.',
    demosSub: 'Every preset comes pre-loaded with realistic services, team schedules, and sample clients—click any card to explore both the client page and owner dashboard.',
    demoClient: 'Client booking page', demoDash: 'Owner dashboard',
    priceEye: 'Simple, honest pricing',
    priceH2: 'Start free. Upgrade only when your chair is full.',
    priceSub: 'Every new account includes a 14-day Studio trial—no credit card required to start.',
    popular: 'Most popular',
    mo: '/mo', freeLbl: 'Free forever',
    ctaStarter: 'Start free on Starter', ctaPaid: 'Start 14-day Studio trial',
    trialNote: 'No setup fees · Cancel or downgrade anytime · Your client list always stays yours.',
    cmpToggle: 'Compare every feature across plans',
    cmpTeam: 'Team members', cmpMonth: 'Monthly online bookings', cmpUnlim: 'Unlimited',
    howEye: 'How it works',
    howH2: 'From signup to your first online booking in 3 steps.',
    steps: [
      { n: '01', h: 'Pick your vertical & menu', p: 'Choose from 8 tailored templates, edit your services, prices, team hours, and brand color.' },
      { n: '02', h: 'Share your link everywhere', p: 'Put your ListoBook link in your Instagram bio, Google Business profile, printed QR code, or website widget.' },
      { n: '03', h: 'Let automation run the day', p: 'Clients book, reschedule, or join the waitlist themselves while ListoBook handles 24h reminders and live calendar sync.' }
    ],
    faqEye: 'Common questions',
    faqH2: 'Straight answers before you start.',
    faqs: [
      { q: 'Does ListoBook take a percentage or commission from my bookings?', a: 'Never. You keep 100% of your service revenue. Plans are a flat monthly rate starting at $0/month.' },
      { q: 'Does it really work in both English and Spanish?', a: 'Yes. Every storefront, checkout form, confirmation email, 24h reminder, WhatsApp template, and self-service manage link supports both English and Spanish automatically.' },
      { q: 'Can my team see ListoBook bookings in Apple Calendar or Google Calendar?', a: 'Yes. Each business and every team member gets a private live .ics calendar feed URL you can subscribe to in Apple Calendar, Google Calendar, or Outlook.' },
      { q: 'What happens after my 14-day Studio trial ends?', a: 'If you choose not to upgrade, your account smoothly moves to the free Starter plan (1 team member, up to 40 bookings/month) and keeps all your saved clients, services, and history.' },
      { q: 'Can I cancel or switch plans anytime?', a: 'Yes. You can upgrade, downgrade, or cancel in two clicks from Settings → Plan & Billing with zero lock-in contracts.' }
    ],
    finalH2: 'Ready to own your calendar and client list?',
    finalSub: 'Launch your bilingual booking page in minutes—free for 14 days on Studio, or free forever on Starter.',
    footOpen: 'Open app', footTerms: 'Terms', footPrivacy: 'Privacy', footCopy: '© 2027 ListoBook'
  },
  es: {
    title: 'ListoBook — Reservas Bilingües, Calendario y Recordatorios para Negocios Locales',
    desc: 'Tu propia página de reservas en inglés y español, sincronización en vivo con Apple/Google Calendar, recordatorios automáticos 24h y 0% de comisión.',
    navFeat: 'Funciones', navDemos: 'Demos en vivo', navPricing: 'Precios', navFaq: 'Preguntas',
    navLogin: 'Entrar', navStart: 'Empezar gratis',
    heroEye: 'Creado para salones, barberías, spas y clínicas independientes',
    heroH1: 'Tu página de reservas, calendario y recordatorios—con 0% de comisión.',
    heroSub: 'Ofrece a tus clientes un enlace rápido en inglés y español con tu marca, automatiza recordatorios 24h y lista de espera, y sincroniza el horario de tu equipo con Apple o Google Calendar.',
    ctaTrial: 'Probar 14 días gratis', ctaDemos: 'Explorar demos',
    trust: ['0% comisión por cita', 'Bilingüe EN / ES incluido', 'Listo en menos de 2 minutos'],
    pvSlotLbl: 'Horarios disponibles hoy', pvRem: 'Recordatorios 24h por correo y WhatsApp', pvOpen: 'Abrir demo completa →',
    featEye: 'Por qué los negocios cambian',
    featH2: 'Todo lo necesario para llenar tu agenda—sin intermediarios.',
    featSub: 'Sin comisiones por cliente nuevo, sin anuncios de la competencia y sin cargos ocultos por empleado.',
    pillars: [
      { n: '01', h: 'Quédate con el 100% de cada cita', p: 'Comparte tu enlace directo, código QR imprimible o widget en tu web. Tus clientes reservan contigo, nunca con la competencia.' },
      { n: '02', h: 'Bilingüe español e inglés desde el primer día', p: 'Tu página, correos de confirmación, recordatorios 24h y enlaces de reprogramación se muestran en el idioma de cada cliente.' },
      { n: '03', h: 'Automatización diaria contra ausencias', p: 'Envía recordatorios automáticos 24h por correo, sincroniza calendarios en vivo con Apple/Google (.ics) y avisa a la lista de espera al cancelar.' },
      { n: '04', h: 'Herramientas de retención incluidas', p: 'Aumenta tu ticket con extras, combos, paquetes prepagados, lealtad, tarjetas de regalo, cupones, horas tranquilas y cierre de caja con nómina CSV.' }
    ],
    demosEye: 'Demos interactivas',
    demosH2: 'Prueba ListoBook adaptado a tu tipo de negocio.',
    demosSub: 'Cada plantilla incluye servicios reales, horarios de equipo y clientes de ejemplo—abre la vista de cliente o el panel de administración en un clic.',
    demoClient: 'Página de reservas', demoDash: 'Panel del negocio',
    priceEye: 'Precios claros y justos',
    priceH2: 'Empieza gratis. Sube de plan solo al crecer.',
    priceSub: 'Cada cuenta nueva incluye 14 días gratis del plan Studio—sin tarjeta para comenzar.',
    popular: 'Más popular',
    mo: '/mes', freeLbl: 'Gratis siempre',
    ctaStarter: 'Empezar gratis en Starter', ctaPaid: 'Probar Studio 14 días gratis',
    trialNote: 'Sin cargos de instalación · Cancela o cambia cuando quieras · Tu lista de clientes siempre es tuya.',
    cmpToggle: 'Comparar todas las funciones por plan',
    cmpTeam: 'Miembros del equipo', cmpMonth: 'Citas en línea al mes', cmpUnlim: 'Ilimitado',
    howEye: 'Cómo funciona',
    howH2: 'De crear tu cuenta a tu primera reserva en 3 pasos.',
    steps: [
      { n: '01', h: 'Elige tu rubro y menú', p: 'Selecciona entre 8 plantillas listas y personaliza tus servicios, precios, horarios y color de marca.' },
      { n: '02', h: 'Comparte tu enlace en todas partes', p: 'Pon tu enlace de ListoBook en tu bio de Instagram, Google Maps, QR en mostrador o widget web.' },
      { n: '03', h: 'Deja que la automatización trabaje', p: 'Tus clientes reservan, reprograman o se anotan en espera mientras ListoBook envía recordatorios y sincroniza tu calendario.' }
    ],
    faqEye: 'Preguntas frecuentes',
    faqH2: 'Respuestas claras antes de empezar.',
    faqs: [
      { q: '¿ListoBook cobra porcentaje o comisión por mis citas?', a: 'Nunca. Te quedas con el 100% de tus ingresos. Los planes tienen tarifa mensual fija desde $0/mes.' },
      { q: '¿Realmente funciona en español e inglés?', a: 'Sí. Tu página de reservas, formulario, correos de confirmación, recordatorios 24h, mensajes de WhatsApp y enlace de cita funcionan en ambos idiomas automáticamente.' },
      { q: '¿Mi equipo puede ver las citas en Apple Calendar o Google Calendar?', a: 'Sí. Cada negocio y cada especialista recibe un enlace privado .ics en vivo para suscribirse desde Apple Calendar, Google Calendar u Outlook.' },
      { q: '¿Qué pasa cuando terminan mis 14 días gratis de Studio?', a: 'Si decides no actualizar, tu cuenta pasa automáticamente al plan Starter gratuito (1 especialista, hasta 40 citas/mes) conservando todos tus clientes, servicios e historial.' },
      { q: '¿Puedo cancelar o cambiar de plan en cualquier momento?', a: 'Sí. Puedes subir, bajar o cancelar en dos clics desde Ajustes → Plan y facturación, sin contratos.' }
    ],
    finalH2: '¿Listo para ser dueño de tu agenda y tus clientes?',
    finalSub: 'Lanza tu página bilingüe en minutos—14 días gratis en Studio o gratis para siempre en Starter.',
    footOpen: 'Abrir app', footTerms: 'Términos', footPrivacy: 'Privacidad', footCopy: '© 2027 ListoBook'
  }
};

const PREVIEW_SAMPLES = [
  { key: 'salon', slots: ['10:00 AM', '11:30 AM', '1:15 PM', '2:45 PM', '4:00 PM', '5:30 PM'], svcIdx: 0 },
  { key: 'barber', slots: ['9:30 AM', '10:30 AM', '12:00 PM', '2:00 PM', '3:30 PM', '5:00 PM'], svcIdx: 0 },
  { key: 'spa', slots: ['10:00 AM', '11:45 AM', '1:30 PM', '3:00 PM', '4:30 PM', '6:00 PM'], svcIdx: 0 }
];

const qs = new URLSearchParams(location.search);
let lang = qs.get('lang') === 'es' ? 'es' : qs.get('lang') === 'en' ? 'en' : (() => {
  try {
    const saved = JSON.parse(localStorage.getItem('cita-ui') || '{}');
    if (saved.L === 'es' || saved.L === 'en') return saved.L;
  } catch {}
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
})();
let pvKey = 'salon';
let pvSlot = 1;

function persistLang(l) {
  try {
    const cur = JSON.parse(localStorage.getItem('cita-ui') || '{}');
    localStorage.setItem('cita-ui', JSON.stringify({ ...cur, L: l }));
  } catch {}
}

function renderPreview() {
  const c = COPY[lang];
  const sample = PREVIEW_SAMPLES.find(x => x.key === pvKey) || PREVIEW_SAMPLES[0];
  const p = PRESETS[sample.key];
  const sv = p.svc[sample.svcIdx] || p.svc[0];
  const slug = p.sample.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  $('#previewTabs').innerHTML = PREVIEW_SAMPLES.map(x => {
    const pr = PRESETS[x.key];
    return `<button type="button" class="preview-tab" data-pv="${x.key}" aria-pressed="${x.key === pvKey}">${esc(pr[lang])}</button>`;
  }).join('');

  $('#previewBody').innerHTML = `
    <div class="preview-head">
      <div class="preview-studio">
        <span class="preview-dot" style="background:${esc(p.color)}"></span>
        <div>
          <b>${esc(p.sample)}</b>
          <div class="preview-url">listobook.com/?b=${esc(slug)}</div>
        </div>
      </div>
      <span class="preview-lang">EN / ES</span>
    </div>
    <div class="preview-svc">
      <div>
        <b>${esc(sv[lang])}</b>
        <span>${sv.dur} min · ${esc(p.staff[0].name)}</span>
      </div>
      <div class="preview-price">$${sv.price}</div>
    </div>
    <p class="preview-lbl">${esc(c.pvSlotLbl)}</p>
    <div class="preview-slots" role="group" aria-label="${esc(c.pvSlotLbl)}">
      ${sample.slots.map((tm, i) => `<button type="button" class="slot-btn" data-slot="${i}" aria-pressed="${i === pvSlot}">${esc(tm)}</button>`).join('')}
    </div>
    <div class="preview-foot">
      <span>✓ ${esc(c.pvRem)}</span>
      <a href="./index.html?demo=${encodeURIComponent(sample.key)}&lang=${lang}">${esc(c.pvOpen)}</a>
    </div>
  `;
}

function renderDemos() {
  const c = COPY[lang];
  $('#demoGrid').innerHTML = Object.entries(PRESETS).map(([key, p]) => {
    const cats = p.cats.map(cat => cat[lang] || cat.en).join(' · ');
    return `<article class="demo-card">
      <div>
        <div class="demo-top">
          <span class="demo-swatch" style="background:${esc(p.color)}"></span>
          <span class="demo-type">${esc(p[lang])}</span>
        </div>
        <h3>${esc(p.sample)}</h3>
        <p class="demo-cats">${esc(cats)}</p>
      </div>
      <div class="demo-links">
        <a class="btn sm ink" href="./index.html?demo=${encodeURIComponent(key)}&lang=${lang}">${esc(c.demoClient)}</a>
        <a class="btn sm ghost" href="./index.html?demo=${encodeURIComponent(key)}&mode=dash&lang=${lang}">${esc(c.demoDash)}</a>
      </div>
    </article>`;
  }).join('');
}

function renderPricing() {
  const c = COPY[lang];
  $('#planGrid').innerHTML = PLAN_ORDER.map(id => {
    const pl = PLANS[id];
    const featured = id === 'Pro';
    const price = pl.priceCents === 0 ? '$0' : `$${Math.round(pl.priceCents / 100)}`;
    const unit = pl.priceCents === 0 ? c.freeLbl : c.mo;
    const cta = id === 'Starter' ? c.ctaStarter : c.ctaPaid;
    const btnCls = featured ? 'btn primary' : 'btn ink';
    const priceHtml = pl.priceCents === 0 ? `${price} <small>${esc(unit)}</small>` : `${price}<small>${esc(unit)}</small>`;
    return `<article class="plan-card${featured ? ' featured' : ''}">
      <div>
        <div class="plan-hd">
          <h3>${esc(pl.name[lang])}</h3>
          ${featured ? `<span class="plan-tag">${esc(c.popular)}</span>` : ''}
        </div>
        <div class="plan-price">${priceHtml}</div>
        <p class="plan-tagline">${esc(pl.tagline[lang])}</p>
        <ul class="plan-ul">${(pl.highlights[lang] || pl.highlights.en).map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      </div>
      <a class="${btnCls}" href="./index.html?signup=1&lang=${lang}">${esc(cta)}</a>
    </article>`;
  }).join('');

  const lim = v => (v === null ? c.cmpUnlim : String(v));
  const mark = has => (has ? '<span class="cmp-yes" aria-label="Yes">✓</span>' : '<span class="cmp-no" aria-label="No">—</span>');
  const rows = [
    [c.cmpTeam, ...PLAN_ORDER.map(id => esc(lim(PLANS[id].maxStaff)))],
    [c.cmpMonth, ...PLAN_ORDER.map(id => esc(lim(PLANS[id].maxMonthlyBookings)))],
    ...GATED_FEATURES.map(f => [FEATURE_LABELS[f][lang], ...PLAN_ORDER.map(id => mark(PLANS[id].features.includes(f)))])
  ];
  $('#cmpSummary').textContent = c.cmpToggle;
  $('#cmpTable').innerHTML = `<thead><tr><th></th>${PLAN_ORDER.map(id => `<th>${esc(id)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>`;
}

function renderAll() {
  const c = COPY[lang];
  document.documentElement.lang = lang;
  document.title = c.title;
  const metaDesc = $('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', c.desc);

  $('#lang-en').setAttribute('aria-pressed', String(lang === 'en'));
  $('#lang-es').setAttribute('aria-pressed', String(lang === 'es'));

  // Nav
  $('#navFeat').textContent = c.navFeat;
  $('#navDemos').textContent = c.navDemos;
  $('#navPricing').textContent = c.navPricing;
  $('#navFaq').textContent = c.navFaq;
  $('#navLogin').textContent = c.navLogin;
  $('#navLogin').href = `./index.html?lang=${lang}`;
  $('#navStart').textContent = c.navStart;
  $('#navStart').href = `./index.html?signup=1&lang=${lang}`;

  // Hero
  $('#heroEye').textContent = c.heroEye;
  $('#heroH1').textContent = c.heroH1;
  $('#heroSub').textContent = c.heroSub;
  $('#heroTrial').textContent = c.ctaTrial;
  $('#heroTrial').href = `./index.html?signup=1&lang=${lang}`;
  $('#heroDemos').textContent = c.ctaDemos;
  $('#trustList').innerHTML = c.trust.map(item => `<li>${esc(item)}</li>`).join('');
  renderPreview();

  // Features
  $('#featEye').textContent = c.featEye;
  $('#featH2').textContent = c.featH2;
  $('#featSub').textContent = c.featSub;
  $('#pillarsGrid').innerHTML = c.pillars.map(p => `<article class="pillar"><span class="pillar-num">${esc(p.n)}</span><h3>${esc(p.h)}</h3><p>${esc(p.p)}</p></article>`).join('');

  // Demos
  $('#demosEye').textContent = c.demosEye;
  $('#demosH2').textContent = c.demosH2;
  $('#demosSub').textContent = c.demosSub;
  renderDemos();

  // Pricing
  $('#priceEye').textContent = c.priceEye;
  $('#priceH2').textContent = c.priceH2;
  $('#priceSub').textContent = c.priceSub;
  $('#trialNote').textContent = c.trialNote;
  renderPricing();

  // How it works
  $('#howEye').textContent = c.howEye;
  $('#howH2').textContent = c.howH2;
  $('#stepsGrid').innerHTML = c.steps.map(s => `<article class="step-card"><div class="step-n">${esc(s.n)}</div><h3>${esc(s.h)}</h3><p>${esc(s.p)}</p></article>`).join('');

  // FAQ
  $('#faqEye').textContent = c.faqEye;
  $('#faqH2').textContent = c.faqH2;
  $('#faqList').innerHTML = c.faqs.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');

  // Final CTA & Footer
  $('#finalH2').textContent = c.finalH2;
  $('#finalSub').textContent = c.finalSub;
  $('#finalTrial').textContent = c.ctaTrial;
  $('#finalTrial').href = `./index.html?signup=1&lang=${lang}`;
  $('#finalDemo').textContent = c.ctaDemos;
  $('#footCopy').textContent = c.footCopy;
  $('#footOpen').textContent = c.footOpen;
  $('#footOpen').href = `./index.html?lang=${lang}`;
  $('#footTerms').textContent = c.footTerms;
  $('#footTerms').href = `./terms.html?lang=${lang}`;
  $('#footPrivacy').textContent = c.footPrivacy;
  $('#footPrivacy').href = `./privacy.html?lang=${lang}`;
}

$('#lang-en').addEventListener('click', () => { lang = 'en'; persistLang(lang); renderAll(); });
$('#lang-es').addEventListener('click', () => { lang = 'es'; persistLang(lang); renderAll(); });
document.addEventListener('click', e => {
  const pv = e.target.closest('[data-pv]');
  if (pv) { pvKey = pv.dataset.pv; pvSlot = 1; renderPreview(); return; }
  const sl = e.target.closest('[data-slot]');
  if (sl) { pvSlot = Number(sl.dataset.slot); renderPreview(); }
});

renderAll();
