import { PRESETS, FEATS } from './presets.js';
import { esc, ymd, addDays, $$, copyHours, safeApiUrl } from './domain.js';
import {
  sanitizeSlug,
  diagnoseBusiness,
  diffState,
  applyQuickFix,
  computeTenantStats,
  computePlatformMetrics,
  filterTenants
} from './admin-domain.js';
import { computeAnalytics, analyticsHtml, analyticsCsv } from './analytics.js';
import {
  GATED_FEATURES,
  PLANS,
  PLAN_ORDER,
  BILLING_STATUSES,
  FEATURE_LABELS,
  normalizePlan,
  normalizeBillingStatus,
  effectiveEntitlements,
  computeBusinessMrrCents,
  computePlatformBilling,
  trialDaysLeft
} from './plans.js';

const OVERRIDE_FEATURES = GATED_FEATURES;

const DEFAULT_API = 'https://cita-api.onrender.com';
const SESSION_KEY = 'listobook-admin-session';
const DEMO_KEY = 'listobook-admin-demo-tenants';
const AUDIT_KEY = 'listobook-admin-audit';
const UI_KEY = 'listobook-admin-ui';

const $ = s => document.querySelector(s);
const todayDt = new Date();
todayDt.setHours(0, 0, 0, 0);
const TODAY = ymd(todayDt);

