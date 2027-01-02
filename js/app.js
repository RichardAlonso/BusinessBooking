import { I } from './i18n.js';
import {
  icon, FEATS, TEAMC, SWATCH, THEMES, CLIENT_TAG_PRESETS,
  INTAKE_FORMS, INTAKE_PH, STARTER_FAQS, BASE_CLIENTS, SAMPLE_ADDR, SAMPLE_PHONE, PRESETS
} from './presets.js';
import {
  BUF, REFERRAL_AMT, esc, pad, ymd, parseDate as parse, addDays, clamp, ct, cap1,
  $$, toCents, normDisc, serverPricing, copyHours, onCoral, safeApiUrl, socialUrl, mapsUrl, safeLogoSrc, csvCell, refSlugOf, isStaffOff, staffHours,
  canDo as domainCanDo, freeAt as domainFreeAt, slotScore as domainSlotScore,
  computeSlots, buildChainGroups as domainBuildChainGroups, chainAt as domainChainAt,
  chainSlots as domainChainSlots, recurPlan as domainRecurPlan, isOffPeak,
  bunBase as domainBunBase, bunPrice as domainBunPrice, bunDur as domainBunDur,
  bundleUpgradeOpt as domainBundleUpgradeOpt, smartAddons as domainSmartAddons,
  findPromo, calcBookingPricing, layoutColAppts, computeCloseout, clean,
  diffRows, diffRowsCount, bufferOf, addonsFor as domainAddonsFor, dropLoneAddons
} from './domain.js';
import { DEFAULT_TEMPLATES, TEMPLATE_KINDS, PLACEHOLDERS, MAX_TEMPLATE, templateText, fillTemplate, setTemplate, reminderState } from './messages.js';
import { computeInsights, delta } from './insights.js';
import { createManage } from './manage.js';
import { putPhoto, deletePhoto, loadAllPhotos } from './media-db.js';
import {
  PLANS, PLAN_ORDER, GATED_FEATURES, FEATURE_LABELS, effectiveEntitlements, isFeatureAllowed, planRequiredFor,
  trialDaysLeft, normalizePlan, normalizeBillingStatus
} from './plans.js';

const $ = s => document.querySelector(s);
let today = new Date();
today.setHours(0, 0, 0, 0);
let T = ymd(today);

const PX = 1.1;
const WA_IC = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
const PIN_IC = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
const IG_IC = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>';
const TT_IC = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>';
const FB_IC = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>';
const waLink = (phone, text) => {
  const d = String(phone || '').replace(/\D/g, '');
  const num = d.length === 10 ? '1' + d : d;
  return `https://wa.me/${num}?text=${encodeURIComponent(text || '')}`;
};
const smsLink = (phone, text) => `sms:${String(phone || '').replace(/\D/g, '')}?body=${encodeURIComponent(text || '')}`;

const emptyCopy = () => ({ tagline: '', heroSub: '', cta: '', banner: '', logo: '', ig: '', tt: '', fb: '' });
const normCopy = c => {
  const o = c && typeof c === 'object' ? c : {};
  return {
    tagline: String(o.tagline || ''),
    heroSub: String(o.heroSub || ''),
    cta: String(o.cta || ''),
    banner: String(o.banner || ''),
    logo: safeLogoSrc(o.logo || ''),
    ig: String(o.ig || ''),
    tt: String(o.tt || ''),
    fb: String(o.fb || '')
  };
};
const normFaqs = arr => (Array.isArray(arr) ? arr : [])
  .filter(f => f && typeof f === 'object' && String(f.q || '').trim() && String(f.ans || '').trim())
  .map((f, i) => ({ id: String(f.id || `faq_${Date.now()}_${i}`), q: String(f.q).trim(), ans: String(f.ans).trim() }));

// UI & app state
let L = 'en', mode = 'site', dtab = 'cal', calDate = T, selAppt = null, cat = 'all', cliQ = '', cliTagFilter = 'all', openCli = null;
let calView = innerWidth < 860 ? 'list' : 'grid', calViewSet = false, calStaff = 'all', sideForm = null;
let gAmt = 50, lastGift = null, lastFocus = null, cmdIdx = 0;
let themePreset = 'editorial', themeMode = 'auto', clientUser = null, walletTab = 'appts';
let sendGiftCode = null, lastTransfer = null, refShared = false, posTipPct = 20, posMethod = 'card';
let winSent = {}, cancelH = 24, intakeOn = true, autoRemindEmail = true, calToken = '', commMap = {}, closeRange = '7d', flashOff = 15;
let REVIEWS = [], PROMOS = [], FAQS = [], brandCopy = emptyCopy(), wRevId = null, wRevRate = 5;
let openStaffSched = null, showNewCli = false, prefillCliId = null;
let activeRefSlug = null, refBannerDismissed = false;
let deferredInstallPrompt = null;
let TPL = {}, tplKind = 'reminder', detMsg = null, insDays = 7;

// Business data
let HOURS, CATS, STAFF, BRAND, SVC, BUN, PKGS, LOY, CLIENTS, GIFTS, PHOTOS, seq, APPTS, WAIT;

// Helpers bound to state
const curType = () => (PRESETS[BRAND?.type] ? BRAND.type : 'salon');
const curFeat = () => BRAND?.feat || Object.fromEntries(FEATS.map(f => [f, true]));
const saved = f => !!curFeat()[f]; // what the owner chose; kept even while the plan doesn't include it
const on = f => saved(f) && canUse(f);
const curPlanState = () => ({
  plan: normalizePlan(BRAND?.plan || 'Studio'),
  billingStatus: normalizeBillingStatus(BRAND?.billingStatus || (CL ? 'active' : 'trialing')),
  trialEndsAt: BRAND?.trialEndsAt || null,
  planOverrides: BRAND?.planOverrides || {}
});
const curEnt = () => effectiveEntitlements(curPlanState());
const canUse = f => (SUP ? true : isFeatureAllowed(curPlanState(), f));
const savedDisc = () => BRAND?.disc || { offPeakPct: 0, referral: false };
const disc = () => (canUse('autoDiscounts') ? savedDisc() : { offPeakPct: 0, referral: false });
const offPeakPctAt = (date, start) => (isOffPeak(date, start) ? disc().offPeakPct : 0);
const refCode = () => (disc().referral && !refBannerDismissed && activeRefSlug) || undefined;
const word = x => {
  const w = PRESETS[curType()].words;
  const v = (w[L] || w.en)[x.toLowerCase() === 'pro' ? 0 : 1];
  return x[0] === 'P' ? cap1(v) : v;
};
const t = k => {
  const v = I[L][k] ?? I.en[k] ?? k;
  return typeof v === 'string' && v.includes('{') ? v.replace(/\{(pro|Pro|pros|Pros)\}/g, (_, x) => word(x)) : v;
};
const tf = (k, o) => t(k).replace(/\{(\w+)\}/g, (_, x) => o[x]);
const loc = () => (L === 'es' ? 'es-US' : 'en-US');
const fmtD = (s, o = { weekday: 'short', month: 'short', day: 'numeric' }) => parse(s).toLocaleDateString(loc(), o);
const fmtT = m => new Date(2000, 0, 1, 0, m).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' });
const svc = id => SVC.find(s => s.id === id);
const mainSvc = () => SVC.filter(s => !s.addon);
const bufOf = ids => bufferOf(ids, svc);
const nm = o => (o ? o[L] || o.en : '?');
const catName = id => nm(CATS.find(c => c.id === id));
const catList = () => {
  const n = CATS.filter(c => SVC.some(s => s.cat === c.id)).map(c => nm(c));
  try { return new Intl.ListFormat(loc(), { type: 'conjunction' }).format(n); } catch { return n.join(', '); }
};
const intakeForm = () => INTAKE_FORMS[curType()] || INTAKE_FORMS.other;
const intakePh = () => nm(INTAKE_PH[curType()] || INTAKE_PH.other);
const polShort = () => (cancelH ? tf('polFree', { h: cancelH }) : t('polFreeAny'));
const polLong = () => (cancelH ? tf('polDesc', { h: cancelH }) : t('polDescAny'));
function canSelfChange(a) {
  if (!cancelH) return true;
  const dt = parse(a.date);
  dt.setHours(Math.floor(a.start / 60), a.start % 60, 0, 0);
  return dt.getTime() - Date.now() >= cancelH * 3600000;
}

const slug = () => (BRAND?.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '') || 'mybusiness';
const bookUrl = () => (CL?.slug ? pubUrl(CL.slug) : `https://listobook.com/${SUP?.slug || slug()}`);
function directUrl(params) {
  const base = bookUrl();
  const q = new URLSearchParams(params).toString();
  return q ? `${base}${base.includes('?') ? '&' : '?'}${q}` : base;
}

function ensureCats() {
  if (!Array.isArray(CATS)) CATS = [];
  const def = { nails: ['Nails', 'Uñas'], hair: ['Hair', 'Cabello'], lash: ['Lashes & brows', 'Pestañas y cejas'] };
  SVC.forEach(s => {
    if (!CATS.some(c => c.id === s.cat)) {
      const d = def[s.cat] || [s.cat, s.cat];
      CATS.push({ id: s.cat, en: d[0], es: d[1] });
    }
  });
}
const snapItems = ids => ({ en: ids.map(i => svc(i)?.en || '?').join(' + '), es: ids.map(i => svc(i)?.es || svc(i)?.en || '?').join(' + ') });
const bunBase = b => domainBunBase(b, svc);
const bunPrice = b => domainBunPrice(b, svc);
const bunDur = b => domainBunDur(b, svc);
const apptName = a =>
  a.kind === 'block'
    ? t(a.why)
    : a.label
      ? nm(a.label)
      : a.items.every(i => svc(i))
        ? a.items.map(i => nm(svc(i))).join(' + ')
        : a.itemNames
          ? nm(a.itemNames)
          : a.items.map(i => (svc(i) ? nm(svc(i)) : '?')).join(' + ');

const realAddr = v => (v && v !== SAMPLE_ADDR ? v : '');
const realPhone = v => (v && v !== SAMPLE_PHONE ? v : '');
const dropSampleContact = () => { BRAND.address = realAddr(BRAND.address); BRAND.phone = realPhone(BRAND.phone); };

const team = () => { const a = STAFF.filter(s => s.does.length); return a.length ? a : STAFF; };
const staffOf = id => STAFF.find(s => s.id === id) || { id: null, name: '—', c: '#8b8b94', does: [] };
const canDo = (s, ids) => domainCanDo(s, ids, svc);

function freeAt(sid, date, start, dur, ignoreId = null, isBlock = false, own = 0) {
  return domainFreeAt({ sid, date, start, dur, ignoreId, isBlock, own, staffList: STAFF, businessHours: HOURS, appts: APPTS, buf: BUF });
}
function slotScore(sid, date, start, dur, own = 0) {
  return domainSlotScore({ sid, date, start, dur, own, staffList: STAFF, businessHours: HOURS, appts: APPTS, buf: BUF });
}

function applyPreset(type, o = {}) {
  const P = PRESETS[type] ? PRESETS[type] : PRESETS.salon;
  if (!PRESETS[type]) type = 'salon';
  const plan = BRAND?.plan ? { plan: BRAND.plan, billingStatus: BRAND.billingStatus, trialEndsAt: BRAND.trialEndsAt || null, planOverrides: BRAND.planOverrides || {} } : {};
  BRAND = {
    ...plan, type, name: o.name || P.sample, area: o.area ?? 'South Tampa', color: o.color || P.color,
    address: o.address || (o.sample === false ? '' : SAMPLE_ADDR),
    phone: o.phone || (o.sample === false ? '' : SAMPLE_PHONE),
    feat: o.feat ? { ...o.feat } : Object.fromEntries(FEATS.map(f => [f, P.feat.includes(f)])),
    sample: o.sample !== false
  };
  HOURS = copyHours(o.hours || P.hours);
  CATS = P.cats.map(c => ({ ...c }));
  const teamNames = o.team && o.team.length ? o.team : P.staff.map(s => s.name);
  STAFF = teamNames.map((name, i) => ({
    id: 'st' + i, name, c: P.staff[i]?.c || TEAMC[i % TEAMC.length],
    does: P.staff[i] ? [...P.staff[i].does] : CATS.map(c => c.id),
    hours: null, timeOff: []
  }));
  SVC = P.svc.map(s => ({ ...s }));
  BUN = P.bun.map((b, i) => ({ id: 'b' + (i + 1), ...b, items: [...b.items] }));
  PKGS = P.pkgs.map((k, i) => ({ id: 'p' + (i + 1), ...k }));
  LOY = { n: 10, p: 50 };
  brandCopy = { ...brandCopy, tagline: '', heroSub: '', cta: '', banner: '' };
  FAQS = [];
  seq = 100; APPTS = []; WAIT = []; CLIENTS = []; GIFTS = []; PHOTOS = []; PROMOS = [];
  if (!BRAND.sample) return;
  PROMOS = [{ id: 'pr1', code: 'WELCOME10', type: 'pct', val: 10, minSpend: 0, active: true, uses: 2 }];
  CLIENTS = BASE_CLIENTS.map(([name, phone, lang], i) => ({
    id: 'c' + (i + 1), name, phone, lang, notes: P.notes[i] || '',
    tags: i === 1 ? ['VIP'] : i === 2 ? ['Prefers mornings'] : [],
    refCredit: i === 1 ? 20 : 0,
    pk: []
  }));
  [[1, 0, 3], [3, 1, 2], [5, 2, 1]].forEach(([ci, pi, left]) => {
    if (PKGS[pi]) CLIENTS[ci].pk.push({ id: 'cpk_' + ci + '_' + pi, p: PKGS[pi].id, left });
  });
  const pre = slug().slice(0, 5).toUpperCase();
  GIFTS = [
    { id: 'g1', code: pre + '-4821', amt: 50, bal: 50, to: 'Camila Ortiz', from: 'Sofía', owner: 'c7', status: 'active' },
    { id: 'g2', code: pre + '-1937', amt: 100, bal: 35, to: 'Jessica Tran', from: 'Mike', owner: 'c2', status: 'active' }
  ];
  const times = [570, 660, 780, 870];
  for (let o2 = -60; o2 <= 6; o2++) {
    const d = addDays(today, o2);
    const h = HOURS[d.getDay()];
    if (!h) continue;
    const ds = ymd(d);
    STAFF.forEach((s, si) => {
      const mine = mainSvc().filter(x => s.does.includes(x.cat));
      if (!mine.length) return;
      if (o2 < -6) { // an older, lighter history so the monthly insights have something to show
        times.forEach((st, i) => {
          const k = -o2 * 7 + i * 5 + si * 3;
          if (k % 3 === 0 || (o2 < -33 && k % 4 === 1)) return;
          const x = mine[k % mine.length];
          if (!freeAt(s.id, ds, st, x.dur)) return;
          const extra = k % 7 === 0 ? SVC.find(y => y.addon && y.cat === x.cat) : null, ids = extra ? [x.id, extra.id] : [x.id];
          APPTS.push({
            id: seq++, staff: s.id, date: ds, start: st, dur: x.dur, items: ids, itemNames: snapItems(ids), label: null, price: x.price + (extra?.price || 0),
            client: CLIENTS[(k + o2 * o2) % CLIENTS.length].id, status: k % 17 === 0 ? 'noshow' : k % 13 === 0 ? 'cancelled' : 'done',
            src: k % 5 < 3 ? 'site' : 'walkin', remind: 'whatsapp', deposit: 0
          });
        });
        return;
      }
      times.forEach((st, i) => {
        if ((o2 + 6 + i + si * 2) % 4 === 3) return;
        if (o2 > 2 && (i + o2) % 2) return;
        const x = mine[(i * 2 + si + o2 + 6) % mine.length];
        if (!freeAt(s.id, ds, st, x.dur)) return;
        const pool = o2 >= 0 && CLIENTS.length > 4 ? CLIENTS.slice(0, -2) : CLIENTS;
        const c = pool[(o2 + 6 + i * 3 + si * 2) % pool.length];
        APPTS.push({
          id: seq++, staff: s.id, date: ds, start: st, dur: x.dur, items: [x.id],
          itemNames: snapItems([x.id]), label: null, price: x.price, client: c.id,
          status: o2 < 0 ? ((o2 + i) % 9 === 0 ? 'noshow' : 'done') : 'confirmed',
          src: (i + si + o2) % 3 ? 'site' : 'walkin', remind: 'whatsapp', deposit: 0,
          ...(o2 >= 0 && o2 < 2 && (i + si) % 3 ? { remAt: addDays(d, -1).toISOString(), ...((i + si) % 3 === 2 ? { okAt: addDays(d, -1).toISOString() } : {}) } : {})
        });
      });
    });
    if (o2 >= 0 && o2 < 3) {
      [[0, 750], [2, 720]].forEach(([si, st]) => {
        const s = STAFF[si];
        if (s && freeAt(s.id, ds, st, 30, null, true)) {
          APPTS.push({ id: seq++, kind: 'block', why: 'lunch', staff: s.id, date: ds, start: st, dur: 30, items: [], price: 0, status: 'confirmed' });
        }
      });
    }
  }
  const d1 = [0, 1, 2].map(o2 => ymd(addDays(today, o2))).find(d => HOURS[parse(d).getDay()]);
  if (d1 && mainSvc().length > 1) {
    const [a, b] = mainSvc();
    WAIT.push(
      { id: seq++, name: 'Ashley Moore', phone: '(727) 555-0129', lang: 'en', date: d1, items: [a.id], what: { en: a.en, es: a.es }, state: 'waiting' },
      { id: seq++, name: 'Daniela Pérez', phone: '(813) 555-0182', lang: 'es', date: d1, items: [b.id], what: { en: b.en, es: b.es }, state: 'waiting' }
    );
  }
}

applyPreset('salon');

// Booking state
const curClient = () => (clientUser ? CLIENTS.find(c => c.id === clientUser) : null);
const newGiftCode = () => slug().slice(0, 5).toUpperCase() + '-' + (1000 + Math.floor(Math.random() * 9000));
const freshBk = () => {
  const c = curClient();
  return {
    cart: [], staff: 'any', date: null, period: null, start: null,
    calOpen: false, calMonth: T.slice(0, 7),
    name: c?.name || '', phone: c?.phone || '', email: c?.email || '',
    intake: '', intakeTags: [], waiver: false, recur: 'none',
    remind: 'whatsapp', rlang: c?.lang || null,
    done: null, wl: null, wn: '', wp: '', we: '',
    usePkg: false, buyPkg: false, useRefCredit: false,
    codeIn: '', promoCode: null, giftCode: null, codeErr: null, promoNeedMin: 0
  };
};
let bk = freshBk();

/* ---------- online: account, sync, public booking page ---------- */
const DEFAULT_API = 'https://cita-api.onrender.com';
const GID = /^[a-z]{1,4}_[A-Za-z0-9_-]{8,40}$/;
const rid = p => {
  const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return p + '_' + [...crypto.getRandomValues(new Uint8Array(12))].map(b => a[b % a.length]).join('');
};
const QS = new URLSearchParams(location.search);
const PUB = QS.get('b');
const MANAGE = QS.get('manage');
const RESET_TOK = QS.get('reset');
const DEMO_TYPE = QS.get('demo');
const DEMO_MODE = QS.get('mode');
const SIGNUP_NOW = QS.get('signup') === '1';
let MG = null;
const SUPPORT_BID = QS.get('support_bid');
const SUPPORT_DEMO = QS.get('support_demo');
const SUPPORT_PREVIEW = QS.get('support_preview');
const EMBED = QS.get('embed') === '1';
if (EMBED) document.body.classList.add('embed');
const linkApi = safeApiUrl(QS.get('api') || '', location.origin);
try { localStorage.removeItem('cita-api'); } catch {}
let SUP = null;
const apiBase = () => {
  if (SUP?.kind === 'live' && SUP.apiUrl) return SUP.apiUrl;
  if (PUB || MANAGE) return linkApi || DEFAULT_API;
  try { return localStorage.getItem('cita-server') || DEFAULT_API; } catch { return DEFAULT_API; }
};
let CL = null;
const nid = (p, c) => (CL ? rid(c || p || 'x') : (p ? p + (seq++) : seq++));
const idv = v => (/^\d+$/.test(v) ? +v : v);
const readJ = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };

async function api(method, path, body, auth = true) {
  const h = {};
  if (body) h['content-type'] = 'application/json';
  if (auth && CL?.token) h.authorization = 'Bearer ' + CL.token;
  const r = await fetch(apiBase() + '/api' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-cache' });
  const tx = await r.text();
  let j = null;
  try { j = tx ? JSON.parse(tx) : null; } catch {}
  return { status: r.status, body: j };
}

const TABLES = ['categories', 'staff', 'services', 'bundles', 'packages', 'clients', 'clientPackages', 'giftCards', 'photos', 'waitlist', 'appointments'];
function toRows() {
  const cpId = (a, ref) => ref?.clientPackageId || CLIENTS.find(c => c.id === a.client)?.pk?.[ref?.idx]?.id || null;
  return {
    business: {
      type: curType(), name: (BRAND.name || '').trim() || t('myBiz'), area: BRAND.area || '',
      address: realAddr(BRAND.address), phone: realPhone(BRAND.phone), color: BRAND.color,
      themePreset: THEMES[themePreset] ? themePreset : 'editorial',
      cancelH: clamp(cancelH, 0, 168), intakeOn: !!intakeOn, autoRemindEmail: !!autoRemindEmail,
      brandCopy: normCopy(brandCopy),
      faqs: FAQS.map(f => ({ id: f.id, q: f.q || '', ans: f.ans || '' })),
      commMap: { ...commMap },
      promos: PROMOS.map(p => ({ id: p.id, code: p.code, promoType: p.type, val: +p.val || 0, minSpend: +p.minSpend || 0, active: p.active !== false, uses: +p.uses || 0 })),
      reviews: REVIEWS.map(r => ({ id: r.id, apptId: r.apptId || null, name: r.name || '', rating: clamp(r.rating || 5, 1, 5), text: r.text || '', svc: r.svc || '' })),
      features: Object.fromEntries(FEATS.map(f => [f, saved(f)])),
      hours: copyHours(HOURS),
      ...(BRAND.disc ? { discounts: normDisc(BRAND.disc) } : {}),
      templates: TPL,
      loyalty: { visits: clamp(LOY.n, 3, 20), pct: clamp(LOY.p, 5, 100) }
    },
    categories: CATS.map((c, i) => ({ id: c.id, en: c.en || '', es: c.es || '', sort: i })),
    staff: STAFF.map((s, i) => ({
      id: s.id, name: s.name || '', color: s.c, sort: i,
      categoryIds: [...new Set(s.does || [])],
      hours: s.hours ? copyHours(s.hours) : null,
      timeOff: Array.isArray(s.timeOff) ? [...new Set(s.timeOff)] : []
    })),
    services: SVC.map((s, i) => ({ id: s.id, categoryId: s.cat, en: s.en || '', es: s.es || '', priceCents: ct(s.price), durationMin: clamp(s.dur, 5, 720), sort: i, bufferMin: s.buf, addon: s.addon })),
    bundles: BUN.map(b => ({ id: b.id, en: b.en || '', es: b.es || '', discountPct: clamp(b.off, 0, 90), serviceIds: [...new Set(b.items)] })),
    packages: PKGS.map(k => ({ id: k.id, serviceId: k.svc, en: k.en || '', es: k.es || '', sessions: clamp(k.n, 2, 100), priceCents: ct(k.price) })),
    clients: CLIENTS.map(c => ({ id: c.id, name: c.name || '', phone: c.phone || '', ...(c.email ? { email: c.email } : {}), lang: c.lang === 'es' ? 'es' : 'en', notes: c.notes || '', tags: Array.isArray(c.tags) ? [...c.tags] : [], refCreditCents: ct(c.refCredit) })),
    clientPackages: CLIENTS.flatMap(c => (c.pk || []).map(k => ({ id: k.id, clientId: c.id, packageId: k.p, sessionsLeft: clamp(k.left, 0, 100) }))),
    giftCards: GIFTS.map(g => ({ id: g.id, code: g.code, amountCents: Math.max(1, ct(g.amt)), balanceCents: ct(g.bal), toName: g.to || '', fromName: g.from || '', ownerId: g.owner || null, status: g.status || 'active' })),
    photos: PHOTOS.map((p, i) => ({ id: p.id, staffId: p.staff || null, sort: i, captionEn: p.cap?.en || '', captionEs: p.cap?.es || '', image: p.img || null })),
    waitlist: WAIT.map(w => ({ id: w.id, name: w.name || '', phone: w.phone || '', ...(w.email ? { email: w.email } : {}), lang: w.lang === 'es' ? 'es' : 'en', date: w.date, serviceIds: w.items || [], what: { en: w.what?.en || '', es: w.what?.es || w.what?.en || '' }, state: w.state })),
    appointments: APPTS.map(a => a.kind === 'block'
      ? { id: a.id, kind: 'block', blockReason: a.why || 'lunch', staffId: a.staff, clientId: null, date: a.date, start: a.start, durationMin: clamp(a.dur, 5, 1440), status: a.status, source: 'walkin', remind: 'whatsapp', serviceIds: [], itemNames: null, label: null, origPriceCents: 0, priceCents: 0, depositCents: 0, tipCents: 0, payMethod: null, offPeakCents: 0, loyaltyCents: 0, promoUse: null, refById: null, refDiscCents: 0, refCreditUsedCents: 0, refCredited: false, note: '', packageUse: null, packageBought: null, giftUse: null }
      : {
        id: a.id, kind: 'appt', blockReason: null, staffId: a.staff, clientId: a.client || null, date: a.date, start: a.start, durationMin: clamp(a.dur, 5, 1440), status: a.status,
        source: a.src === 'site' ? 'site' : 'walkin', remind: a.remind === 'sms' ? 'sms' : 'whatsapp',
        serviceIds: a.items || [], itemNames: a.itemNames || null, label: a.label || null,
        origPriceCents: ct(a.origPrice ?? a.price), priceCents: ct(a.price), depositCents: ct(a.deposit),
        tipCents: ct(a.tip), payMethod: a.payMethod || null, offPeakCents: ct(a.offPeakAmt), loyaltyCents: ct(a.loyAmt),
        promoUse: a.promoUsed ? { code: a.promoUsed.code, amountCents: ct(a.promoUsed.amt) } : null,
        refById: a.refBy || null, refDiscCents: ct(a.refDiscAmt), refCreditUsedCents: ct(a.refCreditUsed), refCredited: !!a.refCredited,
        note: a.note || '',
        packageUse: a.pkgUsed ? { clientPackageId: cpId(a, a.pkgUsed), amountCents: ct(a.pkgUsed.amt) } : null,
        packageBought: a.pkgBought ? { clientPackageId: cpId(a, a.pkgBought), packageId: a.pkgBought.pkgId || null, name: a.pkgBought.name || '' } : null,
        giftUse: a.giftUsed ? { giftCardId: GIFTS.find(g => g.code === a.giftUsed.code)?.id || null, code: a.giftUsed.code, amountCents: ct(a.giftUsed.amt) } : null,
        // left out while unknown, so data saved by an older version of the app is not sent again
        bufferMin: a.buf, manageToken: a.mt, remindedAt: a.remAt
      })
  };
}

const noFeats = () => Object.fromEntries(FEATS.map(f => [f, false]));
function fromState(s) {
  s = clean(s);
  const b = s.business;
  BRAND = {
    type: b.type, name: b.name, area: b.area, address: realAddr(b.address), phone: realPhone(b.phone), color: b.color,
    feat: { ...noFeats(), ...b.features }, disc: normDisc(b.discounts),
    plan: normalizePlan(b.plan || 'Pro'),
    billingStatus: normalizeBillingStatus(b.billingStatus || 'active'),
    trialEndsAt: b.trialEndsAt || null,
    planOverrides: (b.planOverrides && typeof b.planOverrides === 'object') ? { ...b.planOverrides } : {},
    sample: false
  };
  if (b.themePreset && THEMES[b.themePreset]) themePreset = b.themePreset;
  if (typeof b.cancelH === 'number') cancelH = clamp(b.cancelH, 0, 168);
  if (typeof b.intakeOn === 'boolean') intakeOn = b.intakeOn;
  if (typeof b.autoRemindEmail === 'boolean') autoRemindEmail = b.autoRemindEmail;
  calToken = typeof b.calendarToken === 'string' ? b.calendarToken : '';
  if (b.brandCopy && typeof b.brandCopy === 'object') brandCopy = normCopy(b.brandCopy);
  if (Array.isArray(b.faqs)) FAQS = normFaqs(b.faqs);
  if (b.commMap && typeof b.commMap === 'object') commMap = { ...b.commMap };
  if (b.templates && typeof b.templates === 'object') TPL = structuredClone(b.templates);
  if (Array.isArray(b.promos)) PROMOS = b.promos.map(p => ({ id: p.id || rid('prm'), code: p.code, type: p.promoType === 'flat' ? 'flat' : 'pct', val: +p.val || 0, minSpend: +p.minSpend || 0, active: p.active !== false, uses: +p.uses || 0 }));
  if (Array.isArray(b.reviews)) REVIEWS = b.reviews.map(r => ({ id: r.id || 'rv' + Date.now(), apptId: r.apptId || null, name: r.name || '', rating: clamp(r.rating || 5, 1, 5), text: r.text || '', svc: r.svc || '' }));
  HOURS = copyHours(b.hours); LOY = { n: b.loyalty.visits, p: b.loyalty.pct };
  CATS = s.categories.map(c => ({ id: c.id, en: c.en, es: c.es }));
  STAFF = s.staff.map(x => ({ id: x.id, name: x.name, c: x.color, calToken: x.calendarToken || '', does: [...x.categoryIds], hours: x.hours ? copyHours(x.hours) : null, timeOff: Array.isArray(x.timeOff) ? [...x.timeOff] : [] }));
  SVC = s.services.map(x => ({ id: x.id, cat: x.categoryId, en: x.en, es: x.es, price: x.priceCents / 100, dur: x.durationMin, buf: x.bufferMin, addon: x.addon }));
  BUN = s.bundles.map(x => ({ id: x.id, en: x.en, es: x.es, items: [...x.serviceIds], off: x.discountPct }));
  PKGS = s.packages.map(x => ({ id: x.id, en: x.en, es: x.es, svc: x.serviceId, n: x.sessions, price: x.priceCents / 100 }));
  CLIENTS = s.clients.map(x => ({ id: x.id, name: x.name, phone: x.phone, email: x.email || '', lang: x.lang, notes: x.notes, tags: Array.isArray(x.tags) ? [...x.tags] : [], refCredit: (x.refCreditCents || 0) / 100, pk: s.clientPackages.filter(k => k.clientId === x.id).map(k => ({ id: k.id, p: k.packageId, left: k.sessionsLeft })) }));
  GIFTS = s.giftCards.map(g => ({ id: g.id, code: g.code, amt: g.amountCents / 100, bal: g.balanceCents / 100, to: g.toName, from: g.fromName, owner: g.ownerId || null, status: g.status }));
  PHOTOS = s.photos.filter(p => p.image).map(p => ({ img: p.image, id: p.id, staff: p.staffId, cap: { en: p.captionEn, es: p.captionEs } }));
  WAIT = s.waitlist.map(w => ({ id: w.id, name: w.name, phone: w.phone, email: w.email || '', lang: w.lang, date: w.date, items: [...w.serviceIds], what: w.what, state: w.state, notifiedAt: w.notifiedAt || null }));
  APPTS = s.appointments.map(a => {
    const o = { id: a.id, staff: a.staffId, date: a.date, start: a.start, dur: a.durationMin, items: [...a.serviceIds], price: a.priceCents / 100, status: a.status };
    if (a.kind === 'block') return { ...o, kind: 'block', why: a.blockReason || 'lunch' };
    const c = CLIENTS.find(x => x.id === a.clientId), pu = a.packageUse, pb = a.packageBought;
    const ci = pu ? (c?.pk || []).findIndex(k => k.id === pu.clientPackageId) : -1;
    const bi = pb ? (c?.pk || []).findIndex(k => k.id === pb.clientPackageId) : -1;
    return {
      ...o, itemNames: a.itemNames, label: a.label, origPrice: a.origPriceCents / 100,
      tip: (a.tipCents || 0) / 100, payMethod: a.payMethod || null, offPeakAmt: (a.offPeakCents || 0) / 100,
      loyAmt: a.loyaltyCents / 100,
      promoUsed: a.promoUse ? { code: a.promoUse.code, amt: (a.promoUse.amountCents || 0) / 100 } : null,
      refBy: a.refById || null, refDiscAmt: (a.refDiscCents || 0) / 100, refCreditUsed: (a.refCreditUsedCents || 0) / 100, refCredited: !!a.refCredited,
      note: a.note || '', client: a.clientId, src: a.source, remind: a.remind, deposit: a.depositCents / 100,
      pkgUsed: pu ? { idx: ci, clientPackageId: pu.clientPackageId || null, pkgId: c?.pk[ci]?.p || null, amt: pu.amountCents / 100 } : null,
      pkgBought: pb ? { idx: bi, clientPackageId: pb.clientPackageId || null, pkgId: pb.packageId || null, name: pb.name || '' } : null,
      giftUsed: a.giftUse ? { code: a.giftUse.code, amt: a.giftUse.amountCents / 100 } : null,
      buf: a.bufferMin, mt: a.manageToken, remAt: a.remindedAt, okAt: a.clientConfirmedAt || null, chg: a.clientChange || null
    };
  });
}

function globalize() {
  const re = (arr, p) => { const m = new Map(); arr.forEach(o => { if (!GID.test(String(o.id))) { const n = rid(p); m.set(o.id, n); o.id = n; } }); return m; };
  const mC = re(CATS, 'cat'), mS = re(STAFF, 'stf'), mV = re(SVC, 'svc'), mB = re(BUN, 'bun'), mP = re(PKGS, 'pkg'), mK = re(CLIENTS, 'cli'), mA = re(APPTS, 'apt');
  re(WAIT, 'wl'); re(PHOTOS, 'pho');
  const mPK = new Map();
  GIFTS.forEach(g => { if (!GID.test(String(g.id || ''))) g.id = rid('gft'); if (g.owner && mK.has(g.owner)) g.owner = mK.get(g.owner); });
  CLIENTS.forEach(c => { c.pk = c.pk || []; c.pk.forEach(k => { if (!GID.test(String(k.id || ''))) { const n = rid('cpk'); if (k.id) mPK.set(k.id, n); k.id = n; } }); });
  const g = (m, v) => (m.has(v) ? m.get(v) : v);
  STAFF.forEach(s => { s.does = (s.does || []).map(x => g(mC, x)); });
  if (commMap && typeof commMap === 'object') { const nc = {}; Object.entries(commMap).forEach(([k, v]) => { nc[g(mS, k)] = v; }); commMap = nc; }
  SVC.forEach(s => { s.cat = g(mC, s.cat); });
  BUN.forEach(b => { b.items = b.items.map(x => g(mV, x)); });
  PKGS.forEach(k => { k.svc = g(mV, k.svc); });
  CLIENTS.forEach(c => c.pk.forEach(k => { k.p = g(mP, k.p); }));
  APPTS.forEach(a => {
    a.staff = g(mS, a.staff);
    if (a.client != null) a.client = g(mK, a.client);
    if (a.refBy != null) a.refBy = g(mK, a.refBy);
    a.items = (a.items || []).map(x => g(mV, x));
    if (a.pkgUsed) { a.pkgUsed.pkgId = g(mP, a.pkgUsed.pkgId); if (a.pkgUsed.clientPackageId) a.pkgUsed.clientPackageId = g(mPK, a.pkgUsed.clientPackageId); }
    if (a.pkgBought) { a.pkgBought.pkgId = g(mP, a.pkgBought.pkgId); if (a.pkgBought.clientPackageId) a.pkgBought.clientPackageId = g(mPK, a.pkgBought.clientPackageId); }
  });
  WAIT.forEach(w => { w.items = (w.items || []).map(x => g(mV, x)); });
  PHOTOS.forEach(p => { p.staff = g(mS, p.staff); });
  bk.cart.forEach(c => { c.id = g(c.k === 'b' ? mB : mV, c.id); });
  if (bk.staff !== 'any') bk.staff = g(mS, bk.staff);
  if (selAppt != null) selAppt = g(mA, selAppt);
  if (openCli) openCli = g(mK, openCli);
  if (calStaff !== 'all') calStaff = g(mS, calStaff);
  if (cat !== 'all') cat = g(mC, cat);
}

function snapRows() {
  const r = toRows(), o = { business: JSON.stringify(r.business) };
  TABLES.forEach(tb => { o[tb] = new Map(r[tb].map(x => [x.id, JSON.stringify(x)])); });
  return o;
}
const emptyRows = () => Object.fromEntries([['business', ''], ...TABLES.map(tb => [tb, new Map()])]);
const packRows = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v instanceof Map ? [...v] : v]));
const unpackRows = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? new Map(v) : v]));

/* sync loop */
function saveAuth() {
  if (CL?.support) return;
  try { localStorage.setItem('cita-cloud-auth', JSON.stringify({ token: CL.token, user: CL.user, bid: CL.bid, slug: CL.slug, list: CL.list })); } catch {}
}
function cacheCloud() {
  if (!CL || CL.support) return;
  saveAuth();
  try {
    localStorage.setItem('cita-cloud-v1', JSON.stringify({
      bid: CL.bid, last: packRows(CL.last), unset: CL.unset,
      data: { HOURS, CATS, STAFF, APPTS, SVC, BUN, PKGS, LOY, CLIENTS, GIFTS, PHOTOS, WAIT, BRAND, PROMOS, themePreset, cancelH, intakeOn, commMap, REVIEWS, FAQS, brandCopy, TPL }
    }));
    cacheBad = false;
  } catch {
    cacheBad = true;
    try { localStorage.removeItem('cita-cloud-v1'); } catch {}
  }
}
function cloudChanged() { if (!CL) return; CL.dirty = true; cacheCloud(); syncBadge(); clearTimeout(CL.timer); CL.timer = setTimeout(push, 500); }
async function push() {
  if (!CL?.token || !CL.last || CL.busy) return;
  const cur = snapRows(), body = diffRows(CL.last, cur, TABLES);
  if (!body) { CL.dirty = false; CL.rej = null; syncBadge(); return; }
  // a device with nothing set must not overwrite what another device is about to send
  if (body.business) (CL.unset || []).forEach(k => { if (k in extraDefaults() && isDefault(k, body.business[k])) delete body.business[k]; });
  CL.busy = CL.dirty = true; syncBadge();
  let r;
  const later = () => { CL.busy = false; CL.offline = true; syncBadge(); clearTimeout(CL.timer); CL.timer = setTimeout(push, Math.min(60000, 2000 * 2 ** (CL.retry++))); };
  const syncPath = CL.support ? `/admin/businesses/${CL.bid}/sync` : `/businesses/${CL.bid}/sync`;
  try { r = await api('POST', syncPath, body); } catch { return later(); }
  if (r.status >= 500 || r.status === 429 || r.status === 408) return later();
  CL.busy = false; CL.offline = false; CL.retry = 0;
  if (r.status === 401) return expired();
  if (r.status !== 200) {
    const m = r.body?.message || t('syncFail');
    if (CL.rej !== m) { CL.rej = m; toast(r.body?.message ? `${t('syncFail')} ${m}` : m); }
    syncBadge(); renderAcct(); return;
  }
  CL.rej = null; CL.last = cur;
  if (body.business) CL.unset = (CL.unset || []).filter(k => !(k in body.business));
  cacheCloud();
  if (diffRows(CL.last, snapRows(), TABLES)) return push();
  CL.dirty = false; syncBadge();
}
const uiBusy = () => {
  const a = document.activeElement;
  return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !$('#onb').hidden || !$('#acct').hidden || !$('#drawerBg').hidden || !$('#cmdBg').hidden || !!drag || !!undoFn;
};
async function pull(force) {
  if (!CL?.token || !CL.bid) return;
  if (!force && (CL.busy || CL.dirty)) return;
  let r;
  const statePath = CL.support ? `/admin/businesses/${CL.bid}/state` : `/businesses/${CL.bid}/state`;
  try { r = await api('GET', statePath); } catch { CL.offline = true; syncBadge(); return; }
  CL.offline = false; syncBadge();
  if (r.status === 401) return expired();
  if (r.status !== 200) { if (r.status === 404) { toast(t('bizGone')); if (!CL.support) signOut(); } return; }
  if (!force && (CL.busy || CL.dirty)) return;
  const raw = JSON.stringify(r.body);
  if (!force && (raw === CL.raw || uiBusy())) return;
  CL.raw = raw; applyState(r.body);
}
// Settings an older server silently dropped. It now lists the ones it has never been
// given ("unset"); if this device still holds real values for them, send those.
const extraDefaults = () => ({ themePreset: 'editorial', cancelH: 24, intakeOn: true, brandCopy: emptyCopy(), faqs: [], commMap: {}, promos: [], reviews: [], templates: {} });
const isDefault = (k, v) => JSON.stringify(v) === JSON.stringify(extraDefaults()[k]);
function resetExtras() {
  themePreset = 'editorial'; cancelH = 24; intakeOn = true; brandCopy = emptyCopy(); FAQS = []; commMap = {}; PROMOS = []; REVIEWS = []; TPL = {};
}
function rescueUnset() {
  const b = JSON.parse(CL.last.business), keep = CL.unset.filter(k => k in extraDefaults() && !isDefault(k, b[k]));
  if (!keep.length) return;
  keep.forEach(k => { delete b[k]; });
  CL.last.business = JSON.stringify(b); CL.dirty = true;
  clearTimeout(CL.timer); CL.timer = setTimeout(push, 500);
}
function applyState(s) {
  const sameBiz = !!CL.last;
  if (!sameBiz) resetExtras(); // never carry one business's settings into another
  if (undoFn) { undoFn = null; $('#toast').hidden = true; }
  CL.rej = null;
  fromState(s); CL.slug = s.business.slug; CL.last = snapRows(); CL.dirty = false;
  CL.unset = Array.isArray(s.business.unset) ? s.business.unset : [];
  if (sameBiz && !CL.support) rescueUnset();
  cacheCloud();
  if (selAppt != null && !APPTS.some(a => a.id === selAppt)) selAppt = null;
  bk.cart = bk.cart.filter(c => (c.k === 'b' ? BUN.some(b => b.id === c.id) : SVC.some(x => x.id === c.id)));
  if (bk.staff !== 'any' && !STAFF.some(x => x.id === bk.staff)) bk.staff = 'any';
  if (calStaff !== 'all' && !STAFF.some(x => x.id === calStaff)) calStaff = 'all';
  if (openCli && !CLIENTS.some(c => c.id === openCli)) openCli = null;
  renderAll(); syncBadge();
}
function expired() { if (!CL) return; CL.token = null; CL.expired = true; saveAuth(); syncBadge(); toast(t('expired')); openAcct(); }
function signOut() {
  if (CL?.token) api('POST', '/auth/logout').catch(() => {});
  try { localStorage.removeItem('cita-cloud-auth'); localStorage.removeItem('cita-cloud-v1'); } catch {}
  location.href = location.pathname;
}
async function leave() {
  if (CL?.dirty) await push();
  if (CL?.dirty && !confirm(t('leaveUnsaved'))) return;
  signOut();
}
async function connect(token, user) {
  const prev = CL;
  CL = { token, user, bid: null, slug: null, last: null, busy: false, dirty: false, retry: 0, list: [] };
  const me = await api('GET', '/me');
  if (me.status !== 200) throw new Error('me');
  CL.list = me.body.businesses;
  if (prev?.bid && prev.last && CL.list.some(b => b.id === prev.bid)) {
    Object.assign(CL, { bid: prev.bid, slug: prev.slug, last: prev.last });
    saveAuth(); await push(); if (!CL.dirty) await pull(true); toast(t('loggedIn')); return;
  }
  if (CL.list.length) { CL.bid = CL.list[0].id; saveAuth(); veil(true); await pull(true); veil(false); toast(t('loggedIn')); return; }
  const c = await api('POST', '/businesses', { type: curType(), name: (BRAND.name || '').trim() || t('myBiz'), blank: true });
  if (c.status !== 201) throw new Error('create');
  Object.assign(CL, { bid: c.body.business.id, slug: c.body.business.slug, list: [{ id: c.body.business.id, name: BRAND.name, slug: c.body.business.slug }], last: emptyRows() });
  saveAuth(); globalize(); selAppt = null; renderAll();
  await push(); if (CL.dirty) return;
  await pull(true); toast(t('uploaded'));
}
function syncBadge() {
  saveWarn();
  const b = $('#acctBtn');
  if (!b) return;
  const st = !CL ? 'off' : !CL.token ? 'exp' : CL.offline ? 'offline' : CL.rej ? 'rej' : (CL.busy || CL.dirty) ? 'saving' : 'saved';
  const pending = CL?.last && (st === 'offline' || st === 'saving' || st === 'rej') ? diffRowsCount(CL.last, snapRows(), TABLES) : 0;
  const baseLbl = t({ off: 'cloudSync', exp: 'signIn', offline: 'offlineS', rej: 'notSaved', saving: 'saving', saved: 'saved' }[st]);
  b.dataset.st = st;
  $('#acctL').textContent = pending > 0 ? `${baseLbl} (${pending})` : baseLbl;
  b.setAttribute('aria-label', st === 'off' ? `${t('cloudSync')}: ${t('signIn')}` : st === 'exp' ? t('signIn') : `${t('acct')}: ${baseLbl}${pending ? ' · ' + tf('pendingN', { n: pending }) : ''}`);
  if (!$('#acct').hidden && CL?.token) { const s = $('#acctSync'); if (s) s.textContent = syncText(); }
}
const syncText = () => {
  if (!CL?.token) return '';
  const pending = CL.last ? diffRowsCount(CL.last, snapRows(), TABLES) : 0;
  if (CL.offline) return pending ? `${t('offline')} (${tf('pendingN', { n: pending })})` : t('offline');
  if (CL.rej) return t('notSaved');
  if (CL.busy || CL.dirty) return pending ? `${t('saving')} (${tf('pendingN', { n: pending })})` : t('saving');
  return t('saved');
};
function veil(on2, text) { const v = $('#veil'); v.hidden = !on2; if (on2) v.innerHTML = `<p>${esc(text || t('loading'))}</p>`; }

/* ---------- overlay focus trap & inert manager ---------- */
function activeOverlayEl() {
  for (const id of ['#acct', '#onb', '#cmdBg', '#drawerBg', '#moreSheet', '#modal']) {
    const el = $(id);
    if (el && !el.hidden) return el;
  }
  return null;
}
function syncOverlays() {
  const ov = activeOverlayEl();
  const mobileDetailOpen = mode === 'dash' && isPhone() && (!!selAppt || !!sideForm);
  ['.bar', '#site', '#dash', '#bnav'].forEach(sel => {
    const el = $(sel);
    if (el) el.inert = !!ov;
  });
  document.body.classList.toggle('sheet-open', !!ov || mobileDetailOpen);
}
function trapFocus(e) {
  if (e.key !== 'Tab') return;
  const ov = activeOverlayEl();
  if (!ov) return;
  const focusables = [...ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null || getComputedStyle(el).position === 'fixed');
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first || !ov.contains(document.activeElement)) { e.preventDefault(); last.focus(); }
  } else if (document.activeElement === last || !ov.contains(document.activeElement)) {
    e.preventDefault(); first.focus();
  }
}

/* account dialog */
const acctUI = { tab: 'in', err: '', msg: '', busy: false, email: '', resetToken: '' };
const pubUrl = s => `${location.origin}${location.pathname}?b=${encodeURIComponent(s)}${apiBase() !== DEFAULT_API ? '&api=' + encodeURIComponent(apiBase()) : ''}`;
function openAcct() {
  if (PUB) return;
  if ($('#acct').hidden) lastFocus = document.activeElement;
  $('#acct').hidden = false;
  syncOverlays(); renderAcct(); $('#acctT')?.focus();
}
function closeAcct() {
  if ($('#acct').hidden) return;
  $('#acct').hidden = true;
  syncOverlays(); lastFocus?.focus?.(); lastFocus = null;
}
function renderAcct() {
  const el = $('#acct');
  if (el.hidden) return;
  let b;
  const srvDetails = `<details${apiBase() ? '' : ' open'} style="margin:4px 0 10px"><summary class="small">${t('server')}</summary><label class="field"><span class="small mute">${t('serverP')}</span><input id="ac-api" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(apiBase())}"></label></details>`;
  const legalHtml = `<p class="small mute" style="margin-top:12px">${esc(t('legalAgree'))} <a href="./terms.html?lang=${L}" target="_blank" rel="noopener">${esc(t('termsLbl'))}</a> &amp; <a href="./privacy.html?lang=${L}" target="_blank" rel="noopener">${esc(t('privacyLbl'))}</a>.</p>`;
  if (CL?.token && acctUI.tab !== 'reset') {
    b = `<h2 id="acctT" tabindex="-1">${t(CL.rej ? 'notSaved' : 'acctOnH')}</h2><p class="mute">${esc(CL.rej ? CL.user.email : tf('acctOn', { email: CL.user.email }))}</p>
    <p class="small mute" id="acctSync" role="status">${syncText()}</p>
    ${CL.rej ? `<div class="warn"><p class="small" style="margin-top:0">${t('rejP')}<br><b>${esc(CL.rej)}</b></p><div class="acts"><button class="btn" data-act="retrySync">${t('retry')}</button><button class="btn ghost" data-act="dropEdits">${t('dropEdits')}</button></div></div>` : ''}
    <h3>${t('link')}</h3><p class="small" style="word-break:break-all">${esc(bookUrl())}</p>
    <div class="chips"><button class="chip sm" data-act="copy" data-v="link">${t('copy')}</button><a class="chip sm" href="${esc(bookUrl())}" target="_blank" rel="noopener">${t('openLink')}</a></div>
    ${CL.list.length > 1 ? `<h3>${t('yourBiz')}</h3><div class="chips">${CL.list.map(x => `<button class="chip sm" data-act="pickBiz" data-v="${esc(x.id)}" aria-pressed="${x.id === CL.bid}">${esc(x.name)}</button>`).join('')}</div>` : ''}
    <button class="btn ghost" data-act="signOut" style="margin-top:18px">${t('signOut')}</button>`;
  } else if (acctUI.tab === 'forgot') {
    b = `<h2 id="acctT" tabindex="-1">${esc(t('forgotH'))}</h2><p class="mute">${esc(t('forgotP'))}</p>
    <form id="acctForm" novalidate><label class="field">${t('email')}<input id="ac-email" type="email" autocomplete="email" inputmode="email" value="${esc(acctUI.email || CL?.user?.email || '')}"></label>
    ${srvDetails}
    ${acctUI.err ? `<p class="small" role="alert" style="color:var(--cink);font-weight:600">${esc(acctUI.err)}</p>` : ''}
    ${acctUI.msg ? `<p class="small" role="status" style="color:var(--ok);font-weight:600">${esc(acctUI.msg)}</p>` : ''}
    <button class="btn" style="width:100%" type="submit"${acctUI.busy ? ' disabled' : ''}>${acctUI.busy ? t('wait') : esc(t('forgotBtn'))}</button></form>
    <p style="margin-top:12px"><button type="button" class="chip sm" data-act="acctTab" data-v="in">${esc(t('forgotBack'))}</button></p>`;
  } else if (acctUI.tab === 'reset') {
    b = `<h2 id="acctT" tabindex="-1">${esc(t('resetH'))}</h2><p class="mute">${esc(t('resetP'))}</p>
    <form id="acctForm" novalidate><label class="field">${esc(t('resetPassNew'))}<input id="ac-pass" type="password" autocomplete="new-password"></label>
    <label class="field">${esc(t('resetPassConf'))}<input id="ac-pass2" type="password" autocomplete="new-password"></label>
    ${srvDetails}
    ${acctUI.err ? `<p class="small" role="alert" style="color:var(--cink);font-weight:600">${esc(acctUI.err)}</p>` : ''}
    <button class="btn" style="width:100%" type="submit"${acctUI.busy ? ' disabled' : ''}>${acctUI.busy ? t('wait') : esc(t('resetBtn'))}</button></form>
    <p style="margin-top:12px"><button type="button" class="chip sm" data-act="acctTab" data-v="in">${esc(t('forgotBack'))}</button></p>`;
  } else {
    const up = acctUI.tab === 'up';
    b = `<h2 id="acctT" tabindex="-1">${t('acctH')}</h2><p class="mute">${CL?.expired ? t('expired') : t('acctP')}</p>
    <div class="chips" role="group"><button class="chip sm" data-act="acctTab" data-v="in" aria-pressed="${!up}">${t('signIn')}</button><button class="chip sm" data-act="acctTab" data-v="up" aria-pressed="${up}">${t('signUp')}</button></div>
    <form id="acctForm" novalidate><label class="field">${t('email')}<input id="ac-email" type="email" autocomplete="email" inputmode="email" value="${esc(acctUI.email || CL?.user?.email || '')}"></label>
    <label class="field">${t('password')}<input id="ac-pass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
    ${up ? `<p class="small mute">${t('passHint')}</p>` : `<p style="margin:-4px 0 10px;text-align:right"><button type="button" class="small" data-act="acctTab" data-v="forgot" style="color:var(--cink);font-weight:600;text-decoration:underline">${esc(t('forgotPass'))}</button></p>`}
    ${srvDetails}
    ${acctUI.err ? `<p class="small" role="alert" style="color:var(--cink);font-weight:600">${esc(acctUI.err)}</p>` : ''}
    <button class="btn" style="width:100%" type="submit"${acctUI.busy ? ' disabled' : ''}>${acctUI.busy ? t('wait') : up ? t('signUp') : t('signIn')}</button></form>
    ${up ? `<p class="small mute" style="margin-top:12px">${t('upNote')}</p>${legalHtml}` : ''}`;
  }
  el.innerHTML = `<div class="obox abox" role="dialog" aria-modal="true" aria-labelledby="acctT"><div class="ohead"><span class="small mute" style="flex:1">${t('acct')}</span><button class="del" data-act="closeAcct" aria-label="${t('close')}">×</button></div><div class="obody">${b}</div></div>`;
}
async function doAuth() {
  const srv = ($('#ac-api')?.value || '').trim().replace(/\/+$/, '');
  acctUI.err = ''; acctUI.msg = '';
  if (!/^https?:\/\/\S+$/.test(srv)) { acctUI.err = t('needServer'); renderAcct(); $('#ac-api')?.focus(); return; }
  try { localStorage.setItem('cita-server', srv); } catch {}

  if (acctUI.tab === 'forgot') {
    const email = ($('#ac-email')?.value || '').trim();
    acctUI.email = email;
    if (!email || !email.includes('@')) { acctUI.err = t('forgotNeedEmail'); renderAcct(); $('#ac-email')?.focus(); return; }
    acctUI.busy = true; renderAcct();
    try {
      const r = await api('POST', '/auth/forgot-password', { email, lang: L }, false);
      if (r.status >= 300) { acctUI.err = r.body?.issues?.[0]?.message || r.body?.message || t('netErr'); return; }
      acctUI.msg = r.body?.message || t('forgotP');
    } catch { acctUI.err = t('netErr'); }
    finally { acctUI.busy = false; renderAcct(); }
    return;
  }

  if (acctUI.tab === 'reset') {
    const p1 = $('#ac-pass')?.value || '', p2 = $('#ac-pass2')?.value || '';
    if (p1.length < 8) { acctUI.err = t('resetPassShort'); renderAcct(); $('#ac-pass')?.focus(); return; }
    if (p1 !== p2) { acctUI.err = t('resetPassMatch'); renderAcct(); $('#ac-pass2')?.focus(); return; }
    acctUI.busy = true; renderAcct();
    try {
      const r = await api('POST', '/auth/reset-password', { token: acctUI.resetToken, password: p1 }, false);
      if (r.status >= 300) { acctUI.err = r.body?.issues?.[0]?.message || r.body?.message || t('netErr'); return; }
      acctUI.tab = 'in'; acctUI.resetToken = ''; acctUI.busy = false; closeAcct();
      await connect(r.body.token, r.body.user);
      toast(t('resetOk'));
    } catch { acctUI.err = t('netErr'); }
    finally { acctUI.busy = false; renderAcct(); syncBadge(); }
    return;
  }

  const email = $('#ac-email').value.trim(), password = $('#ac-pass').value;
  acctUI.email = email;
  if (!email || !password) { acctUI.err = t('needLogin'); renderAcct(); $(email ? '#ac-pass' : '#ac-email').focus(); return; }
  acctUI.busy = true; renderAcct();
  try {
    const r = await api('POST', '/auth/' + (acctUI.tab === 'up' ? 'signup' : 'login'), { email, password }, false);
    if (r.status >= 300) { acctUI.err = r.body?.issues?.[0]?.message || r.body?.message || t('netErr'); return; }
    acctUI.busy = false; closeAcct();
    await connect(r.body.token, r.body.user);
  } catch {
    acctUI.err = t('netErr');
    if (!CL?.bid) CL = null;
    veil(false);
    if ($('#acct').hidden) openAcct();
  } finally {
    acctUI.busy = false; renderAcct(); syncBadge();
  }
}
async function pickBiz(id) {
  if (!CL || id === CL.bid) return;
  if (CL.dirty) await push();
  if (CL.dirty) { toast(t('saveFirst')); return; }
  Object.assign(CL, { bid: id, last: null, raw: null });
  saveAuth(); closeAcct(); veil(true); bk = freshBk(); selAppt = null; await pull(true); veil(false);
}

/* public booking page (?b=slug) with feature parity */
const PS = { slots: {}, days: {}, quotes: {}, repeats: {}, pending: new Set(), loading: false, dep: 20 };
const pubItems = () => bk.cart.map(c => ({ type: c.k === 'b' ? 'bundle' : 'service', id: c.id }));
const pubQ = () => {
  const e = encodeURIComponent, st = bk.staff === 'any' ? '' : bk.staff;
  return `services=${bk.cart.filter(c => c.k !== 'b').map(c => e(c.id)).join(',')}&bundles=${bk.cart.filter(c => c.k === 'b').map(c => e(c.id)).join(',')}${st ? '&staffId=' + e(st) : ''}`;
};
// Redraw when an answer arrives, without losing the visitor's place in a field they are typing in.
function renderBookInPlace() {
  const a = document.activeElement, id = a?.closest?.('#book') ? a.id : '';
  const typing = id && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox', from = typing ? a.selectionStart : null, to = typing ? a.selectionEnd : null;
  renderBook();
  const b = id && document.getElementById(id);
  if (!b || b === document.activeElement) return;
  b.focus({ preventScroll: true });
  if (from != null) try { b.setSelectionRange(from, to); } catch {}
}
function pubGet(key, path, store) {
  if (PS.pending.has(key)) return;
  PS.pending.add(key);
  api('GET', `/public/${encodeURIComponent(PUB)}${path}`, null, false)
    .then(r => { store[key] = r.status === 200 ? r.body : null; }, () => { store[key] = null; })
    .finally(() => { PS.pending.delete(key); renderBookInPlace(); });
}
function pubSlots(date) {
  const key = date + '|' + pubQ(), r = PS.slots[key];
  if (r === undefined) { PS.loading = true; pubGet(key, `/availability?date=${date}&${pubQ()}`, PS.slots); return []; }
  return (r?.slots || []).map(x => ({ m: +x.start, staff: x.staffId, best: !!x.best, legs: x.legs?.map(l => ({ staff: l.staffId, start: l.start, dur: l.durationMin })) }));
}
function pubFirstDay(days) {
  const key = pubQ(), r = PS.days[key];
  if (r === undefined) { pubGet(key, `/availability/days?days=28&from=${T}&${key}`, PS.days); return undefined; }
  return r?.days?.find(x => x.slots > 0)?.date || days[0];
}
const pubQuoteBody = buyPkgId => {
  const d = bk.phone.replace(/\D/g, '');
  return {
    items: pubItems(), phone: d.length >= 10 ? bk.phone : undefined,
    giftCode: bk.giftCode || undefined, promoCode: bk.promoCode || undefined,
    refBy: refCode(), usePackage: !!bk.usePkg,
    buyPackageId: buyPkgId,
    ...(offPeakPctAt(bk.date, bk.start) > 0 ? { date: bk.date, start: bk.start } : {})
  };
};
const askQuote = body => api('POST', `/public/${encodeURIComponent(PUB)}/quote`, body, false)
  .then(r => (r.status === 200 && r.body?.quote) || null, () => null);
function pubPricing() {
  const lines = cartLines();
  // List prices only, until the server answers.
  const est = calcBookingPricing({
    lines, cartIds: cartSvcIds(), pkgs: PKGS, packagesOn: on('packages'),
    depositOn: on('deposit'), depositPct: PS.dep, svcById: svc
  });
  PS.refOk = false;
  if (!lines.length) return est;
  const buyId = bk.buyPkg && est.buyPkgOpt ? est.buyPkgOpt.p.id : undefined;
  const body = pubQuoteBody(buyId), key = JSON.stringify(body), q = PS.quotes[key];
  if (q === undefined) {
    if (!PS.pending.has(key)) {
      PS.pending.add(key);
      askQuote(body).then(x => { PS.quotes[key] = x; }).finally(() => {
        PS.pending.delete(key);
        renderBookInPlace();
      });
    }
    return { ...est, priceState: 'checking' };
  }
  if (!q) return { ...est, priceState: 'unsure' };
  const pr = serverPricing(est, q, {
    clientName: bk.name.trim(), promoCode: bk.promoCode, wantBuyPkg: !!buyId,
    depositOn: on('deposit'), depositPct: PS.dep
  });
  if (bk.giftCode && q.giftError) { bk.codeErr = 'bad'; bk.giftCode = null; }
  if (pr.promoRejected) { bk.codeErr = 'bad'; bk.promoCode = null; }
  if (pr.buyPkgRejected) { bk.buyPkg = false; toast(t('pkgNoOnline')); }
  if (!q.package) bk.usePkg = false;
  PS.refOk = pr.refDiscAmt > 0;
  return pr;
}
// Visitors never receive the list of codes, so the server says whether one works.
async function pubApplyCode(code) {
  const q = await askQuote({ ...pubQuoteBody(), giftCode: undefined, promoCode: code });
  if (!q) { toast(t('netErr')); return; }
  if (q.promoCents > 0) { bk.promoCode = code; bk.codeIn = ''; }
  else if (q.promoError === 'promo_min_spend') { bk.codeErr = 'min_spend'; bk.promoNeedMin = q.promoMinCents / 100; }
  else { bk.giftCode = code; bk.codeIn = ''; }
  renderBook();
}
function pubRepeats(date, startM, every) {
  const key = `date=${date}&start=${startM}&recur=${every}&${pubQ()}`, r = PS.repeats[key];
  if (r === undefined) { pubGet(key, `/availability/repeat?${key}`, PS.repeats); return []; }
  return r?.visits || [];
}
async function confirmPub() {
  const btn = $('#confirmBtn');
  if (btn) { btn.disabled = true; btn.textContent = t('wait'); }
  const noteParts = [];
  if (bk.intakeTags.length) noteParts.push(bk.intakeTags.join(', '));
  if (bk.intake.trim()) noteParts.push(bk.intake.trim());
  if (intakeOn && bk.waiver) noteParts.push(`✓ ${t('waiverSigned')} (${T})`);
  const note = noteParts.join(' · ') || undefined;
  // Ask again right before booking, so nobody confirms a price that has since gone up.
  const shown = bkPricing(), body = pubQuoteBody(bk.buyPkg && shown.buyPkgOpt ? shown.buyPkgOpt.p.id : undefined);
  const fresh = await askQuote(body);
  if (fresh) PS.quotes = { [JSON.stringify(body)]: fresh }; // older quotes may hold the old price
  const pr = bkPricing();
  if (fresh && toCents(pr.total) > toCents(shown.total)) { toast(tf('priceChanged', { p: $$(pr.total) })); renderBook(); return; }
  let r;
  try {
    r = await api('POST', `/public/${encodeURIComponent(PUB)}/bookings`, {
      items: pubItems(), date: bk.date, start: bk.start,
      staffId: bk.staff === 'any' ? null : bk.staff,
      name: bk.name.trim(), phone: bk.phone.trim(), email: bk.email.trim() || undefined, lang: bk.rlang || L, remind: bk.remind,
      giftCode: bk.giftCode || undefined, promoCode: pr.promoObj?.code || undefined,
      refBy: refCode(), recur: bk.recur !== 'none' ? bk.recur : undefined,
      usePackage: !!bk.usePkg, buyPackageId: bk.buyPkg && pr.buyPkgOpt ? pr.buyPkgOpt.p.id : undefined,
      waiver: !!bk.waiver, note
    }, false);
  } catch { r = null; }
  PS.slots = {}; PS.days = {}; PS.quotes = {}; PS.repeats = {};
  if (r?.status === 201) {
    const x = r.body.booking, q = r.body.quote || {}, ref = pr.refDiscAmt > 0 ? matchedReferrer() : null;
    bk.done = {
      id: x.id, staff: x.staff.id, date: x.date, start: x.start, dur: x.durationMin,
      items: x.serviceIds, itemNames: x.itemNames, label: x.label,
      price: x.priceCents / 100, deposit: x.depositCents / 100,
      loyAmt: x.loyaltyCents / 100, offPeakAmt: (q.offPeakCents || 0) / 100,
      promoUsed: pr.promoObj && q.promoCents ? { code: pr.promoObj.code, amt: q.promoCents / 100 } : null,
      refDiscAmt: (q.refDiscCents || 0) / 100, refName: ref?.name || '',
      pkgBought: x.packageBought ? { name: x.packageBought.name } : null,
      ...(x.legs ? { chainStaff: x.staff.name, chainSummary: x.legs.map(l => `${fmtT(l.start)} ${l.name}`).join(' · ') } : {}),
      ...(x.repeats?.length ? { recurDates: [x.date, ...x.repeats.map(v => v.date)] } : {}),
      shownPrice: toCents(x.priceCents / 100) > toCents(pr.total) ? pr.total : null,
      pkgUsed: x.packageUsed ? { amt: q.packageCents / 100 } : null,
      giftUsed: x.giftCode ? { code: x.giftCode, amt: (q.gift?.amountCents || 0) / 100 } : null,
      remind: x.remind, msgText: r.body.reminder, mt: x.manageToken || null
    };
    renderBook(); renderCartBar();
    if (isPhone()) $('#book').scrollIntoView({ block: 'start' });
  } else {
    toast(r?.body?.message || t('netErr'));
    if (r?.body?.error === 'slot_taken' || r?.body?.error === 'too_soon') bk.start = null;
    renderBook();
  }
}
async function pubWaitlist() {
  if (!bk.wn.trim()) { $('#w-name')?.focus(); toast(t('wlNeedInfo')); return; }
  if (bk.wp.replace(/\D/g, '').length < 10) { $('#w-phone')?.focus(); toast(t('needPhone')); return; }
  const r = await api('POST', `/public/${encodeURIComponent(PUB)}/waitlist`, { items: pubItems(), date: bk.date, name: bk.wn.trim(), phone: bk.wp.trim(), email: bk.we.trim() || undefined, lang: bk.rlang || L }, false).catch(() => null);
  if (r?.status === 201) { bk.wl = 'done'; renderBook(); } else toast(r?.body?.message || t('netErr'));
}
async function pubGift(to, from) {
  const r = await api('POST', `/public/${encodeURIComponent(PUB)}/gift-cards`, { amountCents: gAmt * 100, toName: to, fromName: from || undefined }, false).catch(() => null);
  if (r?.status === 201) { lastGift = { code: r.body.giftCard.code, amt: gAmt, bal: gAmt, to, from, pending: true }; renderGift(); } else toast(r?.body?.message || t('netErr'));
}
function fromPublic(p) {
  p = clean(p);
  const b = p.business;
  BRAND = {
    type: b.type, name: b.name, area: b.area, address: realAddr(b.address), phone: realPhone(b.phone), color: b.color,
    feat: { ...noFeats(), ...b.features }, disc: normDisc(b.discounts),
    plan: normalizePlan(b.plan || 'Pro'),
    billingStatus: 'active',
    // the server says what this business may use; an older server doesn't, and then nothing is hidden
    planOverrides: b.can && typeof b.can === 'object' ? { ...b.can } : { ...Object.fromEntries(GATED_FEATURES.map(f => [f, true])), removeBranding: b.removeBranding === true },
    sample: false,
    paused: b.status === 'paused'
  };
  PROMOS = [];
  if (b.themePreset && THEMES[b.themePreset]) themePreset = b.themePreset;
  if (typeof b.cancelH === 'number') cancelH = clamp(b.cancelH, 0, 168);
  if (typeof b.intakeOn === 'boolean') intakeOn = b.intakeOn;
  if (b.brandCopy && typeof b.brandCopy === 'object') brandCopy = normCopy(b.brandCopy);
  if (Array.isArray(b.faqs)) FAQS = normFaqs(b.faqs);
  if (Array.isArray(b.promos)) PROMOS = b.promos.map(x => ({ id: x.id || rid('prm'), code: x.code, type: x.promoType === 'flat' ? 'flat' : 'pct', val: +x.val || 0, minSpend: +x.minSpend || 0, active: x.active !== false, uses: +x.uses || 0 }));
  if (Array.isArray(b.reviews)) REVIEWS = b.reviews.map(r => ({ id: r.id || 'rv' + Date.now(), apptId: r.apptId || null, name: r.name || '', rating: clamp(r.rating || 5, 1, 5), text: r.text || '', svc: r.svc || '' }));
  HOURS = copyHours(b.hours); LOY = b.loyalty ? { n: b.loyalty.visits, p: b.loyalty.pct } : { n: 10, p: 50 }; PS.dep = b.depositPct || 0;
  CATS = p.categories.map(c => ({ id: c.id, en: c.en, es: c.es }));
  STAFF = p.staff.map(x => ({ id: x.id, name: x.name, c: x.color, does: [...x.categoryIds], hours: x.hours ? copyHours(x.hours) : null, timeOff: Array.isArray(x.timeOff) ? [...x.timeOff] : [] }));
  SVC = p.services.map(x => ({ id: x.id, cat: x.categoryId, en: x.en, es: x.es, price: x.priceCents / 100, dur: x.durationMin, buf: x.bufferMin, addon: x.addon }));
  BUN = p.bundles.map(x => ({ id: x.id, en: x.en, es: x.es, items: [...x.serviceIds], off: x.discountPct }));
  PKGS = p.packages.map(x => ({ id: x.id, en: x.en, es: x.es, svc: x.serviceId, n: x.sessions, price: x.priceCents / 100 }));
  PHOTOS = p.photos.filter(x => x.image).map(x => ({ img: x.image, id: x.id, staff: x.staffId, cap: x.caption }));
  CLIENTS = []; APPTS = []; GIFTS = []; WAIT = [];
}
async function startPublic() {
  document.body.classList.add('pub'); mode = 'site'; veil(true);
  let r; try { r = await api('GET', `/public/${encodeURIComponent(PUB)}`, null, false); } catch { r = null; }
  if (r?.status !== 200) { veil(true, r?.status === 404 ? t('pubErr') : t('netErr')); return; }
  fromPublic(r.body); document.title = BRAND.name; veil(false);
  applyDeepLinks();
  renderAll();
}
async function startCloud(auth) {
  CL = { ...auth, last: null, busy: false, dirty: false, retry: 0, list: auth.list || [] };
  const c = readJ('cita-cloud-v1');
  if (c?.data && c.bid === CL.bid && c.last) {
    ({ HOURS, CATS, STAFF, APPTS, SVC, BUN, PKGS, LOY, CLIENTS, GIFTS, PHOTOS, WAIT, BRAND } = c.data);
    if (Array.isArray(c.data.PROMOS)) PROMOS = c.data.PROMOS;
    if (c.data.themePreset && THEMES[c.data.themePreset]) themePreset = c.data.themePreset;
    if (typeof c.data.cancelH === 'number') cancelH = clamp(c.data.cancelH, 0, 168);
    if (typeof c.data.intakeOn === 'boolean') intakeOn = c.data.intakeOn;
    if (c.data.commMap && typeof c.data.commMap === 'object') commMap = { ...c.data.commMap };
    if (Array.isArray(c.data.REVIEWS)) REVIEWS = c.data.REVIEWS;
    if (Array.isArray(c.data.FAQS)) FAQS = normFaqs(c.data.FAQS);
    if (c.data.brandCopy && typeof c.data.brandCopy === 'object') brandCopy = normCopy(c.data.brandCopy);
    TPL = c.data.TPL; // undefined when an older version saved this
    HOURS = copyHours(HOURS); dropSampleContact(); CL.last = unpackRows(c.last);
    CL.unset = Array.isArray(c.unset) ? c.unset : Object.keys(extraDefaults());
    applyDeepLinks();
    renderAll(); syncBadge();
    if (!CL.token) { CL.expired = true; return; }
    CL.dirty = !!diffRows(CL.last, snapRows(), TABLES); await push(); await pull(false);
  } else {
    renderAll(); syncBadge();
    if (!CL.token) { CL.expired = true; return; }
    veil(true); await pull(true); veil(false);
    applyDeepLinks();
    renderAll();
  }
  backFromPay();
}
/** Stripe sends the owner back here. The plan changes when Stripe tells the server, a moment later. */
function backFromPay() {
  const how = QS.get('billing');
  if (!how || !CL?.token) return;
  history.replaceState(null, '', location.pathname);
  mode = 'dash'; dtab = 'set'; renderAll(); loadBill(true);
  if (how !== 'done') return;
  toast(t('payThanks'));
  [3000, 8000, 20000].forEach(ms => setTimeout(() => { if (!CL?.dirty && !CL?.busy) pull(true); loadBill(true); }, ms));
}

function rollDay() {
  const n = new Date(); n.setHours(0, 0, 0, 0);
  if (ymd(n) === T || uiBusy()) return;
  const was = T; today = n; T = ymd(n);
  if (calDate === was) { calDate = T; selAppt = null; sideForm = null; }
  if (bk.date && bk.date < T) { bk.date = null; bk.start = null; }
  PS.slots = {}; PS.days = {};
  renderAll();
}
setInterval(() => { if (document.hidden) return; rollDay(); if (CL) pull(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) return; rollDay(); if (CL) pull(false); });
addEventListener('online', () => { if (CL) { CL.retry = 0; push(); } });
document.addEventListener('submit', e => { if (e.target.id === 'acctForm') { e.preventDefault(); doAuth(); } });

/* ---------- booking funnel helpers ---------- */
const cartSvcIds = () => bk.cart.flatMap(c => (c.k === 'b' ? (BUN.find(b => b.id === c.id)?.items || []) : [c.id]));
const cartLines = () => bk.cart.map(c => {
  if (c.k === 'b') { const b = BUN.find(x => x.id === c.id); return b && { c, name: nm(b), price: bunPrice(b), dur: bunDur(b) }; }
  const s = svc(c.id); return s && { c, name: nm(s), price: s.price, dur: s.dur, addon: !!s.addon };
}).filter(Boolean);
const eligible = () => STAFF.filter(s => canDo(s, cartSvcIds()));
const matchClientByPhone = ph => {
  const d = (ph || '').replace(/\D/g, '');
  return d.length >= 10 ? CLIENTS.find(x => x.phone.replace(/\D/g, '') === d) : null;
};
const periodOf = m => (m < 720 ? 'morn' : m < 1020 ? 'aft' : 'eve');

function matchedReferrer() {
  const code = refCode();
  if (!code) return null;
  // Visitors can't see the client list, so on a public page only the server can confirm a referral.
  if (PUB) return PS.refOk ? { id: null, name: cap1(code) } : null;
  return CLIENTS.find(c => refSlugOf(c) === code.toLowerCase()) || null;
}

function bundleUpgradeOpt() {
  return domainBundleUpgradeOpt({ cart: bk.cart, cartIds: cartSvcIds(), bundles: BUN, bundlesOn: on('bundles'), svcById: svc });
}
function smartAddons() {
  return domainSmartAddons({ cartIds: cartSvcIds(), services: SVC, staffList: STAFF, svcById: svc });
}
const addonsInCart = () => domainAddonsFor({ cartIds: cartSvcIds(), services: SVC, staffList: STAFF, svcById: svc });
function tidyCart() {
  bk.cart = dropLoneAddons({ cart: bk.cart, svcById: svc, itemsOf: c => (c.k === 'b' ? BUN.find(b => b.id === c.id)?.items || [] : [c.id]) });
}
function buildChainGroups() {
  if (!canUse('chaining')) return null;
  return domainBuildChainGroups({ svcIds: cartSvcIds(), svcById: svc, staffList: STAFF });
}
function chainAt(groups, date, startM) {
  return domainChainAt({ groups, date, start: startM, staffList: STAFF, businessHours: HOURS, appts: APPTS, svcById: svc, buf: BUF });
}
function chainSlots(groups, date) {
  if (PUB) return pubSlots(date);
  const now = new Date();
  return domainChainSlots({ groups, date, staffList: STAFF, businessHours: HOURS, appts: APPTS, svcById: svc, todayStr: T, nowMin: now.getHours() * 60 + now.getMinutes(), buf: BUF });
}
function slots(date, dur, ids, own = 0) {
  if (PUB) return pubSlots(date);
  const now = new Date();
  return computeSlots({ date, dur, own, staffIds: ids, staffList: STAFF, businessHours: HOURS, appts: APPTS, todayStr: T, nowMin: now.getHours() * 60 + now.getMinutes(), buf: BUF });
}
function recurPlan(baseDate, startM, dur, ids, cadence) {
  if (PUB) return pubRepeats(baseDate, startM, cadence);
  const now = new Date();
  return domainRecurPlan({ baseDate, start: startM, dur, own: bufOf(cartSvcIds()), staffIds: ids, cadence, staffList: STAFF, businessHours: HOURS, appts: APPTS, todayStr: T, nowMin: now.getHours() * 60 + now.getMinutes(), buf: BUF });
}

function nextStudioOpen() {
  if (!SVC.length || !team().length) return t('todayB');
  if (PUB) {
    for (let i = 0; i < 7; i++) {
      const d = ymd(addDays(today, i));
      if (HOURS[parse(d).getDay()]) return d === T ? t('todayB') : fmtD(d, { weekday: 'short', day: 'numeric' });
    }
    return t('todayB');
  }
  const minDur = Math.min(...mainSvc().map(s => s.dur || 45), 45);
  for (let i = 0; i < 7; i++) {
    const d = ymd(addDays(today, i));
    if (!HOURS[parse(d).getDay()]) continue;
    const sl = slots(d, minDur, team().map(s => s.id));
    if (sl.length) return `${d === T ? t('todayB') : fmtD(d, { weekday: 'short', day: 'numeric' })}, ${fmtT(sl[0].m)}`;
  }
  return t('todayB');
}

function bkPricing() {
  if (PUB) return pubPricing();
  const lines = cartLines(), ids = cartSvcIds();
  const matched = matchClientByPhone(bk.phone) || curClient();
  const visits = matched ? cliStats(matched).visits : 0;
  const pr = calcBookingPricing({
    lines, cartIds: ids, matchedClient: matched, pkgs: PKGS, packagesOn: on('packages'),
    usePkg: bk.usePkg, buyPkg: bk.buyPkg, offPeakPct: offPeakPctAt(bk.date, bk.start),
    loyaltyOn: on('loyalty'), loyalty: LOY, clientVisits: visits,
    promos: canUse('promos') ? PROMOS : [], promoCode: bk.promoCode, refReferrer: matchedReferrer(),
    useRefCredit: bk.useRefCredit, giftsOn: on('gifts'), gifts: GIFTS, giftCode: bk.giftCode,
    depositOn: on('deposit'), depositPct: 20, svcById: svc
  });
  if (!pr.pkgOpt) bk.usePkg = false;
  if (!pr.buyPkgOpt) bk.buyPkg = false;
  if (!pr.refCreditAvail) bk.useRefCredit = false;
  return pr;
}

const lgLoc = lg => (lg === 'es' ? 'es-US' : 'en-US');
const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const manageUrl = token => `${location.origin}${location.pathname}?manage=${token}${apiBase() !== DEFAULT_API ? '&api=' + encodeURIComponent(apiBase()) : ''}`;
// A visit from before private links existed gets one the first time it is needed.
function tokenOf(a) {
  if (!a.mt && !PUB && !CL) { a.mt = newToken(); saveData(); }
  return a.mt || '';
}
/** Fields every new visit starts with. */
const tracked = ids => ({ buf: bufOf(ids), mt: newToken(), remAt: null, okAt: null });
const moved = { remAt: null, okAt: null };
const firstName = c => (c?.name || '').trim().split(' ')[0];

/** kind: confirmation, reminder or review */
function msg(a, kind = 'reminder') {
  if (a.msgText) return a.msgText;
  const c = CLIENTS.find(x => x.id === a.client), s = staffOf(a.staff), lg = c?.lang || 'en';
  const d = parse(a.date).toLocaleDateString(lgLoc(lg), { weekday: 'long', month: 'long', day: 'numeric' });
  const tm = new Date(2000, 0, 1, 0, a.start).toLocaleTimeString(lgLoc(lg), { hour: 'numeric', minute: '2-digit' });
  const what = a.label ? (a.label[lg] || a.label.en) : a.items.every(i => svc(i)) ? a.items.map(i => svc(i)?.[lg] || svc(i)?.en || '').join(' + ') : a.itemNames ? (a.itemNames[lg] || a.itemNames.en) : '';
  const token = tokenOf(a);
  return fillTemplate(templateText(TPL, kind, lg), { client: firstName(c), business: BRAND.name, staff: s.name, service: what, date: d, time: tm, manageLink: token ? manageUrl(token) : bookUrl() });
}
const waOrSms = (a, c, text, kind) => (a.remind === 'sms'
  ? `<a class="cp" href="${esc(smsLink(c.phone, text))}" data-act="sentMsg" data-k="${kind}" data-v="${esc(a.id)}">${t('sendSms')}</a>`
  : `<a class="wa-btn" href="${esc(waLink(c.phone, text))}" target="_blank" rel="noopener" data-act="sentMsg" data-k="${kind}" data-v="${esc(a.id)}">${WA_IC}${t('sendWa')}</a>`);
/** Reminder status of a visit, as a small badge. */
function remBadge(a, cls = '') {
  const st = reminderState(a, T);
  if (!st) return '';
  const mark = { none: '○', reminded: '✓', confirmed: '✓✓', client_cancelled: '✕' }[st];
  return `<span class="rb rb-${st} ${cls}" title="${esc(t('rb_' + st))}"><i aria-hidden="true">${mark}</i><em>${esc(t('rb_' + st))}</em></span>`;
}
function offerMsg(w) {
  const first = w.name.split(' ')[0], d = parse(w.date).toLocaleDateString(lgLoc(w.lang), { weekday: 'long', month: 'long', day: 'numeric' });
  return w.lang === 'es'
    ? `¡Hola ${first}! Se liberó un espacio en ${BRAND.name} el ${d} para ${w.what.es}. Responde SÍ y te lo reservamos.`
    : `Hi ${first}! A spot just opened at ${BRAND.name} on ${d} for ${w.what.en}. Reply YES and we'll book you in.`;
}

/* ---------- deep links ---------- */
function applyDeepLinks() {
  const refP = QS.get('ref');
  if (refP && /^[\w-]{1,32}$/.test(refP)) {
    activeRefSlug = refP;
    try { sessionStorage.setItem('cita-ref', refP); } catch {}
  } else if (!activeRefSlug) {
    try { activeRefSlug = sessionStorage.getItem('cita-ref') || null; } catch {}
  }
  const svcP = QS.get('svc');
  const bunP = QS.get('bundle');
  const staffP = QS.get('staff');
  let touched = false;
  if (svcP) {
    svcP.split(',').map(x => x.trim()).filter(Boolean).forEach(id => {
      if (svc(id) && !bk.cart.some(c => c.k === 's' && c.id === id)) {
        bk.cart.push({ k: 's', id }); touched = true;
      }
    });
  }
  if (bunP) {
    const b = BUN.find(x => x.id === bunP);
    if (b && on('bundles') && !bk.cart.some(c => c.k === 'b' && c.id === b.id)) {
      bk.cart.push({ k: 'b', id: b.id }); touched = true;
    }
  }
  if (staffP) {
    const st = team().find(x => x.id === staffP);
    if (st) { bk.staff = st.id; touched = true; }
  }
  if (touched) {
    mode = 'site';
    setTimeout(() => $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), 120);
  }
  return touched;
}

/* ---------- client website ---------- */
function renderClientNav() {
  const pb = $('#promoBar'), btxt = (brandCopy.banner || '').trim();
  if (pb) { pb.hidden = !btxt; pb.textContent = btxt; }
  const nn = $('#navName'); if (nn) nn.textContent = BRAND.name;
  const nl = $('#navLogo'), lsrc = safeLogoSrc(brandCopy.logo);
  if (nl) {
    nl.hidden = !lsrc;
    if (lsrc) { nl.src = lsrc; nl.alt = BRAND.name; } else { nl.removeAttribute('src'); }
  }
  const hideBun = !on('bundles') || !BUN.length;
  const hideWork = !on('gallery') || !PHOTOS.some(p => p.img);
  const hideRev = !REVIEWS.length;
  const hideRew = !(on('loyalty') || (on('packages') && PKGS.length) || on('gifts'));
  const hideFaq = !FAQS.length;
  if ($('#navBun')) $('#navBun').hidden = hideBun;
  if ($('#navBunM')) $('#navBunM').hidden = hideBun;
  if ($('#navWork')) $('#navWork').hidden = hideWork;
  if ($('#navWorkM')) $('#navWorkM').hidden = hideWork;
  if ($('#navRev')) $('#navRev').hidden = hideRev;
  if ($('#navRevM')) $('#navRevM').hidden = hideRev;
  if ($('#navRew')) $('#navRew').hidden = hideRew;
  if ($('#navRewM')) $('#navRewM').hidden = hideRew;
  if ($('#navFaq')) $('#navFaq').hidden = hideFaq;
  if ($('#navFaqM')) $('#navFaqM').hidden = hideFaq;
  document.querySelectorAll('[data-act=openWallet]').forEach(el => { el.hidden = !!PUB; });
  const acct = $('#navAcct');
  if (acct) {
    acct.hidden = !!PUB;
    const c = curClient();
    acct.innerHTML = c ? `<span class="adot"></span>${esc(c.name.split(' ')[0])}` : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg>${t('signIn')}`;
  }
  const bag = $('#navBag');
  if (bag) {
    const pr = bkPricing();
    bag.textContent = pr.lines.length && !bk.done ? tf('navReserve', { n: pr.lines.length, p: $$(pr.total) }) : t('bookNow');
  }
  const rb = $('#refBanner'), ref = matchedReferrer();
  if (rb) {
    rb.hidden = !ref;
    if (ref) rb.innerHTML = `<span>${esc(tf('refBanner', { name: ref.name.split(' ')[0] }))}</span><button data-act="dismissRef" aria-label="${esc(t('close'))}">×</button>`;
  }
}

function renderSite() {
  if (!on('bundles')) bk.cart = bk.cart.filter(c => c.k !== 'b');
  tidyCart();
  renderClientNav();
  $('#bunSec').hidden = !on('bundles') || !BUN.length;
  const realPhotos = PHOTOS.filter(p => p.img);
  $('#workSec').hidden = !on('gallery') || !realPhotos.length;
  if ($('#navWork')) $('#navWork').hidden = $('#workSec').hidden;
  if ($('#navWorkM')) $('#navWorkM').hidden = $('#workSec').hidden;
  const trWrap = $('#trRevWrap');
  if (trWrap) {
    trWrap.hidden = !REVIEWS.length;
    if (REVIEWS.length) {
      const avg = (REVIEWS.reduce((s, r) => s + (+r.rating || 5), 0) / REVIEWS.length).toFixed(1);
      $('#trStars').textContent = '★ ' + avg;
      $('#trRevCnt').textContent = REVIEWS.length === 1 ? t('revCount1') : tf('revCount', { n: REVIEWS.length });
    }
  }
  if ($('#revSec')) {
    $('#revSec').hidden = !REVIEWS.length;
    if (REVIEWS.length) $('#revList').innerHTML = REVIEWS.map(r => `<div class="revcard"><div class="stars" aria-label="${r.rating}/5">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div><p>“${esc(r.text)}”</p><b>— ${esc(r.name)}${r.svc ? ' · ' + esc(r.svc) : ''}</b></div>`).join('');
  }
  if ($('#faqSec')) {
    $('#faqSec').hidden = !FAQS.length;
    if (FAQS.length) $('#faqList').innerHTML = FAQS.map(f => `<details class="faq-item"><summary><span>${esc(f.q)}</span><i aria-hidden="true"></i></summary><p>${esc(f.ans)}</p></details>`).join('');
  }
  $('#loyCol').hidden = !on('loyalty');
  $('#pkgCol').hidden = !on('packages') || !PKGS.length;
  $('#giftBox').hidden = !on('gifts');
  $('#rewSec').hidden = $('#loyCol').hidden && $('#pkgCol').hidden && $('#giftBox').hidden;
  $('#hName').textContent = BRAND.name;
  const autoLoc = [BRAND.area, ...CATS.filter(c => SVC.some(s => s.cat === c.id)).map(c => nm(c))].filter(Boolean).join(' · ');
  $('#hLoc').textContent = (brandCopy.tagline || '').trim() || autoLoc;
  if ($('#hLead')) $('#hLead').textContent = (brandCopy.heroSub || '').trim() || t('heroP');
  if ($('#hBookBtn')) $('#hBookBtn').textContent = (brandCopy.cta || '').trim() || t('bookNow');
  $('#hAddr').innerHTML = esc(BRAND.address || '').replace(/,\s*/, '<br>');
  $('#hPhone').textContent = BRAND.phone || '';
  const vl = $('#visitLinks'), vLinks = [];
  const mu = mapsUrl(BRAND.address);
  if (mu) vLinks.push(`<a class="soc-pill" href="${esc(mu)}" target="_blank" rel="noopener">${PIN_IC}${esc(t('getDir'))}</a>`);
  if ((BRAND.phone || '').replace(/\D/g, '').length >= 10) vLinks.push(`<a class="soc-pill" href="${esc(waLink(BRAND.phone, ''))}" target="_blank" rel="noopener">${WA_IC}${esc(t('chatWa'))}</a>`);
  const igU = socialUrl('ig', brandCopy.ig); if (igU) vLinks.push(`<a class="soc-pill" href="${esc(igU)}" target="_blank" rel="noopener">${IG_IC}${esc(t('socIg'))}</a>`);
  const ttU = socialUrl('tt', brandCopy.tt); if (ttU) vLinks.push(`<a class="soc-pill" href="${esc(ttU)}" target="_blank" rel="noopener">${TT_IC}${esc(t('socTt'))}</a>`);
  const fbU = socialUrl('fb', brandCopy.fb); if (fbU) vLinks.push(`<a class="soc-pill" href="${esc(fbU)}" target="_blank" rel="noopener">${FB_IC}${esc(t('socFb'))}</a>`);
  if (vl) { vl.hidden = !vLinks.length; vl.innerHTML = vLinks.join(''); }
  $('#visitBox').hidden = !BRAND.address && !BRAND.phone && !vLinks.length;
  const trw = $('[data-i=trWa]'); if (trw) trw.textContent = polShort();
  const pp = $('[data-i=polP]'); if (pp) pp.textContent = polLong();
  const nst = $('#nextSlotT'); if (nst) nst.textContent = tf('nextOpen', { when: nextStudioOpen() });
  const hq = $('#heroQuick');
  if (hq) {
    hq.innerHTML = mainSvc().slice(0, 3).map(s => `<button class="hqrow" data-act="quickPick" data-v="${esc(s.id)}"><div><b>${esc(nm(s))}</b><span>${s.dur} ${t('min')} · ${esc(catName(s.cat))}</span></div><strong>${$$(s.price)} →</strong></button>`).join('');
  }
  const shown = CATS.filter(c => mainSvc().some(s => s.cat === c.id));
  if (cat !== 'all' && !shown.some(c => c.id === cat)) cat = 'all';
  $('#catChips').innerHTML = [{ id: 'all' }, ...shown].map(c => `<button class="chip" data-act="cat" data-v="${esc(c.id)}" aria-pressed="${cat === c.id}">${c.id === 'all' ? t('all') : esc(nm(c))}</button>`).join('');
  const inCart = (k, id) => bk.cart.some(c => c.k === k && c.id === id);
  const popIds = new Set(CATS.map(c => mainSvc().find(s => s.cat === c.id)?.id).filter(Boolean));
  $('#svcList').innerHTML = mainSvc().filter(s => cat === 'all' || s.cat === cat).map(s => `<div class="svc"><div><div class="svc-hd"><b>${esc(nm(s))}</b>${popIds.has(s.id) ? `<span class="pop">${t('pop')}</span>` : ''}</div><div class="mute small">${s.dur} ${t('min')} · ${esc(catName(s.cat))}</div></div><span class="p">${$$(s.price)}</span><button class="add" data-act="toggle" data-k="s" data-v="${esc(s.id)}" aria-pressed="${inCart('s', s.id)}">${inCart('s', s.id) ? '✓ ' + t('added') : '+ ' + t('add')}</button></div>`).join('');
  $('#bunList').innerHTML = BUN.map(b => `<div class="bun"><span class="tag">${t('save')} ${$$(bunBase(b) - bunPrice(b))}</span><h3>${esc(nm(b))}</h3><div class="small" style="opacity:.8">${b.items.map(i => esc(nm(svc(i)))).join(' + ')} · ${bunDur(b)} ${t('min')}</div><div class="pr">${$$(bunPrice(b))}<s>${$$(bunBase(b))}</s></div><button class="add" data-act="toggle" data-k="b" data-v="${esc(b.id)}" aria-pressed="${inCart('b', b.id)}">${inCart('b', b.id) ? '✓ ' + t('added') : '+ ' + t('add')}</button></div>`).join('');
  $('#gal').innerHTML = realPhotos.map(p => `<figure><img src="${esc(p.img)}" alt="${esc(nm(p.cap))}"><figcaption>${esc(nm(p.cap))} <span class="mute">· ${esc(STAFF.find(s => s.id === p.staff)?.name || '')}</span></figcaption></figure>`).join('');
  $('#loyBig').textContent = tf('loyT', { n: LOY.n, p: LOY.p });
  $('#pkgList').innerHTML = PKGS.map(k => { const sv = svc(k.svc); return `<div class="pk"><div><b>${esc(nm(k))}</b> · <span class="numv">${$$(k.price)}</span><br><span class="small mute">${k.n} ${t('sessions')}${sv ? ' · ' + tf('vsSingle', { x: $$(sv.price * k.n - k.price) }) : ''}</span></div><button class="chip sm" data-act="pickPkgSvc" data-v="${esc(k.svc)}">${t('add')}</button></div>`; }).join('');
  renderGift();
  $('#hoursT').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => { const h = HOURS[d]; const dn = new Date(2023, 0, 1 + d).toLocaleDateString(loc(), { weekday: 'long' }); return `<tr><td>${dn}</td><td>${h ? fmtT(h[0]) + ' – ' + fmtT(h[1]) : t('closed')}</td></tr>`; }).join('');
  const pw = $('#lbPowered');
  if (pw) {
    const showBadge = !canUse('removeBranding');
    const legal = `<a href="./terms.html?lang=${L}" target="_blank" rel="noopener">${esc(t('termsLbl'))}</a> · <a href="./privacy.html?lang=${L}" target="_blank" rel="noopener">${esc(t('privacyLbl'))}</a>`;
    pw.hidden = false;
    pw.innerHTML = showBadge
      ? `<a href="./start.html?lang=${L}" target="_blank" rel="noopener"><img src="./icon.svg" alt="" aria-hidden="true"><span>${esc(t('poweredBy'))}</span></a> · ${legal}`
      : legal;
  }
  renderBook();
  renderCartBar();
}

const isPhone = () => matchMedia('(max-width:860px)').matches;
let bookSeen = false;
function renderCartBar() {
  const el = $('#cartBar'); if (!el) return;
  const lines = cartLines(), n = cartSvcIds().length;
  const show = mode === 'site' && !bk.done && lines.length && isPhone() && !bookSeen && $('#modal').hidden && $('#drawerBg').hidden;
  el.hidden = !show; document.body.classList.toggle('hasbar', !!show);
  if (show) $('#cartTxt').textContent = tf('cartN', { n: n === 1 ? t('svcOne') : tf('svcMany', { n }), p: $$(bkPricing().total) });
}
function renderGift() {
  let h = `<h3 style="margin-top:0">${t('giftH')}</h3><div class="chips">${[25, 50, 100, 150].map(a => `<button class="chip sm" data-act="gamt" data-v="${a}" aria-pressed="${gAmt === a}">$${a}</button>`).join('')}</div><div class="row2"><label class="field">${t('gTo')}<input id="g-to" autocomplete="off"></label><label class="field">${t('gFrom')}<input id="g-from" autocomplete="off" value="${esc(curClient()?.name || '')}"></label></div><button class="btn" data-act="mkGift">${t('gMake')}</button><p class="small mute" style="margin-top:8px">${t('gNote')}</p>`;
  if (lastGift) h += `<div class="gcard"><div class="gtop"><span class="gbrand">${esc(BRAND.name)}</span><b>$${lastGift.amt}</b></div><span>${t('giftFor')} <b>${esc(lastGift.to)}</b><br><span class="small" style="opacity:.85">${t('gCode')}: ${esc(lastGift.code)}</span></span></div>${lastGift.pending ? `<p class="small warn" style="margin-top:8px">${esc(tf('gPending', { name: BRAND.name }))}</p>` : ''}`;
  $('#giftBox').innerHTML = h;
}

/* interactive month calendar picker up to 90 days */
function renderMonthCal(selectedStaffId) {
  const maxDate = ymd(addDays(today, 90));
  const [yr, mo] = (bk.calMonth || T.slice(0, 7)).split('-').map(Number);
  const first = new Date(yr, mo - 1, 1);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const minYm = T.slice(0, 7), maxYm = maxDate.slice(0, 7);
  const curYm = `${yr}-${pad(mo)}`;
  const monthLabel = first.toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
  const wdLabels = [1, 2, 3, 4, 5, 6, 0].map(d => new Date(2023, 0, 1 + d).toLocaleDateString(loc(), { weekday: 'narrow' }));
  const specificStaff = selectedStaffId && selectedStaffId !== 'any' ? STAFF.find(s => s.id === selectedStaffId) : null;
  let cells = '';
  for (let i = 0; i < startOffset; i++) cells += '<span></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${yr}-${pad(mo)}-${pad(d)}`;
    const isClosed = specificStaff ? !staffHours(specificStaff, HOURS, ds) : !HOURS[parse(ds).getDay()];
    const dis = ds < T || ds > maxDate || isClosed;
    cells += `<button type="button" data-act="calPick" data-v="${ds}" class="${ds === T ? 'today' : ''}" aria-pressed="${bk.date === ds}"${dis ? ' disabled' : ''}>${d}</button>`;
  }
  return `<div class="mcal"><div class="mcal-hd"><button type="button" data-act="calMo" data-v="-1" aria-label="${esc(t('prevMonth'))}"${curYm <= minYm ? ' disabled' : ''}>‹</button><b>${esc(monthLabel)}</b><button type="button" data-act="calMo" data-v="1" aria-label="${esc(t('nextMonth'))}"${curYm >= maxYm ? ' disabled' : ''}>›</button></div><div class="mcal-wd">${wdLabels.map(w => `<span>${esc(w)}</span>`).join('')}</div><div class="mcal-grid">${cells}</div></div>`;
}

function renderBook() {
  tidyCart();
  renderClientNav();
  const el = $('#book');
  if (bk.done) {
    const a = bk.done, s = staffOf(a.staff);
    const perks = [];
    if (a.pkgUsed) perks.push(`${t('pkgCredit')} (-${$$(a.pkgUsed.amt)})`);
    if (a.pkgBought) perks.push(tf('pkgBuyLine', { pkg: a.pkgBought.name }));
    if (a.offPeakAmt) perks.push(`${t('offPeakLine')} (-${$$(a.offPeakAmt)})`);
    if (a.loyAmt) perks.push(`${tf('loyDisc', { p: LOY.p })} (-${$$(a.loyAmt)})`);
    if (a.promoUsed) perks.push(`${tf('promoApplied', { code: a.promoUsed.code })} (-${$$(a.promoUsed.amt)})`);
    if (a.refDiscAmt) perks.push(`${tf('refDiscLine', { name: a.refName || '' })} (-${$$(a.refDiscAmt)})`);
    if (a.refCreditUsed) perks.push(`${t('refCreditLine')} (-${$$(a.refCreditUsed)})`);
    if (a.giftUsed) perks.push(`${tf('giftApplied', { code: a.giftUsed.code })} (-${$$(a.giftUsed.amt)})`);
    const chainNote = a.chainSummary ? `<br><span class="small mute">✦ ${esc(a.chainSummary)}</span>` : '';
    const recurNote = a.recurDates?.length ? `<br><span class="badge" style="margin-top:6px">↻ ${esc(tf('recurDone', { n: a.recurDates.length }))}</span><br><span class="small mute">${esc(a.recurDates.map(d => fmtD(d)).join(' · '))}</span>` : '';
    el.innerHTML = `<div class="ok-badge" aria-hidden="true">✓</div><p class="ok">${t('booked')}</p><p><b>${fmtD(a.date, { weekday: 'long', month: 'long', day: 'numeric' })}, ${fmtT(a.start)}</b><br>${esc(apptName(a))}<br>${t('with')} ${esc(a.chainStaff || s?.name || '')} · <span class="numv">${$$(a.price)}</span>${a.deposit ? ` · ${t('paidDep')} ${$$(a.deposit)}` : ''}${a.shownPrice != null ? `<br><b class="warn small" style="display:inline-block;margin-top:8px">${esc(tf('priceHigher', { was: $$(a.shownPrice), p: $$(a.price) }))}</b>` : ''}${chainNote}${recurNote}${perks.length ? `<br><span class="small mute">${esc(perks.join(' · '))}</span>` : ''}</p>
    ${a.mt ? `<div class="mg-link"><div><b>${t('mgLinkH')}</b><span>${t('mgLinkP')}</span></div><div class="acts"><a class="btn sm" href="${esc(manageUrl(a.mt))}"${EMBED ? ' target="_blank" rel="noopener"' : ''} id="manageLink">${t('mgOpen')}</a><button class="btn sm ghost" data-act="copyManage" data-v="${esc(a.mt)}">${t('copy')}</button></div></div>` : ''}
    <h3>${t(PUB ? 'preview' : 'msgConf')} · ${a.remind === 'whatsapp' ? t('wa') : t('sms')}</h3><div class="bubble">${esc(msg(a, 'confirmation'))}</div>
    <div class="acts"><button class="btn" data-act="addCal">${t('addCal')}</button><button class="btn ghost" data-act="prebook">${t('prebookBtn')}</button><button class="btn ghost" data-act="again">${t('another')}</button></div>
    ${!PUB ? `<div class="ret-card"><div><b>${t(disc().referral ? 'retSaveH' : 'retSaveH0')}</b><span>${t(disc().referral ? 'retSaveP' : 'retSaveP0')}</span></div><button class="btn sm ghost" data-act="claimWallet">${t('retSaveBtn')}</button></div>` : ''}`;
    return;
  }
  if (PUB && BRAND.paused) {
    el.innerHTML = `<h2>${t('bkH')}</h2><p class="warn" role="status">${t('pausedP')}</p>${BRAND.phone ? `<p><a class="btn" href="tel:${esc(BRAND.phone.replace(/[^\d+]/g, ''))}">${esc(BRAND.phone)}</a></p>` : ''}`;
    return;
  }
  const pr = bkPricing();
  const step = pr.lines.length ? (bk.start != null ? 4 : bk.date ? 3 : 2) : 1;
  const stLabels = [t('st1'), t('st2'), t('st3'), t('st4')];
  let h = `<h2>${t('bkH')}</h2><div class="steps">${stLabels.map((lb, i) => `<span class="${i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''}"><i></i>${esc(lb)}</span>`).join('')}</div><h3>${t('step1')}</h3>`;
  if (!pr.lines.length) { el.innerHTML = h + `<p class="mute small">${t('emptyCart')}</p>`; return; }
  const own = bufOf(cartSvcIds());
  h += pr.lines.map(l => `<div class="line${l.addon ? ' is-addon' : ''}"><span><b>${l.addon ? '+ ' : ''}${esc(l.name)}</b><br><span class="mute small">${l.dur} ${t('min')} · ${$$(l.price)}</span></span><button data-act="toggle" data-k="${esc(l.c.k)}" data-v="${esc(l.c.id)}">${t('remove')}</button></div>`).join('');
  h += `<div class="line tot"><span>${t('total')} · ${pr.dur} ${t('min')}</span><span>${$$(pr.subtotal)}</span></div>`;

  const upg = bundleUpgradeOpt();
  if (upg) {
    h += `<div class="upsell"><span class="utag">✦ ${tf('upgTag', { x: $$(upg.save) })}</span><p>${esc(tf('upgDesc', { bun: nm(upg.b), items: upg.b.items.map(i => nm(svc(i))).join(' + '), p: $$(bunPrice(upg.b)), reg: $$(bunBase(upg.b)) }))}</p><button class="btn xs" data-act="upgradeBun" data-v="${esc(upg.b.id)}">${tf('upgBtn', { x: $$(upg.save) })}</button></div>`;
  }
  const extras = addonsInCart();
  if (extras.length) {
    h += `<div class="addon-box"><div class="atitle">${t('extrasH')}</div><div class="addon-pills">${extras.map(s => { const has = bk.cart.some(c => c.k === 's' && c.id === s.id); return `<button type="button" data-act="toggle" data-k="s" data-v="${esc(s.id)}" aria-pressed="${has}"><b>${has ? '✓' : '+'} ${esc(nm(s))}</b><span>+${$$(s.price)} · +${s.dur}${t('min')}</span></button>`; }).join('')}</div></div>`;
  }
  const addons = extras.length ? [] : smartAddons();
  if (addons.length) {
    h += `<div class="addon-box"><div class="atitle">${t('addonsH')}</div>${addons.map(s => `<div class="addon-row"><div><b>${esc(nm(s))}</b><span>+${s.dur} ${t('min')} · ${$$(s.price)}</span></div><button data-act="toggle" data-k="s" data-v="${esc(s.id)}">+ ${t('add')}</button></div>`).join('')}</div>`;
  }

  const el2 = eligible();
  const chainGroups = !el2.length ? buildChainGroups() : null;
  if (!el2.length && !chainGroups) { el.innerHTML = h + `<p class="warn">${t('noStaff')}</p>`; return; }

  const days = [...Array(28)].map((_, i) => ymd(addDays(today, i))).filter(d => HOURS[parse(d).getDay()]);
  if (bk.date && bk.date >= T && !days.includes(bk.date) && HOURS[parse(bk.date).getDay()]) days.push(bk.date);
  days.sort();

  let sl = [];
  if (chainGroups) {
    const seqPreview = chainGroups.map(g => { const st = STAFF.find(s => canDo(s, g.ids)); return `${st?.name || '?'} (${g.ids.map(i => nm(svc(i))).join(', ')})`; }).join(' → ');
    h += `<div class="chain-pill"><b>✦ ${esc(tf('chainTitle', { n: chainGroups.length }))}</b><div class="small mute" style="margin-top:3px">${esc(tf('chainSub', { seq: seqPreview }))}</div></div>`;
    bk.staff = 'any';
    if (!bk.date) {
      const d0 = PUB ? pubFirstDay(days) : days.find(d => chainSlots(chainGroups, d).length) || days[0];
      if (d0 === undefined) { el.innerHTML = h + `<p class="mute">${t('loadingT')}</p>`; return; }
      bk.date = d0;
    }
    PS.loading = false;
    h += `<div class="step3-hd"><h3>${t('step3')}</h3><button type="button" class="chip sm" data-act="toggleCalPick" aria-pressed="${bk.calOpen}">📅 ${bk.calOpen ? t('calPickHide') : t('calPickBtn')}</button></div>`;
    if (bk.calOpen) h += renderMonthCal('any');
    h += `<div class="chips scroll dstrip" style="flex-wrap:nowrap;padding-bottom:4px;margin-bottom:8px">${days.map(d => `<button class="chip sm" style="flex:none" data-act="date" data-v="${d}" aria-pressed="${bk.date === d}">${d === T ? t('todayB') : fmtD(d, { weekday: 'short', day: 'numeric' })}</button>`).join('')}</div>`;
    sl = chainSlots(chainGroups, bk.date);
  } else {
    if (bk.staff !== 'any' && !el2.some(s => s.id === bk.staff)) bk.staff = 'any';
    const ids = bk.staff === 'any' ? el2.map(s => s.id) : [bk.staff];
    h += `<h3>${t('step2')}</h3><div class="scards">
      <button class="scard" data-act="staff" data-v="any" aria-pressed="${bk.staff === 'any'}"><span class="av" style="background:var(--ink);color:var(--bg)">✦</span><span class="stxt"><b>${t('any')}</b><span>${t('anySub')}</span></span></button>
      ${el2.map(s => `<button class="scard" data-act="staff" data-v="${esc(s.id)}" aria-pressed="${bk.staff === s.id}"><span class="av" style="background:${esc(s.c)}">${esc(s.name[0])}</span><span class="stxt"><b>${esc(s.name)}</b><span>${esc(s.does.map(catName).slice(0, 2).join(' · '))}</span></span></button>`).join('')}
    </div>`;
    if (!bk.date) {
      const d0 = PUB ? pubFirstDay(days) : days.find(d => slots(d, pr.dur, ids, own).length) || days[0];
      if (d0 === undefined) { el.innerHTML = h + `<p class="mute">${t('loadingT')}</p>`; return; }
      bk.date = d0;
    }
    h += `<div class="step3-hd"><h3>${t('step3')}</h3><button type="button" class="chip sm" data-act="toggleCalPick" aria-pressed="${bk.calOpen}">📅 ${bk.calOpen ? t('calPickHide') : t('calPickBtn')}</button></div>`;
    if (bk.calOpen) h += renderMonthCal(bk.staff);
    h += `<div class="chips scroll dstrip" style="flex-wrap:nowrap;padding-bottom:4px;margin-bottom:8px">${days.map(d => `<button class="chip sm" style="flex:none" data-act="date" data-v="${d}" aria-pressed="${bk.date === d}">${d === T ? t('todayB') : fmtD(d, { weekday: 'short', day: 'numeric' })}</button>`).join('')}</div>`;
    PS.loading = false;
    sl = slots(bk.date, pr.dur, ids, own);
  }

  if (!sl.some(x => x.m === bk.start)) {
    if (sl.length) { bk.start = sl[0].m; bk.period = periodOf(sl[0].m); }
    else bk.start = null;
  }
  if (sl.length) {
    const grp = { morn: sl.filter(x => periodOf(x.m) === 'morn'), aft: sl.filter(x => periodOf(x.m) === 'aft'), eve: sl.filter(x => periodOf(x.m) === 'eve') };
    if (!bk.period || !grp[bk.period]?.length) bk.period = ['morn', 'aft', 'eve'].find(p => grp[p].length) || 'morn';
    h += `<div class="ptabs">${['morn', 'aft', 'eve'].map(p => `<button data-act="period" data-v="${p}" aria-pressed="${bk.period === p}" ${grp[p].length ? '' : 'disabled'}>${t(p)} (${grp[p].length})</button>`).join('')}</div>`;
    h += `<div class="sgrid">${grp[bk.period].map(x => { const op = offPeakPctAt(bk.date, x.m); return `<button class="chip sm" data-act="time" data-v="${x.m}" aria-pressed="${bk.start === x.m}"><span>${fmtT(x.m)}</span>${op ? `<span class="optag">-${op}%${x.best ? ' ★' : ''}</span>` : x.best ? `<span class="besttag">${t('bestTag')}</span>` : ''}</button>`; }).join('')}</div>`;
    if (grp[bk.period].some(x => x.best)) h += `<p class="small mute" style="margin:6px 0 4px">${t('bestNote')}</p>`;
  } else {
    const nextD = !PUB ? days.find(d => d !== bk.date && (chainGroups ? chainSlots(chainGroups, d).length : slots(d, pr.dur, bk.staff === 'any' ? el2.map(s => s.id) : [bk.staff], own).length)) : null;
    h += `<p class="mute small">${PS.loading ? t('loadingT') : t('noSlots')}</p>`;
    if (nextD) h += `<button class="btn ghost sm" style="margin-bottom:8px" data-act="date" data-v="${nextD}">${tf('jumpNext', { d: fmtD(nextD, { weekday: 'short', day: 'numeric' }) })}</button>`;
  }
  if (bk.wl === 'done') h += `<p class="warn" style="margin-top:8px">${tf('wlDone', { d: fmtD(bk.date, { weekday: 'long', month: 'long', day: 'numeric' }) })}</p>`;
  else if (bk.wl === 'open') h += `<div class="warn" style="margin-top:8px"><div class="row2"><label class="field">${t('name')}<input id="w-name" autocomplete="name" value="${esc(bk.wn)}"></label><label class="field">${t('phone')}<input id="w-phone" type="tel" autocomplete="tel" value="${esc(bk.wp)}"></label></div><label class="field">${esc(t('wlEmailOpt'))}<input id="w-email" type="email" inputmode="email" autocomplete="email" placeholder="${esc(t('emailOptPh'))}" value="${esc(bk.we)}"></label><button class="btn" data-act="joinWl">${t('wlBtn')}</button></div>`;
  else if (on('waitlist')) h += `<div style="margin-top:4px"><button class="linkb" data-act="wl">${t('wlJoin')}</button></div>`;

  if (!canUse('recurring')) bk.recur = 'none';
  if (bk.start != null) {
    const rl = bk.rlang || L;
    const prNow = bkPricing();
    const inf = intakeForm(), tags = inf.tags[L] || inf.tags.en;
    const recIds = !chainGroups ? (bk.staff === 'any' ? el2.map(s => s.id) : [bk.staff]) : [];
    const recExtra = !chainGroups && bk.recur !== 'none' ? recurPlan(bk.date, bk.start, prNow.dur, recIds, bk.recur) : [];
    const chosen = sl.find(x => x.m === bk.start);
    const selPro = chainGroups ? chosen?.legs?.map(lg => staffOf(lg.staff).name).join(' → ') || t('any') : (bk.staff === 'any' ? (chosen?.staff ? staffOf(chosen.staff).name : t('any')) : staffOf(bk.staff).name);
    const appliedPills = [];
    if (bk.promoCode && prNow.promoObj) appliedPills.push(`<span class="apill">✓ ${esc(bk.promoCode)} (-${$$(prNow.promoAmt)}) <button type="button" data-act="clearPromo" aria-label="${esc(t('remove'))}">×</button></span>`);
    if (bk.giftCode && prNow.giftObj) appliedPills.push(`<span class="apill">✓ ${esc(bk.giftCode)} (-${$$(prNow.giftAmt)}) <button type="button" data-act="clearGift" aria-label="${esc(t('remove'))}">×</button></span>`);
    const codePh = PUB ? '' : PROMOS.find(p => p.active !== false)?.code || GIFTS[0]?.code || 'WELCOME10';

    h += `<div class="sel-slot"><span>✓ ${esc(tf('selSlot', { d: bk.date === T ? t('todayB') : fmtD(bk.date, { weekday: 'short', month: 'short', day: 'numeric' }), tm: fmtT(bk.start), who: selPro }))}</span></div>
    <h3>${t('step4')}</h3>
    <label class="field">${t('name')}<input id="f-name" autocomplete="name" value="${esc(bk.name)}"></label>
    <label class="field">${t('phone')}<input id="f-phone" type="tel" autocomplete="tel" placeholder="(813) 555-0100" value="${esc(bk.phone)}"></label>
    <label class="field">${esc(t('emailOpt'))}<input id="f-email" type="email" autocomplete="email" inputmode="email" placeholder="${esc(t('emailOptPh'))}" value="${esc(bk.email)}"></label>
    ${!chainGroups && canUse('recurring') ? `<div class="recur-box"><h4>↻ ${t('recurH')}</h4><div class="ichips" style="margin-bottom:4px">${[['none', 'recurNone'], ['2w', 'recur2w'], ['3w', 'recur3w'], ['4w', 'recur4w']].map(([k, lb]) => `<button type="button" data-act="recur" data-v="${k}" aria-pressed="${bk.recur === k}">${t(lb)}</button>`).join('')}</div>${recExtra.length ? `<div class="small" style="font-weight:600;margin-top:6px">${esc(tf('recurDates', { dates: [bk.date, ...recExtra.map(x => x.date)].map(d => fmtD(d)).join(' · ') }))}</div><div class="small mute" style="margin-top:2px">${t('recurNote')}</div>` : ''}</div>` : ''}
    ${intakeOn ? `<div class="intake-card"><h4>${t('intakeCardH')}</h4><div class="small" style="font-weight:600">${esc(nm(inf.q))}</div><div class="ichips">${tags.map(tg => `<button type="button" data-act="itag" data-v="${esc(tg)}" aria-pressed="${bk.intakeTags.includes(tg)}">${esc(tg)}</button>`).join('')}</div><label class="field" style="margin-bottom:4px">${t('intakeLbl')}<textarea id="f-intake" rows="2" placeholder="${esc(intakePh())}">${esc(bk.intake)}</textarea></label><label class="waiver"><input type="checkbox" id="f-waiver" ${bk.waiver ? 'checked' : ''}><span>${esc(nm(inf.waiver))}</span></label></div>` : `<label class="field">${t('intakeLbl')}<textarea id="f-intake" rows="2" placeholder="${esc(intakePh())}">${esc(bk.intake)}</textarea></label>`}
    <div id="bkPerks">${renderBkPerks(prNow)}</div>
    <div class="row2"><label class="field">${t('remind')}<select id="f-remind"><option value="whatsapp" ${bk.remind === 'whatsapp' ? 'selected' : ''}>${t('wa')}</option><option value="sms" ${bk.remind === 'sms' ? 'selected' : ''}>${t('sms')}</option></select></label>
    <label class="field">${t('rlang')}<select id="f-rlang"><option value="en" ${rl === 'en' ? 'selected' : ''}>English</option><option value="es" ${rl === 'es' ? 'selected' : ''}>Español</option></select></label></div>
    <div class="field">${t('giftCode')}<div class="gapply"><input id="f-gift" placeholder="${esc(codePh)}" value="${esc(bk.codeIn)}"><button type="button" data-act="applyCode">${t('apply')}</button></div>${appliedPills.length ? `<div class="applied-pills">${appliedPills.join('')}</div>` : ''}${bk.codeErr === 'min_spend' ? `<span class="small" style="color:var(--cink)">${esc(tf('promoMinErr', { min: $$(bk.promoNeedMin) }))}</span>` : bk.codeErr ? `<span class="small" style="color:var(--cink)">${t('giftBad')}</span>` : ''}</div>
    <div id="bkTotals">${renderBkTotals(prNow)}</div>
    <div class="trustbar">🔒 ${esc(tf('trustDyn', { pol: polShort() }))}</div>
    ${on('deposit') ? `<p class="mute small">${t('depNote')}</p>` : ''}
    <button class="btn" style="width:100%" id="confirmBtn" data-act="confirm">${t('confirm')}</button>`;
  }
  el.innerHTML = h;
}

function renderBkPerks(pr) {
  let h = '';
  const ref = matchedReferrer();
  if (pr.refDiscAmt > 0 && ref) {
    h += `<div class="perk"><b>✦ ${esc(tf('refBanner', { name: ref.name.split(' ')[0] }))}</b></div>`;
  }
  if (pr.matched) {
    h += `<div class="perk"><div><b>${esc(tf('welcomeBack', { name: pr.matched.name.split(' ')[0] }))}</b></div>`;
    if (pr.loyHit) h += `<div class="small">★ ${esc(tf('loyAuto', { p: LOY.p }))}</div>`;
    if (pr.pkgOpt) h += `<label style="margin-top:6px"><input type="checkbox" id="f-usepkg" ${bk.usePkg ? 'checked' : ''}>${esc(tf('usePkg', { pkg: nm(pr.pkgOpt.p), n: pr.pkgOpt.k.left }))}</label>`;
    if (pr.refCreditAvail > 0) h += `<label style="margin-top:6px"><input type="checkbox" id="f-useref" ${bk.useRefCredit ? 'checked' : ''}>${esc(tf('refUseCredit', { amt: $$(pr.refCreditAvail) }))}</label>`;
    h += `</div>`;
  }
  if (pr.buyPkgOpt) {
    h += `<div class="perk pkg-pitch"><div class="small" style="font-weight:700;color:var(--cink);margin-bottom:4px">✦ ${esc(tf('pkgPitchH', { x: $$(pr.buyPkgOpt.save) }))}</div><label><input type="checkbox" id="f-buypkg" ${bk.buyPkg ? 'checked' : ''}>${esc(tf('pkgPitchL', { pkg: nm(pr.buyPkgOpt.p), p: $$(pr.buyPkgOpt.p.price) }))}</label></div>`;
  }
  return h;
}

function renderBkTotals(pr) {
  let h = '';
  const ref = matchedReferrer();
  if (pr.pkgAmt) h += `<div class="line small"><span>${t('pkgCredit')}</span><span>-${$$(pr.pkgAmt)}</span></div>`;
  if (pr.buyPkgDelta) h += `<div class="line small"><span>${esc(tf('pkgBuyLine', { pkg: nm(pr.buyPkgOpt.p) }))}</span><span>+${$$(pr.buyPkgDelta)}</span></div>`;
  if (pr.offPeakAmt) h += `<div class="line small"><span>${t('offPeakLine')}</span><span>-${$$(pr.offPeakAmt)}</span></div>`;
  if (pr.loyAmt) h += `<div class="line small"><span>${tf('loyDisc', { p: LOY.p })}</span><span>-${$$(pr.loyAmt)}</span></div>`;
  if (pr.promoAmt && pr.promoObj) h += `<div class="line small"><span>${esc(tf('promoApplied', { code: pr.promoObj.code }))}</span><span>-${$$(pr.promoAmt)}</span></div>`;
  if (pr.refDiscAmt) h += `<div class="line small"><span>${esc(tf('refDiscLine', { name: ref?.name?.split(' ')[0] || '' }))}</span><span>-${$$(pr.refDiscAmt)}</span></div>`;
  if (pr.refCreditAmt) h += `<div class="line small"><span>${t('refCreditLine')}</span><span>-${$$(pr.refCreditAmt)}</span></div>`;
  if (pr.giftAmt && pr.giftObj) h += `<div class="line small"><span>${esc(tf('giftApplied', { code: pr.giftObj.code }))}</span><span>-${$$(pr.giftAmt)}</span></div>`;
  if (pr.pkgAmt || pr.buyPkgDelta || pr.offPeakAmt || pr.loyAmt || pr.promoAmt || pr.refDiscAmt || pr.refCreditAmt || pr.giftAmt || toCents(pr.total) !== toCents(pr.subtotal)) {
    h += `<div class="line tot"><span>${t('total')}</span><span>${$$(pr.total)}</span></div>`;
  }
  if (pr.priceState) h += `<p class="small mute" role="status">${t(pr.priceState === 'checking' ? 'priceCheck' : 'priceUnsure')}</p>`;
  if (on('deposit') && pr.deposit) h += `<div class="line"><span>${t('deposit')}</span><b>${$$(pr.deposit)}</b></div>`;
  return h;
}

function confirmBooking() {
  if (!bk.name.trim()) { $('#f-name')?.focus(); toast(t('needName')); return; }
  if (bk.phone.replace(/\D/g, '').length < 10) { $('#f-phone')?.focus(); toast(t('needPhone')); return; }
  if (intakeOn && !bk.waiver) { $('#f-waiver')?.focus(); toast(t('waiverReq')); return; }
  if (PUB) { confirmPub(); return; }
  const pr = bkPricing();
  const c = findClient(bk.name, bk.phone, bk.rlang || L);
  if (bk.email.trim()) c.email = bk.email.trim().toLowerCase();
  const noteParts = [];
  if (bk.intakeTags.length) noteParts.push(bk.intakeTags.join(', '));
  if (bk.intake.trim()) noteParts.push(bk.intake.trim());
  if (intakeOn && bk.waiver) noteParts.push(`✓ ${t('waiverSigned')} (${T})`);
  const note = noteParts.join(' · ');
  if (note && !(c.notes || '').includes(note)) c.notes = c.notes ? `${c.notes}\n${note}` : note;
  const bun = bk.cart.length === 1 && bk.cart[0].k === 'b' ? BUN.find(b => b.id === bk.cart[0].id) : null;
  const itemIds = cartSvcIds();

  let pkgUsed = null, pkgBought = null;
  if (pr.pkgOpt && bk.usePkg && pr.matched && pr.matched.id === c.id) {
    pr.pkgOpt.k.left--;
    pkgUsed = { idx: pr.pkgOpt.idx, clientPackageId: pr.pkgOpt.k.id || null, pkgId: pr.pkgOpt.p.id, amt: pr.pkgAmt };
  } else if (pr.buyPkgOpt && bk.buyPkg) {
    c.pk = c.pk || [];
    const newPk = { id: nid('k', 'cpk'), p: pr.buyPkgOpt.p.id, left: pr.buyPkgOpt.p.n - 1 };
    c.pk.push(newPk);
    pkgBought = { idx: c.pk.length - 1, clientPackageId: newPk.id, pkgId: pr.buyPkgOpt.p.id, name: nm(pr.buyPkgOpt.p) };
  }
  let promoUsed = null;
  if (pr.promoObj && pr.promoAmt > 0) {
    pr.promoObj.uses = (pr.promoObj.uses || 0) + 1;
    promoUsed = { code: pr.promoObj.code, amt: pr.promoAmt };
  }
  const ref = matchedReferrer();
  const refBy = pr.refDiscAmt > 0 && ref?.id && ref.id !== c.id ? ref.id : null;
  const refName = pr.refDiscAmt > 0 && ref ? ref.name.split(' ')[0] : '';
  let refCreditUsed = 0;
  if (pr.refCreditAmt > 0 && pr.matched && pr.matched.id === c.id) {
    c.refCredit = Math.max(0, toCents((c.refCredit || 0) - pr.refCreditAmt));
    refCreditUsed = pr.refCreditAmt;
  }
  let giftUsed = null;
  if (pr.giftObj && pr.giftAmt > 0) {
    pr.giftObj.bal = toCents(pr.giftObj.bal - pr.giftAmt);
    giftUsed = { code: pr.giftObj.code, amt: pr.giftAmt };
  }

  const el2 = eligible();
  if (!el2.length) {
    const groups = buildChainGroups(), legs = groups && chainAt(groups, bk.date, bk.start);
    if (!legs) { renderBook(); return; }
    let remPrice = pr.total;
    const vid = newToken();
    const created = legs.map((lg, i) => {
      const share = i === legs.length - 1 ? remPrice : Math.min(remPrice, Math.round(pr.total * (lg.price / Math.max(1, pr.subtotal))));
      remPrice = toCents(remPrice - share);
      const a = {
        id: nid('', 'apt'), staff: lg.staff, date: bk.date, start: lg.start, dur: lg.dur,
        items: lg.ids, itemNames: snapItems(lg.ids), label: null, origPrice: lg.price, price: share,
        loyAmt: i === 0 ? (pr.loyAmt || 0) : 0, offPeakAmt: i === 0 ? (pr.offPeakAmt || 0) : 0,
        promoUsed: i === 0 ? promoUsed : null, refBy: i === 0 ? refBy : null, refDiscAmt: i === 0 ? (pr.refDiscAmt || 0) : 0,
        refCreditUsed: i === 0 ? refCreditUsed : 0, refCredited: false,
        pkgUsed: i === 0 ? pkgUsed : null, pkgBought: i === 0 ? pkgBought : null, giftUsed: i === 0 ? giftUsed : null,
        note: i === 0 ? note : '', client: c.id, status: 'confirmed', src: 'site', remind: bk.remind, deposit: i === 0 ? pr.deposit : 0, ...tracked(lg.ids), vid
      };
      APPTS.push(a); return a;
    });
    const chainStaff = legs.map(lg => STAFF.find(s => s.id === lg.staff)?.name || '').join(' → ');
    const chainSummary = legs.map(lg => `${fmtT(lg.start)} ${STAFF.find(s => s.id === lg.staff)?.name || ''}`).join(' · ');
    bk.done = { ...created[0], dur: pr.dur, items: itemIds, itemNames: snapItems(itemIds), price: pr.total, chainStaff, chainSummary, refName };
    saveData(); renderBook(); renderCartBar();
    if (isPhone()) $('#book').scrollIntoView({ block: 'start' });
    return;
  }

  const ids = bk.staff === 'any' ? el2.map(s => s.id) : [bk.staff];
  const freeIds = ids.filter(id => freeAt(id, bk.date, bk.start, pr.dur, null, false, bufOf(itemIds))).sort((a, b) => slotScore(b, bk.date, bk.start, pr.dur, bufOf(itemIds)) - slotScore(a, bk.date, bk.start, pr.dur, bufOf(itemIds)));
  const sid = freeIds[0];
  if (!sid) { renderBook(); return; }
  const a = {
    id: nid('', 'apt'), staff: sid, date: bk.date, start: bk.start, dur: pr.dur,
    items: itemIds, itemNames: snapItems(itemIds), label: bun ? { en: bun.en, es: bun.es } : null,
    origPrice: pr.subtotal, price: pr.total, offPeakAmt: pr.offPeakAmt || 0, loyAmt: pr.loyAmt || 0,
    promoUsed, refBy, refDiscAmt: pr.refDiscAmt || 0, refCreditUsed, refCredited: false,
    pkgUsed, pkgBought, giftUsed, note, client: c.id, status: 'confirmed', src: 'site', remind: bk.remind, deposit: pr.deposit, ...tracked(itemIds)
  };
  APPTS.push(a);
  const recurDates = [];
  if (bk.recur !== 'none') {
    const extra = recurPlan(bk.date, bk.start, pr.dur, ids, bk.recur);
    if (extra.length) {
      recurDates.push(a.date);
      extra.forEach(x => {
        const r = { id: nid('', 'apt'), staff: x.staff, date: x.date, start: x.start, dur: pr.dur, items: itemIds, itemNames: snapItems(itemIds), label: bun ? { en: bun.en, es: bun.es } : null, origPrice: pr.subtotal, price: pr.subtotal, offPeakAmt: 0, loyAmt: 0, promoUsed: null, refBy: null, refDiscAmt: 0, refCreditUsed: 0, refCredited: false, pkgUsed: null, pkgBought: null, giftUsed: null, note, client: c.id, status: 'confirmed', src: 'site', remind: bk.remind, deposit: 0, ...tracked(itemIds) };
        APPTS.push(r); recurDates.push(r.date);
      });
    }
  }
  bk.done = recurDates.length ? { ...a, recurDates, refName } : { ...a, refName };
  saveData(); renderBook(); renderCartBar();
  if (isPhone()) $('#book').scrollIntoView({ block: 'start' });
}

function findClient(name, phone, lang) {
  const digits = phone.replace(/\D/g, '');
  let c = CLIENTS.find(x => x.phone.replace(/\D/g, '') === digits);
  if (!c) { c = { id: nid('c', 'cli'), name: name.trim(), phone: phone.trim(), lang, notes: '', tags: [], refCredit: 0, pk: [] }; CLIENTS.push(c); }
  else c.lang = lang;
  return c;
}

/* ---------- client account & wallet drawer ---------- */
function openWallet(tab) {
  if (PUB) return;
  if (tab) walletTab = tab;
  lastFocus = document.activeElement;
  $('#drTitle').textContent = t('walTitle');
  $('#drClose').setAttribute('aria-label', t('closeM'));
  renderWallet();
  $('#drawerBg').hidden = false; syncOverlays(); renderCartBar(); $('#drClose')?.focus();
}
function closeWallet() {
  if ($('#drawerBg').hidden) return;
  $('#drawerBg').hidden = true; sendGiftCode = null; lastTransfer = null; refShared = false; wRevId = null;
  syncOverlays(); lastFocus?.focus?.(); lastFocus = null; renderCartBar();
}
function clientGifts(c) {
  return GIFTS.filter(g => g.owner === c.id || (!g.owner && g.to.toLowerCase() === c.name.toLowerCase()));
}
function signInClient(c) {
  clientUser = c.id; walletTab = 'appts'; wRevId = null; sendGiftCode = null; lastTransfer = null; refShared = false; save();
  if (!bk.name) bk.name = c.name;
  if (!bk.phone) bk.phone = c.phone;
  if (!bk.rlang) bk.rlang = c.lang;
  renderClientNav(); renderBook(); renderGift(); renderWallet();
}
function renderWallet() {
  const body = $('#drBody'), c = curClient();
  if (!c) {
    const demos = [...CLIENTS].sort((a, b) => {
      const sa = clientGifts(a).reduce((s, g) => s + g.bal, 0) * 2 + ((a.pk || []).reduce((s, k) => s + k.left, 0) * 15) + (a.refCredit || 0);
      const sb = clientGifts(b).reduce((s, g) => s + g.bal, 0) * 2 + ((b.pk || []).reduce((s, k) => s + k.left, 0) * 15) + (b.refCredit || 0);
      return sb - sa;
    }).slice(0, 3);
    body.innerHTML = `<h3 style="margin-top:0">${t('walLoginH')}</h3><p class="small mute">${t('walLoginP')}</p>
    <label class="field">${t('phone')}<input id="wl-phone" type="tel" placeholder="(813) 555-0117"></label>
    <label class="field">${t('name')}<input id="wl-name" placeholder="${esc(t('walNamePh'))}"></label>
    <button class="btn" style="width:100%" data-act="walletLogin">${t('walLoginBtn')}</button>
    ${demos.length ? `<h3 style="margin-top:22px">${t('walDemoH')}</h3><div class="demo-users">${demos.map(u => {
      const gc = clientGifts(u).reduce((s, g) => s + g.bal, 0), pk = (u.pk || []).reduce((s, k) => s + k.left, 0);
      return `<button class="du-btn" data-act="demoLogin" data-v="${esc(u.id)}"><div><b>${esc(u.name)}</b><span>${esc(u.phone)}${pk ? ` · ${pk} ${t('sessions')}` : ''}${gc ? ` · ${$$(gc)} ${t('wGifts').toLowerCase()}` : ''}${u.refCredit ? ` · ${$$(u.refCredit)} credit` : ''}</span></div><span style="font-weight:600;color:var(--cink)">→</span></button>`;
    }).join('')}</div>` : ''}`;
    return;
  }
  const st = cliStats(c), mine = APPTS.filter(a => a.client === c.id && a.kind !== 'block');
  const up = mine.filter(a => a.status === 'confirmed' && a.date >= T).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const past = mine.filter(a => a.status === 'done' || a.date < T).sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start);
  const myGifts = clientGifts(c);
  let h = `<div class="wcard" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
    <div style="display:flex;align-items:center;gap:10px"><span class="av" style="background:var(--coral)">${esc(c.name[0])}</span><div><b>${esc(c.name)}</b><div class="small mute numv">${esc(c.phone)}</div></div></div>
    <button class="cp" data-act="walletLogout">${t('walSignOut')}</button>
  </div>
  <div class="wtabs">
    <button data-act="wtab" data-v="appts" aria-pressed="${walletTab === 'appts'}">${t('wAppts')} (${up.length})</button>
    <button data-act="wtab" data-v="perks" aria-pressed="${walletTab === 'perks'}">${t('wPerks')}</button>
    <button data-act="wtab" data-v="gifts" aria-pressed="${walletTab === 'gifts'}">${t('wGifts')} (${myGifts.filter(g => g.bal > 0).length})</button>
  </div>`;

  if (walletTab === 'appts') {
    const completed = past.filter(a => a.status === 'done');
    if (completed.length) {
      const lastA = completed[0], ls = staffOf(lastA.staff);
      h += `<div class="repeat-banner"><div><span class="eyebrow" style="margin-bottom:2px">↻ ${t('wRepeatH')}</span><b>${esc(apptName(lastA))}</b><div class="small mute">${t('with')} ${esc(ls.name)} · ${$$(lastA.price)}</div></div><button class="btn xs" data-act="wRebook" data-v="${esc(lastA.id)}">${t('wRepeatBtn')}</button></div>`;
    }
    h += `<h3 style="margin-top:4px">${t('wUpcoming')}</h3>`;
    h += up.length ? up.map(a => {
      const s = staffOf(a.staff), freeChg = canSelfChange(a);
      const chgMsg = L === 'es' ? `¡Hola ${BRAND.name}! Necesito cambiar mi cita del ${fmtD(a.date)} a las ${fmtT(a.start)} (${apptName(a)}).` : `Hi ${BRAND.name}! I need to reschedule my ${fmtD(a.date)} at ${fmtT(a.start)} appointment (${apptName(a)}).`;
      return `<div class="wcard"><div class="line" style="padding:0"><b>${fmtD(a.date)} · ${fmtT(a.start)}</b><span class="badge">${t('st_' + a.status)}</span></div><div class="small" style="margin:6px 0">${esc(apptName(a))}<br><span class="mute">${t('with')} ${esc(s.name)} · ${$$(a.price)}</span></div>${freeChg ? `<div class="acts"><button class="btn xs ghost" data-act="wResched" data-v="${esc(a.id)}">${t('wResched')}</button><button class="btn xs ghost" data-act="wCancel" data-v="${esc(a.id)}">${t('cancel')}</button></div>` : `<div class="small mute" style="margin-top:6px">🔒 ${esc(tf('wLocked', { h: cancelH, name: BRAND.name }))}</div>${BRAND.phone ? `<div class="acts"><a class="wa-btn" href="${esc(waLink(BRAND.phone, chgMsg))}" target="_blank" rel="noopener">${WA_IC}${t('waMsgBiz')}</a></div>` : ''}`}</div>`;
    }).join('') : `<p class="small mute">${t('wNoAppts')}</p>`;
    if (past.length) {
      h += `<h3>${t('wPast')}</h3>` + past.slice(0, 5).map(a => {
        const s = staffOf(a.staff), doneRev = REVIEWS.some(r => String(r.apptId) === String(a.id));
        const canRev = a.status === 'done', isOpen = canRev && String(wRevId) === String(a.id);
        return `<div class="wcard"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(apptName(a))}</b><div class="small mute">${fmtD(a.date)} · ${esc(s.name)} · ${$$(a.price)}${a.status !== 'done' ? ' · ' + t('st_' + a.status) : ''}</div></div><div style="display:flex;gap:6px;align-items:center">${canRev ? (doneRev ? `<span class="badge">${t('wReviewed')}</span>` : `<button class="cp" data-act="openWRev" data-v="${esc(a.id)}">${t('wLeaveRev')}</button>`) : ''}<button class="cp" data-act="wRebook" data-v="${esc(a.id)}">${t('wRebook')}</button></div></div>${isOpen ? `<div class="sendbox"><div class="starpick">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= wRevRate ? 'on' : ''}" data-act="wRevStar" data-v="${n}" aria-label="${n}/5">★</button>`).join('')}</div><label class="field"><textarea id="wr-text" rows="2" placeholder="${esc(t('wRevPh'))}"></textarea></label><div class="acts"><button class="btn xs" data-act="submitWRev" data-v="${esc(a.id)}">${t('wRevSubmit')}</button><button class="btn xs ghost" data-act="openWRev" data-v="">${t('close')}</button></div></div>` : ''}</div>`;
      }).join('');
    }
  } else if (walletTab === 'perks') {
    if (on('loyalty')) h += `<div class="loy-card"><span class="eyebrow" style="color:var(--gold)">${esc(BRAND.name)}</span><div style="font-family:var(--serif);font-size:28px;line-height:1.1;margin-bottom:8px">${tf('loyT', { n: LOY.n, p: LOY.p })}</div>${dots(st.visits)}<div class="small" style="opacity:.82;margin-top:8px">${st.visits % LOY.n} / ${LOY.n} ${t('visits')}${st.visits % LOY.n === LOY.n - 1 ? ' · ★ ' + t('nextRew') : ''}</div></div>`;
    if (disc().referral) {
      const refUrl = directUrl({ ref: refSlugOf(c) });
      const refMsg = L === 'es' ? `¡Te regalo $20 en tu primera visita en ${BRAND.name}! Reserva con mi enlace: ${refUrl}` : `Here's $20 off your first booking at ${BRAND.name}! Book with my link: ${refUrl}`;
      h += `<div class="wcard"><span class="eyebrow">${t('refH')}</span>${c.refCredit > 0 ? `<div style="margin-bottom:8px"><span class="badge ok">✦ ${esc(tf('refEarned', { amt: $$(c.refCredit) }))}</span></div>` : ''}<p class="small mute">${t('refP')}</p><div class="small" style="word-break:break-all;font-weight:600;margin-bottom:8px">${esc(refUrl)}</div><div class="acts" style="margin-top:6px"><button class="btn xs" data-act="shareRef">${t('refShare')}</button><a class="wa-btn" href="${esc(waLink('', refMsg))}" target="_blank" rel="noopener">${WA_IC}${t('sendWa')}</a></div>${refShared ? `<div class="bubble" style="margin-top:10px;margin-bottom:0">${esc(refMsg)}</div>` : ''}</div>`;
    } else if (c.refCredit > 0) h += `<div class="wcard"><span class="badge ok">✦ ${esc(tf('refEarned', { amt: $$(c.refCredit) }))}</span></div>`;
    const activePk = (c.pk || []).filter(k => k.left > 0);
    if (on('packages')) {
      h += `<h3>${t('active')}</h3>`;
      h += activePk.length ? activePk.map(k => { const p = PKGS.find(x => x.id === k.p); if (!p) return ''; return `<div class="wcard" style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><b>${esc(nm(p))}</b><div class="small mute">${k.left} ${t('left')}</div></div><button class="btn xs" data-act="pickPkgSvc" data-v="${esc(p.svc)}">${t('wBookUse')}</button></div>`; }).join('') : `<p class="small mute">${t('none')}</p>`;
    }
  } else {
    h += `<h3 style="margin-top:4px">${t('wGiftMine')}</h3>`;
    if (lastTransfer) h += `<div class="perk"><b>${t('wClaimPreview')}</b><div class="bubble" style="margin:6px 0 8px">${esc(lastTransfer.text)}</div><a class="wa-btn" href="${esc(waLink(lastTransfer.phone, lastTransfer.text))}" target="_blank" rel="noopener">${WA_IC}${t('sendWa')}</a></div>`;
    if (!myGifts.length) h += `<p class="small mute">${t('wNoGifts')}</p><a class="btn sm" href="#rewSec" data-act="closeWallet">${t('wBuyGift')}</a>`;
    else {
      h += myGifts.map(g => `<div class="wcard">
        <div class="gcard" style="margin-top:0;max-width:none"><div class="gtop"><span class="gbrand">${esc(BRAND.name)}</span><b>${$$(g.bal)}</b></div><span>${t('gCode')}: <b>${esc(g.code)}</b><br><span class="small" style="opacity:.82">${t('gFrom')} ${esc(g.from || BRAND.name)} · ${t('balance')} ${$$(g.bal)} / ${$$(g.amt)}</span></span></div>
        ${g.bal > 0 ? `<div class="acts"><button class="btn xs" data-act="useGiftWallet" data-v="${esc(g.code)}">${t('wUseGift')}</button><button class="btn xs ghost" data-act="openSendGift" data-v="${esc(g.code)}">${t('wSendFriend')}</button></div>` : ''}
        ${sendGiftCode === g.code ? `<div class="sendbox"><h3 style="margin-top:0">${t('wSendTitle')}</h3>
          <label class="field">${t('wRecName')}<input id="sg-name" autocomplete="off"></label>
          <div class="row2"><label class="field">${t('wRecPhone')}<input id="sg-phone" type="tel" placeholder="(813) 555-0199"></label><label class="field">${t('wSendAmt')}<input id="sg-amt" type="number" min="5" step="any" max="${g.bal}" value="${g.bal}"></label></div>
          <label class="field">${t('wNote')}<input id="sg-note" placeholder="${esc(t('giftNotePh'))}"></label>
          <p class="warn small" id="sg-err" hidden>${t('wSentBad')}</p>
          <div class="acts"><button class="btn sm" data-act="sendGift" data-v="${esc(g.code)}">${t('wSendBtn')}</button><button class="btn sm ghost" data-act="openSendGift" data-v="">${t('close')}</button></div>
        </div>` : ''}
      </div>`).join('');
    }
  }
  body.innerHTML = h;
}

/* ---------- dashboard ---------- */
function renderDash() {
  const vis = { bun: on('bundles') };
  if (vis[dtab] === false) dtab = 'cal';
  document.querySelectorAll('[data-act=dtab]').forEach(b => { b.hidden = vis[b.dataset.v] === false; b.setAttribute('aria-pressed', b.dataset.v === dtab); });
  const inMore = !['cal', 'cli', 'svc'].includes(dtab);
  $('[data-bn=more]').setAttribute('aria-pressed', inMore);
  $('#moreList').innerHTML = ['bun', 'rew', 'web', 'ins', 'set'].filter(k => vis[k] !== false).map(k => `<button class="mitem" data-act="dtab" data-v="${k}" aria-pressed="${dtab === k}">${t({ bun: 'tBun', rew: 'tRew', web: 'tWeb', ins: 'tIns', set: 'tSet' }[k])}</button>`).join('')
    + `<button class="mitem" data-act="moreCmd">${t('cmdHint')}</button>`
    + `<button class="mitem" data-act="moreCopyLink">${t('copyLink')}</button>`
    + (deferredInstallPrompt || isIosSafari() ? `<button class="mitem" data-act="installApp">${t('installApp')}</button>` : '')
    + (isDemo() ? `<button class="mitem" style="color:var(--mute)" data-act="resetDemo">${t('resetDemo')}</button>` : '');
  $('#dName').textContent = BRAND.name;
  $('#slugT').textContent = bookUrl().replace('https://', '');
  const tabTitles = { cal: 'tCal', svc: 'tSvc', bun: 'tBun', rew: 'tRew', cli: 'tCli', web: 'tWeb', ins: 'tIns', set: 'tSet' };
  if ($('#planNote')) $('#planNote').innerHTML = planNoteHtml();
  if ($('#dTabTitle')) $('#dTabTitle').textContent = t(tabTitles[dtab] || 'tCal');
  if ($('#cnt-cal')) $('#cnt-cal').textContent = APPTS.filter(a => a.date === T && a.kind !== 'block' && a.status !== 'cancelled').length;
  if ($('#cnt-cli')) $('#cnt-cli').textContent = CLIENTS.length;
  ({ cal: dCal, svc: dSvc, bun: dBun, rew: dRew, cli: dCli, web: dWeb, ins: dIns, set: dSet })[dtab]();
}

function findClientPkg(c, ref) {
  if (!c?.pk?.length || !ref) return null;
  if (ref.clientPackageId) { const hit = c.pk.find(k => k.id === ref.clientPackageId); if (hit) return hit; }
  return ref.idx != null && c.pk[ref.idx] ? c.pk[ref.idx] : null;
}

function creditReferralOnDone(a) {
  if (!a.refBy || a.refCredited) return null;
  const referrer = CLIENTS.find(x => x.id === a.refBy);
  if (!referrer) return null;
  referrer.refCredit = (referrer.refCredit || 0) + REFERRAL_AMT;
  a.refCredited = true;
  return { referrer, undo: () => { referrer.refCredit = Math.max(0, (referrer.refCredit || 0) - REFERRAL_AMT); a.refCredited = false; } };
}

function cancelApptObj(a) {
  const prev = a.status; a.status = 'cancelled';
  let refundedGift = null, refundedPkg = null, removedPkg = null, refundedRefCredit = null, refundedPromo = null;
  if (a.giftUsed) { const g = GIFTS.find(x => x.code === a.giftUsed.code); if (g) { g.bal += a.giftUsed.amt; refundedGift = { g, amt: a.giftUsed.amt }; } }
  if (a.refCreditUsed) { const c = CLIENTS.find(x => x.id === a.client); if (c) { c.refCredit = (c.refCredit || 0) + a.refCreditUsed; refundedRefCredit = { c, amt: a.refCreditUsed }; } }
  if (a.promoUsed) { const p = PROMOS.find(x => x.code === a.promoUsed.code); if (p && p.uses > 0) { p.uses--; refundedPromo = p; } }
  if (a.pkgUsed) { const c = CLIENTS.find(x => x.id === a.client); const pk = findClientPkg(c, a.pkgUsed); if (pk) { pk.left++; refundedPkg = pk; } }
  if (a.pkgBought) {
    const c = CLIENTS.find(x => x.id === a.client), pk = findClientPkg(c, a.pkgBought);
    if (pk) {
      const def = PKGS.find(p => p.id === pk.p), idx = c.pk.indexOf(pk);
      if (def && pk.left === def.n - 1 && idx >= 0) { removedPkg = { c, idx, val: pk }; c.pk.splice(idx, 1); }
      else { pk.left++; refundedPkg = pk; }
    }
  }
  return () => {
    a.status = prev;
    if (refundedGift) refundedGift.g.bal -= refundedGift.amt;
    if (refundedRefCredit) refundedRefCredit.c.refCredit = Math.max(0, (refundedRefCredit.c.refCredit || 0) - refundedRefCredit.amt);
    if (refundedPromo) refundedPromo.uses++;
    if (refundedPkg) refundedPkg.left--;
    if (removedPkg) removedPkg.c.pk.splice(Math.min(removedPkg.idx, removedPkg.c.pk.length), 0, removedPkg.val);
  };
}

function weekStart(dateStr) {
  const dt = parse(dateStr);
  const diff = (dt.getDay() + 6) % 7;
  return addDays(dt, -diff);
}

function dCal() {
  const day = APPTS.filter(a => a.date === calDate).sort((a, b) => a.start - b.start);
  const live = day.filter(a => a.status !== 'cancelled' && a.kind !== 'block');
  const h = HOURS[parse(calDate).getDay()];
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const oh = Object.values(HOURS).filter(Boolean), ap = day.filter(a => a.status !== 'cancelled');
  const OPEN = Math.floor(Math.min(...oh.map(x => x[0]), ...ap.map(a => a.start), 540) / 60) * 60;
  const CLOSE_MAX = Math.ceil(Math.max(...oh.map(x => x[1]), ...ap.map(a => a.start + a.dur), OPEN + 480) / 60) * 60;
  const NH = (CLOSE_MAX - OPEN) / 60, GH = NH * 66;
  const crew = STAFF.filter(s => team().includes(s) || ap.some(a => a.staff === s.id));
  const stepDays = calView === 'week' ? 7 : 1;
  let g, headLblLg, headLblSh, headMeta;

  if (calView === 'week') {
    const mon = weekStart(calDate);
    const wkDays = [...Array(7)].map((_, i) => ymd(addDays(mon, i)));
    const wkLive = APPTS.filter(a => wkDays.includes(a.date) && a.status !== 'cancelled' && a.kind !== 'block');
    headLblLg = tf('weekTitle', { d: fmtD(wkDays[0], { month: 'short', day: 'numeric' }) + ' – ' + fmtD(wkDays[6], { month: 'short', day: 'numeric' }) });
    headLblSh = fmtD(wkDays[0], { month: 'short', day: 'numeric' }) + '–' + fmtD(wkDays[6], { day: 'numeric' });
    headMeta = `${wkLive.length} ${t('appts')} · ${$$(wkLive.reduce((s, a) => s + a.price, 0))} ${t('bookedV')}`;
    g = `<div class="wkgrid">${wkDays.map(d => {
      const dh = HOURS[parse(d).getDay()];
      const list = APPTS.filter(a => a.date === d && a.kind !== 'block').sort((a, b) => a.start - b.start);
      const dayLive = list.filter(a => a.status !== 'cancelled');
      const rev = dayLive.reduce((s, a) => s + a.price, 0);
      return `<div class="wkcol${d === calDate ? ' is-sel' : ''}${!dh ? ' is-closed' : ''}">
        <button class="wkhd" data-act="weekDay" data-v="${d}"><b>${d === T ? t('todayB') + ' · ' : ''}${fmtD(d, { weekday: 'short', day: 'numeric' })}</b><span>${dh ? `${dayLive.length} · ${$$(rev)}` : t('closed')}</span></button>
        <div class="wkbody">${list.length ? list.map(a => {
          const c = CLIENTS.find(x => x.id === a.client), s = staffOf(a.staff);
          return `<button class="wkitem ${a.status}${selAppt === a.id ? ' sel' : ''}" style="--c:${esc(s.c)}" data-act="wkAppt" data-d="${d}" data-v="${esc(a.id)}"><b>${fmtT(a.start)} · ${esc(c?.name.split(' ')[0] || '')}</b><span>${esc(apptName(a))} · ${esc(s.name)}</span>${remBadge(a)}</button>`;
        }).join('') : `<span class="small mute" style="padding:4px">${dh ? t('none') : ''}</span>`}</div>
      </div>`;
    }).join('')}</div>`;
  } else if (calView === 'grid') {
    headLblLg = fmtD(calDate, { weekday: 'long', month: 'long', day: 'numeric' });
    headLblSh = fmtD(calDate);
    headMeta = `${live.length} ${t('appts')} · ${$$(live.reduce((s, a) => s + a.price, 0))} ${t('bookedV')}`;
    g = `<div class="cal" id="calGrid" style="grid-template-columns:48px repeat(${crew.length},minmax(115px,1fr));--gh:${GH}px"><div class="ch"></div>${crew.map(s => `<div class="ch"><span class="dot" style="background:${esc(s.c)}"></span>${esc(s.name)}</div>`).join('')}`;
    if (!h && !ap.length) g += `<div class="closed">${t('closed')}</div>`;
    else {
      g += `<div class="times">${[...Array(NH + 1)].map((_, i) => `<span style="top:${i === 0 ? 8 : i === NH ? GH - 8 : i * 66}px">${fmtT(OPEN + i * 60).replace(':00', '')}</span>`).join('')}</div>`;
      const nowLine = calDate === T && nowM > OPEN && nowM < CLOSE_MAX ? `<div class="now" style="top:${(nowM - OPEN) * PX}px"></div>` : '';
      g += crew.map(s => {
        const colItems = day.filter(a => a.staff === s.id);
        const lay = layoutColAppts(colItems);
        const sh = staffHours(s, HOURS, calDate);
        const offDay = isStaffOff(s, calDate);
        const preOff = !sh ? `<div class="offhrs" style="top:0;height:${GH}px"><span class="offhrs-lbl">${esc(offDay ? t('staffOffDay') : t('closed'))}</span></div>` : sh[0] > OPEN ? `<div class="offhrs" style="top:0;height:${(sh[0] - OPEN) * PX}px"></div>` : '';
        const postOff = sh && sh[1] < CLOSE_MAX ? `<div class="offhrs" style="top:${(sh[1] - OPEN) * PX}px;height:${(CLOSE_MAX - sh[1]) * PX}px"></div>` : '';
        return `<div class="col" data-s="${esc(s.id)}">${preOff}${postOff}${nowLine}${colItems.map(a => {
          const c = CLIENTS.find(x => x.id === a.client), blk = a.kind === 'block', cmp = a.dur <= 45;
          const lp = lay.get(a.id) || { col: 0, n: 1 };
          const colStyle = lp.n > 1 ? `;--col-l:${(lp.col / lp.n * 100).toFixed(2)}%;--col-w:${(100 / lp.n).toFixed(2)}%` : '';
          return `<button class="ap ${blk ? 'block ' : ''}${cmp ? 'compact ' : ''}${a.status}${selAppt === a.id ? ' sel' : ''}" style="--c:${esc(s.c)};top:${(a.start - OPEN) * PX}px;height:${Math.max(26, a.dur * PX - 2)}px${colStyle}" data-act="appt" data-v="${esc(a.id)}"><b>${esc(blk ? t(a.why) : c?.name.split(' ')[0] || '')}</b><span>${fmtT(a.start)}${blk ? '' : ' · ' + esc(apptName(a))}</span>${blk ? '' : remBadge(a, a.dur < 50 ? 'tiny' : '')}</button>${!blk && a.status !== 'cancelled' && a.buf > BUF ? `<i class="apbuf" style="top:${(a.start + a.dur - OPEN) * PX}px;height:${a.buf * PX}px" title="${esc(tf('bufN', { n: a.buf }))}"></i>` : ''}`;
        }).join('')}</div>`;
      }).join('');
    }
    g += '</div>';
    if (h) g += `<p class="small mute" style="margin-top:8px">${t('dragHint')}</p>`;
  } else {
    headLblLg = fmtD(calDate, { weekday: 'long', month: 'long', day: 'numeric' });
    headLblSh = fmtD(calDate);
    headMeta = `${live.length} ${t('appts')} · ${$$(live.reduce((s, a) => s + a.price, 0))} ${t('bookedV')}`;
    const rows = day.filter(a => calStaff === 'all' || !crew.some(s => s.id === calStaff) || a.staff === calStaff);
    g = `<div class="chips"><button class="chip sm" data-act="cstaff" data-v="all" aria-pressed="${calStaff === 'all'}">${t('allS')}</button>${crew.map(s => `<button class="chip sm" data-act="cstaff" data-v="${esc(s.id)}" aria-pressed="${calStaff === s.id}"><span class="dot" style="background:${esc(s.c)}"></span> ${esc(s.name)}</button>`).join('')}</div>`;
    g += !h && !rows.length ? `<p class="closed">${t('closed')}</p>` : `<div class="agenda">${rows.map(a => {
      const c = CLIENTS.find(x => x.id === a.client), s = staffOf(a.staff), blk = a.kind === 'block';
      return `<button data-act="appt" data-v="${esc(a.id)}" class="${selAppt === a.id ? 'sel' : ''}"><span><b>${fmtT(a.start)}</b><br><span class="small mute">${a.dur} ${t('min')}</span></span><span class="${a.status === 'cancelled' || a.status === 'noshow' ? 'x' : ''}"><span class="dot" style="background:${esc(s.c)}"></span> <b>${esc(blk ? t(a.why) : c?.name || '')}</b><br><span class="small mute">${blk ? esc(s.name) : esc(apptName(a) + ' · ' + s.name)}</span></span><span class="ag-b"><span class="badge">${blk ? t('block') : t('st_' + a.status)}</span>${blk ? '' : remBadge(a)}</span></button>`;
    }).join('') || `<p class="mute" style="padding:14px">${t('none')}</p>`}</div>`;
  }

  $('#dbody').innerHTML = `<div class="calnav"><strong><span class="lg">${esc(headLblLg)}</span><span class="sh">${esc(headLblSh)}</span></strong><span class="mute small numv">${esc(headMeta)}</span><button class="chip" data-act="day" data-v="${-stepDays}" aria-label="${esc(t('prevDay'))}">‹</button><button class="chip" data-act="day" data-v="0">${t('todayB')}</button><button class="chip" data-act="day" data-v="${stepDays}" aria-label="${esc(t('nextDay'))}">›</button></div>
  <div class="calnav"><div class="chips" style="margin:0"><button class="chip sm" data-act="cview" data-v="grid" aria-pressed="${calView === 'grid'}">${t('grid')}</button><button class="chip sm" data-act="cview" data-v="week" aria-pressed="${calView === 'week'}">${t('week')}</button><button class="chip sm" data-act="cview" data-v="list" aria-pressed="${calView === 'list'}">${t('list')}</button></div>${h ? `<div class="calacts" style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="apptForm">+ ${t('addAppt')}</button><button class="btn ghost sm" data-act="blockForm">+ ${t('block')}</button></div>` : ''}</div>
  ${!h && ap.length && calView !== 'week' ? `<p class="warn small">${t('closedAppts')}</p>` : ''}<div class="dgrid"><div class="scroll">${g}</div>${(selAppt || sideForm) ? '<div class="dscrim" data-act="closeDetail"></div>' : ''}<aside class="detail${(selAppt || sideForm) ? ' open' : ''}" aria-label="${esc(t('pick'))}">${(selAppt || sideForm) ? `<button class="del dclose" data-act="closeDetail" aria-label="${t('close')}">×</button>` : ''}${detail()}</aside></div>`;
  syncOverlays();
}

function svcCheckboxesHtml(sid, selectedIds, attrName) {
  const s = STAFF.find(x => x.id === sid) || STAFF[0];
  const eligibleSvcs = SVC.filter(sv => s.does.includes(sv.cat)).sort((a, b) => !!a.addon - !!b.addon);
  const picked = selectedIds.length ? selectedIds : (eligibleSvcs[0] ? [eligibleSvcs[0].id] : []);
  return eligibleSvcs.map(sv => `<label><span class="sp-l"><input type="checkbox" data-${attrName}="${esc(sv.id)}"${picked.includes(sv.id) ? ' checked' : ''}><span>${sv.addon ? '+ ' : ''}${esc(nm(sv))}</span></span><span class="small mute numv">${$$(sv.price)} · ${sv.dur}${t('min')}</span></label>`).join('');
}
function summarizeSvcIds(ids) {
  const svcs = ids.map(svc).filter(Boolean);
  const dur = svcs.reduce((a, s) => a + s.dur, 0);
  const price = svcs.reduce((a, s) => a + s.price, 0);
  return { svcs, dur, price };
}

function detail() {
  const h = HOURS[parse(calDate).getDay()];
  let d = '';
  if (sideForm === 'block' && h) {
    const times = []; for (let m = h[0]; m < h[1]; m += 15) times.push(m);
    d = `<h2>${t('block')}</h2><label class="field">${t('bWho')}<select id="bf-staff">${team().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
    <div class="row2"><label class="field">${t('bStart')}<select id="bf-start">${times.map(m => `<option value="${m}" ${m === Math.max(h[0], 720) ? 'selected' : ''}>${fmtT(m)}</option>`).join('')}</select></label>
    <label class="field">${t('bLen')}<select id="bf-len">${[15, 30, 45, 60, 120].map(n => `<option value="${n}" ${n === 30 ? 'selected' : ''}>${n} ${t('min')}</option>`).join('')}<option value="rest">${t('allDay')}</option></select></label></div>
    <label class="field">${t('bWhy')}<select id="bf-why">${['lunch', 'brk', 'personal', 'training'].map(w => `<option value="${w}">${t(w)}</option>`).join('')}</select></label>
    <p class="warn small" id="bf-err" hidden>${t('blockTooLong')}</p>
    <div class="acts"><button class="btn" data-act="saveBlock">${t('saveB')}</button><button class="btn ghost" data-act="closeSide">${t('close')}</button></div>`;
  } else if (sideForm === 'appt' && h) {
    const times = []; for (let m = h[0]; m < h[1]; m += 15) times.push(m);
    const st0 = team()[0];
    const sv0 = mainSvc().find(sv => st0.does.includes(sv.cat)) || SVC[0];
    const firstFree = times.find(m => sv0 && freeAt(st0.id, calDate, m, sv0.dur, null, false, sv0.buf || 0)) ?? h[0];
    const noCli = !CLIENTS.length;
    const defCli = prefillCliId && CLIENTS.some(c => c.id === prefillCliId) ? prefillCliId : (CLIENTS[0]?.id || '__new');
    d = `<h2>${t('addAppt')}</h2>
    <label class="field">${t('client')}<select id="af-cli">${CLIENTS.map(c => `<option value="${esc(c.id)}"${c.id === defCli ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new"${noCli ? ' selected' : ''}>${t('newClient')}</option></select></label>
    <div id="af-newbox"${noCli ? '' : ' hidden'}><div class="row2"><label class="field">${t('name')}<input id="af-name"></label><label class="field">${t('phone')}<input id="af-phone" type="tel" placeholder="(813) 555-0100"></label></div></div>
    <div class="row2"><label class="field">${t('bWho')}<select id="af-staff">${team().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
    <label class="field">${t('bStart')}<select id="af-start">${times.map(m => `<option value="${m}" ${m === firstFree ? 'selected' : ''}>${fmtT(m)}</option>`).join('')}</select></label></div>
    <div class="field">${t('svcLbl')}<div class="svc-pick" id="af-svcs">${svcCheckboxesHtml(st0.id, sv0 ? [sv0.id] : [], 'afsvc')}</div><span class="small mute numv" id="af-sum">${sv0 ? `${sv0.dur} ${t('min')} · ${$$(sv0.price)}` : ''}</span></div>
    <label class="field">${t('apptNoteLbl')}<input id="af-note" placeholder="${esc(intakePh())}"></label>
    <label class="field">${t('remind')}<select id="af-rem"><option value="whatsapp">${t('wa')}</option><option value="sms">${t('sms')}</option></select></label>
    <p class="warn small" id="af-err" hidden>${t('cantMove')}</p>
    <div class="acts"><button class="btn" data-act="saveAppt">${t('saveAppt')}</button><button class="btn ghost" data-act="closeSide">${t('close')}</button></div>`;
  } else {
    const a = APPTS.find(x => x.id === selAppt && x.date === calDate);
    if (!a) d = `<p class="mute small">${t('pick')}</p>`;
    else if (a.kind === 'block') {
      const s = staffOf(a.staff);
      d = `<span class="badge">${t('block')}</span><h2 style="margin-top:10px">${t(a.why)}</h2><p class="mute">${esc(s.name)} · ${fmtT(a.start)}–${fmtT(a.start + a.dur)}</p><button class="btn ghost sm" data-act="rmBlock">${t('rmBlock')}</button>`;
    } else if (sideForm === 'pos' && a.status === 'confirmed') {
      const c = CLIENTS.find(x => x.id === a.client), balDue = Math.max(0, a.price - (a.deposit || 0));
      const tipAmt = Math.round((a.origPrice || a.price) * (posTipPct / 100));
      const collect = balDue + tipAmt;
      d = `<span class="badge">${t('posH')}</span><h2 style="margin-top:8px">${esc(c?.name || '')}</h2><p class="small mute">${esc(apptName(a))}</p>
      <div class="pos-box">
        <div class="line small"><span>${t('price')}</span><b>${$$(a.price)}</b></div>
        ${a.deposit ? `<div class="line small"><span>${t('paidDep')}</span><span>-${$$(a.deposit)}</span></div>` : ''}
        <div class="line tot"><span>${t('posBal')}</span><span>${$$(balDue)}</span></div>
        <h3 style="margin:12px 0 4px">${t('posTip')}</h3>
        <div class="tiprow">${[0, 15, 20, 25].map(p => `<button data-act="posTip" data-v="${p}" aria-pressed="${posTipPct === p}">${p ? p + '%' : t('posNoTip')}</button>`).join('')}</div>
        <h3 style="margin:8px 0 6px">${t('posPay')}</h3>
        <div class="chips" style="margin:0 0 12px">${[['card', 'posCard'], ['tap', 'posTap'], ['cash', 'posCash']].map(([k, lb]) => `<button class="chip sm" data-act="posPay" data-v="${k}" aria-pressed="${posMethod === k}">${t(lb)}</button>`).join('')}</div>
        <button class="btn" style="width:100%" data-act="posComplete">${tf('posCollect', { p: $$(collect) })}</button>
        <button class="btn ghost sm" style="width:100%;margin-top:8px" data-act="closeSide">${t('close')}</button>
      </div>`;
    } else if (sideForm === 'resched' && a.status === 'confirmed') {
      const c = CLIENTS.find(x => x.id === a.client);
      const openDays = [...Array(60)].map((_, i) => ymd(addDays(today, i))).filter(dx => HOURS[parse(dx).getDay()]);
      if (!openDays.includes(a.date)) openDays.unshift(a.date);
      const rh = HOURS[parse(a.date).getDay()] || [540, 1080];
      const times = []; for (let m = rh[0]; m + 15 <= rh[1]; m += 15) times.push(m);
      if (!times.includes(a.start)) times.unshift(a.start);
      const pros = team();
      const sum = summarizeSvcIds(a.items || []);
      d = `<span class="badge">${t('reschedH')}</span><h2 style="margin-top:8px">${esc(c?.name || '')}</h2>
      <label class="field">${t('dateLbl')}<select id="rs-date">${openDays.map(dx => `<option value="${dx}"${dx === a.date ? ' selected' : ''}>${dx === T ? t('todayB') + ' · ' : ''}${fmtD(dx)}</option>`).join('')}</select></label>
      <div class="row2"><label class="field">${t('bWho')}<select id="rs-staff">${pros.map(s => `<option value="${esc(s.id)}"${s.id === a.staff ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field">${t('bStart')}<select id="rs-start">${times.map(m => `<option value="${m}"${m === a.start ? ' selected' : ''}>${fmtT(m)}</option>`).join('')}</select></label></div>
      <div class="field">${t('svcLbl')}<div class="svc-pick" id="rs-svcs">${svcCheckboxesHtml(a.staff, a.items || [], 'rssvc')}</div><span class="small mute numv" id="rs-sum">${sum.dur || a.dur} ${t('min')} · ${$$(sum.price || a.price)}</span></div>
      <label class="field">${t('apptNoteLbl')}<input id="rs-note" value="${esc(a.note || '')}"></label>
      <p class="warn small" id="rs-err" hidden>${t('cantMove')}</p>
      <div class="acts"><button class="btn" data-act="saveResched">${t('saveChanges')}</button><button class="btn ghost" data-act="closeSide">${t('close')}</button></div>`;
    } else {
      const c = CLIENTS.find(x => x.id === a.client), s = staffOf(a.staff);
      const perks = [];
      if (a.pkgUsed) perks.push(`${t('pkgCredit')} (-${$$(a.pkgUsed.amt)})`);
      if (a.pkgBought) perks.push(tf('pkgBuyLine', { pkg: a.pkgBought.name }));
      if (a.offPeakAmt) perks.push(`${t('offPeakLine')} (-${$$(a.offPeakAmt)})`);
      if (a.loyAmt) perks.push(`${tf('loyDisc', { p: LOY.p })} (-${$$(a.loyAmt)})`);
      if (a.promoUsed) perks.push(`${tf('promoApplied', { code: a.promoUsed.code })} (-${$$(a.promoUsed.amt)})`);
      if (a.refDiscAmt) perks.push(`${tf('refDiscLine', { name: '' })} (-${$$(a.refDiscAmt)})`);
      if (a.refCreditUsed) perks.push(`${t('refCreditLine')} (-${$$(a.refCreditUsed)})`);
      if (a.giftUsed) perks.push(`${tf('giftApplied', { code: a.giftUsed.code })} (-${$$(a.giftUsed.amt)})`);
      const live = a.status === 'confirmed', first = live ? ['confirmation', 'reminder'] : a.status === 'done' ? ['review'] : [];
      // near the visit it is the reminder that matters; before that, the confirmation
      const kind = first.includes(detMsg) ? detMsg : a.status === 'done' ? 'review' : a.date <= ymd(addDays(today, 2)) ? 'reminder' : 'confirmation';
      const text = first.length ? msg(a, kind) : '';
      const msgBox = first.length ? `<h3>${t(kind === 'review' ? 'revReqH' : 'msgH')} · ${a.remind === 'sms' ? t('sms') : t('wa')}</h3>${first.length > 1 ? `<div class="chips" style="margin:0 0 8px">${first.map(k => `<button class="chip sm" data-act="detMsg" data-v="${k}" aria-pressed="${k === kind}">${t('mk_' + k)}</button>`).join('')}</div>` : ''}<div class="bubble" style="margin-bottom:8px">${esc(text)}</div>
      ${c?.phone ? `<div class="acts" style="margin:0 0 10px">${waOrSms(a, c, text, kind)}${live && a.date >= T ? `<button class="cp" data-act="markRem" data-v="${esc(a.id)}">${t(a.remAt ? 'unmarkRem' : 'markRem')}</button>` : ''}</div>` : ''}` : '';
      d = `<span class="badge">${t('st_' + a.status)}</span> ${remBadge(a)}${live && a.chg === 'moved' ? ` <span class="rb rb-moved"><em>${esc(t('rb_moved'))}</em></span>` : ''}<h2 style="margin-top:10px">${esc(c?.name || '')}</h2><p class="mute small numv">${esc(c?.phone || '')}</p>
      <dl class="kv"><dt>${t('when')}</dt><dd>${fmtD(a.date)}, ${fmtT(a.start)}–${fmtT(a.start + a.dur)}</dd><dt>${t('svcs')}</dt><dd>${esc(a.label ? nm(a.label) + ' (' + a.items.map(i => (svc(i) ? nm(svc(i)) : '')).filter(Boolean).join(' + ') + ')' : apptName(a))}</dd><dt>${t('with')}</dt><dd>${esc(s?.name || '')}</dd><dt>${t('price')}</dt><dd>${$$(a.price)}${a.origPrice && a.origPrice > a.price ? ` <s class="mute">${$$(a.origPrice)}</s>` : ''}${a.deposit ? ` · ${t('paidDep')} ${$$(a.deposit)}` : ''}${a.tip ? ` · ${t('posTipLbl')} ${$$(a.tip)}` : ''}</dd>${perks.length ? `<dt>${t('discounts')}</dt><dd>${esc(perks.join(' · '))}</dd>` : ''}<dt>${t('src')}</dt><dd>${a.src === 'site' ? t('online') : t('walkin')}</dd><dt>${t('lang')}</dt><dd>${c?.lang === 'es' ? 'Español' : 'English'}</dd></dl>
      ${a.note ? `<div class="intake-box"><b>${t('intakeNote')}:</b> ${esc(a.note)}</div>` : ''}
      ${c?.notes ? `<p class="small" style="padding:10px 12px;background:var(--blush);border-radius:10px"><b>${t('notes')}:</b> ${esc(c.notes)}</p>` : ''}
      ${msgBox}
      ${a.status === 'confirmed' ? `<div class="acts"><button class="btn" data-act="openPos">${t('posOpen')}</button><button class="btn ghost" data-act="openResched">${t('reschedBtn')}</button><button class="btn ghost" data-act="st" data-v="noshow">${t('noshow')}</button><button class="btn ghost" data-act="st" data-v="cancelled">${t('cancel')}</button></div>` : a.status === 'done' && c?.phone ? (() => { const rMsg = c.lang === 'es' ? `¡Hola ${c.name.split(' ')[0]}! Gracias por visitarnos en ${BRAND.name}. Si te gustó tu ${apptName(a)}, nos encantaría leer tu reseña en: ${bookUrl()}` : `Hi ${c.name.split(' ')[0]}! Thank you for visiting ${BRAND.name}. If you enjoyed your ${apptName(a)}, we'd love a quick review here: ${bookUrl()}`; return `<div class="perk" style="margin-top:12px"><div class="small" style="font-weight:700;margin-bottom:6px">★ ${t('revReqH')}</div><a class="wa-btn" href="${esc(waLink(c.phone, rMsg))}" target="_blank" rel="noopener">${WA_IC}${t('revReqBtn')}</a></div>`; })() : ''}`;
    }
  }
  const wl = WAIT.filter(w => w.date === calDate);
  if (wl.length && on('waitlist')) {
    d += `<div class="wl"><h3>${t('wlH')} (${wl.length})</h3>${wl.map(w => `<div><b>${esc(w.name)}</b> · ${esc(nm(w.what))}${w.notifiedAt ? ` <span class="badge ok">${esc(t('wlNotifiedBadge'))}</span>` : ''}<br><span class="small mute">${esc(w.phone)}${w.email ? ` · ${esc(w.email)}` : ''} · ${w.lang === 'es' ? 'ES' : 'EN'}</span>${w.state === 'booked' ? `<br><span class="badge">${t('st_booked')}</span>` : w.state === 'offered' ? `<div class="bubble small" style="margin-bottom:8px">${esc(offerMsg(w))}</div><div class="acts"><a class="wa-btn" href="${esc(waLink(w.phone, offerMsg(w)))}" target="_blank" rel="noopener">${WA_IC}${t('sendWa')}</a>${CL?.token && w.email ? `<button class="linkb" data-act="notifyWl" data-v="${esc(w.id)}">${esc(t('wlNotifyBtn'))}</button>` : ''}<button class="linkb" data-act="bookWl" data-v="${esc(w.id)}">${t('bookSpot')}</button></div>` : `<div class="acts"><button class="linkb" data-act="notifyWl" data-v="${esc(w.id)}">${esc(w.email && CL?.token ? t('wlNotifyBtn') : t('offer'))}</button><button class="linkb" data-act="bookWl" data-v="${esc(w.id)}">${t('bookSpot')}</button></div>`}</div>`).join('')}</div>`;
  }
  return d;
}

function saveResched() {
  const a = APPTS.find(x => x.id === selAppt); if (!a) return;
  const nd = $('#rs-date')?.value || a.date, sid = $('#rs-staff')?.value || a.staff, ns = +$('#rs-start')?.value;
  const pickedIds = [...document.querySelectorAll('[data-rssvc]:checked')].map(el => el.dataset.rssvc);
  if (!pickedIds.length) { toast(t('needSvc')); return; }
  const s = STAFF.find(x => x.id === sid);
  if (!s || !canDo(s, pickedIds)) { toast(tf('cantDo', { s: s?.name || '' })); return; }
  const { dur: newDur, price: newPrice } = summarizeSvcIds(pickedIds);
  if (!freeAt(sid, nd, ns, newDur, a.id, a.kind === 'block', bufOf(pickedIds))) { const er = $('#rs-err'); if (er) er.hidden = false; return; }
  const prev = { remAt: a.remAt, okAt: a.okAt, buf: a.buf, date: a.date, staff: a.staff, start: a.start, dur: a.dur, items: [...a.items], itemNames: a.itemNames, label: a.label, price: a.price, origPrice: a.origPrice, note: a.note };
  const sameItems = pickedIds.length === a.items.length && pickedIds.every((id, i) => id === a.items[i]);
  if (a.date !== nd || a.start !== ns) Object.assign(a, moved);
  a.date = nd; a.staff = sid; a.start = ns; a.dur = newDur;
  a.note = ($('#rs-note')?.value || '').trim();
  if (!sameItems) {
    a.buf = bufOf(pickedIds); a.items = pickedIds; a.itemNames = snapItems(pickedIds); a.label = null;
    // Keep what the client already had off (prepaid visit, gift card, promo...).
    const off = (a.origPrice || a.price) - a.price;
    a.origPrice = newPrice; a.price = toCents(Math.max(0, newPrice - off));
  }
  calDate = nd; sideForm = null; selAppt = a.id;
  saveData(); dCal();
  toast(`${t('apptSaved')} · ${fmtD(nd)} ${fmtT(ns)}`, () => {
    Object.assign(a, prev); calDate = prev.date; saveData(); dCal();
  });
}

function saveBlock() {
  const sid = $('#bf-staff').value, start = +$('#bf-start').value, st = STAFF.find(x => x.id === sid);
  const h = staffHours(st, HOURS, calDate) || HOURS[parse(calDate).getDay()];
  const lv = $('#bf-len').value, dur = lv === 'rest' ? h[1] - start : +lv;
  if (dur < 15 || start + dur > h[1] || !freeAt(sid, calDate, start, dur, null, true)) { $('#bf-err').hidden = false; return; }
  const a = { id: nid('', 'apt'), kind: 'block', why: $('#bf-why').value, staff: sid, date: calDate, start, dur, items: [], price: 0, status: 'confirmed' };
  APPTS.push(a); sideForm = null; selAppt = a.id; saveData(); dCal();
  toast(t('blocked'), () => { APPTS = APPTS.filter(x => x !== a); selAppt = null; saveData(); dCal(); });
}

function saveAppt() {
  const sid = $('#af-staff').value, start = +$('#af-start').value;
  const pickedIds = [...document.querySelectorAll('[data-afsvc]:checked')].map(el => el.dataset.afsvc);
  if (!pickedIds.length) { toast(t('needSvc')); return; }
  const { dur, price } = summarizeSvcIds(pickedIds);
  if (!dur || !freeAt(sid, calDate, start, dur, null, false, bufOf(pickedIds))) { $('#af-err').hidden = false; return; }
  let c;
  if ($('#af-cli').value === '__new') {
    const name = $('#af-name').value.trim(), phone = $('#af-phone').value.trim();
    if (!name) { $('#af-name')?.focus(); toast(t('needName')); return; }
    if (phone.replace(/\D/g, '').length < 10) { $('#af-phone')?.focus(); toast(t('needPhone')); return; }
    c = findClient(name, phone, L);
  } else c = CLIENTS.find(x => x.id === $('#af-cli').value);
  if (!c) { toast(t('needName')); return; }
  const note = ($('#af-note')?.value || '').trim();
  const a = { id: nid('', 'apt'), staff: sid, date: calDate, start, dur, items: pickedIds, itemNames: snapItems(pickedIds), label: null, origPrice: price, price, note, client: c.id, status: 'confirmed', src: 'walkin', remind: $('#af-rem').value, deposit: 0, ...tracked(pickedIds) };
  APPTS.push(a); sideForm = null; prefillCliId = null; selAppt = a.id; saveData(); dCal();
  toast(t('apptAdded'), () => { APPTS = APPTS.filter(x => x !== a); selAppt = null; saveData(); dCal(); });
}

function bookFromWaitlist(wid) {
  const w = WAIT.find(x => x.id === wid); if (!w) return;
  const h = HOURS[parse(w.date).getDay()]; if (!h) { toast(t('noOpenDay')); return; }
  const items = (w.items || []).filter(i => svc(i));
  const dur = items.length ? items.reduce((s, i) => s + svc(i).dur, 0) : 45;
  const price = items.length ? items.reduce((s, i) => s + svc(i).price, 0) : 40;
  const staffList = items.length ? STAFF.filter(s => canDo(s, items)) : team();
  let found = null;
  for (let m = h[0]; m + dur <= h[1] && !found; m += 15) {
    const s = staffList.find(st => freeAt(st.id, w.date, m, dur, null, false, bufOf(items)));
    if (s) found = { staff: s.id, start: m };
  }
  if (!found) { toast(t('noOpenDay')); return; }
  const prevState = w.state;
  const c = findClient(w.name, w.phone, w.lang || L);
  const a = { id: nid('', 'apt'), staff: found.staff, date: w.date, start: found.start, dur, items, itemNames: items.length ? snapItems(items) : w.what, label: null, price, client: c.id, status: 'confirmed', src: 'walkin', remind: 'whatsapp', deposit: 0, ...tracked(items) };
  w.state = 'booked'; APPTS.push(a); selAppt = a.id; sideForm = null; saveData(); dCal();
  toast(`${t('wlBooked')}: ${fmtT(found.start)}`, () => { APPTS = APPTS.filter(x => x !== a); w.state = prevState; selAppt = null; saveData(); dCal(); });
}

function tryMove(a, sid, start) {
  const s = STAFF.find(x => x.id === sid);
  if (!canDo(s, a.items)) { toast(tf('cantDo', { s: s.name })); dCal(); return; }
  if (start === a.start && sid === a.staff) { dCal(); return; }
  if (!freeAt(sid, a.date, start, a.dur, a.id, a.kind === 'block', a.buf || 0)) { toast(t('cantMove')); dCal(); return; }
  const prev = { staff: a.staff, start: a.start, remAt: a.remAt, okAt: a.okAt };
  if (start !== a.start) Object.assign(a, moved);
  a.staff = sid; a.start = start; selAppt = a.id; saveData(); dCal();
  toast(`${t('moved')} ${fmtT(start)} · ${s.name}`, () => { Object.assign(a, prev); saveData(); dCal(); });
}

function dSvc() {
  const catOpts = cur => CATS.map(c => `<option value="${esc(c.id)}"${c.id === cur ? ' selected' : ''}>${esc(nm(c))}</option>`).join('');
  const cats = `<h2>${t('catH')}</h2><p class="small mute">${t('catNote')}</p><div class="scroll"><table class="t cards"><thead><tr><th>${t('colEn')}</th><th>${t('colEs')}</th><th>${t('whoDoes')}</th><th></th></tr></thead><tbody>${CATS.map(c => `<tr><td class="full" data-l="${t('colEn')}"><input id="c-${c.id}-en" data-cat="${c.id}" data-f="en" value="${esc(c.en)}" aria-label="${t('colEn')}"></td><td class="full" data-l="${t('colEs')}"><input id="c-${c.id}-es" data-cat="${c.id}" data-f="es" value="${esc(c.es)}" aria-label="${t('colEs')}"></td><td class="full" data-l="${t('whoDoes')}"><div class="who">${STAFF.map(st => `<label><input type="checkbox" id="cs-${c.id}-${st.id}" data-catstaff="${c.id}" data-st="${st.id}"${st.does.includes(c.id) ? ' checked' : ''}>${esc(st.name)}</label>`).join('')}</div></td><td class="x"><button class="del" data-act="delCat" data-v="${c.id}" aria-label="${t('remove')}">×</button></td></tr>`).join('')}</tbody></table></div><button class="btn ghost" style="margin-top:10px" data-act="addCat">+ ${t('addCat')}</button>`;
  const row = s => `<tr><td class="full" data-l="${t('colEn')}"><input id="s-${s.id}-en" data-svc="${s.id}" data-f="en" value="${esc(s.en)}" aria-label="${t('colEn')}"></td><td class="full" data-l="${t('colEs')}"><input id="s-${s.id}-es" data-svc="${s.id}" data-f="es" value="${esc(s.es)}" aria-label="${t('colEs')}"></td><td class="num" data-l="${t('colPrice')}"><input id="s-${s.id}-price" data-svc="${s.id}" data-f="price" type="number" min="0" step="any" inputmode="decimal" value="${s.price}" aria-label="${t('colPrice')}"></td><td class="num" data-l="${t('colMin')}"><input id="s-${s.id}-dur" data-svc="${s.id}" data-f="dur" type="number" min="5" step="5" inputmode="numeric" value="${s.dur}" aria-label="${t('colMin')}"></td>${s.addon ? '' : `<td class="num" data-l="${t('colBuf')}"><input id="s-${s.id}-buf" data-svc="${s.id}" data-f="buf" type="number" min="0" max="240" step="5" inputmode="numeric" value="${s.buf || 0}" aria-label="${t('colBuf')}"></td>`}<td${s.addon ? ' class="full"' : ''} data-l="${t('colCat')}"><select id="s-${s.id}-cat" data-svc="${s.id}" data-f="cat" aria-label="${t('colCat')}">${catOpts(s.cat)}</select></td><td class="x" style="white-space:nowrap">${s.addon ? '' : `<button class="cp" data-act="copyDirect" data-k="svc" data-v="${esc(s.id)}" title="${esc(t('copyDirect'))}">🔗</button>`}<button class="del" data-act="delSvc" data-v="${s.id}" aria-label="${t('remove')}">×</button></td></tr>`;
  const table = (list, extra) => `<div class="scroll"><table class="t cards"><thead><tr><th>${t('colEn')}</th><th>${t('colEs')}</th><th>${t('colPrice')}</th><th>${t('colMin')}</th>${extra ? '' : `<th title="${esc(t('bufNote'))}">${t('colBuf')}</th>`}<th>${t('colCat')}</th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`;
  const groups = CATS.map(c => {
    const all = SVC.filter(s => s.cat === c.id), list = all.filter(s => !s.addon), extras = all.filter(s => s.addon), nobody = !STAFF.some(st => st.does.includes(c.id));
    return `<h2 style="margin-top:28px" id="ch-${c.id}">${esc(nm(c))}</h2>${nobody && all.length ? `<p class="small" style="color:#b42318">${t('noOne')}</p>` : ''}${list.length ? table(list) : `<p class="small mute">${t('catEmpty')}</p>`}<button class="btn ghost" style="margin-top:10px" data-act="addSvc" data-v="${c.id}">+ ${t('addSvc')}</button>
    <h3 class="ad-h">${t('extrasOwnH')}</h3><p class="small mute">${t('extrasOwnP')}</p>${extras.length ? table(extras, true) : ''}<button class="btn ghost sm" style="margin-top:8px" data-act="addSvc" data-k="addon" data-v="${c.id}">+ ${t('addAddon')}</button>`;
  }).join('');
  $('#dbody').innerHTML = `<p>${t('svcNote')} ${t('bufNote')}</p>` + cats + groups;
}

function dBun() {
  const all = mainSvc().map(s => `<label><input type="checkbox" id="nb-${s.id}" data-nb="${s.id}">${esc(nm(s))} · ${$$(s.price)}</label>`).join('');
  $('#dbody').innerHTML = `<p>${t('bunNote')}</p><div class="buns">${BUN.map(b => `<div class="bcard"><div class="line" style="padding:0"><h3 style="margin:0">${esc(nm(b))}</h3><div><button class="cp" data-act="copyDirect" data-k="bundle" data-v="${esc(b.id)}" title="${esc(t('copyDirect'))}">🔗</button><button class="del" data-act="delBun" data-v="${b.id}" aria-label="${t('remove')}">×</button></div></div><p class="small mute">${b.items.map(i => esc(nm(svc(i)))).join(' + ')} · ${bunDur(b)} ${t('min')}</p><div class="pr" id="bp-${b.id}">${$$(bunPrice(b))}</div><p class="small">${t('regular')} <s>${$$(bunBase(b))}</s></p><label class="field" style="max-width:140px">${t('off')}<input type="number" min="0" max="90" id="off-${b.id}" data-off="${b.id}" value="${b.off}"></label></div>`).join('')}</div>
  <div class="builder"><h2>${t('newBun')}</h2><div class="row2"><label class="field">${t('colEn')}<input id="nb-en"></label><label class="field">${t('colEs')}<input id="nb-es"></label></div><div class="checks">${all}</div><div class="row2" style="align-items:end"><label class="field">${t('off')}<input id="nb-off" type="number" min="0" max="90" value="10"></label><p id="nb-prev" style="font-weight:700;font-size:20px">${t('pickTwo')}</p></div><button class="btn" data-act="mkBun">${t('create')}</button></div>`;
}
function nbPreview() {
  const ids = [...document.querySelectorAll('[data-nb]:checked')].map(x => x.dataset.nb);
  const off = +$('#nb-off').value || 0;
  const base = ids.reduce((a, i) => a + svc(i).price, 0);
  $('#nb-prev').textContent = ids.length < 2 ? t('pickTwo') : `${$$(base * (1 - off / 100))}  (${t('regular')} ${$$(base)})`;
  return ids;
}

const dots = v => `<span class="dots" aria-label="${v % LOY.n}/${LOY.n}">${[...Array(LOY.n)].map((_, i) => `<i class="${i < v % LOY.n ? 'on' : ''}${i === LOY.n - 1 ? ' rw' : ''}"></i>`).join('')}</span>`;
const loyList = () => CLIENTS.map(c => { const v = cliStats(c).visits; return `<div class="line"><span><b>${esc(c.name)}</b>${v % LOY.n === LOY.n - 1 ? `<br><span class="badge">${t('nextRew')}</span>` : ''}</span>${dots(v)}</div>`; }).join('');

function dRew() {
  const act = CLIENTS.flatMap(c => (c.pk || []).map((k, i) => ({ c, k, i }))).filter(x => x.k.left > 0);
  const promoBox = !canUse('promos') ? lockBox('promos', t('promoH'), t('promoP')) : `<div class="box"><h2>${t('promoH')}</h2><p class="small mute">${t('promoP')}</p>
    ${PROMOS.length ? PROMOS.map(p => `<div class="line"><span><b>${esc(p.code)}</b> · ${p.type === 'flat' ? $$(p.val) + ' ' + t('promoFlat').replace('$ ', '') : p.val + '% ' + t('off').replace('% ', '')}${p.minSpend ? ` · min ${$$(p.minSpend)}` : ''}<br><span class="small mute">${tf('promoUses', { n: p.uses || 0 })} · ${p.active !== false ? t('promoActive') : t('promoPaused')}</span></span><span style="display:flex;gap:6px;align-items:center"><button class="cp" data-act="togglePromo" data-v="${esc(p.id)}">${p.active !== false ? t('promoActive') : t('promoPaused')}</button><button class="del" data-act="delPromo" data-v="${esc(p.id)}" aria-label="${t('remove')}">×</button></span></div>`).join('') : `<p class="small mute">${t('promoEmpty')}</p>`}
    <h3>${t('promoAdd')}</h3>
    <div class="row2"><label class="field">${t('promoCodeLbl')}<input id="pr-code" placeholder="FLASH15" autocomplete="off"></label><label class="field">${t('promoTypeLbl')}<select id="pr-type"><option value="pct">${t('promoPct')}</option><option value="flat">${t('promoFlat')}</option></select></label></div>
    <div class="row2"><label class="field">${t('promoValLbl')}<input id="pr-val" type="number" min="1" value="15"></label><label class="field">${t('promoMinLbl')}<input id="pr-min" type="number" min="0" value="0"></label></div>
    <button class="btn" data-act="mkPromo">+ ${t('promoAdd')}</button></div>`;
  const ds = savedDisc();
  const autoBox = !canUse('autoDiscounts') ? lockBox('autoDiscounts', t('autoH'), t('autoP')) : `<div class="box"><h2>${t('autoH')}</h2><p class="small mute">${t('autoP')}</p>
    <label class="feat"><input type="checkbox" id="ds-off"${ds.offPeakPct ? ' checked' : ''}><span><b>${t('autoOff')}</b><br><span class="small mute">${t('autoOffP')}</span></span></label>
    ${ds.offPeakPct ? `<label class="field" style="margin-top:8px">${t('off')}<input id="ds-pct" type="number" min="1" max="50" value="${ds.offPeakPct}"></label>` : ''}
    <label class="feat" style="margin-top:8px"><input type="checkbox" id="ds-ref"${ds.referral ? ' checked' : ''}><span><b>${t('autoRef')}</b><br><span class="small mute">${t('autoRefP')}</span></span></label></div>`;
  $('#dbody').innerHTML = `<div class="wgrid">
    ${promoBox}
    ${autoBox}
    ${on('loyalty') ? `<div class="box"><h2>${t('loyH')}</h2><div class="row2"><label class="field">${t('every')} (${t('visitsW')})<input id="loy-n" type="number" min="3" max="20" value="${LOY.n}"></label><label class="field">${t('pctOff')}<input id="loy-p" type="number" min="5" max="100" value="${LOY.p}"></label></div><p class="small mute">${t('loyNote')}</p><div id="loyList">${loyList()}</div></div>` : ''}
    ${on('packages') ? `<div class="box"><h2>${t('pkgH')}</h2><div class="scroll"><table class="t cards"><thead><tr><th>${t('colEn')}</th><th>${t('pkgSessions')}</th><th>${t('colPrice')}</th><th>${t('pkgSave')}</th></tr></thead><tbody>${PKGS.map(k => `<tr><td class="full"><b>${esc(nm(k))}</b></td><td class="num" data-l="${t('pkgSessions')}"><input id="pk-${k.id}-n" data-pkg="${k.id}" data-f="n" type="number" min="2" value="${k.n}" aria-label="${t('pkgSessions')}"></td><td class="num" data-l="${t('colPrice')}"><input id="pk-${k.id}-price" data-pkg="${k.id}" data-f="price" type="number" min="0" value="${k.price}" aria-label="${t('colPrice')}"></td><td id="pks-${k.id}" class="full" data-l="${t('pkgSave')}">${$$(svc(k.svc) ? svc(k.svc).price * k.n - k.price : 0)}</td></tr>`).join('')}</tbody></table></div>
    <h3>${t('newPkg')}</h3><div class="row2"><select id="np-svc" aria-label="${t('svcLbl')}">${mainSvc().map(s => `<option value="${s.id}">${esc(nm(s))} · ${$$(s.price)}</option>`).join('')}</select><input id="np-n" type="number" min="2" value="5" aria-label="${t('pkgSessions')}"></div><button class="btn ghost" style="margin-top:8px" data-act="mkPkg">+ ${t('newPkg')}</button>
    <h3>${t('sell')}</h3><div class="row2"><select id="ps-c" aria-label="${t('client')}">${CLIENTS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><select id="ps-p" aria-label="${t('pkgH')}">${PKGS.map(k => `<option value="${k.id}">${esc(nm(k))}</option>`).join('')}</select></div><button class="btn" style="margin-top:8px" data-act="sell">${t('sellB')}</button>
    <h3>${t('active')}</h3>${act.map(x => { const k = PKGS.find(p => p.id === x.k.p); return `<div class="line"><span><b>${esc(x.c.name)}</b><br><span class="small mute">${esc(nm(k))} · ${x.k.left} ${t('left')}</span></span><button class="cp" data-act="useOne" data-v="${x.c.id}" data-i2="${x.i}">${t('useOne')}</button></div>`; }).join('') || `<p class="mute">${t('none')}</p>`}</div>` : ''}
    ${on('gifts') ? `<div class="box"><h2>${t('giftsH')}</h2>${GIFTS.map(g => `<div class="line"><span><b>${esc(g.to)}</b><br><span class="small mute">${esc(g.code)} · ${t('gFrom')} ${esc(g.from || '')}</span></span><span>${t('balance')} <b>${$$(g.bal)}</b> / ${$$(g.amt)}</span></div>`).join('')}
    <h3>${t('issue')}</h3><div class="row2"><label class="field">${t('gTo')}<input id="gi-to"></label><label class="field">${t('amount')}<input id="gi-amt" type="number" min="5" value="50"></label></div><button class="btn" data-act="issueGift">${t('issue')}</button></div>` : ''}
  </div>`;
}

function cliStats(c) {
  const mine = APPTS.filter(a => a.client === c.id && a.kind !== 'block');
  const done = mine.filter(a => a.status === 'done');
  const nxt = mine.filter(a => a.status === 'confirmed' && a.date >= T).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)[0];
  return { visits: done.length, last: done.map(a => a.date).sort().pop(), spent: done.reduce((s, a) => s + a.price, 0), nxt, mine };
}
const cliFilter = () => CLIENTS.filter(c => {
  const qOk = !cliQ || c.name.toLowerCase().includes(cliQ.toLowerCase()) || c.phone.includes(cliQ) || (c.tags || []).some(tg => tg.toLowerCase().includes(cliQ.toLowerCase()));
  const tOk = cliTagFilter === 'all' || (c.tags || []).includes(cliTagFilter);
  return qOk && tOk;
});
function dCli() {
  const allTags = [...new Set([...(CLIENT_TAG_PRESETS[L] || CLIENT_TAG_PRESETS.en), ...CLIENTS.flatMap(c => c.tags || [])])];
  $('#dbody').innerHTML = `<div class="cli-top">
    <label class="field" style="flex:1;min-width:220px;max-width:360px;margin:0">${t('search')}<input id="cliQ" type="search" value="${esc(cliQ)}"></label>
    <button class="btn sm" data-act="toggleNewCli">${t('addClientBtn')}</button>
  </div>
  ${showNewCli ? `<div class="box" style="margin-bottom:16px;max-width:620px"><h3 style="margin-top:0">${t('addClientBtn')}</h3>
    <div class="row2"><label class="field">${t('name')}<input id="nc-name" autocomplete="off"></label><label class="field">${t('phone')}<input id="nc-phone" type="tel" placeholder="(813) 555-0100"></label></div>
    <div class="row2"><label class="field">${t('lang')}<select id="nc-lang"><option value="en">English</option><option value="es">Español</option></select></label><label class="field">${t('notes')}<input id="nc-notes"></label></div>
    <div class="acts"><button class="btn sm" data-act="createCli">${t('saveChanges')}</button><button class="btn sm ghost" data-act="toggleNewCli">${t('close')}</button></div>
  </div>` : ''}
  <div class="chips" style="margin-top:6px"><button class="chip sm" data-act="cliTagF" data-v="all" aria-pressed="${cliTagFilter === 'all'}">${t('all')}</button>${allTags.map(tg => `<button class="chip sm" data-act="cliTagF" data-v="${esc(tg)}" aria-pressed="${cliTagFilter === tg}">${esc(tg)}</button>`).join('')}</div>
  <div id="cliList">${cliRows(cliFilter())}</div>`;
}
function cliRows(list) {
  const presets = CLIENT_TAG_PRESETS[L] || CLIENT_TAG_PRESETS.en;
  return list.map(c => {
    const s = cliStats(c);
    const tags = c.tags || [];
    const hist = [...s.mine].sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start).slice(0, 8);
    return `<div class="cli"><button data-act="cli" data-v="${esc(c.id)}" aria-expanded="${openCli === c.id}"><span><b>${esc(c.name)}</b><br><span class="mute small">${esc(c.phone)} · ${c.lang === 'es' ? 'ES' : 'EN'}</span>${tags.length ? `<div class="ctags">${tags.map(tg => `<span class="ctag">${esc(tg)}</span>`).join('')}</div>` : ''}</span><span class="hm">${s.visits} ${t('visits')}</span><span class="hm">${t('last')}<br><span class="small mute">${s.last ? fmtD(s.last) : t('none')}</span></span><span>${$$(s.spent)}</span></button>${openCli === c.id ? `<div class="in">
      <div>
        <div class="row2"><label class="field">${t('name')}<input data-cledit="${esc(c.id)}" data-f="name" value="${esc(c.name)}"></label><label class="field">${t('phone')}<input data-cledit="${esc(c.id)}" data-f="phone" type="tel" value="${esc(c.phone)}"></label></div>
        <label class="field">${t('lang')}<select data-cledit="${esc(c.id)}" data-f="lang"><option value="en"${c.lang !== 'es' ? ' selected' : ''}>English</option><option value="es"${c.lang === 'es' ? ' selected' : ''}>Español</option></select></label>
        <label class="field">${t('notes')}<textarea id="note-${esc(c.id)}" data-note="${esc(c.id)}">${esc(c.notes)}</textarea></label>
        <div class="field">${t('clientTags')}<div class="ichips" style="margin:4px 0">${[...new Set([...presets, ...tags])].map(tg => `<button type="button" data-act="toggleCliTag" data-v="${esc(c.id)}" data-k="${esc(tg)}" aria-pressed="${tags.includes(tg)}">${esc(tg)}</button>`).join('')}</div>
        <div class="gapply"><input id="ctag-in-${esc(c.id)}" placeholder="${esc(t('addTagPh'))}"><button type="button" data-act="addCliTag" data-v="${esc(c.id)}">${t('addTagBtn')}</button></div></div>
      </div>
      <div class="small">
        <div class="acts" style="margin-top:0;margin-bottom:10px"><button class="btn xs" data-act="bookForCli" data-v="${esc(c.id)}">+ ${t('bookForCli')}</button></div>
        <p><b>${t('next')}:</b> ${s.nxt ? `${fmtD(s.nxt.date)}, ${fmtT(s.nxt.start)} · ${esc(apptName(s.nxt))}` : t('none')}</p>
        ${c.refCredit > 0 ? `<p><span class="badge ok">✦ ${esc(tf('refEarned', { amt: $$(c.refCredit) }))}</span></p>` : ''}
        ${on('loyalty') ? `<p><b>${t('loyH')}:</b> ${dots(s.visits)}</p>` : ''}
        ${(on('packages') ? (c.pk || []) : []).filter(k => k.left > 0).map(k => `<p><b>${esc(nm(PKGS.find(p => p.id === k.p)))}</b>: ${k.left} ${t('left')}</p>`).join('')}
        <h3 style="margin-top:10px">${t('visitHist')} (${s.mine.length})</h3>
        <div class="vlist">${hist.length ? hist.map(a => `<div class="vrow"><span><b>${fmtD(a.date)}</b> · ${esc(apptName(a))}<br><span class="mute">${esc(staffOf(a.staff).name)} · ${t('st_' + a.status)}</span></span><b>${$$(a.price)}</b></div>`).join('') : `<span class="mute">${t('none')}</span>`}</div>
      </div>
    </div>` : ''}</div>`;
  }).join('') || `<p class="mute small" style="padding:12px">${t('none')}</p>`;
}

function dWeb() {
  const u = bookUrl(), fg = onCoral(BRAND.color);
  const safeColor = /^#[0-9a-f]{3,8}$/i.test(BRAND.color || '') ? BRAND.color : '#9b6b4a';
  const safeU = esc(u), safeTitle = esc(tf('bookWith', { name: BRAND.name }));
  const embedSrc = CL?.slug ? `${u}${u.includes('?') ? '&' : '?'}embed=1` : `${u}/book?embed=1`;
  const widgetScriptUrl = location.protocol.startsWith('http') ? new URL('./widget.js', location.href).href : 'https://listobook.com/widget.js';
  const codes = {
    btn: `<a href="${safeU}" target="_blank" rel="noopener"\n   style="background:${safeColor};color:${fg};padding:14px 28px;\n   border-radius:999px;font-weight:700;text-decoration:none">\n  ${esc(t('bookNow'))}\n</a>`,
    embed: `<iframe src="${esc(embedSrc)}" width="100%" height="780"\n  style="border:0" title="${safeTitle}"></iframe>`,
    pop: `<script src="${esc(widgetScriptUrl)}"\n  data-business="${esc(slug())}"\n  data-url="${safeU}"\n  data-color="${safeColor}"\n  data-label="${esc(t('bookNow'))}" async><\/script>`
  };
  const opt = (k, h, p) => (k !== 'btn' && !canUse('widget')) ? lockBox('widget', t(h), t(p)) : `<div class="box"><h3>${t(h)}</h3><p class="small">${t(p)}</p><pre id="code-${k}">${esc(codes[k])}</pre><button class="cp" data-act="copy" data-v="${k}">${t('copy')}</button></div>`;
  const nav = t('mNav').split('|');
  const lsrc = safeLogoSrc(brandCopy.logo);
  const btxt = (brandCopy.banner || '').trim();
  const hasCopy = !!(brandCopy.tagline || brandCopy.heroSub || brandCopy.cta || brandCopy.banner);
  $('#dbody').innerHTML = `<h2>${t('embH')}</h2><p style="max-width:60em">${t('embP')}</p>
  <div class="opts">${opt('btn', 'o1', 'o1p')}${opt('embed', 'o2', 'o2p')}${opt('pop', 'o3', 'o3p')}</div>
  <div class="wgrid">
    <div><h2>${t('prevH')}</h2><p class="small mute">${t('prevP')}</p>
      <div class="mock"><div class="mbar"><i></i><i></i><i></i><span>www.${esc(slug())}.com</span></div>${btxt ? `<div class="mbar-promo">${esc(btxt)}</div>` : ''}<div class="msite"><nav><b>${lsrc ? `<img class="msite-logo" src="${esc(lsrc)}" alt="">` : ''}${esc(BRAND.name)}</b><span>${nav.map(x => `<span>${x}</span>`).join('')}</span></nav><div class="mhero"><h2>${esc(BRAND.name)}</h2><p>${esc(BRAND.area ? tf('mP', { area: BRAND.area, cats: catList() }) : catList())}</p><button class="btn" data-act="openBook">${esc((brandCopy.cta || '').trim() || t('bookNow'))}</button></div><button class="mfloat" data-act="openBook">${esc((brandCopy.cta || '').trim() || t('bookNow'))}</button></div></div>
    </div>
    <div><h2>${t('brandH')}</h2><p class="small mute">${t('brandP')}</p>
      <div class="field">${t('presetH')}<div class="presets">${Object.entries(THEMES).map(([k, pr]) => `<button class="pcard" data-act="preset" data-v="${k}" aria-pressed="${themePreset === k}"><span class="pbar">${pr.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${esc(nm(pr))}</b></button>`).join('')}</div></div>
      <div class="field">${t('bLogo')}
        <div class="logo-row">
          ${lsrc ? `<img class="logo-prev" src="${esc(lsrc)}" alt="${esc(BRAND.name)}">` : ''}
          <label class="btn sm ghost" style="cursor:pointer">${lsrc ? t('bLogoChange') : t('bLogoUpload')}<input type="file" id="logoUpl" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label>
          ${lsrc ? `<button class="linkb" data-act="rmLogo">${t('bLogoRemove')}</button>` : ''}
        </div>
        <span class="small mute" style="font-weight:400">${t('bLogoP')}</span>
      </div>
      <label class="field">${t('bName')}<input id="br-name" value="${esc(BRAND.name)}"></label>
      <label class="field">${t('bArea')}<input id="br-area" value="${esc(BRAND.area)}"></label>
      <label class="field">${t('bBanner')}<input id="br-banner" placeholder="${esc(t('bBannerPh'))}" value="${esc(brandCopy.banner || '')}"><span class="small mute" style="font-weight:400">${t('bBannerP')}</span></label>
      <label class="field">${t('bTag')}<input id="br-tag" placeholder="${esc([BRAND.area, ...CATS.filter(c => SVC.some(s => s.cat === c.id)).map(c => nm(c))].filter(Boolean).join(' · '))}" value="${esc(brandCopy.tagline || '')}"><span class="small mute" style="font-weight:400">${t('bTagP')}</span></label>
      <label class="field">${t('bSub')}<textarea id="br-sub" rows="2" placeholder="${esc(t('heroP'))}">${esc(brandCopy.heroSub || '')}</textarea></label>
      <label class="field">${t('bCta')}<input id="br-cta" placeholder="${esc(t('bookNow'))}" value="${esc(brandCopy.cta || '')}"></label>
      ${hasCopy ? `<div style="margin:-4px 0 10px"><button class="linkb" data-act="resetCopy">${t('bResetCopy')}</button></div>` : ''}
      ${BRAND.address || BRAND.phone ? '' : `<p class="warn small">${t('noContact')}</p>`}<div class="row2"><label class="field">${t('bAddr')}<input id="br-addr" placeholder="${esc(t('addrPh'))}" value="${esc(BRAND.address || '')}"></label><label class="field">${t('bPhone')}<input id="br-phone" type="tel" placeholder="(555) 555-0100" value="${esc(BRAND.phone || '')}"></label></div>
      <div class="field">${t('socH')}<span class="small mute" style="font-weight:400;margin-bottom:4px">${t('socP')}</span>
        <div class="row2">
          <input id="br-ig" placeholder="${esc(t('socIg'))}: @yourstudio" value="${esc(brandCopy.ig || '')}" aria-label="${esc(t('socIg'))}">
          <input id="br-tt" placeholder="${esc(t('socTt'))}: @yourstudio" value="${esc(brandCopy.tt || '')}" aria-label="${esc(t('socTt'))}">
        </div>
        <input id="br-fb" style="margin-top:8px" placeholder="${esc(t('socFb'))}: yourpage or https://facebook.com/..." value="${esc(brandCopy.fb || '')}" aria-label="${esc(t('socFb'))}">
      </div>
      <div class="field">${t('bColor')}<div class="swatches">${SWATCH.map(c => `<button class="sw" style="background:${c}" data-act="color" data-v="${c}" aria-pressed="${BRAND.color === c}" aria-label="${c}"></button>`).join('')}<input type="color" id="br-color" value="${esc(BRAND.color)}" aria-label="${t('bColor')}"></div></div>
      <h3>${t('noWeb')}</h3><ul class="places"><li>${t('p1')}</li><li>${t('p2')}</li><li>${t('p3')}</li><li>${t('p4')}</li></ul>
      <h3>${t('qrH')}</h3><div id="qr">${esc(u.replace('https://', ''))}</div>
    </div>
  </div>
  ${on('gallery') ? `<h2 style="margin-top:32px">${t('portH')}</h2><p class="small mute">${t('portP')}</p>
  <div class="row2" style="max-width:640px;align-items:end"><label class="field">${t('cap')}<input id="pf-cap"></label><label class="field">${t('by')}<select id="pf-staff">${team().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label></div>
  <label class="btn" style="cursor:pointer">${t('upload')}<input type="file" id="upl" accept="image/*" multiple hidden></label>
  ${PHOTOS.filter(p => p.img).length ? `<div class="gal">${PHOTOS.filter(p => p.img).map(p => `<figure><img src="${esc(p.img)}" alt="${esc(nm(p.cap))}"><figcaption>${esc(nm(p.cap))}</figcaption><button class="del" data-act="delPhoto" data-v="${esc(p.id)}" aria-label="${t('remove')}">×</button></figure>`).join('')}</div>` : `<p class="small mute" style="margin-top:12px">${t('portEmpty')}</p>`}` : ''}
  <div class="wgrid" style="margin-top:28px">
    <div class="box">
      <h2 style="margin-top:0">${t('revManH')}</h2><p class="small mute">${t('revManP')}</p>
      <div class="row2"><label class="field">${t('revName')}<input id="rv-name" placeholder="Maria G."></label><label class="field">${t('revRating')}<select id="rv-rate"><option value="5">★★★★★ (5)</option><option value="4">★★★★☆ (4)</option><option value="3">★★★☆☆ (3)</option><option value="2">★★☆☆☆ (2)</option><option value="1">★☆☆☆☆ (1)</option></select></label></div>
      <label class="field">${t('revText')}<textarea id="rv-text" rows="2"></textarea></label>
      <button class="btn sm" data-act="addRev">+ ${t('revAdd')}</button>
      ${REVIEWS.length ? `<div style="margin-top:14px">${REVIEWS.map(r => `<div class="line"><span><b>${esc(r.name)}</b> <span style="color:var(--star)">${'★'.repeat(r.rating)}</span><br><span class="small mute">${esc(r.text)}</span></span><button class="del" data-act="delRev" data-v="${esc(r.id)}" aria-label="${t('remove')}">×</button></div>`).join('')}</div>` : `<p class="small mute" style="margin-top:12px">${t('revEmpty')}</p>`}
    </div>
    <div class="box">
      <h2 style="margin-top:0">${t('faqManH')}</h2><p class="small mute">${t('faqManP')}</p>
      <label class="field">${t('faqQ')}<input id="fq-q" placeholder="${esc(t('faqQPh'))}"></label>
      <label class="field">${t('faqA')}<textarea id="fq-a" rows="2" placeholder="${esc(t('faqAPh'))}"></textarea></label>
      <div class="acts" style="margin-top:4px"><button class="btn sm" data-act="addFaq">+ ${t('faqAdd')}</button><button class="btn sm ghost" data-act="loadStarterFaqs">${t('faqStarter')}</button></div>
      ${FAQS.length ? `<div style="margin-top:14px">${FAQS.map(f => `<div class="line"><span><b>${esc(f.q)}</b><br><span class="small mute">${esc(f.ans)}</span></span><button class="del" data-act="delFaq" data-v="${esc(f.id)}" aria-label="${t('remove')}">×</button></div>`).join('')}</div>` : `<p class="small mute" style="margin-top:12px">${t('faqEmpty')}</p>`}
    </div>
  </div>`;
  if (window.QRCode) { try { $('#qr').textContent = ''; new window.QRCode($('#qr'), { text: u, width: 148, height: 148, colorDark: '#2a1714', colorLight: '#ffffff' }); } catch {} }
}

function closeoutData() {
  return computeCloseout({ appts: APPTS, staffList: STAFF, commMap, range: closeRange, todayStr: T, activeTeamIds: team().map(s => s.id) });
}
function exportCloseoutCsv() {
  const { stRows } = closeoutData();
  const lines = [[t('bWho'), t('colAppts'), t('colRev'), t('colComm'), t('colCommAmt'), t('colTips'), t('colPayout')].map(csvCell).join(',')];
  stRows.forEach(r => lines.push([r.s.name, r.n, r.rev, r.pct, r.comm, r.tips, r.payout].map(csvCell).join(',')));
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const lk = document.createElement('a'); lk.href = url; lk.download = `${slug()}-closeout-${closeRange}-${T}.csv`;
  document.body.appendChild(lk); lk.click(); lk.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('closeCsvOk'));
}
function flashOpenSlots() {
  const out = [], minDur = Math.min(...mainSvc().map(s => s.dur || 45), 45), ids = team().map(s => s.id);
  if (!ids.length) return out;
  for (let i = 0; i < 3 && out.length < 6; i++) {
    const d = ymd(addDays(today, i)); if (!HOURS[parse(d).getDay()]) continue;
    const sl = slots(d, minDur, ids);
    for (const x of sl) { if (out.length >= 6) break; out.push({ date: d, m: x.m, staff: staffOf(x.staff).name }); }
  }
  return out;
}
const flashCodeName = () => (flashOff ? `FLASH${flashOff}` : '');
function flashPromoText(open) {
  const list = open.slice(0, 4).map(x => `${x.date === T ? t('todayB') : fmtD(x.date, { weekday: 'short', day: 'numeric' })} ${fmtT(x.m)} (${x.staff})`).join(' · ');
  const code = flashCodeName();
  const discEn = flashOff ? ` Use code ${code} for ${flashOff}% off last-minute bookings!` : '';
  const discEs = flashOff ? ` ¡Usa el código ${code} para ${flashOff}% de descuento!` : '';
  return L === 'es'
    ? `✨ Espacios disponibles en ${BRAND.name}: ${list}.${discEs} Reserva aquí en segundos: ${bookUrl()}`
    : `✨ Last-minute openings at ${BRAND.name}: ${list}.${discEn} Grab your spot in seconds: ${bookUrl()}`;
}

/** Says so, and answers true, when the plan has no room for another team member. */
function staffFull() {
  const ent = curEnt();
  if (SUP || ent.maxStaff === null || team().length < ent.maxStaff) return false;
  toast(tf('planStaffCap', { plan: ent.effectivePlan, max: ent.maxStaff, req: ent.maxStaff <= 1 ? 'Pro' : 'Studio' }));
  $('#planBox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}
const deltaPill = (now, before, goodUp = true) => {
  const d = delta(now, before);
  if (d === null) return `<span class="dp mute">${t('insNoPrev')}</span>`;
  const good = d === 0 ? '' : (d > 0) === goodUp ? ' up' : ' down';
  return `<span class="dp${good}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : ''}${d}% <i>${t('insVs')}</i></span>`;
};
/** For rates: the change in points, because "+50% no-shows" on 2% → 3% misleads. */
const pointPill = (now, before, had, goodUp) => {
  if (!had) return `<span class="dp mute">${t('insNoPrev')}</span>`;
  const d = now - before, good = !d || goodUp === undefined ? '' : (d > 0) === goodUp ? ' up' : ' down';
  return `<span class="dp${good}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : ''}${d} ${t('insPts')} <i>${t('insVs')}</i></span>`;
};
function heatHtml(heat) {
  const hr = h => fmtT(h * 60).replace(':00', ''), day = (d, o = 'short') => new Date(2023, 0, 1 + d).toLocaleDateString(loc(), { weekday: o });
  const at = c => `${cap1(day(c.dow, 'long'))} ${hr(c.h)}`;
  return `<div class="scroll"><table class="heat"><thead><tr><th></th>${heat.cols.map(h => `<th scope="col">${hr(h)}</th>`).join('')}</tr></thead><tbody>${heat.rows.map(r => `<tr><th scope="row">${cap1(day(r.dow))}</th>${r.cells.map(c => (!c.open && !c.n ? '<td class="shut"></td>' : `<td style="--h:${heat.max ? Math.round(c.n / heat.max * 100) : 0}%" class="${heat.max && c.n / heat.max > 0.55 ? 'hi' : ''}" title="${esc(`${at({ dow: r.dow, h: c.h })}: ${c.n}`)}">${c.n || ''}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>
    ${heat.busiest ? `<p class="small" style="margin:10px 0 0">${esc(tf('heatSay', { b: at(heat.busiest), q: heat.quietest ? at(heat.quietest) : '—' }).replace('..', '.'))}</p>` : `<p class="small mute">${t('insNone')}</p>`}`;
}
function dIns() {
  const adv = canUse('advancedAnalytics');
  if (!adv) insDays = 7;
  const crew = STAFF.filter(s => team().includes(s));
  const R = computeInsights({ appts: APPTS, staff: crew, hours: HOURS, svcById: svc, todayStr: T, days: insDays });
  const { cur: C, prev: P } = R, A = C.done, had = P.visits > 0;
  const bars = (rows, c) => {
    const mx = Math.max(1, ...rows.map(r => r[1]));
    return rows.length ? `<div class="bars">${rows.map(r => `<div class="brow"><span>${esc(r[0])}</span><div class="tr"><i style="width:${r[1] / mx * 100}%;${r[2] ? '--c:' + esc(r[2]) : c ? '--c:' + c : ''}"></i></div><span>${r[3] ?? r[1]}</span></div>`).join('')}</div>` : `<p class="small mute">${t('insNone')}</p>`;
  };
  const byDay = R.series.map(x => [x.from === x.to ? (x.to === T ? t('todayB') : fmtD(x.to, { weekday: 'short', day: 'numeric' })) : `${fmtD(x.from, { month: 'short', day: 'numeric' })} – ${fmtD(x.to, { month: 'short', day: 'numeric' })}`, x.v, null, $$(x.v)]);
  const cnt = {}; A.forEach(a => a.items.forEach(i => { cnt[i] = (cnt[i] || 0) + 1; }));
  const top = Object.entries(cnt).filter(([i]) => svc(i)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([i, n]) => [nm(svc(i)), n]);
  const bySt = STAFF.map(s => { const v = A.filter(a => a.staff === s.id).reduce((x, a) => x + a.price + (a.tip || 0), 0); return [s.name, v, s.c, $$(v), s]; }).filter(r => r[1] || team().includes(r[4]));
  const kpi = (label, val, pill, sub = '', cls = '') => `<div class="kpi ${cls}">${label}<b>${val}</b>${sub ? `<span class="ksub">${sub}</span>` : ''}${pill}</div>`;
  const lift = [['liftPromo', C.promo], ['f_bundles', C.bundle], ['f_packages', C.pkg], ['liftAddon', C.addon]];
  const util = R.util.map(u => [u.s.name, u.pct, u.s.c, `${u.pct}%`]).sort((a, b) => b[1] - a[1]);

  const cl = closeoutData();
  const closeCard = `<div class="box" style="margin-top:24px">
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:8px">
      <h3 style="margin:0">${t('closeH')}</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button class="chip sm" data-act="closeRange" data-v="today" aria-pressed="${closeRange === 'today'}">${t('closeToday')}</button>
        <button class="chip sm" data-act="closeRange" data-v="7d" aria-pressed="${closeRange === '7d'}">${t('close7d')}</button>
        <button class="btn xs ghost" data-act="exportCsv">↓ ${t('closeCsv')}</button>
      </div>
    </div>
    <div class="pay-pills">
      <div class="pay-pill"><span>${t('payCard')}</span><b>${$$(cl.pay.card)}</b></div>
      <div class="pay-pill"><span>${t('payTap')}</span><b>${$$(cl.pay.tap)}</b></div>
      <div class="pay-pill"><span>${t('payCash')}</span><b>${$$(cl.pay.cash)}</b></div>
      <div class="pay-pill"><span>${t('payDep')}</span><b>${$$(cl.pay.dep)}</b></div>
      <div class="pay-pill"><span>${t('payGift')}</span><b>${$$(cl.pay.gift)}</b></div>
    </div>
    <div class="scroll"><table class="t cards"><thead><tr><th>${t('bWho')}</th><th>${t('colAppts')}</th><th>${t('colRev')}</th><th>${t('colComm')}</th><th>${t('colCommAmt')}</th><th>${t('colTips')}</th><th>${t('colPayout')}</th></tr></thead><tbody>
      ${cl.stRows.map(r => `<tr><td class="full"><b><span class="dot" style="background:${esc(r.s.c)};margin-right:6px"></span>${esc(r.s.name)}</b></td><td data-l="${t('colAppts')}">${r.n}</td><td data-l="${t('colRev')}">${$$(r.rev)}</td><td class="num" data-l="${t('colComm')}"><input type="number" min="0" max="100" value="${r.pct}" data-comm="${esc(r.s.id)}" aria-label="${t('colComm')}: ${esc(r.s.name)}"></td><td data-l="${t('colCommAmt')}">${$$(r.comm)}</td><td data-l="${t('colTips')}">${$$(r.tips)}</td><td data-l="${t('colPayout')}"><b>${$$(r.payout)}</b></td></tr>`).join('')}
    </tbody></table></div>
  </div>`;

  const open48 = flashOpenSlots(), fMsg = open48.length ? flashPromoText(open48) : '', fCode = flashCodeName();
  const flashCard = `<div class="box" style="margin-top:24px">
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
      <div><h3 style="margin:0">⚡ ${t('flashH')}</h3><p class="small mute" style="margin:4px 0 0">${t('flashP')}</p></div>
      <div class="chips" style="margin:0">${[0, 10, 15, 20].map(p => `<button class="chip sm" data-act="flashOff" data-v="${p}" aria-pressed="${flashOff === p}">${p ? '-' + p + '%' : t('flashNoDisc')}</button>`).join('')}</div>
    </div>
    ${open48.length ? `<div class="flash-slots">${open48.map(x => `<span>${x.date === T ? t('todayB') : fmtD(x.date, { weekday: 'short', day: 'numeric' })} · ${fmtT(x.m)} · ${esc(x.staff)}</span>`).join('')}</div>
      <div class="bubble small" id="flashMsg" style="max-width:none;margin:8px 0 10px">${esc(fMsg)}</div>
      <div class="acts">${fCode ? `<button class="btn xs" data-act="flashCreateCopy">${esc(tf('flashMakeCopy', { code: fCode }))}</button>` : ''}<button class="btn xs ghost" data-act="copyFlash">${t('flashCopy')}</button><a class="wa-btn" href="${esc(waLink('', fMsg))}" target="_blank" rel="noopener">${WA_IC}${t('sendWa')}</a></div>`
      : `<p class="small mute" style="margin-top:10px">${t('flashNone')}</p>`}
  </div>`;

  const overdue = CLIENTS.map(c => ({ c, s: cliStats(c) })).filter(x => x.s.visits > 0 && !x.s.nxt);
  const winCard = `<div class="box" style="margin-top:24px"><h3 style="margin-top:0">${t('winH')}</h3><p class="small mute">${t('winP')}</p>${overdue.length ? overdue.map(({ c, s }) => {
    const wm = c.lang === 'es' ? `¡Hola ${c.name.split(' ')[0]}! Te extrañamos en ${BRAND.name}. Te regalamos $15 en tu próxima cita reservando esta semana: ${bookUrl()}` : `Hi ${c.name.split(' ')[0]}! We miss you at ${BRAND.name}. Enjoy $15 off your next booking this week: ${bookUrl()}`;
    return `<div class="winrow"><div><b>${esc(c.name)}</b><div class="small mute">${s.visits} ${t('visits')} · ${t('last')}: ${s.last ? fmtD(s.last) : t('none')} · ${$$(s.spent)}</div>${winSent[c.id] ? `<div class="bubble small" style="margin:6px 0 8px">${esc(wm)}</div><a class="wa-btn" href="${esc(waLink(c.phone, wm))}" target="_blank" rel="noopener">${WA_IC}${t('sendWa')}</a>` : ''}</div>${winSent[c.id] ? `<span class="badge">${t('winReady')}</span>` : `<button class="btn xs ghost" data-act="sendWin" data-v="${esc(c.id)}">${t('winBtn')}</button>`}</div>`;
  }).join('') : `<p class="small mute">${t('winNone')}</p>`}</div>`;

  const posOk = canUse('posPayroll'), winOk = canUse('flashWinback');
  $('#dbody').innerHTML = `<div class="ins-top"><div class="chips" role="group" aria-label="${esc(t('insRange'))}">${[7, 30, 90].map(n => `<button class="chip sm" data-act="insDays" data-v="${n}" aria-pressed="${insDays === n}">${n !== 7 && !adv ? '🔒 ' : ''}${tf('insDaysN', { n })}</button>`).join('')}</div><span class="small mute">${esc(`${fmtD(R.from, { month: 'short', day: 'numeric' })} – ${fmtD(R.to, { month: 'short', day: 'numeric' })}`)}</span></div>
  <div class="kpis k4">${kpi(t('rev'), $$(C.revenue), deltaPill(C.revenue, P.revenue), '', 'hot')}${kpi(t('apptsK'), C.visits, deltaPill(C.visits, P.visits))}${kpi(t('avg'), $$(Math.round(C.avg)), deltaPill(C.avg, P.avg))}${kpi(t('onlineK'), C.onlinePct + '%', pointPill(C.onlinePct, P.onlinePct, had, true))}
    ${kpi(t('insNew'), C.freshPct + '%', pointPill(C.freshPct, P.freshPct, had), esc(tf('insNewSub', { a: C.fresh, b: C.returning })))}${kpi(t('insRepeat'), C.repeatPct + '%', pointPill(C.repeatPct, P.repeatPct, had, true), esc(tf('insRepeatSub', { a: C.repeat, b: C.clients })))}${kpi(t('insNoshow'), C.noshowPct + '%', pointPill(C.noshowPct, P.noshowPct, had, false), esc(tf('insNoshowSub', { n: C.noshow })))}${kpi(t('insCancel'), C.cancelPct + '%', pointPill(C.cancelPct, P.cancelPct, had, false), esc(tf('insCancelSub', { n: C.cancelled })))}</div>
  <div class="ins"><div class="box"><h3 style="margin-top:0">${t(insDays === 7 ? 'revDay' : 'revWeek')}</h3>${bars(byDay)}</div><div class="box"><h3 style="margin-top:0">${t('topSvc')}</h3>${bars(top, '#556b5d')}</div><div class="box"><h3 style="margin-top:0">${t('byStaff')}</h3>${bars(bySt)}</div>
    <div class="box"><h3 style="margin-top:0">${t('utilH')}</h3><p class="small mute">${t('utilP')}</p>${util.length ? `<div class="bars">${util.map(u => `<div class="brow"><span>${esc(u[0])}</span><div class="tr"><i style="width:${u[1]}%;--c:${esc(u[2])}"></i></div><span>${u[3]}</span></div>`).join('')}</div>` : `<p class="small mute">${t('insNone')}</p>`}</div>
    <div class="box wide"><h3 style="margin-top:0">${t('liftH')}</h3><p class="small mute">${esc(tf('liftP', { p: $$(Math.round(C.plainAvg)) }))}</p><table class="t lift"><thead><tr><th></th><th>${t('colAppts')}</th><th>${t('rev')}</th><th>${t('liftAvg')}</th></tr></thead><tbody>${lift.map(([k, x]) => `<tr><th scope="row">${t(k)}</th><td>${x.n}</td><td>${$$(x.revenue)}</td><td>${x.n && x.lift !== null ? `${$$(Math.round(x.avg))} <span class="dp${x.lift > 0 ? ' up' : x.lift < 0 ? ' down' : ''}">${x.lift > 0 ? '+' : ''}${x.lift}%</span>` : '—'}</td></tr>`).join('')}</tbody></table></div></div>
  ${adv ? `<div class="box" style="margin-top:24px"><h3 style="margin-top:0">${t('heatH')}</h3><p class="small mute">${t('heatP')}</p>${heatHtml(R.heat)}</div>` : lockBox('advancedAnalytics', t('heatH'), t('lockAdv'), 'margin-top:24px')}
  ${posOk ? closeCard : lockBox('posPayroll', t('closeH'), t('lockPos'), 'margin-top:24px')}${winOk ? flashCard + winCard : lockBox('flashWinback', nm(FEATURE_LABELS.flashWinback), t('lockWin'), 'margin-top:24px')}`;
}

/* ---------- command palette (Cmd+K) ---------- */
function openCmd() {
  if (PUB) return;
  lastFocus = document.activeElement; cmdIdx = 0;
  $('#cmdBg').hidden = false; syncOverlays();
  const inp = $('#cmdInput'); inp.placeholder = t('cmdPh'); inp.value = '';
  renderCmd(''); inp.focus();
}
function closeCmd() {
  if ($('#cmdBg').hidden) return;
  $('#cmdBg').hidden = true; syncOverlays(); lastFocus?.focus?.(); lastFocus = null;
}
function renderCmd(q) {
  const ql = (q || '').trim().toLowerCase(), rows = [];
  const add = (grp, label, meta, act, v) => { if (!ql || label.toLowerCase().includes(ql) || meta.toLowerCase().includes(ql)) rows.push({ grp, label, meta, act, v }); };
  add(t('cmdAct'), '+ ' + t('addAppt'), t('tCal'), 'quickAppt', '');
  add(t('cmdAct'), '+ ' + t('block'), t('tCal'), 'quickBlock', '');
  add(t('cmdAct'), t('mSite'), t('viewLbl'), 'mode', 'site');
  ['cal', 'svc', 'bun', 'rew', 'cli', 'web', 'ins', 'set'].forEach(k => add(t('cmdNav'), t({ cal: 'tCal', svc: 'tSvc', bun: 'tBun', rew: 'tRew', cli: 'tCli', web: 'tWeb', ins: 'tIns', set: 'tSet' }[k]), t('dashEye'), 'dtab', k));
  CLIENTS.slice(0, 25).forEach(c => add(t('cmdCli'), c.name, c.phone, 'jumpCli', c.id));
  SVC.slice(0, 25).forEach(s => add(t('cmdSvc'), nm(s), `${$$(s.price)} · ${s.dur}${t('min')}`, 'dtab', 'svc'));
  const shown = rows.slice(0, 12);
  if (cmdIdx >= shown.length) cmdIdx = 0;
  $('#cmdList').innerHTML = shown.map((r, i) => `<button class="cmditem${i === cmdIdx ? ' hi' : ''}" data-act="cmdRun" data-k="${esc(r.act)}" data-v="${esc(r.v)}"><b>${esc(r.label)}</b><span>${esc(r.grp)} · ${esc(r.meta)}</span></button>`).join('') || `<p class="small mute" style="padding:14px">${t('cmdEmpty')}</p>`;
}

/* ---------- settings tab (with plan/billing, per-staff shifts & time-off) ---------- */
function featGrid(type, cur, pfx) {
  const P = PRESETS[type] || PRESETS.salon;
  return `<div class="feats">${FEATS.map(f => {
    const locked = (pfx === 'set' || CL) && !canUse(f);
    const reqPlan = planRequiredFor(f);
    return `<label class="feat${locked ? ' locked' : ''}"><input type="checkbox" id="${pfx}-f-${f}" data-feat="${f}" data-pfx="${pfx}"${cur[f] ? ' checked' : ''}><span><b>${t('f_' + f)}</b>${locked ? `<span class="tier-tag">🔒 ${esc(reqPlan)}</span>` : (P.feat.includes(f) ? ` <span class="badge">${t('recommended')}</span>` : '')}<br><span class="small mute">${t('fd_' + f)}</span></span></label>`;
  }).join('')}</div>`;
}
let BILL = null; // the server's answer about this business's plan: how it pays, what it asked for
async function loadBill(force) {
  if (!CL?.token || CL.support || !CL.bid) return;
  const bid = CL.bid;
  if (!force && BILL?.bid === bid && Date.now() - BILL.at < 60000) return;
  const r = await api('GET', `/businesses/${bid}/billing`).catch(() => null);
  if (r?.status !== 200 || CL?.bid !== bid) return;
  const was = BILL?.bid === bid ? JSON.stringify(BILL.d) : '';
  BILL = { bid, at: Date.now(), d: r.body };
  if (was !== JSON.stringify(r.body)) redrawPlan();
}
function redrawPlan() {
  const el = $('#planBox'); if (!el || dtab !== 'set') return;
  const open = el.querySelector('details')?.open;
  el.outerHTML = planPanelHtml();
  if (open) $('#planBox details').open = true;
}
const monthUse = () => APPTS.filter(a => a.kind !== 'block' && a.status !== 'cancelled' && String(a.date || '').startsWith(T.slice(0, 7))).length;
/** What a plan button does: nothing, ask, preview, or go to the card page. */
function planAction(id) {
  const ps = curPlanState(), ent = curEnt(), bill = CL && BILL?.bid === CL.bid ? BILL.d : null;
  const canPay = !!bill?.stripeConfigured, price = `${$$(PLANS[id].priceCents / 100)}${t('planMo')}`;
  if (!CL?.token) return ent.effectivePlan === id ? { label: t('planCurrentBtn'), off: true } : { label: tf('planPreviewBtn', { plan: id }), act: 'reqPlan' };
  if (bill?.paysByCard) return ps.plan === id && ps.billingStatus !== 'past_due' ? { label: t('planCurrentBtn'), off: true } : { label: ps.plan === id ? t('planFixCard') : tf('planSwitch', { plan: id }), act: 'planPortal' };
  const settled = ps.billingStatus === 'active' || ps.billingStatus === 'comped';
  if (ent.effectivePlan === id && (settled || id === 'Starter')) return { label: t('planCurrentBtn'), off: true };
  if (canPay && id !== 'Starter') return { label: tf(ps.plan === id ? 'planKeepPay' : 'planPay', { plan: id, price }), act: 'planPay', main: true };
  if (bill?.pendingRequest === id) return { label: t('planAsked'), off: true };
  return { label: tf(ps.plan === id ? 'planKeep' : 'planUpgrade', { plan: id }), act: 'reqPlan', main: ps.plan === id };
}
function meter(label, n, max) {
  const p = max ? Math.min(100, Math.round(n / max * 100)) : 0;
  return `<div class="meter${max && n >= max ? ' full' : p >= 80 ? ' near' : ''}"><div><span>${esc(label)}</span><b>${n} / ${max === null ? t('planUnlimited') : max}</b></div>${max === null ? '' : `<div class="mtrack" role="img" aria-label="${esc(`${label}: ${n} / ${max}`)}"><i style="width:${p}%"></i></div>`}</div>`;
}
function planPanelHtml() {
  const ps = curPlanState(), ent = curEnt(), daysLeft = trialDaysLeft(ps), bill = CL && BILL?.bid === CL.bid ? BILL.d : null;
  const trialPill = ent.billingStatus === 'trialing' && daysLeft !== null
    ? `<span class="plan-pill">${esc(daysLeft > 0 ? tf('planTrial', { d: daysLeft }) : t('planTrialExp'))}</span>` : '';
  const cards = PLAN_ORDER.map(id => {
    const pl = PLANS[id], isCur = ent.effectivePlan === id, go = planAction(id);
    const priceHtml = pl.priceCents === 0 ? `${esc(t('planFree'))} <small>$0</small>` : `${esc($$(pl.priceCents / 100))}<small>${esc(t('planMo'))}</small>`;
    return `<div class="plan-card${isCur ? ' cur' : ''}">
      <div>
        <div class="plan-hd"><b>${esc(nm(pl.name))}</b>${isCur ? `<span class="badge ok">${esc(t('planCur'))}</span>` : ''}</div>
        <div class="plan-price numv">${priceHtml}</div>
        <p class="small mute" style="margin:0">${esc(nm(pl.tagline))}</p>
        <ul class="plan-ul">${(pl.highlights?.[L] || pl.highlights?.en || []).map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      </div>
      <button type="button" class="btn sm${go.main ? '' : ' ghost'}"${go.off ? ' disabled' : ` data-act="${go.act}" data-v="${id}"`}>${esc(go.label)}</button>
    </div>`;
  }).join('');
  const yes = v => (v ? `<span class="yes" aria-label="${esc(t('yes'))}">✓</span>` : `<span class="mute" aria-label="${esc(t('no'))}">—</span>`);
  const lim = v => (v === null ? t('planUnlimited') : v);
  const rows = [[t('planRowTeam'), ...PLAN_ORDER.map(id => lim(PLANS[id].maxStaff))], [t('planRowBook'), ...PLAN_ORDER.map(id => lim(PLANS[id].maxMonthlyBookings))],
    ...GATED_FEATURES.map(f => [nm(FEATURE_LABELS[f]), ...PLAN_ORDER.map(id => yes(PLANS[id].features.includes(f)))])];
  const extras = CL ? GATED_FEATURES.filter(f => ps.planOverrides[f] === true && !PLANS[ent.effectivePlan].features.includes(f)) : [];
  return `<div class="box" id="planBox" style="margin-bottom:20px">
    <div class="plan-top">
      <div><h2 style="margin:0">${t('planH')}</h2><p class="small mute" style="margin:4px 0 0">${t('planP')}</p></div>
      <span class="badge">${esc(ent.effectivePlan)} · ${esc(t('bs_' + ent.billingStatus))}</span>
    </div>
    <div class="plan-usage">${meter(t('planRowTeam'), team().length, ent.maxStaff)}${meter(t('planRowMonth'), monthUse(), ent.maxMonthlyBookings)}${trialPill}</div>
    ${bill?.pendingRequest ? `<p class="warn small" role="status">${esc(tf('planPending', { plan: bill.pendingRequest }))}</p>` : ''}
    <div class="plan-grid">${cards}</div>
    ${extras.length ? `<p class="small" style="margin:12px 0 0"><b>${t('planExtra')}</b> ${esc(extras.map(f => nm(FEATURE_LABELS[f])).join(', '))}</p>` : ''}
    ${bill?.paysByCard ? `<div class="acts" style="margin-top:12px"><button class="btn sm ghost" data-act="planPortal">${t('planPortal')}</button></div>` : ''}
    <details class="plan-all"><summary>${t('planCompare')}</summary><div class="scroll"><table class="t cmp"><thead><tr><th></th>${PLAN_ORDER.map(id => `<th>${id}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
  </div>`;
}
/** One line about the plan on every dashboard tab, only when there is something to act on. */
function planNoteHtml() {
  if (!CL || SUP || dtab === 'set') return '';
  const ps = curPlanState(), ent = curEnt(), left = trialDaysLeft(ps), n = monthUse(), max = ent.maxMonthlyBookings, size = team().length;
  const say = (k, o, bad) => `<div class="plan-note${bad ? ' bad' : ''}" role="status"><span>${esc(tf(k, o || {}))}</span><button class="btn xs" data-act="seePlan">${t('planSee')}</button></div>`;
  if (ps.billingStatus === 'past_due') return say('pnPast', {}, true);
  if (max !== null && n >= max) return say('pnFull', { n: max }, true);
  if (ps.billingStatus === 'trialing' && left === 0) return say('pnEnded', {}, true);
  if (ps.billingStatus === 'trialing' && left !== null && left <= 3) return say('pnSoon', { d: left === 1 ? t('dayOne') : tf('dayMany', { n: left }), plan: ps.plan });
  if (ent.maxStaff !== null && size > ent.maxStaff) return say('pnTeam', { max: ent.maxStaff, n: size });
  if (max !== null && n >= max * 0.8) return say('pnNear', { n, max });
  return '';
}
/** A locked tool: what it is, which plan has it, and the way there. */
const lockBox = (feat, title, text, style = '') => `<div class="box lockbox"${style ? ` style="${style}"` : ''}><span class="tier-tag">🔒 ${planRequiredFor(feat)}</span><h3>${esc(title)}</h3><p class="small mute">${esc(text)}</p><button class="btn xs" data-act="seePlan">${esc(tf('planSeeP', { plan: planRequiredFor(feat) }))}</button></div>`;
function tellLocked(feat, name) { toast(tf('planLocked', { feat: name || nm(FEATURE_LABELS[feat]), plan: planRequiredFor(feat) })); }
/** A message with the blanks filled in from the next visit, or made-up details. */
function tplSample(lg) {
  const a = APPTS.filter(x => x.kind !== 'block' && x.status === 'confirmed' && x.date >= T).sort((x, y) => x.date.localeCompare(y.date) || x.start - y.start)[0];
  const d = parse(a?.date || ymd(addDays(today, 1))), sv = mainSvc()[0];
  return fillTemplate(templateText(TPL, tplKind, lg), {
    client: firstName(CLIENTS.find(c => c.id === a?.client)) || 'María', business: BRAND.name, staff: staffOf(a?.staff || team()[0]?.id).name, service: (a?.itemNames || sv)?.[lg] || sv?.en || '',
    date: d.toLocaleDateString(lgLoc(lg), { weekday: 'long', month: 'long', day: 'numeric' }), time: new Date(2000, 0, 1, 0, a?.start || 600).toLocaleTimeString(lgLoc(lg), { hour: 'numeric', minute: '2-digit' }),
    manageLink: 'listobook.com/?manage=…'
  });
}
function msgBoxHtml() {
  const side = (lg, name) => `<div><label class="field">${name}<textarea id="tpl-${lg}" data-tpl="${lg}" rows="5" maxlength="${MAX_TEMPLATE}">${esc(templateText(TPL, tplKind, lg))}</textarea></label>
    <div class="ichips" role="group" aria-label="${esc(t('tplAdd'))}">${PLACEHOLDERS.map(p => `<button type="button" data-act="tplPut" data-k="${lg}" data-v="${p}">{${p}}</button>`).join('')}</div>
    <span class="small mute">${t('tplPv')}</span><div class="bubble small" id="tplPv-${lg}">${esc(tplSample(lg))}</div></div>`;
  return `<div class="box" id="msgBox" style="margin-top:20px"><h2>${t('tplH')}</h2><p class="small mute">${t('tplP')}</p>
    <div class="chips" role="group">${TEMPLATE_KINDS.map(k => `<button class="chip sm" data-act="tplKind" data-v="${k}" aria-pressed="${tplKind === k}">${t('mk_' + k)}</button>`).join('')}</div>
    <div class="tpl2">${side('en', 'English')}${side('es', 'Español')}</div>
    ${TPL?.[tplKind] ? `<button class="linkb" data-act="tplReset">${t('tplReset')}</button>` : ''}</div>`;
}
const dayName = d => new Date(2023, 0, 1 + d).toLocaleDateString(loc(), { weekday: 'long' });
function hoursEditor(H, pfx) {
  const opts = sel => { let o = ''; for (let m = 300; m <= 1410; m += 30) o += `<option value="${m}"${m === sel ? ' selected' : ''}>${fmtT(m)}</option>`; return o; };
  return `<div class="hrs">${[1, 2, 3, 4, 5, 6, 0].map(d => { const h = H[d], dn = dayName(d); return `<div class="hrow"><label class="hday"><input type="checkbox" id="${pfx}-ho-${d}" data-hopen="${d}" data-pfx="${pfx}"${h ? ' checked' : ''}>${cap1(dn)}</label>${h ? `<select id="${pfx}-hf-${d}" data-hfrom="${d}" data-pfx="${pfx}" aria-label="${esc(dn)}: ${t('hFrom')}">${opts(h[0])}</select><span class="mute" aria-hidden="true">–</span><select id="${pfx}-ht-${d}" data-hto="${d}" data-pfx="${pfx}" aria-label="${esc(dn)}: ${t('hTo')}">${opts(h[1])}</select>` : `<span class="mute small">${t('closed')}</span>`}</div>`; }).join('')}</div>`;
}

function dSet() {
  const ty = curType(), P = PRESETS[ty], off = STAFF.filter(s => !team().includes(s));
  const teamCards = team().map(s => {
    const expanded = openStaffSched === s.id;
    const toList = Array.isArray(s.timeOff) ? s.timeOff : [];
    const metaBadges = [];
    if (s.hours) metaBadges.push(t('schedCustom'));
    if (toList.length) metaBadges.push(`${toList.length} ${t('staffOffDay').toLowerCase()}`);
    return `<div class="st-card">
      <div class="trow" style="margin-bottom:4px">
        <input type="color" id="stc-${esc(s.id)}" value="${esc(s.c)}" data-stc="${esc(s.id)}" aria-label="${t('color')}: ${esc(s.name)}">
        <input id="stn-${esc(s.id)}" value="${esc(s.name)}" data-stn="${esc(s.id)}" aria-label="${t('memberName')}">
        <button class="cp" data-act="copyDirect" data-k="staff" data-v="${esc(s.id)}" title="${esc(t('copyDirect'))}">🔗</button>
        ${CL?.token && s.calToken ? `<button class="cp" data-act="copyIcs" data-v="${esc(s.calToken)}" title="${esc(t('calSyncStaff'))}" aria-label="${esc(t('calSyncStaff'))}: ${esc(s.name)}">📅</button>` : ''}
        <button class="del" data-act="delStaff" data-v="${esc(s.id)}" aria-label="${t('remove')}: ${esc(s.name)}">×</button>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span class="small mute">${metaBadges.length ? esc(metaBadges.join(' · ')) : esc(t('schedInherits'))}</span>
        <button class="cp" data-act="toggleStaffSched" data-v="${esc(s.id)}" aria-expanded="${expanded}">🗓 ${t('schedBtn')}</button>
      </div>
      ${expanded ? `<div class="st-sched">
        <label class="waiver" style="margin-bottom:8px"><input type="checkbox" data-stcustom="${esc(s.id)}"${s.hours ? ' checked' : ''}><span>${t('schedCustom')}${canUse('customShifts') ? '' : ` <span class="tier-tag">🔒 ${planRequiredFor('customShifts')}</span>`}</span></label>
        ${s.hours ? hoursEditor(s.hours, 'st_' + s.id) : `<p class="small mute">${t('schedInherits')}</p>`}
        <h3 style="margin-top:12px">${t('timeOffH')}</h3>
        <div class="gapply"><input type="date" id="to-d-${esc(s.id)}" min="${T}" value="${T}"><button type="button" data-act="addTimeOff" data-v="${esc(s.id)}">${t('addTimeOff')}</button></div>
        ${toList.length ? `<div class="to-chips">${toList.map(d => `<span class="to-chip">${fmtD(d)} <button type="button" data-act="rmTimeOff" data-v="${esc(s.id)}" data-k="${d}" aria-label="${esc(t('remove'))}">×</button></span>`).join('')}</div>` : `<p class="small mute">${t('none')}</p>`}
      </div>` : ''}
    </div>`;
  }).join('');

  const icsUrl = calToken ? `${apiBase()}/api/calendar/${encodeURIComponent(calToken)}.ics` : '';
  const webcalUrl = icsUrl ? icsUrl.replace(/^https?:\/\//, 'webcal://') : '';
  const calSyncBox = `<div class="box" id="autoBox" style="margin-top:20px;max-width:640px">
    <h2 style="margin-top:0">${esc(t('calSyncH'))}</h2>
    <p class="small mute">${esc(t('calSyncP'))}</p>
    ${CL?.token && icsUrl ? `<p class="small" style="word-break:break-all;margin:8px 0"><b>${esc(t('calSyncBiz'))}:</b> <code id="icsFeedUrl">${esc(icsUrl)}</code></p>
      <div class="chips" style="margin-bottom:14px">
        <button type="button" class="chip sm" data-act="copyIcs" data-v="${esc(calToken)}">${esc(t('calSyncCopy'))}</button>
        <a class="chip sm" href="${esc(webcalUrl)}">${esc(t('calSyncSub'))}</a>
        <button type="button" class="chip sm" data-act="rotateCalTok">${esc(t('calSyncReset'))}</button>
      </div>` : `<p class="small mute" style="margin:8px 0 12px">${esc(t('calSyncNeedCloud'))}</p>`}
    <div style="padding-top:14px;border-top:1px solid var(--line)">
      <label class="feat" style="border:0;padding:0;background:transparent"><input type="checkbox" id="set-autorem"${autoRemindEmail ? ' checked' : ''}><span><b>${esc(t('autoRemH'))}</b><br><span class="small mute">${esc(t('autoRemP'))}</span></span></label>
      ${CL?.token ? `<div style="margin-top:10px"><button type="button" class="btn xs ghost" data-act="runAutoRem">${esc(t('autoRemRun'))}</button></div>` : ''}
    </div>
  </div>`;

  $('#dbody').innerHTML = `${planPanelHtml()}<div class="box" style="margin-bottom:20px;max-width:640px"><h2>${t('acct')}</h2><p class="small mute">${CL?.token ? esc(tf('acctOn', { email: CL.user.email })) : t('acctOff')}</p>${CL?.slug ? `<p class="small" style="word-break:break-all"><b>${t('link')}:</b> ${esc(bookUrl())}</p>` : ''}<button class="btn${CL?.token ? ' ghost' : ''}" data-act="acct">${CL?.token ? t('acctManage') : t('signIn')}</button></div><div class="wgrid">
    <div class="box"><h2>${t('setTypeH')}</h2><div class="tcur">${icon(ty, 34)}<div><b>${esc(nm(P))}</b><br><span class="small mute">${esc(CATS.map(c => nm(c)).join(' · '))}</span></div></div><button class="btn ghost" data-act="onb" style="margin-top:14px">${t('chType')}</button></div>
    <div class="box"><h2>${t('teamH')}</h2><p class="small mute">${t('teamP')}</p>${teamCards}<button class="btn ghost" data-act="addStaff" style="margin-top:6px">+ ${t('addMember')}</button>${off.length ? `<h3>${t('offH')}</h3><p class="small mute">${t('offP')}</p>${off.map(s => `<div class="line"><b>${esc(s.name)}</b><button class="cp" data-act="backStaff" data-v="${s.id}" aria-label="${t('bringBack')}: ${esc(s.name)}">${t('bringBack')}</button></div>`).join('')}` : ''}</div>
  </div>
  <div class="box" style="margin-top:20px;max-width:640px"><h2>${t('hrsH')}</h2><p class="small mute">${t('hrsP')}</p>${hoursEditor(HOURS, 'set')}</div>
  <div class="box" style="margin-top:20px;max-width:640px"><h2>${t('polSetH')}</h2><p class="small mute">${t('polSetP')}</p><div class="chips" style="margin:6px 0 0">${[0, 12, 24, 48].map(h => `<button class="chip sm" data-act="polH" data-v="${h}" aria-pressed="${cancelH === h}">${h ? tf('polHrs', { h }) : t('polAny')}</button>`).join('')}</div></div>
  <div class="box" style="margin-top:20px;max-width:640px"><label class="feat" style="border:0;padding:0;background:transparent"><input type="checkbox" id="set-intake"${intakeOn ? ' checked' : ''}><span><b>${t('intakeSetH')}</b><br><span class="small mute">${t('intakeSetP')}</span></span></label></div>
  ${calSyncBox}
  ${msgBoxHtml()}
  <h2 style="margin-top:32px">${t('featH')}</h2><p class="mute">${t('featP')}</p>${featGrid(ty, curFeat(), 'set')}`;
  loadBill();
}

/* ---------- onboarding ---------- */
let onb = null;
function pickType(id) {
  const P = PRESETS[id]; onb.type = id;
  const cur = onb.switching ? team() : [];
  if (!onb.teamTouched) { onb.team = onb.switching ? cur.map(s => s.name) : P.staff.map(s => s.name); onb.ids = cur.map(s => s.id); }
  onb.feat = Object.fromEntries(FEATS.map(f => [f, onb.keep ? saved(f) || (id !== curType() && P.feat.includes(f) && canUse(f)) : P.feat.includes(f)]));
  if (!onb.colorSet) onb.color = P.color;
  onb.hours = copyHours(onb.switching ? HOURS : P.hours);
}
function openOnb(switching) {
  onb = { step: 0, switching, keep: switching && !isDemo(), first: !switching, type: null, name: switching ? BRAND.name : '', area: switching ? BRAND.area : '', address: switching ? realAddr(BRAND.address) : '', phone: switching ? realPhone(BRAND.phone) : '', color: switching ? BRAND.color : null, colorSet: switching, team: [], ids: [], teamTouched: false, feat: {}, sample: switching ? BRAND.sample !== false : true };
  if (switching) pickType(curType());
  lastFocus = document.activeElement;
  $('#onb').hidden = false; syncOverlays(); renderOnb(); $('#onbT')?.focus();
}
function closeOnb() {
  if ($('#onb').hidden) return;
  $('#onb').hidden = true; onb = null;
  syncOverlays(); lastFocus?.focus?.(); lastFocus = null;
}
function renderOnb() {
  if (!onb) return;
  const P = PRESETS[onb.type] || PRESETS.salon, n = onb.step;
  let b = '';
  if (n === 0) {
    b = `${onb.first ? `<p class="eyebrow">${t('onbHi')}</p>` : ''}<h2 id="onbT" tabindex="-1">${t('onbTypeH')}</h2><p class="mute">${t('onbTypeP')}</p>${onb.switching ? `<p class="warn small">${t(onb.keep ? 'onbKeep' : 'onbSwitch')}</p>` : ''}
    <div class="types">${Object.entries(PRESETS).map(([id, p]) => `<button class="type" data-act="otype" data-v="${id}" aria-pressed="${onb.type === id}">${icon(id)}<b>${esc(nm(p))}</b><span class="small mute">${esc(p.cats.map(c => nm(c)).join(' · '))}</span></button>`).join('')}</div>`;
  } else if (n === 1) {
    b = `<h2 id="onbT" tabindex="-1">${t('onbBizH')}</h2><p class="mute">${t('onbBizP')}</p>
    <label class="field">${t('bName')}<input id="onb-name" autocomplete="organization" placeholder="${esc(P.sample)}" value="${esc(onb.name)}"></label>
    <label class="field">${t('bArea')}<input id="onb-area" placeholder="South Tampa" value="${esc(onb.area)}"></label>
    <div class="row2"><label class="field">${t('bAddr')}<input id="onb-addr" autocomplete="street-address" placeholder="123 Main St, City" value="${esc(onb.address)}"></label><label class="field">${t('bPhone')}<input id="onb-phone" type="tel" autocomplete="tel" placeholder="(555) 555-0100" value="${esc(onb.phone)}"></label></div>
    <p class="small mute">${t('contactP')}</p>
    <div class="field">${t('bColor')}<div class="swatches">${[...new Set([P.color, ...SWATCH])].map(c => `<button class="sw" style="background:${c}" data-act="ocolor" data-v="${c}" aria-pressed="${onb.color === c}" aria-label="${c}"></button>`).join('')}<input type="color" id="onb-color" value="${onb.color}" aria-label="${t('bColor')}"></div></div>
    <h3>${t('hrsH')}</h3><p class="small mute">${t('hrsP')}</p>${hoursEditor(onb.hours, 'onb')}`;
  } else if (n === 2) {
    b = `<h2 id="onbT" tabindex="-1">${t('onbTeamH')}</h2><p class="mute">${t('onbTeamP')}</p>
    ${onb.team.map((nmv, i) => `<div class="trow"><span class="dot" style="background:${P.staff[i]?.c || TEAMC[i % TEAMC.length]}"></span><input id="onb-m-${i}" data-oteam="${i}" value="${esc(nmv)}" placeholder="${t('memberName')}" aria-label="${t('memberName')} ${i + 1}">${onb.team.length > 1 ? `<button class="del" data-act="odelm" data-v="${i}" aria-label="${t('remove')}">×</button>` : ''}</div>`).join('')}
    <button class="btn ghost" data-act="oaddm">+ ${t('addMember')}</button>`;
  } else {
    b = `<h2 id="onbT" tabindex="-1">${t('onbFeatH')}</h2><p class="mute">${t('onbFeatP')}</p>${featGrid(onb.type, onb.feat, 'onb')}${onb.keep ? '' : `<label class="feat" style="margin-top:18px"><input type="checkbox" id="onb-sample"${onb.sample ? ' checked' : ''}><span><b>${t('onbSample')}</b><br><span class="small mute">${t('onbSampleP')}</span></span></label>`}`;
  }
  const foot = `<div>${n > 0 ? `<button class="btn ghost" data-act="oback">${t('onbBack')}</button>` : onb.first ? `<button class="linkb" data-act="oskip">${t('onbSkip')}</button>` : ''}</div>
  ${n < 3 ? `<button class="btn" data-act="onext"${onb.type ? '' : ' disabled'}>${t('onbNext')}</button>` : `<button class="btn" data-act="ofinish">${onb.switching ? t('onbApply') : t('onbDone')}</button>`}`;
  $('#onb').innerHTML = `<div class="obox" role="dialog" aria-modal="true" aria-labelledby="onbT">
  <div class="ohead"><span class="small mute">${tf('onbStep', { n: n + 1, m: 4 })}</span><span class="prog" aria-hidden="true"><i style="width:${(n + 1) * 25}%"></i></span>
  <span class="chips" style="margin:0"><button class="chip sm" data-act="lang" data-v="en" aria-pressed="${L === 'en'}">EN</button><button class="chip sm" data-act="lang" data-v="es" aria-pressed="${L === 'es'}">ES</button></span>
  ${onb.first ? '' : `<button class="del" data-act="oclose" aria-label="${t('close')}">×</button>`}</div>
  <div class="obody">${b}</div><div class="ofoot">${foot}</div></div>`;
}

const hasUpcoming = id => APPTS.some(a => a.staff === id && a.kind !== 'block' && a.status === 'confirmed' && a.date >= T);
function switchType(o) {
  const P = PRESETS[o.type], same = o.type === curType();
  BRAND = { ...BRAND, type: o.type, name: o.name.trim() || BRAND.name, area: o.area.trim(), address: o.address.trim(), phone: o.phone.trim(), color: o.color, feat: { ...o.feat } };
  HOURS = copyHours(o.hours);
  let fresh = CATS.map(c => c.id);
  if (!same) {
    brandCopy = { ...brandCopy, tagline: '', heroSub: '', cta: '', banner: '' };
    const owed = new Set(CLIENTS.flatMap(c => (c.pk || []).filter(k => k.left > 0).map(k => k.p)));
    APPTS.forEach(a => { if (a.pkgUsed && a.status === 'confirmed' && a.date >= T) { const k = CLIENTS.find(c => c.id === a.client)?.pk?.[a.pkgUsed.idx]; if (k) owed.add(k.p); } });
    PKGS = PKGS.filter(p => owed.has(p.id));
    const need = new Set([...PKGS.map(p => p.svc), ...WAIT.filter(w => w.state !== 'booked' && w.date >= T).flatMap(w => w.items || [])]);
    const oldSvc = SVC.filter(s => need.has(s.id)), oldCat = CATS.filter(c => oldSvc.some(s => s.cat === c.id));
    const cm = {}, sm = {};
    P.cats.forEach(c => { cm[c.id] = rid('cat'); }); P.svc.forEach(x => { sm[x.id] = rid('svc'); });
    fresh = Object.values(cm);
    CATS = [...P.cats.map(c => ({ ...c, id: cm[c.id] })), ...oldCat];
    SVC = [...P.svc.map(x => ({ ...x, id: sm[x.id], cat: cm[x.cat] })), ...oldSvc];
    BUN = P.bun.map(b => ({ ...b, id: rid('bun'), items: b.items.map(i => sm[i]) }));
    PKGS = [...P.pkgs.map(k => ({ ...k, id: rid('pkg'), svc: sm[k.svc] })), ...PKGS];
  }
  const live = team().map(s => s.id), keep = [];
  o.team.forEach((n, i) => {
    const s = STAFF.find(x => x.id === o.ids[i]), nmv = n.trim();
    if (s) { if (nmv) s.name = nmv; if (!same) s.does = [...fresh, ...s.does.filter(c => CATS.some(x => x.id === c))]; keep.push(s.id); }
    else if (nmv) { const id = nid('m', 'stf'); STAFF.push({ id, name: nmv, c: TEAMC[STAFF.length % TEAMC.length], does: CATS.map(c => c.id), hours: null, timeOff: [] }); keep.push(id); }
  });
  if (!keep.length) { const id = nid('m', 'stf'); STAFF.push({ id, name: t('newMember'), c: TEAMC[STAFF.length % TEAMC.length], does: CATS.map(c => c.id), hours: null, timeOff: [] }); }
  live.filter(id => !keep.includes(id)).forEach(id => {
    if (APPTS.some(a => a.staff === id && a.kind !== 'block')) { STAFF.find(s => s.id === id).does = []; APPTS = APPTS.filter(a => !(a.staff === id && a.kind === 'block' && a.date >= T)); }
    else { STAFF = STAFF.filter(s => s.id !== id); APPTS = APPTS.filter(a => a.staff !== id); }
  });
  STAFF.forEach(s => { s.does = s.does.filter(c => CATS.some(x => x.id === c)); });
}
function finishOnb() {
  if (onb.keep) {
    const old = structuredClone({ BRAND, HOURS, CATS, STAFF, SVC, BUN, PKGS, APPTS, brandCopy });
    const again = () => { bk = freshBk(); selAppt = null; sideForm = null; cat = 'all'; calStaff = 'all'; save(); saveData(); renderAll(); };
    switchType(onb); dtab = 'set'; closeOnb(); again(); scrollTo(0, 0);
    toast(t('typeChanged'), () => { ({ BRAND, HOURS, CATS, STAFF, SVC, BUN, PKGS, APPTS, brandCopy } = old); again(); }); return;
  }
  if (onb.switching && !confirm(t('switchAsk'))) return;
  const o = onb, tm = o.team.map(s => s.trim()).filter(Boolean);
  applyPreset(o.type, { hours: o.hours, name: o.name.trim(), area: o.area.trim(), address: o.address.trim(), phone: o.phone.trim(), color: o.color, feat: o.feat, team: tm, sample: o.sample });
  clientUser = null; winSent = {}; bk = freshBk(); selAppt = null; sideForm = null; calDate = T; cat = 'all';
  if (o.first) { mode = 'site'; save(); } else { dtab = 'set'; save(); }
  closeOnb(); saveData(); renderAll(); scrollTo(0, 0);
  toast(o.first ? t('onbReady') : t('typeChanged'));
}

/* ---------- shared persistence, theme, PWA install & media ---------- */
let undoFn = null, toastT;
function toast(text, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(text)}</span>${undo ? `<button data-act="undo">${t('undo')}</button>` : ''}`;
  el.hidden = false; undoFn = undo || null; clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; undoFn = null; }, 6000);
}
function save() {
  if (SUP) return;
  if (PUB || MANAGE) { // a visitor's page: remember how they like to read, never this business's settings
    try { localStorage.setItem('cita-ui', JSON.stringify({ ...readJ('cita-ui'), L, themeMode })); } catch {}
    return;
  }
  try {
    localStorage.setItem('cita-ui', JSON.stringify({ L, mode, calView: calViewSet ? calView : null, themePreset, themeMode, clientUser, cancelH, intakeOn, autoRemindEmail, commMap, REVIEWS, FAQS, brandCopy, TPL }));
  } catch {}
}
const isDemo = () => !CL && !PUB && !SUP && BRAND.sample !== false;
let localBad = false, cacheBad = false;

function serializeLocalPhotos() {
  // Store lightweight metadata in localStorage when image is backed by IndexedDB
  return PHOTOS.map(p => (p.hasDbImg ? { id: p.id, hasDbImg: true, staff: p.staff, cap: p.cap } : p));
}
function saveSupportDemoState() {
  if (SUP?.kind !== 'demo') return;
  try {
    const raw = JSON.parse(sessionStorage.getItem('listobook-admin-demo-tenants') || '[]');
    if (!Array.isArray(raw)) return;
    const idx = raw.findIndex(x => x.id === SUP.bid);
    if (idx < 0) return;
    const rows = toRows();
    rows.business.slug = raw[idx].slug;
    raw[idx].state = rows;
    raw[idx].lastSyncAt = new Date().toISOString();
    sessionStorage.setItem('listobook-admin-demo-tenants', JSON.stringify(raw));
    const logs = JSON.parse(sessionStorage.getItem('listobook-admin-audit') || '[]');
    if (Array.isArray(logs)) {
      logs.unshift({
        id: 'aud_' + Date.now(),
        adminEmail: SUP.email || 'founder@listobook.com',
        businessName: rows.business.name || raw[idx].slug,
        action: 'support_edit',
        detail: 'Modified business settings/data in Founder Support Mode.',
        createdAt: new Date().toISOString()
      });
      if (logs.length > 60) logs.length = 60;
      sessionStorage.setItem('listobook-admin-audit', JSON.stringify(logs));
    }
  } catch {}
}
function saveData() {
  if (PUB) return true;
  if (SUP?.kind === 'demo') { saveSupportDemoState(); return true; }
  if (CL) { globalize(); cloudChanged(); return true; }
  try {
    localStorage.setItem('cita-data-v1', JSON.stringify({
      HOURS, CATS, STAFF, APPTS, SVC, BUN, PKGS, LOY, CLIENTS, GIFTS,
      PHOTOS: serializeLocalPhotos(), WAIT, BRAND, PROMOS, seq
    }));
    localBad = false;
  } catch { localBad = true; }
  saveWarn(); return !localBad;
}
function saveWarn() {
  const el = $('#saveWarn');
  const bad = !PUB && (CL ? cacheBad && (CL.offline || CL.rej || !CL.token) : localBad);
  const h = bad ? `<span>${t(CL ? 'fullCloud' : 'fullLocal')}</span>${CL ? '' : `<button data-act="acct">${t('signIn')}</button>`}` : '';
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
  el.hidden = !bad;
}

async function addPhotos(list) {
  let failed = 0;
  for (const p of list) {
    const ok = await putPhoto(p.id, p.img);
    if (ok) { p.hasDbImg = true; PHOTOS.unshift(p); }
    else failed++;
  }
  saveData();
  if (failed) toast(tf('photoFull', { n: failed }));
}
async function hydratePhotos() {
  const map = await loadAllPhotos();
  let changed = false;
  for (const p of PHOTOS) {
    if (p.hasDbImg && !p.img && map.has(String(p.id))) {
      p.img = map.get(String(p.id));
      changed = true;
    } else if (p.img && !p.hasDbImg) {
      // Migrate legacy localStorage base64 photo into IndexedDB
      const ok = await putPhoto(p.id, p.img);
      if (ok) { p.hasDbImg = true; changed = true; }
    }
  }
  if (changed) { saveData(); renderSite(); if (mode === 'dash' && dtab === 'web') dWeb(); }
}

function applyBrandColor(c) {
  document.documentElement.style.setProperty('--coral', c);
  document.documentElement.style.setProperty('--on-coral', onCoral(c));
}
function applyThemeMode() {
  const root = document.documentElement;
  if (themeMode === 'light' || themeMode === 'dark') root.dataset.theme = themeMode;
  else delete root.dataset.theme;
  const meta = $('#themeMeta');
  if (meta) {
    const isDark = themePreset === 'midnight' || themeMode === 'dark' || (themeMode === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
    meta.content = isDark ? '#151210' : '#faf7f2';
  }
  const btn = $('#themeBtn'), ic = $('#themeIc'), lb = $('#themeLbl');
  if (btn && ic && lb) {
    const map = { auto: ['◐', t('themeAuto')], light: ['☀', t('themeLight')], dark: ['☾', t('themeDark')] };
    const [sym, txt] = map[themeMode] || map.auto;
    ic.textContent = sym; lb.textContent = txt;
    btn.setAttribute('aria-label', `${t('themeLbl')}: ${txt}`);
  }
}
function applyBrand() {
  document.documentElement.dataset.preset = themePreset || 'editorial';
  applyBrandColor(BRAND.color);
  applyThemeMode();
}

const isIosSafari = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) && !matchMedia('(display-mode:standalone)').matches;
function updateInstallBtn() {
  const btn = $('#installBtn');
  if (!btn) return;
  const standalone = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  btn.hidden = standalone || (!deferredInstallPrompt && !isIosSafari());
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstallPrompt = e; updateInstallBtn(); });
window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; updateInstallBtn(); });

function openBook() {
  $('#cartBar').hidden = true; lastFocus = document.activeElement;
  $('#mTitle').textContent = BRAND.name; $('#mbody').appendChild($('#menuSec'));
  $('#modal').hidden = false; syncOverlays(); renderSite(); $('#mClose')?.focus();
}
function closeModal() {
  if ($('#modal').hidden) return;
  $('#site').insertBefore($('#menuSec'), $('#workSec'));
  $('#modal').hidden = true; syncOverlays(); lastFocus?.focus?.(); lastFocus = null;
  renderCartBar(); if (mode === 'dash') renderDash();
}

function renderSupportBanner() {
  const el = $('#supportBanner');
  if (!el) return;
  if (!SUP) { el.hidden = true; return; }
  const tag = SUP.kind === 'demo' ? t('supDemoTag') : t('supTag');
  const label = SUP.preview
    ? tf('supPreviewing', { name: BRAND?.name || SUP.slug || SUP.bid })
    : tf('supManaging', { name: BRAND?.name || SUP.slug || SUP.bid });
  const slugTxt = SUP.slug ? ` (${SUP.slug})` : '';
  el.innerHTML = `
    <div class="sb-l">
      <span class="sb-tag">${esc(tag)}</span>
      <strong>${esc(label)}${esc(slugTxt)}</strong>
    </div>
    <div class="sb-acts">
      <a class="sb-pri" href="./admin.html?bid=${encodeURIComponent(SUP.bid)}">${esc(t('supBackAdmin'))}</a>
      <button type="button" data-act="exitSupport">${esc(t('supExit'))}</button>
    </div>
  `;
  el.hidden = false;
}

function renderAll() {
  document.documentElement.lang = L; applyBrand(); updateInstallBtn();
  if (MANAGE) { $('#l-en').setAttribute('aria-pressed', L === 'en'); $('#l-es').setAttribute('aria-pressed', L === 'es'); MG?.render(); return; }
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); });
  $('#g-view')?.setAttribute('aria-label', t('viewLbl'));
  $('#g-lang')?.setAttribute('aria-label', t('langLbl'));
  $('#mClose')?.setAttribute('aria-label', t('closeM'));
  $('#l-en').setAttribute('aria-pressed', L === 'en'); $('#l-es').setAttribute('aria-pressed', L === 'es');
  $('#m-site').setAttribute('aria-pressed', mode === 'site'); $('#m-dash').setAttribute('aria-pressed', mode === 'dash');
  $('#site').hidden = mode !== 'site'; $('#dash').hidden = mode !== 'dash'; $('#bnav').hidden = mode !== 'dash'; $('#moreSheet').hidden = true;
  $('#moreClose')?.setAttribute('aria-label', t('close'));
  document.querySelectorAll('[data-i=sample]').forEach(e => { e.hidden = BRAND.sample === false; });
  document.querySelectorAll('[data-act=resetDemo]').forEach(e => { e.hidden = !isDemo(); });
  renderSupportBanner();
  renderSite(); if (mode === 'dash') renderDash();
  renderOnb(); renderCartBar(); syncOverlays(); syncBadge(); renderAcct();
  if (!$('#drawerBg').hidden) renderWallet();
}

function downloadIcs(a) {
  const s = STAFF.find(x => x.id === a.staff);
  const dt = m => { const d = parse(a.date); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`; };
  const clr = v => String(v || '').replace(/[\r\n]+/g, ' ').replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ListoBook//Business Booking//EN', 'BEGIN:VEVENT', `UID:listobook-${a.id}@listobook.com`, `DTSTART:${dt(a.start)}`, `DTEND:${dt(a.start + a.dur)}`, `SUMMARY:${clr(BRAND.name + ' — ' + apptName(a))}`, `LOCATION:${clr(BRAND.address || BRAND.area)}`, `DESCRIPTION:${clr(t('with') + ' ' + (s?.name || ''))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const lk = document.createElement('a'); lk.href = url; lk.download = `${slug()}-${a.date}.ics`;
  document.body.appendChild(lk); lk.click(); lk.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('calSaved'));
}

function resizeImg(file) {
  return new Promise(res => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); };
    im.src = u;
  });
}

function resizeLogo(file) {
  return new Promise(res => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 240 / Math.max(im.width || 1, im.height || 1)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      const keepAlpha = /png|webp|svg/i.test(file.type || '');
      let data = c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.88);
      if (data.length > 140000) data = c.toDataURL('image/jpeg', 0.84);
      res(safeLogoSrc(data) || null);
    };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); };
    im.src = u;
  });
}

/* ---------- event listeners ---------- */
let suppress = false, drag = null;
document.addEventListener('click', e => {
  if (suppress) { suppress = false; return; }
  if (e.target.id === 'modal') { closeModal(); return; }
  if (e.target.id === 'drawerBg') { closeWallet(); return; }
  if (e.target.id === 'cmdBg') { closeCmd(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const v = b.dataset.v, act = b.dataset.act;

  if (act === 'mg') { MG?.click(b.dataset.k, v); return; }
  if (act === 'mode') { closeModal(); closeWallet(); closeCmd(); mode = v; save(); renderAll(); scrollTo(0, 0); }
  else if (act === 'exitSupport') { location.href = './index.html'; }
  else if (act === 'lang') { L = v; save(); renderAll(); }
  else if (act === 'cycleTheme') { themeMode = themeMode === 'auto' ? 'light' : themeMode === 'light' ? 'dark' : 'auto'; save(); applyThemeMode(); }
  else if (act === 'installApp') {
    $('#moreSheet').hidden = true; syncOverlays();
    if (deferredInstallPrompt) { deferredInstallPrompt.prompt(); deferredInstallPrompt.userChoice.finally(() => { deferredInstallPrompt = null; updateInstallBtn(); }); }
    else if (isIosSafari()) toast(t('iosInstallTip'));
  }
  else if (act === 'dismissRef') { refBannerDismissed = true; renderSite(); }
  else if (act === 'cat') { cat = v; renderSite(); }
  else if (act === 'toggle') { const k = b.dataset.k, i = bk.cart.findIndex(c => c.k === k && c.id === v); i < 0 ? bk.cart.push({ k, id: v }) : bk.cart.splice(i, 1); bk.done = null; bk.wl = null; bk.buyPkg = false; renderSite(); }
  else if (act === 'quickPick') { bk = freshBk(); bk.cart = [{ k: 's', id: v }]; renderSite(); $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (act === 'pickPkgSvc') {
    closeWallet(); bk = freshBk(); if (svc(v)) bk.cart = [{ k: 's', id: v }];
    const c = curClient();
    const hasLeft = c && (c.pk || []).some(k => { const p = PKGS.find(x => x.id === k.p); return k.left > 0 && p && p.svc === v; });
    if (hasLeft) bk.usePkg = true; else bk.buyPkg = true;
    renderSite(); $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  else if (act === 'upgradeBun') {
    const bun = BUN.find(x => x.id === v); if (!bun) return;
    bk.cart = bk.cart.filter(c => !(c.k === 's' && bun.items.includes(c.id)));
    if (!bk.cart.some(c => c.k === 'b' && c.id === v)) bk.cart.push({ k: 'b', id: v });
    bk.start = null; bk.period = null; bk.done = null; bk.buyPkg = false;
    renderSite(); toast(t('upgraded'));
  }
  else if (act === 'staff') { bk.staff = v; bk.start = null; bk.date = null; bk.period = null; renderBook(); }
  else if (act === 'date') { bk.date = v; bk.calMonth = v.slice(0, 7); bk.start = null; bk.period = null; bk.wl = null; renderBook(); }
  else if (act === 'toggleCalPick') { bk.calOpen = !bk.calOpen; if (bk.calOpen) bk.calMonth = (bk.date || T).slice(0, 7); renderBook(); }
  else if (act === 'calMo') {
    const [yr, mo] = (bk.calMonth || T.slice(0, 7)).split('-').map(Number);
    const nxt = new Date(yr, mo - 1 + (+v), 1);
    bk.calMonth = `${nxt.getFullYear()}-${pad(nxt.getMonth() + 1)}`;
    renderBook();
  }
  else if (act === 'calPick') { bk.date = v; bk.calMonth = v.slice(0, 7); bk.calOpen = false; bk.start = null; bk.period = null; bk.wl = null; renderBook(); }
  else if (act === 'period') { bk.period = v; renderBook(); }
  else if (act === 'time') { bk.start = +v; bk.wl = null; renderBook(); $('#f-name')?.focus(); }
  else if (act === 'applyCode') {
    const code = ($('#f-gift')?.value || '').trim().toUpperCase();
    bk.codeIn = code; bk.codeErr = null; bk.promoNeedMin = 0;
    if (!code) { renderBook(); return; }
    if (PUB) { pubApplyCode(code); return; }
    const sub = cartLines().reduce((a, l) => a + l.price, 0);
    const pc = findPromo(canUse('promos') ? PROMOS : [], code, sub);
    if (pc.promo && !pc.error) { bk.promoCode = pc.promo.code; bk.codeIn = ''; renderBook(); return; }
    if (pc.error === 'min_spend') { bk.codeErr = 'min_spend'; bk.promoNeedMin = pc.promo.minSpend; renderBook(); return; }
    const g = on('gifts') && GIFTS.find(x => x.code.toUpperCase() === code && x.bal > 0 && (x.status || 'active') === 'active');
    if (g) { bk.giftCode = g.code; bk.codeIn = ''; }
    else bk.codeErr = 'bad';
    renderBook();
  }
  else if (act === 'clearPromo') { bk.promoCode = null; bk.codeErr = null; renderBook(); }
  else if (act === 'clearGift') { bk.giftCode = null; bk.codeErr = null; renderBook(); }
  else if (act === 'confirm') confirmBooking();
  else if (act === 'wl') { bk.wl = 'open'; renderBook(); $('#w-name')?.focus(); }
  else if (act === 'joinWl') {
    if (PUB) { pubWaitlist(); return; }
    if (!bk.wn.trim()) { $('#w-name')?.focus(); toast(t('wlNeedInfo')); return; }
    if (bk.wp.replace(/\D/g, '').length < 10) { $('#w-phone')?.focus(); toast(t('needPhone')); return; }
    const items = cartSvcIds();
    WAIT.push({ id: nid('', 'wl'), name: bk.wn.trim(), phone: bk.wp.trim(), email: bk.we.trim(), lang: bk.rlang || L, date: bk.date, items, what: snapItems(items), state: 'waiting' });
    bk.wl = 'done'; saveData(); renderBook();
  }
  else if (act === 'again') { bk = freshBk(); renderSite(); }
  else if (act === 'prebook') {
    const prev = bk.done; if (!prev) return;
    const keep = (prev.items || []).filter(id => svc(id));
    bk = freshBk(); bk.cart = keep.map(id => ({ k: 's', id }));
    if (!prev.chainStaff && STAFF.some(s => s.id === prev.staff)) bk.staff = prev.staff;
    const target = addDays(parse(prev.date), 21);
    for (let i = 0; i < 14; i++) { const d = ymd(addDays(target, i)); if (HOURS[parse(d).getDay()]) { bk.date = d; break; } }
    renderSite();
  }
  else if (act === 'claimWallet') { const prev = bk.done; if (prev) { const c = CLIENTS.find(x => x.id === prev.client); if (c) signInClient(c); } openWallet('appts'); }
  else if (act === 'openWallet') openWallet();
  else if (act === 'closeWallet') closeWallet();
  else if (act === 'wtab') { walletTab = v; sendGiftCode = null; lastTransfer = null; renderWallet(); }
  else if (act === 'demoLogin') { const c = CLIENTS.find(x => x.id === v); if (c) signInClient(c); }
  else if (act === 'walletLogin') {
    const ph = ($('#wl-phone')?.value || '').trim(), digits = ph.replace(/\D/g, '');
    if (digits.length < 10) { $('#wl-phone')?.focus(); toast(t('needPhone')); return; }
    let c = CLIENTS.find(x => x.phone.replace(/\D/g, '') === digits);
    if (!c) { const nmv = ($('#wl-name')?.value || '').trim() || t('guest'); c = findClient(nmv, ph, L); saveData(); }
    signInClient(c);
  }
  else if (act === 'walletLogout') { clientUser = null; save(); renderClientNav(); renderWallet(); }
  else if (act === 'wRebook') {
    const a = APPTS.find(x => x.id === idv(v)); if (!a) return;
    const keep = (a.items || []).filter(id => svc(id));
    bk = freshBk(); bk.cart = keep.map(id => ({ k: 's', id }));
    if (STAFF.some(s => s.id === a.staff)) bk.staff = a.staff;
    closeWallet(); renderSite();
    $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  else if (act === 'wResched') {
    const a = APPTS.find(x => x.id === idv(v)); if (!a) return;
    const undo = cancelApptObj(a);
    const keep = (a.items || []).filter(id => svc(id));
    bk = freshBk(); bk.cart = keep.map(id => ({ k: 's', id }));
    if (STAFF.some(s => s.id === a.staff)) bk.staff = a.staff;
    saveData(); closeWallet(); renderSite();
    $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    toast(t('cancelled'), () => { undo(); saveData(); renderSite(); if (!$('#drawerBg').hidden) renderWallet(); });
  }
  else if (act === 'wCancel') {
    const a = APPTS.find(x => x.id === idv(v)); if (!a) return;
    const undo = cancelApptObj(a); saveData(); renderWallet(); renderBook();
    toast(t('cancelled'), () => { undo(); saveData(); renderWallet(); renderBook(); });
  }
  else if (act === 'shareRef') { refShared = true; renderWallet(); }
  else if (act === 'useGiftWallet') {
    bk.giftCode = v; bk.codeIn = ''; bk.codeErr = null;
    closeWallet(); renderBook();
    $('#book')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    toast(tf('wGiftAppliedToast', { code: v }));
  }
  else if (act === 'openSendGift') { sendGiftCode = !v || sendGiftCode === v ? null : v; renderWallet(); }
  else if (act === 'openWRev') { wRevId = !v || String(wRevId) === String(v) ? null : v; wRevRate = 5; renderWallet(); }
  else if (act === 'wRevStar') { wRevRate = Math.min(5, Math.max(1, +v || 5)); renderWallet(); }
  else if (act === 'submitWRev') {
    const a = APPTS.find(x => String(x.id) === String(v)), c = curClient(); if (!a || !c || a.status !== 'done') return;
    const txt = ($('#wr-text')?.value || '').trim(); if (!txt) { $('#wr-text')?.focus(); toast(t('revNeedText')); return; }
    const parts = c.name.trim().split(/\s+/), shortNm = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
    REVIEWS.unshift({ id: 'rv' + Date.now(), apptId: a.id, name: shortNm, rating: wRevRate, text: txt, svc: apptName(a) });
    wRevId = null; save(); saveData(); renderSite(); renderWallet(); toast(t('wRevThanks'));
  }
  else if (act === 'resetCopy') { brandCopy = { ...brandCopy, tagline: '', heroSub: '', cta: '', banner: '' }; save(); saveData(); renderSite(); dWeb(); toast(t('bCopyReset')); }
  else if (act === 'rmLogo') { brandCopy.logo = ''; save(); saveData(); renderSite(); dWeb(); toast(t('logoRemoved')); }
  else if (act === 'addFaq') {
    const q = ($('#fq-q')?.value || '').trim(), ans = ($('#fq-a')?.value || '').trim();
    if (!q) { $('#fq-q')?.focus(); toast(t('faqNeedQ')); return; }
    if (!ans) { $('#fq-a')?.focus(); toast(t('faqNeedA')); return; }
    FAQS.push({ id: 'faq_' + Date.now(), q, ans });
    save(); saveData(); renderSite(); dWeb(); toast(t('faqAdded'));
  }
  else if (act === 'delFaq') {
    const i = FAQS.findIndex(f => f.id === v), f = FAQS[i]; if (i < 0) return;
    FAQS.splice(i, 1); save(); saveData(); renderSite(); dWeb();
    toast(t('deleted'), () => { FAQS.splice(i, 0, f); save(); saveData(); renderSite(); dWeb(); });
  }
  else if (act === 'loadStarterFaqs') {
    const list = STARTER_FAQS[curType()] || STARTER_FAQS.other;
    const existing = new Set(FAQS.map(f => f.q.toLowerCase()));
    let added = 0;
    list.forEach((f, idx) => {
      const q = nm(f.q), ans = nm(f.ans);
      if (!existing.has(q.toLowerCase())) { FAQS.push({ id: `faq_${Date.now()}_${idx}`, q, ans }); added++; }
    });
    if (added) { save(); saveData(); renderSite(); dWeb(); toast(t('faqStarterOk')); }
  }
  else if (act === 'sendGift') {
    const g = GIFTS.find(x => x.code === v), sender = curClient(); if (!g || !sender) return;
    const rName = ($('#sg-name')?.value || '').trim(), rPhone = ($('#sg-phone')?.value || '').trim();
    const amt = toCents($('#sg-amt')?.value), note = ($('#sg-note')?.value || '').trim();
    if (!rName || rPhone.replace(/\D/g, '').length < 10 || amt < 5 || amt > g.bal) { const er = $('#sg-err'); if (er) er.hidden = false; return; }
    const rec = findClient(rName, rPhone, L), code = newGiftCode();
    if (amt >= g.bal) { g.code = code; g.to = rec.name; g.from = sender.name; g.owner = rec.id; g.amt = g.bal; }
    else { g.bal = toCents(g.bal - amt); GIFTS.push({ id: nid('g', 'gft'), code, amt, bal: amt, to: rec.name, from: sender.name, owner: rec.id, status: 'active' }); }
    sendGiftCode = null;
    lastTransfer = { phone: rec.phone, text: L === 'es' ? `¡Hola ${rec.name.split(' ')[0]}! ${sender.name.split(' ')[0]} te envió una tarjeta de regalo de ${$$(amt)} para ${BRAND.name}. Código: ${code}${note ? ' — "' + note + '"' : ''}` : `Hi ${rec.name.split(' ')[0]}! ${sender.name.split(' ')[0]} sent you a ${$$(amt)} gift card for ${BRAND.name}. Code: ${code}${note ? ' — "' + note + '"' : ''}` };
    saveData(); renderWallet(); toast(t('wSentOk'));
  }
  else if (act === 'addCal') { if (bk.done) downloadIcs(bk.done); }
  else if (act === 'gamt') { gAmt = +v; renderGift(); }
  else if (act === 'mkGift') {
    const to = $('#g-to').value.trim(); if (!to) { $('#g-to').focus(); toast(t('giftNeedTo')); return; }
    if (PUB) { pubGift(to, $('#g-from').value.trim()); return; }
    const own = CLIENTS.find(c => c.name.toLowerCase() === to.toLowerCase())?.id;
    lastGift = { id: nid('g', 'gft'), code: newGiftCode(), amt: gAmt, bal: gAmt, to, from: $('#g-from').value.trim(), owner: own, status: 'active' };
    GIFTS.push(lastGift); saveData(); renderGift();
  }
  else if (act === 'openBook') openBook();
  else if (act === 'acct') openAcct();
  else if (act === 'closeAcct') closeAcct();
  else if (act === 'acctTab') { acctUI.tab = v; acctUI.err = ''; acctUI.msg = ''; renderAcct(); $(v === 'reset' ? '#ac-pass' : '#ac-email')?.focus(); }
  else if (act === 'signOut') leave();
  else if (act === 'retrySync') { CL.rej = null; push().then(renderAcct); }
  else if (act === 'dropEdits') pull(true).then(renderAcct);
  else if (act === 'pickBiz') pickBiz(v);
  else if (act === 'closeModal') closeModal();
  else if (act === 'dtab') { dtab = v; sideForm = null; $('#moreSheet').hidden = true; syncOverlays(); renderDash(); if (b.closest('.bnav,.msheet')) scrollTo(0, 0); }
  else if (act === 'moreCmd') { $('#moreSheet').hidden = true; syncOverlays(); openCmd(); }
  else if (act === 'moreCopyLink') { $('#moreSheet').hidden = true; syncOverlays(); navigator.clipboard?.writeText(bookUrl()).catch(() => {}); toast(t('linkCopied')); }
  else if (act === 'copyDirect') {
    const url = directUrl({ [b.dataset.k]: v });
    navigator.clipboard?.writeText(url).catch(() => {});
    toast(t('directCopied'));
  }
  else if (act === 'quickAppt') {
    dtab = 'cal';
    if (!HOURS[parse(calDate).getDay()]) { const d0 = [...Array(14)].map((_, i) => ymd(addDays(today, i))).find(d => HOURS[parse(d).getDay()]); if (d0) calDate = d0; }
    selAppt = null; prefillCliId = null; sideForm = 'appt'; renderDash();
  }
  else if (act === 'bookForCli') {
    dtab = 'cal';
    if (!HOURS[parse(calDate).getDay()]) { const d0 = [...Array(14)].map((_, i) => ymd(addDays(today, i))).find(d => HOURS[parse(d).getDay()]); if (d0) calDate = d0; }
    selAppt = null; prefillCliId = v; sideForm = 'appt'; renderDash();
  }
  else if (act === 'openCmd') openCmd();
  else if (act === 'cmdRun') {
    const k = b.dataset.k; closeCmd();
    if (k === 'quickAppt') { dtab = 'cal'; if (!HOURS[parse(calDate).getDay()]) { const d0 = [...Array(14)].map((_, i) => ymd(addDays(today, i))).find(d => HOURS[parse(d).getDay()]); if (d0) calDate = d0; } selAppt = null; prefillCliId = null; sideForm = 'appt'; renderDash(); }
    else if (k === 'quickBlock') { dtab = 'cal'; if (!HOURS[parse(calDate).getDay()]) { const d0 = [...Array(14)].map((_, i) => ymd(addDays(today, i))).find(d => HOURS[parse(d).getDay()]); if (d0) calDate = d0; } selAppt = null; sideForm = 'block'; renderDash(); }
    else if (k === 'mode') { mode = v; save(); renderAll(); scrollTo(0, 0); }
    else if (k === 'dtab') { dtab = v; sideForm = null; renderDash(); }
    else if (k === 'jumpCli') { dtab = 'cli'; openCli = v; cliQ = ''; cliTagFilter = 'all'; renderDash(); }
  }
  else if (act === 'detMsg') { detMsg = v; dCal(); }
  else if (act === 'sentMsg') {
    // the link opens WhatsApp or the text app; remember that the reminder went out
    const a = APPTS.find(x => String(x.id) === v);
    if (a && b.dataset.k === 'reminder' && a.status === 'confirmed') { a.remAt = new Date().toISOString(); saveData(); setTimeout(() => { if (mode === 'dash' && dtab === 'cal') dCal(); }, 300); }
  }
  else if (act === 'markRem') { const a = APPTS.find(x => String(x.id) === v); if (a) { a.remAt = a.remAt ? null : new Date().toISOString(); saveData(); dCal(); } }
  else if (act === 'copyManage') { navigator.clipboard?.writeText(manageUrl(v)).catch(() => {}); toast(t('linkCopied')); }
  else if (act === 'tplKind') { tplKind = v; dSet(); $(`[data-act=tplKind][data-v=${v}]`)?.focus(); }
  else if (act === 'tplReset') { const was = TPL; TPL = setTemplate(setTemplate(TPL, tplKind, 'en', ''), tplKind, 'es', ''); save(); saveData(); dSet(); toast(t('tplWasReset'), () => { TPL = was; save(); saveData(); dSet(); }); }
  else if (act === 'tplPut') {
    const el = $('#tpl-' + b.dataset.k); if (!el) return;
    const from = el.selectionStart ?? el.value.length, to = el.selectionEnd ?? from;
    el.setRangeText(`{${v}}`, from, to, 'end'); el.focus(); el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  else if (act === 'openPos') { posTipPct = 20; posMethod = 'card'; sideForm = 'pos'; dCal(); }
  else if (act === 'openResched') { sideForm = 'resched'; dCal(); }
  else if (act === 'saveResched') saveResched();
  else if (act === 'posTip') { posTipPct = +v; dCal(); }
  else if (act === 'posPay') { posMethod = v; dCal(); }
  else if (act === 'posComplete') {
    const a = APPTS.find(x => x.id === selAppt); if (!a) return;
    const prev = { status: a.status, tip: a.tip, payMethod: a.payMethod };
    const balDue = Math.max(0, a.price - (a.deposit || 0));
    const tipAmt = Math.round((a.origPrice || a.price) * (posTipPct / 100));
    a.status = 'done'; a.tip = tipAmt; a.payMethod = posMethod; sideForm = null;
    const refBonus = creditReferralOnDone(a);
    saveData(); renderDash();
    const extra = refBonus ? ` · ${tf('refCreditedToast', { name: refBonus.referrer.name.split(' ')[0] })}` : '';
    toast(tf('posDone', { p: $$(balDue + tipAmt) }) + extra, () => {
      a.status = prev.status; a.tip = prev.tip; a.payMethod = prev.payMethod;
      refBonus?.undo(); saveData(); renderDash();
    });
  }
  else if (act === 'preset') { const pr = THEMES[v]; if (!pr) return; themePreset = v; BRAND.color = pr.color; save(); applyBrand(); saveData(); dWeb(); }
  else if (act === 'sendWin') { winSent[v] = true; dIns(); }
  else if (act === 'polH') { cancelH = +v; save(); saveData(); renderSite(); dSet(); }
  else if (act === 'recur') { bk.recur = v; renderBook(); }
  else if (act === 'itag') { const i = bk.intakeTags.indexOf(v); i < 0 ? bk.intakeTags.push(v) : bk.intakeTags.splice(i, 1); renderBook(); }
  else if (act === 'closeRange') { closeRange = v; dIns(); }
  else if (act === 'exportCsv') exportCloseoutCsv();
  else if (act === 'flashOff') { flashOff = +v; dIns(); }
  else if (act === 'copyFlash') { const txt = $('#flashMsg')?.textContent || ''; navigator.clipboard?.writeText(txt).catch(() => {}); toast(t('flashCopied')); }
  else if (act === 'flashCreateCopy') {
    const code = flashCodeName();
    if (code) {
      const existing = PROMOS.find(p => p.code.toUpperCase() === code);
      if (existing) { existing.active = true; existing.type = 'pct'; existing.val = flashOff; }
      else PROMOS.unshift({ id: nid('pr', 'prm'), code, type: 'pct', val: flashOff, minSpend: 0, active: true, uses: 0 });
      saveData();
    }
    const txt = $('#flashMsg')?.textContent || '';
    navigator.clipboard?.writeText(txt).catch(() => {});
    toast(tf('flashCreated', { code }));
  }
  else if (act === 'mkPromo') {
    const code = ($('#pr-code')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const type = $('#pr-type')?.value === 'flat' ? 'flat' : 'pct';
    const val = Math.round(+$('#pr-val')?.value || 0);
    const minSpend = Math.max(0, Math.round(+$('#pr-min')?.value || 0));
    if (!code || val < 1) { $('#pr-code')?.focus(); toast(t('promoNeed')); return; }
    if (PROMOS.some(p => p.code.toUpperCase() === code)) { $('#pr-code')?.focus(); toast(t('promoDup')); return; }
    PROMOS.unshift({ id: nid('pr', 'prm'), code, type, val: type === 'pct' ? Math.min(100, val) : val, minSpend, active: true, uses: 0 });
    saveData(); dRew(); toast(t('promoCreated'));
  }
  else if (act === 'togglePromo') { const p = PROMOS.find(x => x.id === v); if (p) { p.active = p.active === false; saveData(); dRew(); } }
  else if (act === 'delPromo') { const i = PROMOS.findIndex(x => x.id === v); if (i < 0) return; const p = PROMOS[i]; PROMOS.splice(i, 1); saveData(); dRew(); toast(`${t('deleted')}: ${p.code}`, () => { PROMOS.splice(i, 0, p); saveData(); dRew(); }); }
  else if (act === 'day') { calDate = +v ? ymd(addDays(parse(calDate), +v)) : T; selAppt = null; sideForm = null; dCal(); }
  else if (act === 'weekDay') { calDate = v; calView = isPhone() ? 'list' : 'grid'; selAppt = null; sideForm = null; dCal(); }
  else if (act === 'wkAppt') { calDate = b.dataset.d; selAppt = idv(v); sideForm = null; dCal(); if (isPhone()) $('.detail .dclose')?.focus(); }
  else if (act === 'cview') { calView = v; calViewSet = true; save(); dCal(); }
  else if (act === 'cstaff') { calStaff = v; dCal(); }
  else if (act === 'appt') { detMsg = null; selAppt = idv(v); sideForm = null; dCal(); if (isPhone()) $('.detail .dclose')?.focus(); }
  else if (act === 'closeDetail') { const was = selAppt; selAppt = null; sideForm = null; prefillCliId = null; dCal(); if (was) $(`[data-act=appt][data-v="${was}"]`)?.focus(); }
  else if (act === 'more') { $('#moreSheet').hidden = false; syncOverlays(); $('#moreClose').focus(); }
  else if (act === 'closeMore') { $('#moreSheet').hidden = true; syncOverlays(); $('[data-bn=more]').focus(); }
  else if (act === 'goBook') { $('#book').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (act === 'blockForm') { sideForm = 'block'; dCal(); if (isPhone()) $('.detail .dclose')?.focus(); }
  else if (act === 'apptForm') { prefillCliId = null; sideForm = 'appt'; dCal(); if (isPhone()) $('.detail .dclose')?.focus(); }
  else if (act === 'closeSide') { sideForm = null; prefillCliId = null; dCal(); }
  else if (act === 'saveBlock') saveBlock();
  else if (act === 'saveAppt') saveAppt();
  else if (act === 'rmBlock') { const i = APPTS.findIndex(x => x.id === selAppt), a = APPTS[i]; APPTS.splice(i, 1); selAppt = null; saveData(); dCal(); toast(t('deleted'), () => { APPTS.push(a); saveData(); dCal(); }); }
  else if (act === 'offer') { const w = WAIT.find(x => x.id === idv(v)); if (w) { w.state = 'offered'; saveData(); dCal(); } }
  else if (act === 'notifyWl') {
    const w = WAIT.find(x => x.id === idv(v)); if (!w) return;
    if (CL?.token && CL.bid) {
      api('POST', `/businesses/${CL.bid}/waitlist/${encodeURIComponent(w.id)}/notify`, {}).then(r => {
        if (r.status === 200) {
          w.state = r.body.entry?.state || 'offered';
          w.notifiedAt = r.body.entry?.notifiedAt || new Date().toISOString();
          saveData(); dCal();
          toast(r.body.emailSent ? tf('wlNotifiedEmail', { name: w.name }) : tf('wlNotifiedLocal', { name: w.name }));
        } else toast(r.body?.message || t('netErr'));
      }).catch(() => toast(t('netErr')));
    } else {
      w.state = 'offered'; w.notifiedAt = new Date().toISOString();
      saveData(); dCal(); toast(tf('wlNotifiedLocal', { name: w.name }));
    }
  }
  else if (act === 'copyIcs') {
    const tok = v || calToken; if (!tok) return;
    const url = `${apiBase()}/api/calendar/${encodeURIComponent(tok)}.ics`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast(t('calSyncCopied'));
  }
  else if (act === 'rotateCalTok') {
    if (!CL?.token || !CL.bid || !confirm(t('calSyncResetAsk'))) return;
    api('POST', `/businesses/${CL.bid}/calendar-token/rotate`, {}).then(r => {
      if (r.status === 200 && r.body?.calendarToken) { calToken = r.body.calendarToken; dSet(); toast(t('calSyncResetOk')); }
      else toast(r.body?.message || t('netErr'));
    }).catch(() => toast(t('netErr')));
  }
  else if (act === 'runAutoRem') {
    if (!CL?.token || !CL.bid) return;
    b.disabled = true;
    api('POST', `/businesses/${CL.bid}/reminders/run`, {}).then(r => {
      if (r.status === 200) {
        if (r.body?.skipped) toast(t('autoRemOff'));
        else if (r.body?.sent > 0) { toast(tf('autoRemSent', { n: r.body.sent })); pull(true); }
        else toast(t('autoRemNone'));
      } else toast(r.body?.message || t('netErr'));
    }).catch(() => toast(t('netErr'))).finally(() => { b.disabled = false; });
  }
  else if (act === 'bookWl') bookFromWaitlist(idv(v));
  else if (act === 'st') {
    const a = APPTS.find(x => x.id === selAppt); if (!a) return;
    if (v === 'cancelled') {
      const undo = cancelApptObj(a); saveData(); renderDash();
      const stObj = STAFF.find(s => s.id === a.staff);
      const n = WAIT.filter(w => w.date === a.date && w.state === 'waiting' && (!w.items?.length || canDo(stObj, w.items))).length;
      toast(n ? tf('freed', { n }) : t('cancelled'), () => { undo(); saveData(); renderDash(); });
    } else {
      a.status = v;
      if (v === 'done') creditReferralOnDone(a);
      saveData(); renderDash();
    }
  }
  else if (act === 'copy') { const txt = v === 'link' ? bookUrl() : $('#code-' + v).textContent; navigator.clipboard?.writeText(txt).then(() => { b.textContent = t('copied'); }, () => {}).finally(() => setTimeout(() => { b.textContent = t('copy'); }, 1500)); }
  else if (act === 'delSvc') { const owed = CLIENTS.filter(c => (c.pk || []).some(k => k.left > 0 && PKGS.find(p => p.id === k.p)?.svc === v)).length; if (owed) { toast(tf('svcOwed', { n: owed })); return; } const i = SVC.findIndex(s => s.id === v), s = SVC[i]; SVC.splice(i, 1); bk.cart = bk.cart.filter(c => c.id !== v); const hitB = BUN.filter(x => x.items.includes(v)); BUN = BUN.filter(x => !x.items.includes(v)); const hitP = PKGS.filter(p => p.svc === v); PKGS = PKGS.filter(p => p.svc !== v); saveData(); dSvc(); toast(`${t('deleted')}: ${nm(s)}`, () => { SVC.splice(i, 0, s); BUN.push(...hitB); PKGS.push(...hitP); saveData(); dSvc(); }); }
  else if (act === 'addCat') { const id = nid('k', 'cat'); CATS.push({ id, en: I.en.newCat, es: I.es.newCat }); team().forEach(st => st.does.push(id)); saveData(); dSvc(); const f = $(`#c-${id}-en`); f?.focus(); f?.select(); }
  else if (act === 'delCat') { const n = SVC.filter(s => s.cat === v).length; if (n) { toast(tf('catBusy', { n })); return; } const i = CATS.findIndex(c => c.id === v), c = CATS[i], had = STAFF.filter(st => st.does.includes(v)); CATS.splice(i, 1); had.forEach(st => { st.does = st.does.filter(x => x !== v); }); saveData(); dSvc(); toast(`${t('deleted')}: ${nm(c)}`, () => { CATS.splice(i, 0, c); had.forEach(st => st.does.push(v)); saveData(); dSvc(); }); }
  else if (act === 'addSvc') { const id = nid('n', 'svc'), extra = b.dataset.k === 'addon'; SVC.push(extra ? { id, cat: v, en: I.en.newAddon, es: I.es.newAddon, price: 15, dur: 15, buf: 0, addon: true } : { id, cat: v, en: I.en.newSvc, es: I.es.newSvc, price: 50, dur: 60, buf: 0, addon: false }); saveData(); dSvc(); const f = $(`#s-${id}-en`); f?.focus(); f?.select(); }
  else if (act === 'delBun') { const i = BUN.findIndex(x => x.id === v), bn = BUN[i]; BUN.splice(i, 1); bk.cart = bk.cart.filter(c => c.id !== v); saveData(); dBun(); toast(`${t('deleted')}: ${nm(bn)}`, () => { BUN.splice(i, 0, bn); saveData(); dBun(); }); }
  else if (act === 'mkBun') { const ids = nbPreview(); if (ids.length < 2) return; const en = $('#nb-en').value.trim() || $('#nb-es').value.trim() || I.en.newName, es = $('#nb-es').value.trim() || en; BUN.push({ id: nid('b', 'bun'), en, es, items: ids, off: Math.min(90, Math.max(0, +$('#nb-off').value || 0)) }); saveData(); dBun(); toast(t('bunCreated')); }
  else if (act === 'sell') { const c = CLIENTS.find(x => x.id === $('#ps-c').value), k = PKGS.find(x => x.id === $('#ps-p').value); if (!c || !k) return; c.pk = c.pk || []; c.pk.push({ id: nid('k', 'cpk'), p: k.id, left: k.n }); saveData(); dRew(); toast(t('sold'), () => { c.pk.pop(); saveData(); dRew(); }); }
  else if (act === 'useOne') { const c = CLIENTS.find(x => x.id === v), k = c.pk[+b.dataset.i2]; k.left--; saveData(); dRew(); toast(`${c.name}: ${k.left} ${t('left')}`, () => { k.left++; saveData(); dRew(); }); }
  else if (act === 'issueGift') { const to = $('#gi-to').value.trim(), amt = Math.max(5, +$('#gi-amt').value || 0); if (!to) { $('#gi-to').focus(); toast(t('giftNeedTo')); return; } const own = CLIENTS.find(c => c.name.toLowerCase() === to.toLowerCase())?.id; GIFTS.push({ id: nid('g', 'gft'), code: newGiftCode(), amt, bal: amt, to, from: BRAND.name, owner: own, status: 'active' }); saveData(); dRew(); toast(t('issued')); }
  else if (act === 'color') { BRAND.color = v; applyBrand(); saveData(); dWeb(); }
  else if (act === 'delPhoto') { const i = PHOTOS.findIndex(p => p.id === idv(v)), p = PHOTOS[i]; if (i < 0) return; PHOTOS.splice(i, 1); deletePhoto(p.id); saveData(); dWeb(); toast(t('deleted'), () => { PHOTOS.splice(i, 0, p); if (p.img) putPhoto(p.id, p.img); saveData(); dWeb(); }); }
  else if (act === 'addRev') { const name = ($('#rv-name')?.value || '').trim(), text = ($('#rv-text')?.value || '').trim(), rating = Math.min(5, Math.max(1, +($('#rv-rate')?.value || 5))); if (!name) { $('#rv-name')?.focus(); toast(t('revNeedName')); return; } if (!text) { $('#rv-text')?.focus(); toast(t('revNeedText')); return; } REVIEWS.unshift({ id: 'rv' + Date.now(), name, rating, text }); save(); saveData(); renderSite(); dWeb(); toast(t('revAdded')); }
  else if (act === 'delRev') { const i = REVIEWS.findIndex(r => r.id === v), r = REVIEWS[i]; if (i < 0) return; REVIEWS.splice(i, 1); save(); saveData(); renderSite(); dWeb(); toast(t('deleted'), () => { REVIEWS.splice(i, 0, r); save(); saveData(); renderSite(); dWeb(); }); }
  else if (act === 'cli') { openCli = openCli === v ? null : v; $('#cliList').innerHTML = cliRows(cliFilter()); }
  else if (act === 'toggleNewCli') { showNewCli = !showNewCli; dCli(); if (showNewCli) $('#nc-name')?.focus(); }
  else if (act === 'createCli') {
    const name = ($('#nc-name')?.value || '').trim(), phone = ($('#nc-phone')?.value || '').trim();
    if (!name) { $('#nc-name')?.focus(); toast(t('needName')); return; }
    if (phone.replace(/\D/g, '').length < 10) { $('#nc-phone')?.focus(); toast(t('needPhone')); return; }
    const c = findClient(name, phone, $('#nc-lang')?.value || L);
    const note = ($('#nc-notes')?.value || '').trim();
    if (note) c.notes = c.notes ? `${c.notes}\n${note}` : note;
    showNewCli = false; openCli = c.id; saveData(); renderDash(); toast(t('clientAdded'));
  }
  else if (act === 'cliTagF') { cliTagFilter = v; dCli(); }
  else if (act === 'toggleCliTag') {
    const c = CLIENTS.find(x => x.id === v), tg = b.dataset.k; if (!c || !tg) return;
    c.tags = c.tags || [];
    const idx = c.tags.indexOf(tg);
    idx < 0 ? c.tags.push(tg) : c.tags.splice(idx, 1);
    saveData(); dCli();
  }
  else if (act === 'addCliTag') {
    const c = CLIENTS.find(x => x.id === v), inp = $(`#ctag-in-${v}`);
    const tg = (inp?.value || '').trim().slice(0, 28);
    if (!c || !tg) return;
    c.tags = c.tags || [];
    if (!c.tags.includes(tg)) c.tags.push(tg);
    saveData(); dCli();
  }
  else if (act === 'toggleStaffSched') { openStaffSched = openStaffSched === v ? null : v; dSet(); }
  else if (act === 'addTimeOff') {
    const s = STAFF.find(x => x.id === v), d = $(`#to-d-${v}`)?.value;
    if (!s || !d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    s.timeOff = Array.isArray(s.timeOff) ? s.timeOff : [];
    if (!s.timeOff.includes(d)) { s.timeOff.push(d); s.timeOff.sort(); }
    saveData(); renderSite(); dSet();
  }
  else if (act === 'rmTimeOff') {
    const s = STAFF.find(x => x.id === v), d = b.dataset.k;
    if (!s) return;
    s.timeOff = (s.timeOff || []).filter(x => x !== d);
    saveData(); renderSite(); dSet();
  }
  else if (act === 'resetDemo') { if (!isDemo() || !confirm(t('resetAsk'))) return; $('#moreSheet').hidden = true; applyPreset(curType(), { hours: HOURS, name: BRAND.name, area: BRAND.area, address: BRAND.address, phone: BRAND.phone, color: BRAND.color, feat: curFeat(), team: team().map(s => s.name), sample: true }); clientUser = null; winSent = {}; save(); saveData(); bk = freshBk(); selAppt = null; sideForm = null; calDate = T; renderAll(); toast(t('resetDone')); }
  else if (act === 'onb') openOnb(true);
  else if (act === 'otype') { pickType(v); renderOnb(); $(`[data-act=otype][data-v=${v}]`)?.focus(); }
  else if (act === 'onext') { if (!onb.type) return; onb.step = Math.min(3, onb.step + 1); renderOnb(); $('#onbT')?.focus(); }
  else if (act === 'oback') { onb.step = Math.max(0, onb.step - 1); renderOnb(); $('#onbT')?.focus(); }
  else if (act === 'ocolor') { onb.color = v; onb.colorSet = true; applyBrandColor(v); renderOnb(); $(`[data-act=ocolor][data-v="${v}"]`)?.focus(); }
  else if (act === 'oaddm' && CL && !SUP && curEnt().maxStaff !== null && onb.team.length >= curEnt().maxStaff) { const ent = curEnt(); toast(tf('planStaffCap', { plan: ent.effectivePlan, max: ent.maxStaff, req: ent.maxStaff <= 1 ? 'Pro' : 'Studio' })); }
  else if (act === 'oaddm') { onb.team.push(''); onb.ids.push(null); onb.teamTouched = true; renderOnb(); $(`#onb-m-${onb.team.length - 1}`)?.focus(); }
  else if (act === 'odelm') { const s0 = onb.keep && STAFF.find(x => x.id === onb.ids[+v]); if (s0 && hasUpcoming(s0.id)) { toast(tf('hasAppts', { name: s0.name })); return; } onb.team.splice(+v, 1); onb.ids.splice(+v, 1); onb.teamTouched = true; renderOnb(); $('#onbT')?.focus(); }
  else if (act === 'ofinish') finishOnb();
  else if (act === 'oskip') { applyPreset('salon'); saveData(); closeOnb(); renderAll(); }
  else if (act === 'oclose') { closeOnb(); applyBrand(); }
  else if (act === 'addStaff') {
    if (staffFull()) return;
    const id = nid('m', 'stf');
    STAFF.push({ id, name: t('newMember'), c: TEAMC[STAFF.length % TEAMC.length], does: CATS.map(c => c.id), hours: null, timeOff: [] });
    saveData(); dSet(); const f = $('#stn-' + id); f?.focus(); f?.select();
  }
  else if (act === 'seePlan') { dtab = 'set'; sideForm = null; renderDash(); $('#planBox')?.scrollIntoView({ block: 'start' }); }
  else if (act === 'insDays') { if (+v !== 7 && !canUse('advancedAnalytics')) { tellLocked('advancedAnalytics'); return; } insDays = +v; dIns(); $(`[data-act=insDays][data-v="${v}"]`)?.focus(); }
  else if (act === 'planPay' || act === 'planPortal') {
    if (!CL?.token || !CL.bid) return;
    const was = b.textContent; b.disabled = true; b.textContent = t('wait');
    api('POST', `/businesses/${CL.bid}/billing/${act === 'planPay' ? 'checkout' : 'portal'}`, act === 'planPay' ? { plan: normalizePlan(v) } : {})
      .then(r => { if (r.status === 200 && /^https:\/\//.test(r.body?.url || '')) { location.href = r.body.url; return; } toast(r.body?.message || t('netErr')); b.disabled = false; b.textContent = was; },
        () => { toast(t('netErr')); b.disabled = false; b.textContent = was; });
  }
  else if (act === 'reqPlan') {
    const targetPlan = normalizePlan(v);
    if (CL?.token && CL.bid) {
      b.disabled = true;
      api('POST', `/businesses/${CL.bid}/billing/request-upgrade`, { targetPlan })
        .then(r => { toast(r.status < 300 ? tf('planReqSent', { plan: targetPlan }) : (r.body?.message || t('netErr'))); return loadBill(true); })
        .catch(() => toast(t('netErr')))
        .finally(() => { b.disabled = false; });
    } else {
      BRAND.plan = targetPlan;
      BRAND.billingStatus = 'active';
      BRAND.planOverrides = {};
      saveData(); renderAll();
      toast(tf('planPreviewOk', { plan: targetPlan }));
    }
  }
  else if (act === 'delStaff') {
    const s0 = STAFF.find(x => x.id === v); if (!s0) return;
    if (team().length < 2) { toast(t('needOne')); return; }
    if (hasUpcoming(v)) { toast(tf('hasAppts', { name: s0.name })); return; }
    if (APPTS.some(a => a.staff === v && a.kind !== 'block')) {
      const does = s0.does, blocks = APPTS.filter(a => a.staff === v && a.kind === 'block' && a.date >= T);
      s0.does = []; APPTS = APPTS.filter(a => !blocks.includes(a)); if (bk.staff === v) bk.staff = 'any'; if (calStaff === v) calStaff = 'all';
      saveData(); dSet(); toast(tf('staffOff', { name: s0.name }), () => { s0.does = does; APPTS.push(...blocks); saveData(); dSet(); }); return;
    }
    const i = STAFF.indexOf(s0), gone = APPTS.filter(a => a.staff === v); STAFF.splice(i, 1); APPTS = APPTS.filter(a => a.staff !== v); if (bk.staff === v) bk.staff = 'any'; if (calStaff === v) calStaff = 'all';
    saveData(); dSet(); toast(`${t('deleted')}: ${s0.name}`, () => { STAFF.splice(i, 0, s0); APPTS.push(...gone); saveData(); dSet(); });
  }
  else if (act === 'backStaff') { const s0 = STAFF.find(x => x.id === v); if (s0 && staffFull()) return; if (s0) { s0.does = CATS.map(c => c.id); saveData(); dSet(); } }
  else if (act === 'mkPkg') { const s0 = svc($('#np-svc').value), n = Math.max(2, Math.round(+$('#np-n').value || 0)); if (!s0) return; PKGS.push({ id: nid('p', 'pkg'), en: `${n} × ${s0.en}`, es: `${n} × ${s0.es || s0.en}`, svc: s0.id, n, price: Math.round(s0.price * n * 0.9) }); saveData(); dRew(); toast(t('pkgMade')); }
  else if (act === 'undo') { undoFn?.(); undoFn = null; $('#toast').hidden = true; }
});

document.addEventListener('input', e => {
  const x = e.target;
  if (x.id === 'f-name' || x.id === 'f-phone') {
    bk[x.id === 'f-name' ? 'name' : 'phone'] = x.value;
    if (x.id === 'f-phone') { const pr = bkPricing(); const bp = $('#bkPerks'), bt = $('#bkTotals'); if (bp) bp.innerHTML = renderBkPerks(pr); if (bt) bt.innerHTML = renderBkTotals(pr); }
  }
  else if (x.id === 'f-email') bk.email = x.value;
  else if (x.id === 'f-gift') { bk.codeIn = x.value; bk.codeErr = null; }
  else if (x.id === 'f-intake') bk.intake = x.value;
  else if (x.id === 'w-name') bk.wn = x.value;
  else if (x.id === 'w-phone') bk.wp = x.value;
  else if (x.id === 'w-email') bk.we = x.value;
  else if (x.dataset.svc) { const s = svc(x.dataset.svc); if (!s) return; const f = x.dataset.f; if (f === 'price') s.price = Math.max(0, toCents(x.value)); else if (f === 'dur') { if (x.value !== '') s.dur = Math.max(5, +x.value || 5); } else if (f === 'buf') s.buf = clamp(x.value, 0, 240); else s[f] = x.value; saveData(); }
  else if (x.dataset.tpl) {
    TPL = setTemplate(TPL, tplKind, x.dataset.tpl, x.value); save(); saveData();
    const pv = $('#tplPv-' + x.dataset.tpl); if (pv) pv.textContent = tplSample(x.dataset.tpl);
  }
  else if (x.id === 'onb-name') onb.name = x.value;
  else if (x.id === 'onb-area') onb.area = x.value;
  else if (x.id === 'onb-addr') onb.address = x.value;
  else if (x.id === 'onb-phone') onb.phone = x.value;
  else if (x.id === 'onb-color') { onb.color = x.value; onb.colorSet = true; applyBrandColor(x.value); }
  else if (x.dataset.oteam) { onb.team[+x.dataset.oteam] = x.value; onb.teamTouched = true; }
  else if (x.dataset.stn) { const st = STAFF.find(y => y.id === x.dataset.stn); if (st && x.value.trim()) { st.name = x.value.trim(); saveData(); } }
  else if (x.dataset.stc) { const st = STAFF.find(y => y.id === x.dataset.stc); if (st) { st.c = x.value; saveData(); } }
  else if (x.dataset.cat) { const c = CATS.find(y => y.id === x.dataset.cat); if (!c) return; c[x.dataset.f] = x.value; const h = $('#ch-' + c.id); if (h) h.textContent = nm(c); saveData(); }
  else if (x.dataset.off) { const b = BUN.find(y => y.id === x.dataset.off); b.off = Math.min(90, Math.max(0, +x.value || 0)); $('#bp-' + b.id).textContent = $$(bunPrice(b)); saveData(); }
  else if (x.dataset.pkg) { const k = PKGS.find(y => y.id === x.dataset.pkg); k[x.dataset.f] = Math.max(x.dataset.f === 'n' ? 2 : 0, +x.value || 0); const sv = svc(k.svc); $('#pks-' + k.id).textContent = $$(sv ? sv.price * k.n - k.price : 0); saveData(); }
  else if (x.id === 'loy-n' || x.id === 'loy-p') { const n = +$('#loy-n').value, p = +$('#loy-p').value; if (n >= 3 && n <= 20) LOY.n = n; if (p >= 5 && p <= 100) LOY.p = p; $('#loyList').innerHTML = loyList(); saveData(); }
  else if (x.dataset.nb || x.id === 'nb-off') nbPreview();
  else if (x.dataset.note) { const c = CLIENTS.find(y => y.id === x.dataset.note); if (c) { c.notes = x.value; saveData(); } }
  else if (x.dataset.cledit) { const c = CLIENTS.find(y => y.id === x.dataset.cledit); if (c && (x.dataset.f !== 'name' || x.value.trim())) { c[x.dataset.f] = x.dataset.f === 'name' ? x.value.trim() : x.value; saveData(); } }
  else if (x.id === 'cliQ') { cliQ = x.value; $('#cliList').innerHTML = cliRows(cliFilter()); }
  else if (x.id === 'cmdInput') { cmdIdx = 0; renderCmd(x.value); }
  else if (x.id === 'br-name') { BRAND.name = x.value.trim() || t('myBiz'); $('#dName').textContent = BRAND.name; $('#slugT').textContent = bookUrl().replace('https://', ''); saveData(); }
  else if (x.id === 'br-area') { BRAND.area = x.value.trim(); saveData(); }
  else if (x.id === 'br-banner') { brandCopy.banner = x.value; save(); const pb = $('#promoBar'), bt = x.value.trim(); if (pb) { pb.hidden = !bt; pb.textContent = bt; } }
  else if (x.id === 'br-tag') { brandCopy.tagline = x.value; save(); const autoLoc = [BRAND.area, ...CATS.filter(c => SVC.some(s => s.cat === c.id)).map(c => nm(c))].filter(Boolean).join(' · '); if ($('#hLoc')) $('#hLoc').textContent = x.value.trim() || autoLoc; }
  else if (x.id === 'br-sub') { brandCopy.heroSub = x.value; save(); if ($('#hLead')) $('#hLead').textContent = x.value.trim() || t('heroP'); }
  else if (x.id === 'br-cta') { brandCopy.cta = x.value; save(); if ($('#hBookBtn')) $('#hBookBtn').textContent = x.value.trim() || t('bookNow'); }
  else if (x.id === 'br-ig') { brandCopy.ig = x.value; save(); renderSite(); }
  else if (x.id === 'br-tt') { brandCopy.tt = x.value; save(); renderSite(); }
  else if (x.id === 'br-fb') { brandCopy.fb = x.value; save(); renderSite(); }
  else if (x.id === 'br-addr') { BRAND.address = x.value.trim(); saveData(); }
  else if (x.id === 'br-phone') { BRAND.phone = x.value.trim(); saveData(); }
  else if (x.id === 'br-color') { BRAND.color = x.value; applyBrand(); saveData(); }
});

document.addEventListener('change', e => {
  const x = e.target;
  if (x.id === 'f-remind') bk.remind = x.value;
  else if (x.id === 'f-rlang') bk.rlang = x.value;
  else if (x.id === 'f-usepkg') { bk.usePkg = x.checked; const pr = bkPricing(); const bt = $('#bkTotals'); if (bt) bt.innerHTML = renderBkTotals(pr); }
  else if (x.id === 'f-buypkg') { bk.buyPkg = x.checked; const pr = bkPricing(); const bt = $('#bkTotals'); if (bt) bt.innerHTML = renderBkTotals(pr); }
  else if (x.id === 'f-useref') { bk.useRefCredit = x.checked; const pr = bkPricing(); const bt = $('#bkTotals'); if (bt) bt.innerHTML = renderBkTotals(pr); }
  else if (x.id === 'f-waiver') { bk.waiver = x.checked; }
  else if (x.id === 'ds-off' || x.id === 'ds-ref') {
    if (x.checked && !canUse('autoDiscounts')) {
      x.checked = false;
      toast(tf('planLocked', { feat: t('autoH'), plan: 'Studio' }));
      return;
    }
    BRAND.disc = { ...disc(), ...(x.id === 'ds-off' ? { offPeakPct: x.checked ? 15 : 0 } : { referral: x.checked }) };
    saveData(); renderSite(); dRew(); $('#' + x.id)?.focus();
  }
  else if (x.id === 'ds-pct') {
    const n = Math.round(+x.value); if (n >= 1 && n <= 50) { BRAND.disc = { ...disc(), offPeakPct: n }; saveData(); renderSite(); }
  }
  else if (x.id === 'set-intake') { intakeOn = x.checked; save(); saveData(); renderSite(); }
  else if (x.id === 'set-autorem') { autoRemindEmail = x.checked; save(); saveData(); }
  else if (x.dataset.comm) { commMap[x.dataset.comm] = Math.min(100, Math.max(0, +x.value || 0)); save(); saveData(); dIns(); }
  else if (x.dataset.feat) {
    const f = x.dataset.feat;
    if (x.dataset.pfx === 'onb' && CL && x.checked && !canUse(f)) { x.checked = false; tellLocked(f, t('f_' + f)); return; }
    if (x.dataset.pfx === 'onb') { onb.feat[f] = x.checked; return; }
    if (x.checked && !canUse(f)) {
      x.checked = false;
      toast(tf('planLocked', { feat: t('f_' + f), plan: planRequiredFor(f) }));
      $('#planBox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    BRAND.feat = { ...curFeat(), [f]: x.checked }; saveData(); renderSite(); renderDash(); $('#set-f-' + f)?.focus();
    toast(tf(x.checked ? 'featOn' : 'featOff', { f: t('f_' + f) }));
  }
  else if (x.id === 'onb-sample') onb.sample = x.checked;
  else if (x.dataset.stcustom) {
    const s = STAFF.find(y => y.id === x.dataset.stcustom); if (!s) return;
    if (x.checked && !canUse('customShifts')) { x.checked = false; tellLocked('customShifts'); return; }
    s.hours = x.checked ? copyHours(HOURS) : null;
    bk.date = null; bk.start = null; saveData(); renderSite(); dSet();
  }
  else if (x.dataset.hopen || x.dataset.hfrom || x.dataset.hto) {
    const pfx = x.dataset.pfx;
    const isOnb = pfx === 'onb', isStaffH = pfx?.startsWith('st_');
    let H = HOURS;
    if (isOnb) H = onb.hours;
    else if (isStaffH && !canUse('customShifts')) { tellLocked('customShifts'); dSet(); return; }
    else if (isStaffH) { const st = STAFF.find(y => y.id === pfx.slice(3)); if (!st?.hours) return; H = st.hours; }
    const d = +(x.dataset.hopen || x.dataset.hfrom || x.dataset.hto);
    if (x.dataset.hopen) H[d] = x.checked ? [...(Object.values(H).find(Boolean) || [540, 1020])] : null;
    else if (H[d]) { const val = +x.value; if (x.dataset.hfrom) { H[d][0] = val; if (H[d][1] <= val) H[d][1] = Math.min(1440, val + 60); } else { H[d][1] = val; if (H[d][0] >= val) H[d][0] = Math.max(300, val - 60); } }
    if (isOnb) renderOnb(); else { bk.date = null; bk.start = null; saveData(); renderSite(); dSet(); }
    $('#' + x.id)?.focus();
  }
  else if (x.dataset.stn) { const st = STAFF.find(y => y.id === x.dataset.stn); if (st && !x.value.trim()) x.value = st.name; }
  else if (x.dataset.cledit) { const c = CLIENTS.find(y => y.id === x.dataset.cledit); if (c && x.dataset.f === 'lang') { c.lang = x.value; saveData(); dCli(); } }
  else if (x.dataset.svc && x.dataset.f === 'cat') { const s = svc(x.dataset.svc); if (s) { s.cat = x.value; saveData(); dSvc(); $(`#s-${s.id}-cat`)?.focus(); } }
  else if (x.dataset.catstaff) { const st = STAFF.find(y => y.id === x.dataset.st), c = x.dataset.catstaff; if (st) { st.does = st.does.filter(z => z !== c); if (x.checked) st.does.push(c); saveData(); dSvc(); $(`#${x.id}`)?.focus(); } }
  else if (x.dataset.cat) { const c = CATS.find(y => y.id === x.dataset.cat); if (c && !x.value.trim()) { c[x.dataset.f] = x.dataset.f === 'es' ? (c.en || I.es.newCat) : (c.es || I.en.newCat); x.value = c[x.dataset.f]; saveData(); } }
  else if (x.dataset.svc && x.dataset.f === 'dur') { const s = svc(x.dataset.svc); if (s) { s.dur = Math.max(5, +x.value || 5); x.value = s.dur; saveData(); } }
  else if (x.id === 'af-cli') { const nb = $('#af-newbox'); if (nb) nb.hidden = x.value !== '__new'; }
  else if (x.id === 'af-staff') {
    const box = $('#af-svcs');
    if (box) box.innerHTML = svcCheckboxesHtml(x.value, [], 'afsvc');
    const ids = [...document.querySelectorAll('[data-afsvc]:checked')].map(el => el.dataset.afsvc);
    const sum = summarizeSvcIds(ids);
    if ($('#af-sum')) $('#af-sum').textContent = sum.dur ? `${sum.dur} ${t('min')} · ${$$(sum.price)}` : '';
    const er = $('#af-err'); if (er) er.hidden = true;
  }
  else if (x.dataset.afsvc) {
    const ids = [...document.querySelectorAll('[data-afsvc]:checked')].map(el => el.dataset.afsvc);
    const sum = summarizeSvcIds(ids);
    if ($('#af-sum')) $('#af-sum').textContent = sum.dur ? `${sum.dur} ${t('min')} · ${$$(sum.price)}` : t('needSvc');
    const er = $('#af-err'); if (er) er.hidden = true;
  }
  else if (x.id === 'af-start') { const er = $('#af-err'); if (er) er.hidden = true; }
  else if (x.id === 'rs-date') {
    const a = APPTS.find(y => y.id === selAppt), sel = $('#rs-start'), er = $('#rs-err');
    if (er) er.hidden = true;
    if (a && sel) { const rh = HOURS[parse(x.value).getDay()] || [540, 1080]; const ts = []; for (let m = rh[0]; m + 15 <= rh[1]; m += 15) ts.push(m); sel.innerHTML = ts.map(m => `<option value="${m}"${m === a.start ? ' selected' : ''}>${fmtT(m)}</option>`).join(''); }
  }
  else if (x.id === 'rs-staff') {
    const prevIds = [...document.querySelectorAll('[data-rssvc]:checked')].map(el => el.dataset.rssvc);
    const st = STAFF.find(s => s.id === x.value);
    const kept = prevIds.filter(id => st && canDo(st, [id]));
    const box = $('#rs-svcs');
    if (box) box.innerHTML = svcCheckboxesHtml(x.value, kept, 'rssvc');
    const ids = [...document.querySelectorAll('[data-rssvc]:checked')].map(el => el.dataset.rssvc);
    const sum = summarizeSvcIds(ids);
    if ($('#rs-sum')) $('#rs-sum').textContent = sum.dur ? `${sum.dur} ${t('min')} · ${$$(sum.price)}` : t('needSvc');
    const er = $('#rs-err'); if (er) er.hidden = true;
  }
  else if (x.dataset.rssvc) {
    const ids = [...document.querySelectorAll('[data-rssvc]:checked')].map(el => el.dataset.rssvc);
    const sum = summarizeSvcIds(ids);
    if ($('#rs-sum')) $('#rs-sum').textContent = sum.dur ? `${sum.dur} ${t('min')} · ${$$(sum.price)}` : t('needSvc');
    const er = $('#rs-err'); if (er) er.hidden = true;
  }
  else if (x.id === 'rs-start') { const er = $('#rs-err'); if (er) er.hidden = true; }
  else if (x.id === 'br-banner' || x.id === 'br-tag' || x.id === 'br-sub' || x.id === 'br-cta' || x.id === 'br-ig' || x.id === 'br-tt' || x.id === 'br-fb') { saveData(); renderSite(); dWeb(); }
  else if (x.id === 'br-name' || x.id === 'br-area' || x.id === 'br-addr' || x.id === 'br-phone' || x.id === 'br-color') { renderSite(); dWeb(); }
  else if (x.id === 'logoUpl') {
    const file = x.files?.[0];
    if (file) {
      resizeLogo(file).then(src => {
        if (!src) return;
        brandCopy.logo = src;
        save(); saveData(); renderSite(); dWeb(); toast(t('logoSaved'));
      });
    }
  }
  else if (x.id === 'upl') {
    const files = [...x.files].slice(0, 8), cap = $('#pf-cap').value.trim(), st = $('#pf-staff').value;
    Promise.all(files.map(resizeImg)).then(async srcs => {
      await addPhotos(srcs.filter(Boolean).map(src => ({ id: nid('', 'pho'), img: src, staff: st, cap: { en: cap || I.en.newPhoto, es: cap || I.es.newPhoto } })));
      dWeb();
    });
  }
});

document.addEventListener('keydown', e => {
  trapFocus(e);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !PUB) { e.preventDefault(); if (mode !== 'dash') { mode = 'dash'; save(); renderAll(); } openCmd(); return; }
  if (!$('#cmdBg').hidden) {
    const items = [...$('#cmdList').querySelectorAll('.cmditem')];
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); cmdIdx = (cmdIdx + 1) % items.length; items.forEach((el, i) => el.classList.toggle('hi', i === cmdIdx)); items[cmdIdx]?.scrollIntoView({ block: 'nearest' }); return; }
    if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); cmdIdx = (cmdIdx - 1 + items.length) % items.length; items.forEach((el, i) => el.classList.toggle('hi', i === cmdIdx)); items[cmdIdx]?.scrollIntoView({ block: 'nearest' }); return; }
    if (e.key === 'Enter' && items.length) { e.preventDefault(); (items[cmdIdx] || items[0])?.click(); return; }
  }
  if (e.key !== 'Escape') return;
  if (!$('#cmdBg').hidden) { closeCmd(); return; }
  if (!$('#drawerBg').hidden) { closeWallet(); return; }
  if (!$('#acct').hidden) { closeAcct(); return; }
  if (onb) { if (!onb.first) { closeOnb(); applyBrand(); } return; }
  if (!$('#moreSheet').hidden) { $('#moreSheet').hidden = true; syncOverlays(); $('[data-bn=more]').focus(); return; }
  if (mode === 'dash' && (selAppt || sideForm) && isPhone()) { selAppt = null; sideForm = null; dCal(); return; }
  closeModal();
});

/* touch-friendly drag to reschedule (220ms hold on touch so vertical scroll works) */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('#calGrid .ap');
  if (!b || e.button) return;
  const a = APPTS.find(x => x.id === idv(b.dataset.v));
  if (!a || a.status !== 'confirmed') return;
  const isTouch = e.pointerType === 'touch';
  const state = { b, a, pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, armed: !isTouch, top: parseFloat(b.style.top), dm: 0, timer: null };
  drag = state;
  if (isTouch) {
    state.timer = setTimeout(() => {
      if (drag !== state) return;
      state.armed = true;
      b.classList.add('drag');
      try { b.setPointerCapture(state.pid); } catch {}
    }, 220);
  } else {
    try { b.setPointerCapture(e.pointerId); } catch {}
  }
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.armed) {
    if (Math.hypot(dx, dy) > 8) { clearTimeout(drag.timer); drag = null; }
    return;
  }
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  drag.moved = true; drag.b.classList.add('drag');
  drag.dm = Math.round(dy / PX / 15) * 15;
  drag.b.style.top = (drag.top + drag.dm * PX) + 'px';
  drag.b.style.transform = `translateX(${dx}px)`;
});
document.addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag; clearTimeout(d.timer); drag = null;
  if (!d.moved) { d.b.classList.remove('drag'); return; }
  suppress = true; setTimeout(() => { suppress = false; }, 0);
  d.b.style.visibility = 'hidden';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  d.b.style.visibility = '';
  const sid = under?.closest('.col')?.dataset.s || d.a.staff;
  tryMove(d.a, sid, d.a.start + d.dm);
});
document.addEventListener('pointercancel', () => {
  if (drag) { clearTimeout(drag.timer); drag.b.classList.remove('drag'); drag = null; dCal(); }
});

/* ---------- boot ---------- */
if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => { bookSeen = es[0].isIntersecting; renderCartBar(); }, { threshold: 0.15 }).observe($('#book'));
}
matchMedia('(max-width:860px)').addEventListener?.('change', () => {
  renderCartBar();
  if (!calViewSet) { calView = isPhone() ? 'list' : 'grid'; if (mode === 'dash' && dtab === 'cal') dCal(); }
  syncOverlays();
});
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', () => { if (themeMode === 'auto') applyThemeMode(); });

async function startSupportLive(bid) {
  let s = null;
  try { s = JSON.parse(sessionStorage.getItem('listobook-admin-session') || 'null'); } catch {}
  if (!s?.token) {
    renderAll();
    toast(t('supNoSession'));
    return;
  }
  SUP = { kind: 'live', bid, slug: null, preview: false, email: s.email || 'founder', apiUrl: s.apiUrl || DEFAULT_API };
  CL = { token: s.token, user: { email: s.email || 'founder' }, bid, slug: null, last: null, busy: false, dirty: false, retry: 0, list: [], support: true };
  mode = 'dash';
  veil(true);
  await pull(true);
  veil(false);
  SUP.slug = CL.slug;
  document.title = `Support · ${BRAND?.name || bid} — ListoBook`;
  renderAll();
}

function startSupportDemo(bid, isPreview) {
  let list = null;
  let s = null;
  try { list = JSON.parse(sessionStorage.getItem('listobook-admin-demo-tenants') || 'null'); } catch {}
  try { s = JSON.parse(sessionStorage.getItem('listobook-admin-session') || 'null'); } catch {}
  const tenant = Array.isArray(list) ? list.find(x => x.id === bid) : null;
  if (!tenant?.state) {
    location.href = './admin.html?demo=1';
    return;
  }
  SUP = { kind: 'demo', bid: tenant.id, slug: tenant.slug, preview: isPreview, email: s?.email || 'founder@listobook.com', apiUrl: DEFAULT_API };
  fromState(tenant.state);
  mode = isPreview ? 'site' : 'dash';
  document.title = `${isPreview ? 'Preview' : 'Support'} · ${BRAND?.name || tenant.slug} — ListoBook`;
  renderAll();
}

function start() {
  if (PUB) {
    try { const u = JSON.parse(localStorage.getItem('cita-ui') || '{}'); if (u.L) L = u.L; if (u.themeMode) themeMode = u.themeMode; } catch {}
    if (QS.get('lang') === 'es') L = 'es';
    startPublic();
    return;
  }
  if (SUPPORT_DEMO || SUPPORT_PREVIEW) {
    try { const u = JSON.parse(localStorage.getItem('listobook-admin-ui') || '{}'); if (u.lang === 'es' || u.lang === 'en') L = u.lang; } catch {}
    if (QS.get('lang') === 'es') L = 'es';
    if (QS.get('lang') === 'en') L = 'en';
    startSupportDemo(SUPPORT_DEMO || SUPPORT_PREVIEW, !!SUPPORT_PREVIEW);
    return;
  }
  if (SUPPORT_BID) {
    try { const u = JSON.parse(localStorage.getItem('listobook-admin-ui') || '{}'); if (u.lang === 'es' || u.lang === 'en') L = u.lang; } catch {}
    if (QS.get('lang') === 'es') L = 'es';
    if (QS.get('lang') === 'en') L = 'en';
    startSupportLive(SUPPORT_BID);
    return;
  }
  if (MANAGE) { startManage(); return; }
  const firstRun = loadLocal();
  if (QS.get('lang') === 'es') L = 'es';
  if (QS.get('lang') === 'en') L = 'en';

  const openReset = () => {
    if (!RESET_TOK) return false;
    try { history.replaceState(null, '', location.pathname); } catch {}
    acctUI.tab = 'reset'; acctUI.resetToken = RESET_TOK; acctUI.err = ''; acctUI.msg = '';
    openAcct();
    return true;
  };

  const auth = readJ('cita-cloud-auth');
  if (auth?.bid) { startCloud(auth); hydratePhotos(); openReset(); return; }

  let marketingLink = false;
  if (DEMO_TYPE && PRESETS[DEMO_TYPE]) {
    applyPreset(DEMO_TYPE);
    mode = DEMO_MODE === 'dash' ? 'dash' : 'site';
    marketingLink = true;
    try { history.replaceState(null, '', location.pathname); } catch {}
  }

  const deepLinked = applyDeepLinks();
  renderAll();
  hydratePhotos();
  if (openReset()) return;
  if (SIGNUP_NOW) {
    try { history.replaceState(null, '', location.pathname); } catch {}
    acctUI.tab = 'up'; acctUI.err = ''; acctUI.msg = '';
    openAcct();
    return;
  }
  if (firstRun && !deepLinked && !marketingLink && !EMBED) openOnb(false);
}

/** What this device has saved while not signed in. True when it has never been used. */
function loadLocal() {
  let firstRun = false;
  try {
    const u = JSON.parse(localStorage.getItem('cita-ui') || '{}');
    if (u.L) L = u.L;
    if (u.mode) mode = u.mode;
    if (u.calView) { calView = u.calView; calViewSet = true; }
    if (u.themePreset && THEMES[u.themePreset]) themePreset = u.themePreset;
    if (['auto', 'light', 'dark'].includes(u.themeMode)) themeMode = u.themeMode;
    if (u.clientUser) clientUser = u.clientUser;
    if (typeof u.cancelH === 'number') cancelH = u.cancelH;
    if (typeof u.intakeOn === 'boolean') intakeOn = u.intakeOn;
    if (typeof u.autoRemindEmail === 'boolean') autoRemindEmail = u.autoRemindEmail;
    if (u.commMap && typeof u.commMap === 'object') commMap = u.commMap;
    if (Array.isArray(u.REVIEWS)) REVIEWS = u.REVIEWS;
    if (Array.isArray(u.FAQS)) FAQS = normFaqs(u.FAQS);
    if (u.brandCopy && typeof u.brandCopy === 'object') brandCopy = normCopy(u.brandCopy);
    if (u.TPL && typeof u.TPL === 'object') TPL = u.TPL;
  } catch {}

  try {
    const sv = JSON.parse(localStorage.getItem('cita-data-v1') || 'null');
    if (!sv) firstRun = true;
    if (sv && sv.APPTS && sv.PKGS) {
      ({ APPTS, SVC, BUN, PKGS, LOY, CLIENTS, GIFTS, PHOTOS, WAIT, BRAND, seq } = sv);
      if (sv.CATS) CATS = sv.CATS;
      if (sv.HOURS) HOURS = copyHours(sv.HOURS);
      if (Array.isArray(sv.PROMOS)) PROMOS = sv.PROMOS;
      STAFF = (sv.STAFF || [{ id: 'ana', name: 'Ana', c: '#ff5a3c', does: ['nails'] }, { id: 'carla', name: 'Carla', c: '#138a92', does: ['hair'] }, { id: 'luz', name: 'Luz', c: '#e3a008', does: ['lash', 'nails'] }]).map(s => ({ ...s, hours: s.hours ? copyHours(s.hours) : null, timeOff: Array.isArray(s.timeOff) ? s.timeOff : [] }));
    }
  } catch {}

  ensureCats();
  PHOTOS = (PHOTOS || []).filter(p => p.img || p.hasDbImg);
  if (BRAND.sample === false) dropSampleContact();
  if (clientUser && !CLIENTS.some(c => c.id === clientUser)) clientUser = null;
  if (clientUser && !bk.name && !bk.phone) bk = freshBk();
  return firstRun;
}

/* the page behind a client's private link (?manage=token) */
function startManage() {
  loadLocal();
  if (['es', 'en'].includes(QS.get('lang'))) L = QS.get('lang');
  const chosen = QS.get('lang') || readJ('cita-ui')?.L;
  document.body.classList.add('pub', 'managing');
  ['#site', '#dash', '#bnav', '#cartBar'].forEach(s => { $(s).hidden = true; });
  $('#manage').hidden = false;
  const mine = APPTS.find(a => a.mt === MANAGE); // a practice booking made on this device
  let first = true;
  MG = createManage({
    root: $('#manage'), backend: mine ? localManage() : serverManage(),
    h: {
      t, tf, esc, $$, fmtD, fmtT, nm, waLink, mapsUrl, bookUrl: s => (mine ? location.pathname : pubUrl(s)),
      onView: v => {
        BRAND = { ...BRAND, name: v.business.name, type: v.business.type, color: /^#[0-9a-f]{3,8}$/i.test(v.business.color) ? v.business.color : BRAND.color };
        if (THEMES[v.business.themePreset]) themePreset = v.business.themePreset;
        if (first && !chosen && ['es', 'en'].includes(v.visit.lang)) L = v.visit.lang;
        first = false; document.title = `${t('mgH')} · ${BRAND.name}`;
        document.documentElement.lang = L; applyBrand();
        $('#l-en').setAttribute('aria-pressed', L === 'en'); $('#l-es').setAttribute('aria-pressed', L === 'es');
      }
    }
  });
  renderAll(); MG.load();
}
const serverManage = () => {
  const p = `/manage/${encodeURIComponent(MANAGE)}`, go = (m, x, body) => api(m, p + x, body, false);
  return {
    view: () => go('GET', ''), confirm: () => go('POST', '/confirm', {}), cancel: () => go('POST', '/cancel', {}),
    days: (from, n, any) => go('GET', `/days?from=${from}&days=${n}&anyone=${any ? 1 : 0}`),
    slots: (date, any) => go('GET', `/availability?date=${date}&anyone=${any ? 1 : 0}`),
    move: x => go('POST', '/reschedule', x), review: x => go('POST', '/review', x)
  };
};
/** The same answers as the server's, from the practice data on this device. */
function localManage() {
  const a0 = APPTS.find(a => a.mt === MANAGE), ok = body => ({ status: 200, body }), no = (error, x) => ({ status: 409, body: { error, ...x } });
  const legs = () => (a0.vid ? APPTS.filter(a => a.vid === a0.vid && a.status === a0.status && a.date === a0.date).sort((a, b) => a.start - b.start) : [a0]);
  const minsLeft = a => (parse(a.date).getTime() - Date.now()) / 60000 + a.start;
  const names = f => ({ en: legs().map(a => f(a).en).join(' + '), es: legs().map(a => f(a).es || f(a).en).join(' + ') });
  const view = () => {
    const l = legs(), c = CLIENTS.find(x => x.id === a0.client), z = l[l.length - 1], live = a0.status === 'confirmed' && minsLeft(l[0]) > 0, change = live && canSelfChange(l[0]);
    return ok({
      business: { slug: 'demo', name: BRAND.name, type: BRAND.type, phone: BRAND.phone, address: BRAND.address, color: BRAND.color, themePreset, status: 'active', cancelH, removeBranding: canUse('removeBranding') },
      visit: {
        status: a0.status, date: a0.date, start: l[0].start, durationMin: z.start + z.dur - l[0].start, services: names(a => a.label || a.itemNames || snapItems(a.items)),
        staff: [...new Set(l.map(a => staffOf(a.staff).name))], priceCents: ct(l.reduce((s, a) => s + a.price, 0)), depositCents: ct(l.reduce((s, a) => s + (a.deposit || 0), 0)),
        clientName: firstName(c), lang: c?.lang || 'en', clientConfirmed: l.every(a => a.okAt), creditsUsed: l.some(a => a.giftUsed || a.pkgUsed || a.refCreditUsed)
      },
      today: T, canConfirm: live, canChange: change, canMove: change, reviewed: REVIEWS.some(r => l.some(a => String(r.apptId) === String(a.id)))
    });
  };
  const open = (date, any) => {
    const l = legs(), now = new Date();
    if (date > ymd(addDays(today, 90))) return [];
    return domainChainSlots({
      groups: l.map(a => ({ ids: a.items, dur: a.dur, price: a.price })), date, staffList: any ? STAFF : STAFF.filter(s => l.some(a => a.staff === s.id)),
      businessHours: HOURS, appts: APPTS.filter(a => !l.includes(a)), svcById: svc, todayStr: T, nowMin: now.getHours() * 60 + now.getMinutes(), buf: BUF
    }).filter(s => !(date === a0.date && s.m === l[0].start));
  };
  const lost = (date, m) => (offPeakPctAt(date, m) ? 0 : ct(legs().reduce((s, a) => s + (a.offPeakAmt || 0), 0)));
  const keep = () => { saveData(); return view(); };
  const blocked = () => (a0.status === 'cancelled' ? no('cancelled') : a0.status !== 'confirmed' || minsLeft(legs()[0]) <= 0 ? no('past') : null);
  return {
    view: async () => view(),
    confirm: async () => { const e = blocked(); if (e) return e; legs().forEach(a => { a.okAt = new Date().toISOString(); }); return keep(); },
    cancel: async () => { const e = blocked() || (canSelfChange(legs()[0]) ? null : no('too_late')); if (e) return e; legs().forEach(a => { cancelApptObj(a); a.chg = 'cancelled'; a.okAt = null; }); return keep(); },
    days: async (from, n, any) => ok({ days: [...Array(n)].map((_, i) => ymd(addDays(parse(from), i))).map(date => ({ date, slots: open(date, any).length })) }),
    slots: async (date, any) => ok({ slots: open(date, any).map(s => ({ start: s.m, staff: [...new Set(s.legs.map(x => staffOf(x.staff).name))], extraCents: lost(date, s.m) })) }),
    move: async x => {
      const e = blocked() || (canSelfChange(legs()[0]) ? null : no('too_late')); if (e) return e;
      const hit = open(x.date, x.anyone).find(s => s.m === x.start); if (!hit) return no('slot_taken');
      const extra = lost(x.date, x.start); if (extra > (x.extraCents || 0)) return no('price_changed', { extraCents: extra });
      legs().forEach((a, i) => {
        if (extra) { a.price = toCents(a.price + (a.offPeakAmt || 0)); a.offPeakAmt = 0; }
        Object.assign(a, moved, { date: x.date, start: hit.legs[i].start, staff: hit.legs[i].staff, chg: 'moved' });
      });
      return keep();
    },
    review: async x => {
      if (a0.status !== 'done') return no('not_done');
      const p = (CLIENTS.find(c => c.id === a0.client)?.name || '').trim().split(/\s+/), prefs = readJ('cita-ui') || {};
      REVIEWS.unshift({ id: 'rv' + Date.now(), apptId: a0.id, name: p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '—', rating: x.rating, text: x.text, svc: apptName(a0) });
      try { localStorage.setItem('cita-ui', JSON.stringify({ ...prefs, REVIEWS })); } catch {}
      return keep();
    }
  };
}

start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
