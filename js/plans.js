// Canonical ListoBook subscription tiers, entitlements, and MRR helpers (browser + Node).
// Mirrors businessbooking-api/src/plans.js so frontend UI locks and backend enforcement match.

export const PLAN_ORDER = ['Starter', 'Pro', 'Studio'];
export const BILLING_STATUSES = ['trialing', 'active', 'past_due', 'comped', 'canceled'];

export const GATED_FEATURES = [
  'bundles',
  'packages',
  'loyalty',
  'gifts',
  'gallery',
  'waitlist',
  'promos',
  'customShifts',
  'widget',
  'deposit',
  'autoDiscounts',
  'recurring',
  'chaining',
  'posPayroll',
  'flashWinback',
  'advancedAnalytics',
  'removeBranding'
];

export const FEATURE_LABELS = {
  bundles: { en: 'Bundles', es: 'Combos' },
  packages: { en: 'Prepaid packages', es: 'Paquetes prepagados' },
  loyalty: { en: 'Loyalty rewards', es: 'Recompensas de lealtad' },
  gifts: { en: 'Gift cards', es: 'Tarjetas de regalo' },
  gallery: { en: 'Portfolio gallery', es: 'Galería de trabajos' },
  waitlist: { en: 'Waitlist', es: 'Lista de espera' },
  promos: { en: 'Promo codes', es: 'Códigos promocionales' },
  customShifts: { en: 'Per-staff custom shifts', es: 'Turnos por miembro' },
  widget: { en: 'Embeddable website widget', es: 'Widget embebible' },
  deposit: { en: 'Booking deposits', es: 'Depósitos al reservar' },
  autoDiscounts: { en: 'Quiet-hours & referral discounts', es: 'Descuentos automáticos y referidos' },
  recurring: { en: 'Recurring bookings', es: 'Citas recurrentes' },
  chaining: { en: 'Multi-provider chaining', es: 'Citas combinadas multi-especialista' },
  posPayroll: { en: 'POS closeout & payroll CSV', es: 'Cierre diario y nómina CSV' },
  flashWinback: { en: 'Flash-fill & win-back campaigns', es: 'Llenado rápido y recuperación' },
  advancedAnalytics: { en: '30d/90d analytics & heatmap', es: 'Analítica 30d/90d y mapa de calor' },
  removeBranding: { en: 'Remove ListoBook badge', es: 'Quitar marca ListoBook' }
};

export const PLANS = {
  Starter: {
    id: 'Starter',
    name: { en: 'Starter', es: 'Starter' },
    tagline: { en: 'Free forever for solo operators', es: 'Gratis para profesionales independientes' },
    priceCents: 0,
    maxStaff: 1,
    maxMonthlyBookings: 40,
    highlights: {
      en: ['1 team member (solo)', 'Up to 40 bookings / month', 'Bilingual EN/ES page & QR', 'Calendar, clients & WhatsApp reminders'],
      es: ['1 especialista (solo)', 'Hasta 40 citas / mes', 'Página bilingüe EN/ES y QR', 'Calendario, clientes y WhatsApp']
    },
    features: []
  },
  Pro: {
    id: 'Pro',
    name: { en: 'Pro', es: 'Pro' },
    tagline: { en: 'Growth & retention tools for small teams', es: 'Crecimiento y retención para equipos pequeños' },
    priceCents: 2900,
    maxStaff: 5,
    maxMonthlyBookings: null,
    highlights: {
      en: ['Up to 5 team members', 'Unlimited monthly bookings', 'Bundles, packages, loyalty & gift cards', 'Promo codes, waitlist, gallery & widget'],
      es: ['Hasta 5 especialistas', 'Citas mensuales ilimitadas', 'Combos, paquetes, lealtad y tarjetas', 'Códigos promo, espera, galería y widget']
    },
    features: [
      'bundles', 'packages', 'loyalty', 'gifts', 'gallery', 'waitlist', 'promos', 'customShifts', 'widget'
    ]
  },
  Studio: {
    id: 'Studio',
    name: { en: 'Studio', es: 'Studio' },
    tagline: { en: 'Full automation, deposits, payroll & white-label', es: 'Automatización total, depósitos, nómina y marca propia' },
    priceCents: 5900,
    maxStaff: null,
    maxMonthlyBookings: null,
    highlights: {
      en: ['Unlimited team & bookings', 'Booking deposits & auto discounts', 'Recurring visits, POS closeout & payroll', 'Flash-fill, win-back & white-label page'],
      es: ['Equipo y citas ilimitados', 'Depósitos y descuentos automáticos', 'Series recurrentes, caja y nómina CSV', 'Llenado rápido, recuperación y sin marca']
    },
    features: [
      'bundles', 'packages', 'loyalty', 'gifts', 'gallery', 'waitlist', 'promos', 'customShifts', 'widget',
      'deposit', 'autoDiscounts', 'recurring', 'chaining', 'posPayroll', 'flashWinback', 'advancedAnalytics', 'removeBranding'
    ]
  }
};