const COPY = {
  en: {
    consoleTag: 'Founder Console', openApp: 'Open App', signOut: 'Sign out',
    gateEye: 'Founder Access', gateTitle: 'ListoBook Admin Console',
    gateDesc: 'Monitor every signed-up business, inspect live booking pages, run automated health diagnostics, and troubleshoot issues in Support Mode.',
    email: 'Founder email or username', password: 'Password', apiServer: 'API Server',
    signInBtn: 'Sign in as Founder', signingIn: 'Signing in…',
    newPass: 'Choose your password (8+ characters)', confirmPass: 'Confirm password',
    setupCode: 'Setup code', setPassBtn: 'Set password & sign in', settingPass: 'Saving password…',
    backToLogin: '← Back',
    setupBanner: 'Choose a founder password for {email}. You need the setup code, and every other device will be signed out.',
    useCode: 'Set or reset password', setupCodeHelp: 'Find it in Render: your API service → Environment → ADMIN_SETUP_CODE.', errNeedCode: 'Enter the setup code.',
    orTry: 'or try locally right now',
    sandboxTitle: 'Demo Sandbox (5 multi-vertical businesses)',
    sandboxDesc: 'Test health diagnostics, 1-click quick fixes, tenant edits, JSON backups, and Founder Support Mode without waiting for backend admin endpoints.',
    launchDemo: 'Launch Demo Sandbox', apiHint: 'Backend setup guide: docs/admin-api.md',
    demoBanner: 'Sandbox Mode — changes stay in this browser session (including Support Mode edits).',
    resetDemo: 'Reset sandbox', refresh: '↻ Refresh',
    dirTitle: 'Signed-up businesses', auditTitle: 'Support & Troubleshooting Audit Log', clearLog: 'Clear session log',
    searchPh: 'Search business, slug, owner email, city…',
    fAll: 'All', fActive: 'Active', fAttn: 'Needs attention', fInactive: 'Paused / Suspended',
    allVerts: 'All verticals',
    kpiBiz: 'Total Businesses', kpiActive: 'Active Live', kpiMrr: 'Platform MRR', kpiAppts: 'Bookings (7d)', kpiGmv: 'Platform GMV (7d)', kpiAttn: 'Needs Attention',
    kpiBizSub: '{n} clients total', kpiActiveSub: '{p} paused · {s} suspended', kpiMrrSub: '{pay} paying · {tri} trial · {cmp} comped', kpiApptsSub: '{all} all-time bookings', kpiGmvSub: '{all} all-time', kpiAttnSub: '{c} critical alerts',
    viewPage: '↗ View Public Page', supportMode: 'Open in Support Mode',
    statAppts: 'Bookings (7d)', statGmv: 'GMV (7d)', statClients: 'Clients', statMenu: 'Services / Team',
    healthH: 'Health & Troubleshooting', healthScore: 'Score {s}/100',
    allHealthy: '✓ All automated health checks passed — booking page is healthy.',
    quickFix: 'Quick Fix',
    billH: 'Billing, Tier & Overrides', billStatusLbl: 'Billing status', billMrrLbl: 'MRR', billTrialLeft: '{d}d trial left', billTrialExp: 'Trial expired',
    btnExtendTrial: '+14d Trial', btnMarkActive: 'Mark Active (Paying)', btnMarkComped: 'Mark Comped (VIP)',
    ovrH: 'Per-tenant feature overrides', ovrHint: 'Click any chip to cycle: Tier default → Force ON → Force OFF.',
    bevH: 'Recent billing events', bevEmpty: 'No billing events or upgrade requests yet.',
    billUpdated: 'Billing updated',
    bs_trialing: 'Trial', bs_active: 'Active', bs_comped: 'Comped', bs_past_due: 'Past due', bs_canceled: 'Canceled', bs_free: 'Free',
    editH: 'Quick Modifications', bizName: 'Business name', slugLbl: 'Booking slug',
    statusLbl: 'Account status', planLbl: 'Plan', phoneLbl: 'Phone', addrLbl: 'Address',
    notesLbl: 'Internal founder notes', featLbl: 'Enabled features', saveChanges: 'Save changes',
    rawH: 'Advanced Troubleshooting · Raw State JSON', applyJson: 'Apply JSON Patch', notSaved: 'Not saved.', jsonKeys: "Not saved. These can't be changed here: {keys}", dlBackup: 'Download JSON Backup',
    emptyDir: 'No businesses match the current filters.', emptyInsp: 'Select a business from the directory to inspect its health, edit settings, or open Support Mode.',
    emptyAudit: 'No founder support actions recorded in this session yet.',
    st_active: 'Active', st_paused: 'Paused', st_suspended: 'Suspended',
    h_healthy: 'Healthy', h_warning: 'Warning', h_critical: 'Critical',
    errNeedCreds: 'Enter your founder email or username.',
    errPassShort: 'Password must be at least 8 characters.',
    errPassMatch: 'Passwords do not match.',
    errNeedServer: 'Enter a valid https:// API server URL.',
    errForbidden: 'Access denied (403). Your account does not have founder admin privileges.',
    errNotDeployed: 'Admin endpoints (/api/admin/businesses) are not deployed on this server yet. See docs/admin-api.md or launch the Demo Sandbox below.',
    errNet: 'Could not reach the API server. Check the URL or try the Demo Sandbox.',
    savedOk: 'Business updated', jsonBad: 'Invalid JSON: ', jsonApplied: 'State JSON updated',
    backupOk: 'JSON backup downloaded', demoReset: 'Demo sandbox reset', refreshed: 'Directory refreshed',
    tabBiz: 'Businesses', tabAn: 'Analytics', anRange: 'Period', anDays: '{n} days', anAll: 'All time', anVs: 'vs before', anCsv: 'Export CSV', anCsvOk: 'Report downloaded',
    anMrr: 'Monthly revenue (MRR)', anArr: '{v} a year (ARR)', anMix: 'Paying businesses', anMixS: '{t} trial · {c} comped · {f} free', anActive: 'Active rate', anActiveS: '{a} of {b} live businesses had bookings',
    anGmv: 'GMV', anGmvS: 'Visits and tips', anBook: 'Bookings', anBookS: 'Not counting cancelled', anOnline: 'Booked online', anOnlineS: '{n} online bookings', anNoshow: 'No-shows', anNoshowS: '{n} missed visits',
    anGmvT: 'GMV over time', anBookT: 'Bookings over time', anTable: 'Show as a table', anPeriod: 'Period', anPlans: 'Plans and MRR', anPlanS: '{v} MRR · {p}%', anVert: 'GMV by business type', anVertS: 'Businesses: {n} · Bookings: {b}',
    anTop: 'Top businesses', anSort: 'Sort by', anS_gmv: 'GMV', anS_bookings: 'Bookings', anS_online: 'Online %', anS_clients: 'Clients', anMore: 'Show all {n}', anLess: 'Show top 10',
    anWatch: 'Needs your attention', anWatchP: 'Trials about to end, upgrade requests, late payments, quiet businesses and serious alerts.', anWatchOk: '✓ Nobody needs help right now.',
    wl_pastDue: 'Payment late', wl_trialOver: 'Trial ended', wl_trialEnds: 'Trial ends in {n}d', wl_wants: 'Wants {d}', wl_quiet: 'No bookings in {n} days', wl_noshow: '{n}% no-shows', wl_health: '{d}'
  },
  es: {
    consoleTag: 'Consola Fundador', openApp: 'Abrir App', signOut: 'Salir',
    gateEye: 'Acceso Fundador', gateTitle: 'Consola Admin de ListoBook',
    gateDesc: 'Supervisa cada negocio registrado, inspecciona sus páginas en vivo, ejecuta diagnósticos automáticos y resuelve problemas en Modo Soporte.',
    email: 'Correo o usuario fundador', password: 'Contraseña', apiServer: 'Servidor API',
    signInBtn: 'Entrar como Fundador', signingIn: 'Entrando…',
    newPass: 'Elige tu contraseña (8+ caracteres)', confirmPass: 'Confirmar contraseña',
    setupCode: 'Código de configuración', setPassBtn: 'Guardar contraseña y entrar', settingPass: 'Guardando contraseña…',
    backToLogin: '← Volver',
    setupBanner: 'Elige una contraseña de fundador para {email}. Necesitas el código de configuración y se cerrará la sesión en los demás dispositivos.',
    useCode: 'Crear o restablecer contraseña', setupCodeHelp: 'Está en Render: tu servicio API → Environment → ADMIN_SETUP_CODE.', errNeedCode: 'Escribe el código de configuración.',
    orTry: 'o pruébalo localmente ahora mismo',
    sandboxTitle: 'Sandbox Demo (5 negocios multi-rubro)',
    sandboxDesc: 'Prueba diagnósticos, arreglos en 1 clic, ediciones de negocio, respaldos JSON y Modo Soporte sin esperar el backend admin.',
    launchDemo: 'Abrir Sandbox Demo', apiHint: 'Guía de backend: docs/admin-api.md',
    demoBanner: 'Modo Sandbox — los cambios se guardan en esta sesión del navegador (incluyendo ediciones en Modo Soporte).',
    resetDemo: 'Reiniciar sandbox', refresh: '↻ Actualizar',
    dirTitle: 'Negocios registrados', auditTitle: 'Registro de Soporte y Diagnóstico', clearLog: 'Limpiar registro',
    searchPh: 'Buscar negocio, slug, correo, ciudad…',
    fAll: 'Todos', fActive: 'Activos', fAttn: 'Requieren atención', fInactive: 'Pausados / Suspendidos',
    allVerts: 'Todos los rubros',
    kpiBiz: 'Negocios Totales', kpiActive: 'Activos', kpiMrr: 'MRR Plataforma', kpiAppts: 'Citas (7d)', kpiGmv: 'GMV Plataforma (7d)', kpiAttn: 'Atención',
    kpiBizSub: '{n} clientes totales', kpiActiveSub: '{p} pausados · {s} suspendidos', kpiMrrSub: '{pay} pagando · {tri} prueba · {cmp} cortesía', kpiApptsSub: '{all} citas históricas', kpiGmvSub: '{all} histórico', kpiAttnSub: '{c} alertas críticas',
    viewPage: '↗ Ver Página Pública', supportMode: 'Abrir en Modo Soporte',
    statAppts: 'Citas (7d)', statGmv: 'GMV (7d)', statClients: 'Clientes', statMenu: 'Servicios / Equipo',
    healthH: 'Salud y Diagnóstico', healthScore: 'Puntaje {s}/100',
    allHealthy: '✓ Todos los controles pasaron — la página de reservas está saludable.',
    quickFix: 'Arreglar',
    billH: 'Facturación, Plan y Excepciones', billStatusLbl: 'Estado de facturación', billMrrLbl: 'MRR', billTrialLeft: '{d}d de prueba', billTrialExp: 'Prueba vencida',
    btnExtendTrial: '+14d Prueba', btnMarkActive: 'Marcar Activo (Pago)', btnMarkComped: 'Marcar Cortesía (VIP)',
    ovrH: 'Excepciones de funciones por negocio', ovrHint: 'Haz clic en una chip para alternar: Plan base → Forzar ON → Forzar OFF.',
    bevH: 'Eventos de facturación recientes', bevEmpty: 'Sin eventos ni solicitudes de plan todavía.',
    billUpdated: 'Facturación actualizada',
    bs_trialing: 'Prueba', bs_active: 'Activo', bs_comped: 'Cortesía', bs_past_due: 'Vencido', bs_canceled: 'Cancelado', bs_free: 'Gratis',
    editH: 'Modificaciones Rápidas', bizName: 'Nombre del negocio', slugLbl: 'Slug de reservas',
    statusLbl: 'Estado de cuenta', planLbl: 'Plan', phoneLbl: 'Teléfono', addrLbl: 'Dirección',
    notesLbl: 'Notas internas del fundador', featLbl: 'Funciones activas', saveChanges: 'Guardar cambios',
    rawH: 'Solución Avanzada · Estado JSON', applyJson: 'Aplicar JSON', notSaved: 'No se guardó.', jsonKeys: 'No se guardó. Esto no se puede cambiar aquí: {keys}', dlBackup: 'Descargar Respaldo JSON',
    emptyDir: 'Ningún negocio coincide con los filtros.', emptyInsp: 'Selecciona un negocio para revisar su salud, editar ajustes o abrir Modo Soporte.',
    emptyAudit: 'Aún no hay acciones de soporte registradas en esta sesión.',
    st_active: 'Activo', st_paused: 'Pausado', st_suspended: 'Suspendido',
    h_healthy: 'Saludable', h_warning: 'Alerta', h_critical: 'Crítico',
    errNeedCreds: 'Ingresa tu correo o usuario fundador.',
    errPassShort: 'La contraseña debe tener al menos 8 caracteres.',
    errPassMatch: 'Las contraseñas no coinciden.',
    errNeedServer: 'Ingresa una URL válida de servidor API (https://...).',
    errForbidden: 'Acceso denegado (403). Tu cuenta no tiene permisos de fundador admin.',
    errNotDeployed: 'Los endpoints admin (/api/admin/businesses) aún no están desplegados en este servidor. Revisa docs/admin-api.md o usa el Sandbox Demo.',
    errNet: 'No se pudo conectar al servidor API. Revisa la URL o prueba el Sandbox Demo.',
    savedOk: 'Negocio actualizado', jsonBad: 'JSON inválido: ', jsonApplied: 'Estado JSON actualizado',
    backupOk: 'Respaldo JSON descargado', demoReset: 'Sandbox reiniciado', refreshed: 'Directorio actualizado',
    tabBiz: 'Negocios', tabAn: 'Análisis', anRange: 'Período', anDays: '{n} días', anAll: 'Todo', anVs: 'vs antes', anCsv: 'Exportar CSV', anCsvOk: 'Reporte descargado',
    anMrr: 'Ingreso mensual (MRR)', anArr: '{v} al año (ARR)', anMix: 'Negocios que pagan', anMixS: '{t} prueba · {c} cortesía · {f} gratis', anActive: 'Tasa de actividad', anActiveS: '{a} de {b} negocios activos tuvieron citas',
    anGmv: 'GMV', anGmvS: 'Citas y propinas', anBook: 'Citas', anBookS: 'Sin contar canceladas', anOnline: 'Reservado en línea', anOnlineS: '{n} citas en línea', anNoshow: 'Ausencias', anNoshowS: '{n} citas perdidas',
    anGmvT: 'GMV en el tiempo', anBookT: 'Citas en el tiempo', anTable: 'Ver como tabla', anPeriod: 'Período', anPlans: 'Planes y MRR', anPlanS: '{v} MRR · {p}%', anVert: 'GMV por tipo de negocio', anVertS: 'Negocios: {n} · Citas: {b}',
    anTop: 'Mejores negocios', anSort: 'Ordenar por', anS_gmv: 'GMV', anS_bookings: 'Citas', anS_online: '% en línea', anS_clients: 'Clientes', anMore: 'Ver los {n}', anLess: 'Ver los 10 primeros',
    anWatch: 'Necesitan tu atención', anWatchP: 'Pruebas por terminar, solicitudes de plan, pagos atrasados, negocios sin citas y alertas graves.', anWatchOk: '✓ Nadie necesita ayuda ahora.',
    wl_pastDue: 'Pago atrasado', wl_trialOver: 'Prueba terminada', wl_trialEnds: 'Prueba termina en {n}d', wl_wants: 'Quiere {d}', wl_quiet: 'Sin citas en {n} días', wl_noshow: '{n}% ausencias', wl_health: '{d}'
  }
};

let lang = 'en';
let theme = 'light';
let session = null; // { mode: 'live' | 'demo', token, email, apiUrl }
let tenants = [];
let auditLogs = [];
let selectedId = null;
let filterQuery = '';
let filterPill = 'all'; // all | active | attention | inactive
let filterVertical = 'all';
let toastTimer = null;
let tab = 'biz'; // biz | an
const an = { range: '30', sort: 'gmv', all: false };

const tr = k => COPY[lang]?.[k] ?? COPY.en[k] ?? k;
const trf = (k, vars) => tr(k).replace(/\{(\w+)\}/g, (_, m) => vars[m] ?? '');

function loadUI() {
  try {
    const u = JSON.parse(localStorage.getItem(UI_KEY) || '{}');
    if (u.lang === 'es' || u.lang === 'en') lang = u.lang;
    if (u.theme === 'dark' || u.theme === 'light') theme = u.theme;
  } catch {}
}
function saveUI() {
  try { localStorage.setItem(UI_KEY, JSON.stringify({ lang, theme })); } catch {}
}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const b = $('#aThemeBtn');
  if (b) b.textContent = theme === 'dark' ? '☀' : '☾';
}
function toast(msg) {
  const el = $('#aToast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
}

/* ---------- Demo Sandbox Data Builder ---------- */
function buildTenantFromPreset(cfg) {
  const P = PRESETS[cfg.type] || PRESETS.salon;
  const cats = P.cats.map((c, i) => ({ id: c.id, en: c.en, es: c.es, sort: i }));
  const staff = P.staff.map((s, i) => ({
    id: `stf_${cfg.slug}_${i}`,
    name: s.name,
    color: s.c,
    sort: i,
    categoryIds: [...s.does],
    hours: null,
    timeOff: []
  }));
  const services = P.svc.map((s, i) => ({
    id: s.id,
    categoryId: s.cat,
    en: s.en,
    es: s.es,
    priceCents: Math.round(s.price * 100),
    durationMin: s.dur,
    sort: i,
    bufferMin: 0,
    addon: !!s.addon
  }));
  const bundles = P.bun.map((b, i) => ({
    id: `bun_${cfg.slug}_${i}`,
    en: b.en,
    es: b.es,
    discountPct: b.off,
    serviceIds: [...b.items]
  }));
  const packages = P.pkgs.map((k, i) => ({
    id: `pkg_${cfg.slug}_${i}`,
    serviceId: k.svc,
    en: k.en,
    es: k.es,
    sessions: k.n,
    priceCents: Math.round(k.price * 100)
  }));
  const clients = cfg.clients.map((c, i) => ({
    id: `cli_${cfg.slug}_${i}`,
    name: c[0],
    phone: c[1],
    lang: c[2],
    notes: '',
    tags: i === 0 ? ['VIP'] : [],
    refCreditCents: 0
  }));

  const appts = [];
  let seq = 1;
  // older visits, so the Analytics tab has a trend to show; about cfg.weekly a week, growing slowly
  const older = [], menu = services.filter(s => !s.addon).length;
  for (let d = 8; cfg.weekly && d <= 110; d++) {
    const week = Math.floor(d / 7), n = Math.round(cfg.weekly * (1 - week * 0.04) / 7 + ((d * 5) % 7) / 7 - 0.5);
    for (let i = 0; i < n; i++) older.push({ dayOff: -d, start: 570 + i * 120, svcIdx: (d + i) % menu, stIdx: d + i, cliIdx: d * 3 + i, status: (d + i) % 19 === 0 ? 'noshow' : (d + i) % 11 === 0 ? 'cancelled' : 'done', src: (d + i) % 4 ? 'site' : 'walkin' });
  }
  for (const a of [...older, ...(cfg.appts || [])]) {
    const s = services[a.svcIdx % services.length];
    const st = staff[a.stIdx % staff.length];
    const cl = clients[a.cliIdx % clients.length];
    appts.push({
      id: `apt_${cfg.slug}_${seq++}`,
      kind: 'appt',
      blockReason: null,
      staffId: st.id,
      clientId: cl.id,
      date: ymd(addDays(todayDt, a.dayOff)),
      start: a.start,
      durationMin: s.durationMin,
      status: a.status,
      source: a.src || 'site',
      remind: 'whatsapp',
      serviceIds: [s.id],
      itemNames: { en: s.en, es: s.es },
      label: null,
      origPriceCents: s.priceCents,
      priceCents: s.priceCents,
      depositCents: Math.round(s.priceCents * 0.2),
      tipCents: a.status === 'done' ? Math.round(s.priceCents * 0.18) : 0,
      payMethod: a.status === 'done' ? 'card' : null,
      offPeakCents: 0,
      loyaltyCents: 0,
      promoUse: null,
      refById: null,
      refDiscCents: 0,
      refCreditUsedCents: 0,
      refCredited: false,
      note: '',
      packageUse: null,
      packageBought: null,
      giftUse: null
    });
  }

  const plan = normalizePlan(cfg.plan || 'Pro');
  const billingStatus = normalizeBillingStatus(cfg.billingStatus || 'active');
  const trialEndsAt = cfg.trialEndsAt || null;
  const planOverrides = cfg.planOverrides && typeof cfg.planOverrides === 'object' ? { ...cfg.planOverrides } : {};

  const state = {
    business: {
      type: cfg.type,
      name: cfg.name,
      slug: cfg.slug,
      area: cfg.area,
      address: cfg.address,
      phone: cfg.phone,
      color: P.color,
      themePreset: cfg.themePreset || 'editorial',
      cancelH: 24,
      intakeOn: true,
      plan,
      billingStatus,
      trialEndsAt,
      planOverrides,
      brandCopy: { tagline: '', heroSub: '', cta: '', banner: cfg.banner || '', logo: '', ig: cfg.ig || '', tt: '', fb: '' },
      faqs: [],
      commMap: {},
      promos: [{ id: `prm_${cfg.slug}_1`, code: 'WELCOME10', promoType: 'pct', val: 10, minSpend: 0, active: true, uses: 3 }],
      reviews: [],
      features: Object.fromEntries(FEATS.map(f => [f, P.feat.includes(f)])),
      hours: cfg.hours !== undefined ? cfg.hours : copyHours(P.hours),
      discounts: { offPeakPct: 0, referral: false },
      loyalty: { visits: 10, pct: 50 }
    },
    categories: cats,
    staff,
    services,
    bundles,
    packages,
    clients,
    clientPackages: [],
    giftCards: [],
    photos: [],
    waitlist: [],
    appointments: appts
  };

  if (cfg.mutate) cfg.mutate(state);

  return {
    id: cfg.id,
    slug: cfg.slug,
    status: cfg.status,
    plan,
    billingStatus,
    trialEndsAt,
    planOverrides,
    billingEvents: Array.isArray(cfg.billingEvents) ? cfg.billingEvents : [],
    ownerEmail: cfg.ownerEmail,
    createdAt: cfg.createdAt,
    lastSyncAt: cfg.lastSyncAt,
    notes: cfg.notes || '',
    state
  };
}

function buildDemoTenants() {
  const trialPlus10 = new Date(todayDt.getTime() + 10 * 86400000).toISOString();
  return [
    buildTenantFromPreset({
      id: 'biz_bella',
      type: 'salon',
      name: 'Bella Studio',
      slug: 'bellastudio',
      weekly: 16,
      status: 'active',
      plan: 'Studio',
      billingStatus: 'active',
      ownerEmail: 'ana@bellastudio.co',
      area: 'South Tampa',
      address: '214 S Howard Ave, Tampa, FL',
      phone: '(813) 555-0190',
      ig: '@bellastudio.tampa',
      banner: 'New clients: use WELCOME10 for 10% off your first booking',
      createdAt: '2026-10-14T15:00:00Z',
      lastSyncAt: `${TODAY}T14:20:00Z`,
      notes: 'Flagship beta salon on Studio ($59/mo). Running smoothly on custom domain.',
      billingEvents: [
        { id: 'bev_bella_1', eventType: 'plan_updated', plan: 'Studio', amountCents: 5900, note: 'Upgraded to Studio (Active)', createdAt: '2026-11-01T15:00:00Z' }
      ],
      clients: [
        ['Sofia Ramirez', '(813) 555-0142', 'es'],
        ['Jessica Tran', '(813) 555-0188', 'en'],
        ['Camila Ortiz', '(727) 555-0115', 'es'],
        ['Lauren Brooks', '(813) 555-0164', 'en']
      ],
      appts: [
        { dayOff: -4, start: 600, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'done', src: 'site' },
        { dayOff: -3, start: 660, svcIdx: 2, stIdx: 1, cliIdx: 1, status: 'done', src: 'site' },
        { dayOff: -2, start: 720, svcIdx: 1, stIdx: 0, cliIdx: 2, status: 'done', src: 'site' },
        { dayOff: -1, start: 780, svcIdx: 3, stIdx: 1, cliIdx: 3, status: 'done', src: 'walkin' },
        { dayOff: 0, start: 630, svcIdx: 0, stIdx: 0, cliIdx: 1, status: 'confirmed', src: 'site' },
        { dayOff: 1, start: 690, svcIdx: 4, stIdx: 2, cliIdx: 0, status: 'confirmed', src: 'site' }
      ]
    }),
    buildTenantFromPreset({
      id: 'biz_sharp',
      type: 'barber',
      name: 'Sharp Line Barbers',
      slug: 'sharpline',
      weekly: 12,
      status: 'active',
      plan: 'Pro',
      billingStatus: 'active',
      ownerEmail: 'mateo@sharplinebarbers.com',
      area: 'Ybor City',
      address: '1608 E 7th Ave, Tampa, FL',
      phone: '(813) 555-0133',
      ig: '@sharplineybor',
      createdAt: '2026-11-02T12:10:00Z',
      lastSyncAt: `${TODAY}T09:15:00Z`,
      notes: 'Merchant reported clients cannot book Beard services — check category assignment.',
      billingEvents: [
        { id: 'bev_sharp_1', eventType: 'upgrade_requested', plan: 'Studio', amountCents: 5900, note: 'Requested Studio for recurring cuts & POS payroll', createdAt: `${TODAY}T08:45:00Z` }
      ],
      clients: [
        ['Marcus Vega', '(813) 555-0177', 'en'],
        ['Diego Morales', '(813) 555-0120', 'es'],
        ['Devon Cole', '(727) 555-0191', 'en']
      ],
      appts: [
        { dayOff: -3, start: 600, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'done', src: 'site' },
        { dayOff: -2, start: 690, svcIdx: 1, stIdx: 1, cliIdx: 1, status: 'done', src: 'walkin' },
        { dayOff: 0, start: 750, svcIdx: 0, stIdx: 0, cliIdx: 2, status: 'confirmed', src: 'site' }
      ],
      mutate: state => {
        // Intentional troubleshooting issues: unassigned second category + broken bundle ref
        const orphanCat = state.categories[1]?.id;
        if (orphanCat) {
          state.staff.forEach(s => { s.categoryIds = s.categoryIds.filter(id => id !== orphanCat); });
        }
        if (state.bundles[0]) state.bundles[0].serviceIds.push('svc_deleted_legacy');
      }
    }),
    buildTenantFromPreset({
      id: 'biz_calma',
      type: 'spa',
      name: 'Calma Day Spa',
      slug: 'calmaspa',
      status: 'active',
      plan: 'Studio',
      billingStatus: 'trialing',
      trialEndsAt: trialPlus10,
      ownerEmail: 'elena@calmaspa.co',
      area: 'Coral Gables',
      address: '',
      phone: '',
      createdAt: '2026-12-18T18:40:00Z',
      lastSyncAt: `${TODAY}T11:05:00Z`,
      notes: 'New signup on 14-day Studio trial — accidentally cleared all opening hours during onboarding.',
      billingEvents: [
        { id: 'bev_calma_1', eventType: 'trial_started', plan: 'Studio', amountCents: 0, note: '14-day Studio trial started on signup', createdAt: '2026-12-18T18:40:00Z' }
      ],
      clients: [
        ['Valeria Cruz', '(305) 555-0149', 'es'],
        ['Hannah Kim', '(305) 555-0155', 'en']
      ],
      appts: [
        { dayOff: -1, start: 660, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'done', src: 'site' }
      ],
      hours: { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null }
    }),
    buildTenantFromPreset({
      id: 'biz_puentes',
      type: 'immigration',
      name: 'Puentes Legal & Tax',
      slug: 'puenteslegal',
      status: 'paused',
      plan: 'Pro',
      billingStatus: 'past_due',
      ownerEmail: 'carlos@puenteslegal.com',
      area: 'Brickell',
      address: '801 Brickell Ave #900, Miami, FL',
      phone: '(305) 555-0199',
      createdAt: '2026-09-22T10:00:00Z',
      lastSyncAt: `${ymd(addDays(todayDt, -22))}T16:00:00Z`,
      notes: 'Paused for holiday travel. High no-show rate — suggest turning on 20% deposit.',
      billingEvents: [
        { id: 'bev_puentes_1', eventType: 'payment_past_due', plan: 'Pro', amountCents: 2900, note: 'Monthly invoice past due', createdAt: `${ymd(addDays(todayDt, -5))}T10:00:00Z` }
      ],
      clients: [
        ['Jorge Medina', '(305) 555-0111', 'es'],
        ['Paula Rojas', '(305) 555-0122', 'es'],
        ['Kevin Patel', '(305) 555-0131', 'en']
      ],
      appts: [
        { dayOff: -5, start: 600, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'noshow', src: 'site' },
        { dayOff: -4, start: 660, svcIdx: 0, stIdx: 0, cliIdx: 1, status: 'noshow', src: 'site' },
        { dayOff: -3, start: 720, svcIdx: 1, stIdx: 0, cliIdx: 2, status: 'done', src: 'site' },
        { dayOff: -2, start: 780, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'done', src: 'walkin' }
      ]
    }),
    buildTenantFromPreset({
      id: 'biz_paws',
      type: 'pet',
      name: 'Happy Paws Grooming',
      slug: 'happypaws',
      status: 'suspended',
      plan: 'Starter',
      billingStatus: 'active',
      ownerEmail: 'sam@happypaws.pet',
      area: 'St. Petersburg',
      address: '412 Central Ave, St. Petersburg, FL',
      phone: '(727) 555-0166',
      createdAt: '2026-11-28T08:30:00Z',
      lastSyncAt: `${ymd(addDays(todayDt, -6))}T12:00:00Z`,
      notes: 'Suspended pending review; also has a broken prepaid package reference.',
      clients: [
        ['Rachel Green', '(727) 555-0174', 'en'],
        ['Luis Navarro', '(727) 555-0183', 'es']
      ],
      appts: [
        { dayOff: -6, start: 600, svcIdx: 0, stIdx: 0, cliIdx: 0, status: 'done', src: 'site' }
      ],
      mutate: state => {
        if (state.packages[0]) state.packages[0].serviceId = 'svc_removed_old';
      }
    })
  ];
}

function loadDemoTenants() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(DEMO_KEY) || 'null');
    if (Array.isArray(raw) && raw.length && raw.every(x => x && x.billingStatus !== undefined)) return raw;
  } catch {}
  const fresh = buildDemoTenants();
  saveDemoTenants(fresh);
  return fresh;
}
function saveDemoTenants(list) {
  try { sessionStorage.setItem(DEMO_KEY, JSON.stringify(list)); } catch {}
}