export function normalizePlan(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'starter' || s === 'free') return 'Starter';
  if (s === 'studio') return 'Studio';
  return 'Pro';
}

export function normalizeBillingStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  return BILLING_STATUSES.includes(s) ? s : 'active';
}

export function isTrialExpired(biz, now = new Date()) {
  if (normalizeBillingStatus(biz?.billingStatus ?? biz?.billing_status) !== 'trialing') return false;
  const end = biz?.trialEndsAt ?? biz?.trial_ends_at;
  if (!end) return false;
  const ts = Date.parse(end);
  return Number.isFinite(ts) && ts < now.getTime();
}

export function trialDaysLeft(biz, now = new Date()) {
  if (normalizeBillingStatus(biz?.billingStatus ?? biz?.billing_status) !== 'trialing') return null;
  const end = biz?.trialEndsAt ?? biz?.trial_ends_at;
  if (!end) return null;
  const ts = Date.parse(end);
  if (!Number.isFinite(ts)) return null;
  return Math.max(0, Math.ceil((ts - now.getTime()) / 86400000));
}

export function effectiveEntitlements(biz, now = new Date()) {
  const rawPlan = normalizePlan(biz?.plan);
  const billingStatus = normalizeBillingStatus(biz?.billingStatus ?? biz?.billing_status);
  const effectivePlanId = (billingStatus === 'canceled' || isTrialExpired(biz, now)) ? 'Starter' : rawPlan;
  const base = PLANS[effectivePlanId] || PLANS.Starter;
  const overrides = (biz?.planOverrides && typeof biz.planOverrides === 'object') ? biz.planOverrides : {};

  const featureMap = {};
  for (const f of GATED_FEATURES) {
    if (typeof overrides[f] === 'boolean') featureMap[f] = overrides[f];
    else featureMap[f] = base.features.includes(f);
  }

  const maxStaff = overrides.maxStaff !== undefined ? overrides.maxStaff : base.maxStaff;
  const maxMonthlyBookings = overrides.maxMonthlyBookings !== undefined ? overrides.maxMonthlyBookings : base.maxMonthlyBookings;

  return {
    plan: rawPlan,
    effectivePlan: effectivePlanId,
    billingStatus,
    priceCents: PLANS[rawPlan].priceCents,
    maxStaff,
    maxMonthlyBookings,
    features: featureMap
  };
}

export function isFeatureAllowed(biz, feature, now = new Date()) {
  if (!GATED_FEATURES.includes(feature)) return true;
  return !!effectiveEntitlements(biz, now).features[feature];
}

export function planRequiredFor(feature) {
  for (const id of PLAN_ORDER) {
    if (PLANS[id].features.includes(feature)) return id;
  }
  return 'Studio';
}

export function computeBusinessMrrCents(biz) {
  const plan = normalizePlan(biz?.plan);
  const st = normalizeBillingStatus(biz?.billingStatus ?? biz?.billing_status);
  if (plan === 'Starter') return 0;
  if (st === 'active' || st === 'past_due') return PLANS[plan].priceCents;
  return 0;
}

export function computePlatformBilling(tenants, now = new Date()) {
  const list = Array.isArray(tenants) ? tenants : [];
  let mrrCents = 0;
  let payingCount = 0;
  let trialingCount = 0;
  let compedCount = 0;
  let pastDueCount = 0;
  let canceledCount = 0;
  let freeCount = 0;
  const byPlan = { Starter: 0, Pro: 0, Studio: 0 };

  for (const t of list) {
    const plan = normalizePlan(t.plan);
    const st = normalizeBillingStatus(t.billingStatus);
    const effPlan = (st === 'canceled' || isTrialExpired({ billingStatus: st, trialEndsAt: t.trialEndsAt }, now)) ? 'Starter' : plan;
    byPlan[effPlan] = (byPlan[effPlan] || 0) + 1;
    mrrCents += computeBusinessMrrCents({ plan, billingStatus: st });
    if (plan === 'Starter') freeCount++;
    else if (st === 'canceled') canceledCount++;
    else if (st === 'active') payingCount++;
    else if (st === 'past_due') { payingCount++; pastDueCount++; }
    else if (st === 'trialing') trialingCount++;
    else if (st === 'comped') compedCount++;
  }

  return {
    mrrCents,
    arrCents: mrrCents * 12,
    payingCount,
    trialingCount,
    compedCount,
    pastDueCount,
    canceledCount,
    freeCount,
    byPlan
  };
}