function loadAudit() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(AUDIT_KEY) || '[]');
    if (Array.isArray(raw)) auditLogs = raw;
  } catch { auditLogs = []; }
}
function recordAudit(businessName, action, detail) {
  const entry = {
    id: 'aud_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    adminEmail: session?.email || 'founder@listobook.com',
    businessName,
    action,
    detail,
    createdAt: new Date().toISOString()
  };
  auditLogs.unshift(entry);
  if (auditLogs.length > 60) auditLogs.length = 60;
  try { sessionStorage.setItem(AUDIT_KEY, JSON.stringify(auditLogs)); } catch {}
  renderAudit();
}

/* ---------- Live API Helpers ---------- */
async function adminApi(method, path, body) {
  const base = (session?.apiUrl || DEFAULT_API).replace(/\/+$/, '');
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (session?.token) headers.authorization = 'Bearer ' + session.token;
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-cache'
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { status: res.status, body: json };
}

async function fetchLiveDirectory() {
  const r = await adminApi('GET', '/admin/businesses');
  if (r.status === 200 && Array.isArray(r.body?.businesses)) {
    tenants = r.body.businesses;
    const al = await adminApi('GET', '/admin/audit-logs').catch(() => null);
    if (al?.status === 200 && Array.isArray(al.body?.logs)) {
      auditLogs = al.body.logs;
    }
    return { ok: true };
  }
  return { ok: false, status: r.status, message: r.body?.message || '' };
}

/* ---------- Rendering ---------- */
function applyI18nStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-ai]').forEach(el => {
    const k = el.dataset.ai;
    if (k === 'apiHint') {
      el.innerHTML = lang === 'es'
        ? 'Guía de backend: <code>docs/admin-api.md</code>'
        : 'Backend setup guide: <code>docs/admin-api.md</code>';
    } else {
      el.textContent = tr(k);
    }
  });
  $('#al-en')?.setAttribute('aria-pressed', String(lang === 'en'));
  $('#al-es')?.setAttribute('aria-pressed', String(lang === 'es'));
  const qi = $('#qInput');
  if (qi) qi.placeholder = tr('searchPh');
}

function renderAll() {
  applyI18nStatic();
  const loggedIn = !!session;
  $('#gate').hidden = loggedIn;
  $('#console').hidden = !loggedIn;
  $('#aSignOut').hidden = !loggedIn;

  const mp = $('#modePill');
  if (mp) {
    mp.hidden = !loggedIn;
    if (loggedIn) {
      mp.className = 'mpill' + (session.mode === 'demo' ? ' demo' : '');
      mp.textContent = session.mode === 'demo'
        ? (lang === 'es' ? 'Sandbox Demo' : 'Demo Sandbox')
        : session.email;
    }
  }
  $('#demoNotice').hidden = !loggedIn || session.mode !== 'demo';
  if (!loggedIn) return;

  $('#tabs').innerHTML = [['biz', 'tabBiz'], ['an', 'tabAn']].map(([id, k]) => `<button type="button" role="tab" id="tab-${id}" data-aact="tab" data-v="${id}" aria-selected="${tab === id}" aria-controls="${id === 'an' ? 'analytics' : 'bizView'}">${esc(tr(k))}</button>`).join('');
  $('#bizView').hidden = tab !== 'biz';
  $('#analytics').hidden = tab !== 'an';
  if (tab === 'an') { renderAnalytics(); return; }

  renderKpis();
  renderFilters();
  renderDirectory();
  renderInspector();
  renderAudit();
}

const analyticsNow = () => computeAnalytics(tenants, TODAY, an.range);
function renderAnalytics(focus) {
  const open = $('#analytics details')?.open;
  $('#analytics').innerHTML = analyticsHtml(analyticsNow(), { tr, trf, esc, $$, lang }, an);
  if (open) $('#analytics details').open = true;
  if (focus) $(focus)?.focus();
}
function showTip(col) {
  const tip = $('#anTip');
  if (!tip) return;
  tip.hidden = !col;
  if (!col) return;
  tip.firstElementChild.textContent = col.dataset.val;
  tip.lastElementChild.textContent = col.dataset.tip;
  const r = col.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px';
  tip.style.top = Math.max(8, r.top - tip.offsetHeight - 6) + 'px';
}
['pointerover', 'focusin'].forEach(ev => document.addEventListener(ev, e => showTip(e.target.closest?.('.col') || null)));
addEventListener('scroll', () => showTip(null), { passive: true });
function saveFile(text, type, name) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function billingBadgeInfo(t) {
  const plan = normalizePlan(t.plan);
  const bs = normalizeBillingStatus(t.billingStatus);
  const cls = plan === 'Starter' ? 'b-type' : (bs === 'active' ? 'b-plan' : `b-${bs}`);
  const sub = plan === 'Starter' ? tr('bs_free') : tr('bs_' + bs);
  return { plan, bs, cls, label: `${plan} · ${sub}` };
}

function renderKpis() {
  const m = computePlatformMetrics(tenants, TODAY);
  const b = computePlatformBilling(tenants);
  const attnCls = m.criticalCount > 0 ? ' crit' : m.needsAttentionCount > 0 ? ' attn' : '';
  $('#kpiStrip').innerHTML = `
    <div class="kpi">
      <div class="kpi-l">${esc(tr('kpiBiz'))}</div>
      <div class="kpi-v num">${m.totalBusinesses}</div>
      <div class="kpi-s">${esc(trf('kpiBizSub', { n: m.totalClients }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${esc(tr('kpiActive'))}</div>
      <div class="kpi-v num">${m.activeCount}</div>
      <div class="kpi-s">${esc(trf('kpiActiveSub', { p: m.pausedCount, s: m.suspendedCount }))}</div>
    </div>
    <div class="kpi mrr">
      <div class="kpi-l">${esc(tr('kpiMrr'))}</div>
      <div class="kpi-v num">${esc($$(b.mrrCents / 100))}</div>
      <div class="kpi-s">${esc(trf('kpiMrrSub', { pay: b.payingCount, tri: b.trialingCount, cmp: b.compedCount }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${esc(tr('kpiAppts'))}</div>
      <div class="kpi-v num">${m.totalAppts7d}</div>
      <div class="kpi-s">${esc(trf('kpiApptsSub', { all: m.totalApptsAll }))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-l">${esc(tr('kpiGmv'))}</div>
      <div class="kpi-v num">${esc($$(m.gmv7dCents / 100))}</div>
      <div class="kpi-s">${esc(trf('kpiGmvSub', { all: $$(m.gmvAllCents / 100) }))}</div>
    </div>
    <div class="kpi${attnCls}">
      <div class="kpi-l">${esc(tr('kpiAttn'))}</div>
      <div class="kpi-v num">${m.needsAttentionCount}</div>
      <div class="kpi-s">${esc(trf('kpiAttnSub', { c: m.criticalCount }))}</div>
    </div>
  `;
}

function renderFilters() {
  const pills = [
    ['all', tr('fAll')],
    ['active', tr('fActive')],
    ['attention', tr('fAttn')],
    ['inactive', tr('fInactive')]
  ];
  $('#filterPills').innerHTML = pills
    .map(([id, label]) => `<button class="pill" data-aact="pill" data-v="${id}" aria-pressed="${filterPill === id}">${esc(label)}</button>`)
    .join('');

  const verts = [...new Set(tenants.map(t => t?.state?.business?.type || 'other'))].sort();
  const vf = $('#vertFilter');
  if (vf) {
    vf.innerHTML = `<option value="all">${esc(tr('allVerts'))}</option>` +
      verts.map(v => `<option value="${esc(v)}"${filterVertical === v ? ' selected' : ''}>${esc(v.charAt(0).toUpperCase() + v.slice(1))}</option>`).join('');
  }
}

function currentFilteredTenants() {
  const f = { query: filterQuery, vertical: filterVertical };
  if (filterPill === 'active') f.status = 'active';
  else if (filterPill === 'inactive') f.status = 'inactive';
  else if (filterPill === 'attention') f.health = 'attention';
  return filterTenants(tenants, f, TODAY);
}

function renderDirectory() {
  const list = currentFilteredTenants();
  $('#dirCount').textContent = String(list.length);

  if (list.length && (!selectedId || !list.some(t => t.id === selectedId))) {
    selectedId = list[0].id;
  }

  if (!list.length) {
    $('#tenantList').innerHTML = `<div class="insp-empty">${esc(tr('emptyDir'))}</div>`;
    return;
  }

  $('#tenantList').innerHTML = list.map(t => {
    const biz = t.state?.business || {};
    const diag = diagnoseBusiness(t, TODAY);
    const stats = computeTenantStats(t, TODAY);
    const st = t.status || 'active';
    const sel = t.id === selectedId ? ' sel' : '';
    const color = /^#[0-9a-f]{3,8}$/i.test(biz.color || '') ? biz.color : '#9b6b4a';
    const bb = billingBadgeInfo(t);
    return `
      <button type="button" class="tcard${sel}" data-aact="select" data-v="${esc(t.id)}">
        <div class="tcard-top">
          <div class="tname-row">
            <span class="tswatch" style="background:${color}"></span>
            <div style="min-width:0">
              <div class="tname">${esc(biz.name || t.slug)}</div>
              <div class="tslug">listobook.com/${esc(t.slug)}</div>
            </div>
          </div>
          <div class="tbadges">
            <span class="badge ${esc(bb.cls)}">${esc(bb.label)}</span>
            <span class="badge b-type">${esc(biz.type || 'other')}</span>
            <span class="badge b-${esc(st)}">${esc(tr('st_' + st))}</span>
            <span class="badge b-${esc(diag.status)}">${esc(tr('h_' + diag.status))} · ${diag.score}</span>
          </div>
        </div>
        <div class="tmeta">
          <span>${esc(t.ownerEmail || '—')}</span>
          <span>${esc(biz.area || '—')}</span>
          <span class="num"><strong>${stats.appts7d}</strong> ${esc(tr('statAppts').toLowerCase())}</span>
          <span class="num"><strong>${esc($$(stats.rev7dCents / 100))}</strong></span>
          ${diag.issues.length ? `<span style="color:var(--${diag.status === 'critical' ? 'crit' : 'warn'});font-weight:600">⚠ ${diag.issues.length}</span>` : ''}
        </div>
      </button>
    `;
  }).join('');
}

function renderInspector() {
  const el = $('#inspector');
  const t = tenants.find(x => x.id === selectedId);
  if (!t) {
    el.innerHTML = `<div class="insp-empty">${esc(tr('emptyInsp'))}</div>`;
    return;
  }

  const biz = t.state?.business || {};
  const diag = diagnoseBusiness(t, TODAY);
  const stats = computeTenantStats(t, TODAY);
  const st = t.status || 'active';
  const feats = biz.features || {};
  const plan = normalizePlan(t.plan);
  const bs = normalizeBillingStatus(t.billingStatus);
  const overrides = (t.planOverrides && typeof t.planOverrides === 'object') ? t.planOverrides : {};
  const ent = effectiveEntitlements({ plan, billingStatus: bs, trialEndsAt: t.trialEndsAt, planOverrides: overrides });
  const mrrCents = computeBusinessMrrCents({ plan, billingStatus: bs });
  const tDays = trialDaysLeft({ billingStatus: bs, trialEndsAt: t.trialEndsAt });
  const bb = billingBadgeInfo(t);

  const publicUrl = session.mode === 'demo'
    ? `./index.html?support_preview=${encodeURIComponent(t.id)}`
    : `./index.html?b=${encodeURIComponent(t.slug)}${session.apiUrl && session.apiUrl !== DEFAULT_API ? '&api=' + encodeURIComponent(session.apiUrl) : ''}`;
  const supportUrl = session.mode === 'demo'
    ? `./index.html?support_demo=${encodeURIComponent(t.id)}`
    : `./index.html?support_bid=${encodeURIComponent(t.id)}`;

  const issuesHtml = diag.issues.length
    ? `<div class="iss-list">${diag.issues.map(iss => `
        <div class="iss ${esc(iss.severity)}">
          <div>
            <div class="iss-t">${esc(iss.title)}</div>
            <div class="iss-d">${esc(iss.detail)}</div>
          </div>
          ${iss.fixCode ? `<button type="button" class="abtn-xs" data-aact="quickFix" data-v="${esc(iss.fixCode)}">✦ ${esc(tr('quickFix'))}</button>` : ''}
        </div>
      `).join('')}</div>`
    : `<div class="ok-box">${esc(tr('allHealthy'))}</div>`;

  const ovrChipsHtml = OVERRIDE_FEATURES.map(f => {
    const val = overrides[f];
    const lbl = FEATURE_LABELS[f]?.[lang] || FEATURE_LABELS[f]?.en || f;
    const cls = val === true ? ' ovr-on' : val === false ? ' ovr-off' : '';
    const icon = val === true ? '✓ ' : val === false ? '✕ ' : (ent.features[f] ? '• ' : '🔒 ');
    return `<button type="button" class="otog${cls}" data-aact="toggleOvr" data-v="${esc(f)}" title="${esc(tr('ovrHint'))}">${icon}${esc(lbl)}</button>`;
  }).join('');

  const bevList = Array.isArray(t.billingEvents) ? t.billingEvents : [];
  const bevHtml = bevList.length
    ? `<div class="bev-list">${bevList.slice(0, 6).map(ev => `
        <div class="bev-row">
          <div>
            <span class="badge b-type">${esc(ev.eventType || 'event')}</span>
            ${ev.toPlan || ev.plan ? `<strong>${esc(ev.toPlan || ev.plan)}</strong>` : ''}
            ${ev.note ? ` · ${esc(ev.note)}` : ''}
          </div>
          <time>${esc(String(ev.createdAt || '').replace('T', ' ').slice(0, 16))}</time>
        </div>
      `).join('')}</div>`
    : `<p class="asmall gmute" style="margin:4px 0 0">${esc(tr('bevEmpty'))}</p>`;

  const trialMeta = bs === 'trialing' && tDays !== null
    ? ` · <strong>${esc(tDays > 0 ? trf('billTrialLeft', { d: tDays }) : tr('billTrialExp'))}</strong>`
    : '';

  el.innerHTML = `
    <div class="insp-hd">
      <div>
        <span class="eyebrow">${esc(biz.type || 'business')} · ${esc(bb.label)}</span>
        <h2>${esc(biz.name || t.slug)}</h2>
        <p class="asmall gmute">${esc(t.ownerEmail || '—')} · <code>listobook.com/${esc(t.slug)}</code></p>
      </div>
      <div class="tbadges">
        <span class="badge b-${esc(st)}">${esc(tr('st_' + st))}</span>
        <span class="badge b-${esc(diag.status)}">${esc(trf('healthScore', { s: diag.score }))}</span>
      </div>
    </div>

    <div class="insp-acts">
      <a class="abtn outline sm" href="${esc(publicUrl)}">${esc(tr('viewPage'))}</a>
      <a class="abtn gold sm" href="${esc(supportUrl)}">🛠 ${esc(tr('supportMode'))}</a>
    </div>

    <div class="insp-stats">
      <div class="istat"><span>${esc(tr('statAppts'))}</span><strong class="num">${stats.appts7d}</strong></div>
      <div class="istat"><span>${esc(tr('statGmv'))}</span><strong class="num">${esc($$(stats.rev7dCents / 100))}</strong></div>
      <div class="istat"><span>${esc(tr('statClients'))}</span><strong class="num">${stats.clientsCount}</strong></div>
      <div class="istat"><span>${esc(tr('statMenu'))}</span><strong class="num">${stats.servicesCount} / ${stats.staffCount}</strong></div>
    </div>

    <div class="sec-box">
      <h3>${esc(tr('healthH'))}</h3>
      ${issuesHtml}
    </div>

    <div class="sec-box">
      <h3>${esc(tr('billH'))}</h3>
      <div class="bill-summary">
        <div>
          <span class="badge ${esc(bb.cls)}">${esc(bb.label)}</span>${trialMeta}
        </div>
        <div class="num">${esc(tr('billMrrLbl'))}: <strong>${esc($$(mrrCents / 100))}/mo</strong></div>
      </div>
      <div class="bill-acts">
        <button type="button" class="abtn-xs" data-aact="quickBill" data-v="trial14">${esc(tr('btnExtendTrial'))}</button>
        <button type="button" class="abtn-xs" data-aact="quickBill" data-v="active">${esc(tr('btnMarkActive'))}</button>
        <button type="button" class="abtn-xs" data-aact="quickBill" data-v="comped">${esc(tr('btnMarkComped'))}</button>
      </div>
      <div class="asmall" style="font-weight:600">${esc(tr('ovrH'))}</div>
      <p class="asmall gmute" style="margin:2px 0 4px">${esc(tr('ovrHint'))}</p>
      <div class="ovr-grid">${ovrChipsHtml}</div>
      <div class="asmall" style="font-weight:600;margin-top:8px">${esc(tr('bevH'))}</div>
      ${bevHtml}
    </div>

    <div class="sec-box">
      <h3>${esc(tr('editH'))}</h3>
      <form id="tenantEditForm">
        <div class="fgrid">
          <label class="afield">
            <span>${esc(tr('bizName'))}</span>
            <input id="ed-name" value="${esc(biz.name || '')}" required>
          </label>
          <label class="afield">
            <span>${esc(tr('slugLbl'))}</span>
            <input id="ed-slug" value="${esc(t.slug || '')}" required>
          </label>
          <label class="afield">
            <span>${esc(tr('statusLbl'))}</span>
            <select id="ed-status">
              <option value="active"${st === 'active' ? ' selected' : ''}>${esc(tr('st_active'))}</option>
              <option value="paused"${st === 'paused' ? ' selected' : ''}>${esc(tr('st_paused'))}</option>
              <option value="suspended"${st === 'suspended' ? ' selected' : ''}>${esc(tr('st_suspended'))}</option>
            </select>
          </label>
          <label class="afield">
            <span>${esc(tr('planLbl'))}</span>
            <select id="ed-plan">
              ${PLAN_ORDER.map(pId => {
                const pl = PLANS[pId];
                const pr = pl.priceCents === 0 ? '$0' : `${$$(pl.priceCents / 100)}/mo`;
                return `<option value="${esc(pId)}"${plan === pId ? ' selected' : ''}>${esc(pId)} (${esc(pr)})</option>`;
              }).join('')}
            </select>
          </label>
          <label class="afield">
            <span>${esc(tr('billStatusLbl'))}</span>
            <select id="ed-bstatus">
              ${BILLING_STATUSES.map(bSt => `<option value="${esc(bSt)}"${bs === bSt ? ' selected' : ''}>${esc(tr('bs_' + bSt))}</option>`).join('')}
            </select>
          </label>
          <label class="afield">
            <span>${esc(tr('phoneLbl'))}</span>
            <input id="ed-phone" value="${esc(biz.phone || '')}" placeholder="(813) 555-0190">
          </label>
          <label class="afield full">
            <span>${esc(tr('addrLbl'))}</span>
            <input id="ed-addr" value="${esc(biz.address || '')}" placeholder="123 Main St">
          </label>
          <label class="afield full">
            <span>${esc(tr('notesLbl'))}</span>
            <textarea id="ed-notes" rows="2">${esc(t.notes || '')}</textarea>
          </label>
        </div>

        <div class="asmall" style="font-weight:600;margin-top:4px">${esc(tr('featLbl'))}</div>
        <div class="feat-grid">
          ${FEATS.map(f => `
            <label class="ftog">
              <input type="checkbox" data-edfeat="${esc(f)}"${feats[f] ? ' checked' : ''}>
              <span>${esc(f)}</span>
            </label>
          `).join('')}
        </div>

        <button type="submit" class="abtn accent sm">${esc(tr('saveChanges'))}</button>
      </form>
    </div>

    <div class="sec-box json-box">
      <details>
        <summary style="cursor:pointer;font-weight:700;font-size:13px">${esc(tr('rawH'))}</summary>
        <div style="margin-top:10px">
          <textarea id="rawJson" spellcheck="false">${esc(JSON.stringify(t.state, null, 2))}</textarea>
          <div class="json-acts">
            <button type="button" class="abtn sm" data-aact="applyJson">${esc(tr('applyJson'))}</button>
            <button type="button" class="abtn outline sm" data-aact="downloadJson">⬇ ${esc(tr('dlBackup'))}</button>
          </div>
        </div>
      </details>
    </div>
  `;
}

function renderAudit() {
  const el = $('#auditList');
  if (!el) return;
  if (!auditLogs.length) {
    el.innerHTML = `<p class="asmall gmute">${esc(tr('emptyAudit'))}</p>`;
    return;
  }
  el.innerHTML = auditLogs.slice(0, 20).map(a => `
    <div class="arow">
      <div>
        <strong>${esc(a.businessName || a.businessId || 'Platform')}</strong>
        <span class="badge b-type" style="margin:0 6px">${esc(a.action)}</span>
        <span>${esc(a.detail)}</span>
      </div>
      <time>${esc(String(a.createdAt || '').replace('T', ' ').slice(0, 19))}</time>
    </div>
  `).join('');
}

/* ---------- Mutations ---------- */
function syncBillingToState(t) {
  if (t.state?.business) {
    t.state.business.plan = normalizePlan(t.plan);
    t.state.business.billingStatus = normalizeBillingStatus(t.billingStatus);
    t.state.business.trialEndsAt = t.trialEndsAt || null;
    t.state.business.planOverrides = t.planOverrides && typeof t.planOverrides === 'object' ? { ...t.planOverrides } : {};
  }
}

async function persistTenantChange(updated, action, detail) {
  const idx = tenants.findIndex(x => x.id === updated.id);
  const orig = tenants[idx];
  if (!orig) return false;

  if (session.mode === 'demo') {
    syncBillingToState(updated);
    updated.lastSyncAt = new Date().toISOString();
    tenants[idx] = updated;
    saveDemoTenants(tenants);
    recordAudit(updated.state?.business?.name || updated.slug, action, detail);
    renderAll();
    return true;
  }

  // Live: send only what changed, and show it here only once the server has accepted it.
  const { batch, count, blocked } = diffState(orig.state, updated.state);
  if (blocked.length) { toast(trf('jsonKeys', { keys: blocked.join(', ') })); return false; }
  const url = `/admin/businesses/${encodeURIComponent(updated.id)}`;
  const nb = updated.state?.business || {};
  if (nb.slug && nb.slug !== orig.state?.business?.slug) updated.slug = nb.slug;
  const metaKeys = ['slug', 'status', 'plan', 'billingStatus', 'trialEndsAt', 'planOverrides', 'notes'];
  const meta = Object.fromEntries(
    metaKeys
      .filter(k => JSON.stringify(updated[k] ?? null) !== JSON.stringify(orig[k] ?? null))
      .map(k => [k, updated[k] ?? null])
  );
  const calls = [];
  if (action === 'edit_tenant' || action === 'billing_update' || action === 'plan_override') {
    if (count || Object.keys(meta).length) calls.push(['PATCH', url, { ...meta, ...batch.business }]);
  } else {
    if (count) calls.push(['POST', `${url}/sync`, { ...batch, quickFix: true }]);
    if (Object.keys(meta).length) calls.push(['PATCH', url, meta]);
  }
  let failed = null;
  let patchedBiz = null;
  for (const [method, path, body] of calls) {
    const r = await adminApi(method, path, body).catch(() => null);
    if (!r || r.status >= 300) {
      const why = r?.body?.issues?.[0];
      failed = (why && `${why.path}: ${why.message}`) || r?.body?.message || tr('errNet');
      break;
    }
    if (method === 'PATCH' && r.body?.business) patchedBiz = r.body.business;
  }
  if (failed) { toast(`${tr('notSaved')} ${failed}`); return false; }
  if (patchedBiz) {
    tenants[idx] = patchedBiz;
  } else {
    const fresh = await adminApi('GET', `${url}/state`).catch(() => null);
    tenants[idx] = { ...updated, state: fresh?.status === 200 ? fresh.body : updated.state, lastSyncAt: new Date().toISOString() };
  }
  recordAudit(nb.name || updated.slug, action, detail);
  renderAll();
  return true;
}

async function handleSaveEdit() {
  const t = tenants.find(x => x.id === selectedId);
  if (!t) return;
  const next = JSON.parse(JSON.stringify(t));
  const name = $('#ed-name')?.value.trim() || next.state.business.name;
  const newSlug = sanitizeSlug($('#ed-slug')?.value) || next.slug;
  const prevPlan = normalizePlan(next.plan);
  const prevBs = normalizeBillingStatus(next.billingStatus);
  next.slug = newSlug;
  next.status = $('#ed-status')?.value || next.status;
  next.plan = normalizePlan($('#ed-plan')?.value || next.plan);
  next.billingStatus = normalizeBillingStatus($('#ed-bstatus')?.value || next.billingStatus);
  next.notes = $('#ed-notes')?.value || '';
  next.state.business.name = name;
  next.state.business.slug = newSlug;
  next.state.business.phone = ($('#ed-phone')?.value || '').trim();
  next.state.business.address = ($('#ed-addr')?.value || '').trim();
  const feats = { ...(next.state.business.features || {}) };
  document.querySelectorAll('[data-edfeat]').forEach(cb => {
    feats[cb.dataset.edfeat] = cb.checked;
  });
  next.state.business.features = feats;

  if (prevPlan !== next.plan || prevBs !== next.billingStatus) {
    next.billingEvents = [
      {
        id: 'bev_' + Date.now(),
        eventType: 'plan_updated',
        plan: next.plan,
        amountCents: computeBusinessMrrCents(next),
        note: `Updated to ${next.plan} (${next.billingStatus})`,
        createdAt: new Date().toISOString()
      },
      ...(next.billingEvents || [])
    ].slice(0, 20);
  }

  const ok = await persistTenantChange(next, 'edit_tenant', `Updated profile/status (${next.status}), ${next.plan} (${next.billingStatus}), and feature flags.`);
  if (ok) toast(tr('savedOk'));
}

async function handleQuickBilling(mode) {
  const t = tenants.find(x => x.id === selectedId);
  if (!t) return;
  const next = JSON.parse(JSON.stringify(t));
  let note = '';
  if (mode === 'trial14') {
    const baseMs = Math.max(Date.now(), Date.parse(next.trialEndsAt || '') || 0);
    next.billingStatus = 'trialing';
    if (normalizePlan(next.plan) === 'Starter') next.plan = 'Studio';
    next.trialEndsAt = new Date(baseMs + 14 * 86400000).toISOString();
    note = `Extended ${next.plan} trial by 14 days`;
  } else if (mode === 'active') {
    next.billingStatus = 'active';
    note = `Marked ${next.plan} as Active (Paying)`;
  } else if (mode === 'comped') {
    next.billingStatus = 'comped';
    note = `Marked ${next.plan} as Comped (VIP)`;
  } else {
    return;
  }
  next.billingEvents = [
    {
      id: 'bev_' + Date.now(),
      eventType: 'billing_action',
      plan: next.plan,
      amountCents: computeBusinessMrrCents(next),
      note,
      createdAt: new Date().toISOString()
    },
    ...(next.billingEvents || [])
  ].slice(0, 20);

  const ok = await persistTenantChange(next, 'billing_update', note);
  if (ok) toast(tr('billUpdated'));
}

async function handleToggleOverride(feat) {
  const t = tenants.find(x => x.id === selectedId);
  if (!t || !OVERRIDE_FEATURES.includes(feat)) return;
  const next = JSON.parse(JSON.stringify(t));
  const ovr = (next.planOverrides && typeof next.planOverrides === 'object') ? { ...next.planOverrides } : {};
  let label;
  if (ovr[feat] === undefined) { ovr[feat] = true; label = 'Force ON'; }
  else if (ovr[feat] === true) { ovr[feat] = false; label = 'Force OFF'; }
  else { delete ovr[feat]; label = 'Tier default'; }
  next.planOverrides = ovr;
  const ok = await persistTenantChange(next, 'plan_override', `Feature override "${feat}" → ${label}.`);
  if (ok) toast(`${feat}: ${label}`);
}

async function handleQuickFix(fixCode) {
  const t = tenants.find(x => x.id === selectedId);
  if (!t) return;
  const res = applyQuickFix(t, fixCode);
  if (!res.changed) { toast(res.summary); return; }
  const ok = await persistTenantChange(res.tenant, 'quick_fix', res.summary);
  if (ok) toast(res.summary);
}

async function handleApplyJson() {
  const t = tenants.find(x => x.id === selectedId);
  const raw = $('#rawJson')?.value || '';
  if (!t) return;
  let parsed;
  try {
    parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.business) throw new Error('Missing "business" object');
  } catch (e) {
    toast(tr('jsonBad') + e.message);
    return;
  }
  const next = JSON.parse(JSON.stringify(t));
  next.state = parsed;
  const ok = await persistTenantChange(next, 'json_patch', 'Applied manual state JSON patch.');
  if (ok) toast(tr('jsonApplied'));
}

function handleDownloadBackup() {
  const t = tenants.find(x => x.id === selectedId);
  if (!t) return;
  const blob = new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `listobook-${t.slug || t.id}-${TODAY}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  recordAudit(t.state?.business?.name || t.slug, 'backup', `Downloaded JSON backup (${a.download}).`);
  toast(tr('backupOk'));
}

/* ---------- Auth & Session ---------- */
function saveSession() {
  if (session) {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch {}
  } else {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  }
}

function launchDemo() {
  session = { mode: 'demo', token: null, email: 'founder@listobook.com', apiUrl: DEFAULT_API };
  saveSession();
  tenants = loadDemoTenants();
  loadAudit();
  if (!selectedId && tenants.length) selectedId = tenants[0].id;
  renderAll();
}

let pendingSetup = null; // { identifier, apiUrl }

function showSetupForm(info) {
  pendingSetup = info;
  $('#adminLoginForm').hidden = true;
  $('#adminSetupForm').hidden = false;
  $('#ad-setup-banner').textContent = trf('setupBanner', { email: info.identifier });
  $('#ad-new-pass').value = '';
  $('#ad-new-pass2').value = '';
  $('#ad-setup-code').value = '';
  $('#ad-setup-err').hidden = true;
  $('#ad-new-pass').focus();
}

function hideSetupForm() {
  pendingSetup = null;
  $('#adminSetupForm').hidden = true;
  $('#adminLoginForm').hidden = false;
  $('#ad-setup-err').hidden = true;
}

async function completeLiveLogin(token, email, apiUrl, showErr) {
  session = { mode: 'live', token, email, apiUrl };
  const dir = await fetchLiveDirectory();
  if (!dir.ok) {
    session = null;
    if (dir.status === 403 || dir.status === 401) showErr(tr('errForbidden'));
    else if (dir.status === 404) showErr(tr('errNotDeployed'));
    else showErr(dir.message || tr('errNet'));
    return false;
  }
  hideSetupForm();
  saveSession();
  loadAudit();
  if (tenants.length) selectedId = tenants[0].id;
  renderAll();
  return true;
}

// Same form for a first password and for getting back in after losing it.
function openSetup() {
  const errEl = $('#ad-err');
  const identifier = ($('#ad-email')?.value || '').trim();
  const apiUrl = ($('#ad-api')?.value || DEFAULT_API).trim().replace(/\/+$/, '');
  const problem = !identifier ? 'errNeedCreds' : !/^https?:\/\/\S+$/.test(apiUrl) ? 'errNeedServer' : null;
  errEl.textContent = problem ? tr(problem) : '';
  errEl.hidden = !problem;
  if (!problem) showSetupForm({ identifier, apiUrl });
}

async function handleLogin(e) {
  e.preventDefault();
  const errEl = $('#ad-err');
  const btn = $('#ad-submit');
  const email = ($('#ad-email')?.value || '').trim();
  const password = $('#ad-pass')?.value || '';
  const apiUrl = ($('#ad-api')?.value || DEFAULT_API).trim().replace(/\/+$/, '');

  const showErr = msg => { errEl.textContent = msg; errEl.hidden = false; };
  errEl.hidden = true;

  if (!email) { showErr(tr('errNeedCreds')); return; }
  if (!/^https?:\/\/\S+$/.test(apiUrl)) { showErr(tr('errNeedServer')); return; }

  btn.disabled = true;
  btn.textContent = tr('signingIn');
  try {
    const loginRes = await fetch(`${apiUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
      cache: 'no-cache'
    });
    const loginBody = await loginRes.json().catch(() => null);
    if (loginRes.status === 428 && loginBody?.error === 'password_setup_required') {
      showSetupForm({
        identifier: email,
        apiUrl
      });
      return;
    }
    if (!loginRes.ok || !loginBody?.token) {
      showErr(loginBody?.message || tr('errNet'));
      return;
    }

    await completeLiveLogin(loginBody.token, loginBody.user?.email || email, apiUrl, showErr);
  } catch {
    session = null;
    showErr(tr('errNet'));
  } finally {
    btn.disabled = false;
    btn.textContent = tr('signInBtn');
  }
}

async function handleSetupPassword(e) {
  e.preventDefault();
  if (!pendingSetup) return;
  const errEl = $('#ad-setup-err');
  const btn = $('#ad-setup-submit');
  const p1 = $('#ad-new-pass')?.value || '';
  const p2 = $('#ad-new-pass2')?.value || '';
  const setupCode = ($('#ad-setup-code')?.value || '').trim();
  const showErr = msg => { errEl.textContent = msg; errEl.hidden = false; };
  errEl.hidden = true;

  if (p1.length < 8) { showErr(tr('errPassShort')); return; }
  if (p1 !== p2) { showErr(tr('errPassMatch')); return; }
  if (!setupCode) { showErr(tr('errNeedCode')); return; }

  btn.disabled = true;
  btn.textContent = tr('settingPass');
  try {
    const res = await fetch(`${pendingSetup.apiUrl}/api/auth/setup-password`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: pendingSetup.identifier, password: p1, setupCode }),
      cache: 'no-cache'
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.token) {
      showErr(body?.issues?.[0]?.message || body?.message || tr('errNet'));
      return;
    }
    await completeLiveLogin(body.token, body.user?.email || pendingSetup.identifier, pendingSetup.apiUrl, showErr);
  } catch {
    session = null;
    showErr(tr('errNet'));
  } finally {
    btn.disabled = false;
    btn.textContent = tr('setPassBtn');
  }
}

/* ---------- Events ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-aact]');
  if (!b) return;
  const act = b.dataset.aact;
  const v = b.dataset.v;

  if (act === 'lang') { lang = v === 'es' ? 'es' : 'en'; saveUI(); renderAll(); }
  else if (act === 'theme') { theme = theme === 'dark' ? 'light' : 'dark'; saveUI(); applyTheme(); }
  else if (act === 'launchDemo') { launchDemo(); }
  else if (act === 'openSetup') { openSetup(); }
  else if (act === 'cancelSetup') { hideSetupForm(); }
  else if (act === 'signOut') { session = null; saveSession(); tenants = []; selectedId = null; hideSetupForm(); renderAll(); }
  else if (act === 'pill') { filterPill = v; renderFilters(); renderDirectory(); renderInspector(); }
  else if (act === 'tab') { tab = v; renderAll(); $('#tab-' + v)?.focus(); }
  else if (act === 'anRange') { an.range = v; renderAnalytics(`[data-aact=anRange][data-v="${v}"]`); }
  else if (act === 'anSort') { an.sort = v; renderAnalytics(`[data-aact=anSort][data-v="${v}"]`); }
  else if (act === 'anMore') { an.all = !an.all; renderAnalytics('[data-aact=anMore]'); }
  else if (act === 'anCsv') { saveFile(analyticsCsv(analyticsNow()), 'text/csv;charset=utf-8', `listobook-businesses-${TODAY}.csv`); toast(tr('anCsvOk')); }
  else if (act === 'anOpen') { tab = 'biz'; selectedId = v; filterPill = 'all'; filterVertical = 'all'; filterQuery = ''; if ($('#qInput')) $('#qInput').value = ''; renderAll(); $('#inspector').scrollIntoView({ block: 'nearest' }); }
  else if (act === 'select') { selectedId = v; renderDirectory(); renderInspector(); }
  else if (act === 'quickFix') { await handleQuickFix(v); }
  else if (act === 'quickBill') { await handleQuickBilling(v); }
  else if (act === 'toggleOvr') { await handleToggleOverride(v); }
  else if (act === 'applyJson') { await handleApplyJson(); }
  else if (act === 'downloadJson') { handleDownloadBackup(); }
  else if (act === 'resetDemo') {
    tenants = buildDemoTenants();
    saveDemoTenants(tenants);
    selectedId = tenants[0]?.id || null;
    recordAudit('Platform Sandbox', 'reset', 'Reset 5 demo businesses to default state.');
    renderAll();
    toast(tr('demoReset'));
  }
  else if (act === 'refresh') {
    if (session?.mode === 'demo') {
      tenants = loadDemoTenants();
      loadAudit();
      renderAll();
      toast(tr('refreshed'));
    } else if (session?.mode === 'live') {
      const r = await fetchLiveDirectory();
      renderAll();
      toast(r.ok ? tr('refreshed') : tr('errNet'));
    }
  }
  else if (act === 'clearAudit') {
    auditLogs = [];
    try { sessionStorage.removeItem(AUDIT_KEY); } catch {}
    renderAudit();
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'qInput') {
    filterQuery = e.target.value;
    renderDirectory();
    renderInspector();
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'vertFilter') {
    filterVertical = e.target.value;
    renderDirectory();
    renderInspector();
  }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'adminLoginForm') handleLogin(e);
  else if (e.target.id === 'adminSetupForm') handleSetupPassword(e);
  else if (e.target.id === 'tenantEditForm') { e.preventDefault(); handleSaveEdit(); }
});

/* ---------- Boot ---------- */
async function init() {
  loadUI();
  applyTheme();
  const savedSrv = (() => { try { return localStorage.getItem('cita-server') || DEFAULT_API; } catch { return DEFAULT_API; } })();
  const apiInput = $('#ad-api');
  if (apiInput) apiInput.value = safeApiUrl(savedSrv, location.origin) || savedSrv || DEFAULT_API;

  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (s && (s.mode === 'demo' || (s.mode === 'live' && s.token))) {
      session = s;
      if (s.mode === 'demo') {
        tenants = loadDemoTenants();
        loadAudit();
      } else {
        const r = await fetchLiveDirectory();
        if (!r.ok) { session = null; saveSession(); }
      }
    }
  } catch { session = null; }

  const qs = new URLSearchParams(location.search);
  if (!session && qs.get('demo') === '1') {
    launchDemo();
    return;
  }
  if (session && tenants.length && !selectedId) {
    selectedId = qs.get('bid') && tenants.some(x => x.id === qs.get('bid')) ? qs.get('bid') : tenants[0].id;
  }
  renderAll();
}

init();
