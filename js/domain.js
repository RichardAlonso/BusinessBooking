// Pure, DOM-free domain engine for BusinessBooking ("ListoBook").
// All functions here are deterministic and directly unit-testable in Node (`node --test`).

export const BUF = 10;
export const REFERRAL_AMT = 20;

export const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = s => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v || 0)));
export const ct = x => Math.max(0, Math.round((+x || 0) * 100));
export const cap1 = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

// Whole-dollar amounts stay short ("$40"); anything with cents shows them ("$45.50").
const numFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const centFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const toCents = n => Math.round((+n || 0) * 100) / 100;
export const $$ = n => {
  const v = toCents(n);
  return '$' + (Number.isInteger(v) ? numFmt : centFmt).format(v);
};

// Automatic discounts are opt-in: null means the owner has never chosen any.
export const normDisc = d => (d && typeof d === 'object'
  ? { offPeakPct: Math.min(50, Math.max(0, Math.round(+d.offPeakPct || 0))), referral: d.referral === true }
  : null);

// What a client really pays on a public page. The server's quote decides; the
// page never subtracts a discount that the server did not confirm.
export function serverPricing(est, q, { clientName = null, promoCode = null, wantBuyPkg = false, depositOn = false, depositPct = 0 } = {}) {
  const usd = c => (+c || 0) / 100;
  const total = usd(q.totalCents);
  // A package costs more than the single visit, so a total that did not rise means it was not added.
  // (A server that prices packages says so directly.)
  const bought = !!(wantBuyPkg && est.buyPkgOpt && (q.packageBought !== undefined ? q.packageBought : total > est.subtotal));
  const promoAmt = usd(q.promoCents);
  return {
    ...est,
    matched: q.returning ? { name: clientName || '', pk: [] } : null,
    pkgOpt: q.package ? { idx: 0, k: { left: q.package.sessionsLeft }, p: q.package.name, sv: null } : null,
    pkgAmt: usd(q.packageCents),
    buyPkgDelta: bought ? est.buyPkgOpt.p.price - est.buyPkgOpt.sv.price : 0,
    buyPkgRejected: !!wantBuyPkg && !bought,
    offPeakAmt: usd(q.offPeakCents),
    loyHit: usd(q.loyaltyCents) > 0,
    loyAmt: usd(q.loyaltyCents),
    promoObj: promoCode && promoAmt > 0 ? { code: promoCode } : null,
    promoAmt,
    promoRejected: !!promoCode && !(promoAmt > 0) && total > 0,
    refDiscAmt: usd(q.refDiscCents),
    giftObj: q.gift ? { code: q.gift.code } : null,
    giftAmt: usd(q.gift?.amountCents),
    total,
    deposit: q.depositCents != null ? usd(q.depositCents) : depositOn ? Math.round(total * (depositPct / 100)) : 0
  };
}

export const copyHours = h =>
  Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, h?.[d] ? [...h[d]] : null]));

// Exact WCAG equal-contrast luminance crossover between #1e1916 (L≈0.0114) and #fff (L=1.0).
export function onCoral(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!m) return '#fff';
  const [r, g, b] = [1, 2, 3].map(i => {
    const c = parseInt(m[i], 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.204 ? '#1e1916' : '#fff';
}

export function safeApiUrl(raw, currentOrigin = '') {
  if (!raw || !/^https?:\/\//.test(raw)) return '';
  try {
    const u = new URL(raw);
    if ((currentOrigin && u.origin === currentOrigin) || u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return u.origin + u.pathname.replace(/\/+$/, '');
    }
  } catch {
    // invalid URL
  }
  return '';
}

export function socialUrl(platform, raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(javascript|data|vbscript|file):/i.test(s)) return '';
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      u.protocol = 'https:';
      return u.href;
    } catch {
      return '';
    }
  }
  const cleanHandle = s
    .replace(/^@+/, '')
    .replace(/^(www\.)?(instagram\.com|instagr\.am|tiktok\.com|facebook\.com|fb\.com)\//i, '')
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._/-]/g, '')
    .replace(/^\/+|\/+$/g, '');
  if (!cleanHandle) return '';
  if (platform === 'ig') return `https://instagram.com/${cleanHandle}`;
  if (platform === 'tt') return `https://tiktok.com/@${cleanHandle}`;
  if (platform === 'fb') return `https://facebook.com/${cleanHandle}`;
  return '';
}

export function mapsUrl(address) {
  const addr = String(address || '').trim();
  return addr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}` : '';
}

export function safeLogoSrc(src) {
  const s = String(src || '').trim();
  if (!s || s.length > 260000) return '';
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';
}

export function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export function refSlugOf(client) {
  return String(client?.name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12) || 'friend';
}

export function isStaffOff(staff, date) {
  return Array.isArray(staff?.timeOff) && staff.timeOff.includes(date);
}

export function staffHours(staff, businessHours, date) {
  const dow = parseDate(date).getDay();
  const biz = businessHours?.[dow] || null;
  if (!biz) return null;
  if (!staff) return biz;
  if (isStaffOff(staff, date)) return null;
  if (!staff.hours) return biz;
  const sh = staff.hours[dow];
  if (!sh) return null;
  const open = Math.max(biz[0], sh[0]);
  const close = Math.min(biz[1], sh[1]);
  return close > open ? [open, close] : null;
}

export function canDo(staff, svcIds, svcById) {
  if (!staff || !Array.isArray(staff.does)) return false;
  return (svcIds || []).every(i => {
    const s = svcById(i);
    return !s || staff.does.includes(s.cat);
  });
}

/** Minutes of clean-up a visit needs after it: the longest of its services. */
export const bufferOf = (ids, svcById) => Math.max(0, ...(ids || []).map(i => svcById(i)?.buf || 0));

// Between two visits goes the usual gap, or the earlier visit's own clean-up time if that is longer.
// `own` is the clean-up time of the visit being placed.
export function freeAt({ sid, date, start, dur, own = 0, ignoreId = null, isBlock = false, staffList, businessHours, appts, buf = BUF }) {
  const st = (staffList || []).find(x => x.id === sid);
  const h = staffHours(st, businessHours, date);
  if (!h || start < h[0] || start + dur > h[1]) return false;
  return !(appts || []).some(a => {
    if (a.id === ignoreId || a.staff !== sid || a.date !== date || a.status === 'cancelled') return false;
    const block = isBlock || a.kind === 'block';
    return start < a.start + a.dur + (block ? 0 : Math.max(buf, a.buf || 0)) && a.start < start + dur + (block ? 0 : Math.max(buf, own));
  });
}

export function slotScore({ sid, date, start, dur, own = 0, staffList, businessHours, appts, buf = BUF }) {
  const st = (staffList || []).find(x => x.id === sid);
  const h = staffHours(st, businessHours, date);
  if (!h) return 0;
  const list = (appts || []).filter(a => a.staff === sid && a.date === date && a.status !== 'cancelled');
  if (!list.length) return start === h[0] ? 2 : 0;
  let prevEnd = h[0];
  let prevBuf = buf;
  let nextStart = h[1];
  for (const a of list) {
    if (a.start + a.dur <= start && a.start + a.dur > prevEnd) {
      prevEnd = a.start + a.dur;
      prevBuf = Math.max(buf, a.buf || 0);
    }
    if (a.start >= start + dur && a.start < nextStart) nextStart = a.start;
  }
  const gapBefore = start - prevEnd;
  const gapAfter = nextStart - (start + dur);
  let score = 0;
  if (gapBefore <= prevBuf) score += 3;
  else if (gapBefore < 45) score -= 2;
  if (gapAfter <= Math.max(buf, own)) score += 3;
  else if (gapAfter < 45) score -= 2;
  return score;
}

export function computeSlots({ date, dur, own = 0, staffIds, staffList, businessHours, appts, todayStr, nowMin, buf = BUF }) {
  const biz = businessHours?.[parseDate(date).getDay()];
  if (!biz || !dur) return [];
  const out = [];
  for (let m = biz[0]; m + dur <= biz[1]; m += 30) {
    if (date === todayStr && m < nowMin + 60) continue;
    let pick = null;
    let bestS = -99;
    for (const id of staffIds || []) {
      if (!freeAt({ sid: id, date, start: m, dur, own, staffList, businessHours, appts, buf })) continue;
      const sc = slotScore({ sid: id, date, start: m, dur, own, staffList, businessHours, appts, buf });
      if (sc > bestS) {
        bestS = sc;
        pick = id;
      }
    }
    if (pick) out.push({ m, staff: pick, best: bestS >= 3 });
  }
  return out;
}

export function buildChainGroups({ svcIds, svcById, staffList }) {
  const ids = (svcIds || []).filter(i => svcById(i));
  if (ids.length < 2) return null;
  if ((staffList || []).some(st => canDo(st, ids, svcById))) return null;
  const groups = [];
  for (const id of ids) {
    const sObj = svcById(id);
    const g = groups.find(gr => (staffList || []).some(st => canDo(st, [...gr.ids, id], svcById)));
    if (g) {
      g.ids.push(id);
      g.dur += sObj.dur;
      g.price += sObj.price;
    } else {
      const pros = (staffList || []).filter(st => canDo(st, [id], svcById));
      if (!pros.length) return null;
      groups.push({ ids: [id], dur: sObj.dur, price: sObj.price });
    }
  }
  return groups.length >= 2 ? groups : null;
}

export function chainAt({ groups, date, start, staffList, businessHours, appts, svcById, buf = BUF }) {
  const biz = businessHours?.[parseDate(date).getDay()];
  if (!biz || !groups?.length) return null;
  let cur = start;
  const legs = [];
  for (const gr of groups) {
    if (cur + gr.dur > biz[1]) return null;
    const st = (staffList || []).find(
      s => canDo(s, gr.ids, svcById) && freeAt({ sid: s.id, date, start: cur, dur: gr.dur, own: bufferOf(gr.ids, svcById), staffList, businessHours, appts, buf })
    );
    if (!st) return null;
    legs.push({ staff: st.id, start: cur, dur: gr.dur, ids: gr.ids, price: gr.price });
    cur += gr.dur;
  }
  return legs;
}

export function chainSlots({ groups, date, staffList, businessHours, appts, svcById, todayStr, nowMin, buf = BUF }) {
  const biz = businessHours?.[parseDate(date).getDay()];
  if (!biz || !groups?.length) return [];
  const totDur = groups.reduce((a, g) => a + g.dur, 0);
  const out = [];
  for (let m = biz[0]; m + totDur <= biz[1]; m += 30) {
    if (date === todayStr && m < nowMin + 60) continue;
    const legs = chainAt({ groups, date, start: m, staffList, businessHours, appts, svcById, buf });
    if (legs) out.push({ m, legs });
  }
  return out;
}

export function recurPlan({ baseDate, start, dur, own = 0, staffIds, cadence, staffList, businessHours, appts, todayStr, nowMin, buf = BUF }) {
  const step = { '2w': 14, '3w': 21, '4w': 28 }[cadence];
  if (!step) return [];
  const out = [];
  for (let n = 1; n <= 2; n++) {
    let picked = null;
    for (let shift = 0; shift <= 5 && !picked; shift++) {
      const d = ymd(addDays(parseDate(baseDate), step * n + shift));
      if (!businessHours?.[parseDate(d).getDay()]) continue;
      const pref = (staffIds || []).find(id =>
        freeAt({ sid: id, date: d, start, dur, own, staffList, businessHours, appts, buf })
      );
      if (pref) {
        picked = { date: d, start, staff: pref };
        break;
      }
      const sl = computeSlots({ date: d, dur, own, staffIds, staffList, businessHours, appts, todayStr, nowMin, buf });
      if (sl.length) {
        sl.sort((a, b) => Math.abs(a.m - start) - Math.abs(b.m - start));
        picked = { date: d, start: sl[0].m, staff: sl[0].staff };
      }
    }
    if (picked) out.push(picked);
  }
  return out;
}

export function isOffPeak(date, start) {
  if (!date || start == null) return false;
  const dw = parseDate(date).getDay();
  return dw >= 2 && dw <= 4 && start >= 600 && start < 840;
}

export const bunBase = (b, svcById) => (b?.items || []).reduce((a, i) => a + (svcById(i)?.price || 0), 0);
export const bunPrice = (b, svcById) => Math.round(bunBase(b, svcById) * (1 - (b?.off || 0) / 100));
export const bunDur = (b, svcById) => (b?.items || []).reduce((a, i) => a + (svcById(i)?.dur || 0), 0);

export function bundleUpgradeOpt({ cart, cartIds, bundles, bundlesOn, svcById }) {
  if (!bundlesOn || (cart || []).some(c => c.k === 'b')) return null;
  if (!cartIds?.length) return null;
  for (const b of bundles || []) {
    const overlap = b.items.filter(i => cartIds.includes(i));
    const missing = b.items.filter(i => !cartIds.includes(i));
    const save = bunBase(b, svcById) - bunPrice(b, svcById);
    if (overlap.length >= 1 && (missing.length >= 1 || overlap.length === b.items.length) && save > 0) {
      return { b, missing, save };
    }
  }
  return null;
}

export function smartAddons({ cartIds, services, staffList, svcById }) {
  if (!cartIds?.length) return [];
  const cats = [...new Set(cartIds.map(i => svcById(i)?.cat).filter(Boolean))];
  return (services || [])
    .filter(s => !s.addon && cats.includes(s.cat) && !cartIds.includes(s.id) && (staffList || []).some(st => canDo(st, [...cartIds, s.id], svcById)))
    .sort((a, b) => a.dur - b.dur || a.price - b.price)
    .slice(0, 2);
}

/** The owner's add-ons that go with what is in the cart (same category as a chosen service). */
export function addonsFor({ cartIds, services, staffList, svcById }) {
  const main = (cartIds || []).filter(i => svcById(i) && !svcById(i).addon);
  const cats = new Set(main.map(i => svcById(i).cat));
  return (services || []).filter(s => s.addon && cats.has(s.cat) && (staffList || []).some(st => canDo(st, [s.id], svcById)));
}

/** An add-on can't be booked without a service of its category, so it leaves the cart with it. */
export function dropLoneAddons({ cart, itemsOf, svcById }) {
  const cats = new Set((cart || []).flatMap(itemsOf).map(svcById).filter(s => s && !s.addon).map(s => s.cat));
  return (cart || []).filter(c => {
    const s = c.k === 'b' ? null : svcById(c.id);
    return !s?.addon || cats.has(s.cat);
  });
}

export function findPromo(promos, code, subtotal = 0) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return { promo: null, error: null };
  const p = (promos || []).find(x => x.active !== false && String(x.code || '').toUpperCase() === cleanCode);
  if (!p) return { promo: null, error: 'not_found' };
  if (p.minSpend && subtotal < p.minSpend) return { promo: p, error: 'min_spend' };
  return { promo: p, error: null };
}

export function calcBookingPricing({
  lines = [],
  cartIds = [],
  matchedClient = null,
  pkgs = [],
  packagesOn = false,
  usePkg = false,
  buyPkg = false,
  offPeakPct = 0,
  loyaltyOn = false,
  loyalty = { n: 10, p: 50 },
  clientVisits = 0,
  promos = [],
  promoCode = null,
  refReferrer = null,
  refFirstVisitAmt = REFERRAL_AMT,
  useRefCredit = false,
  giftsOn = false,
  gifts = [],
  giftCode = null,
  depositOn = false,
  depositPct = 20,
  svcById
}) {
  const subtotal = lines.reduce((a, l) => a + l.price, 0);
  const dur = lines.reduce((a, l) => a + l.dur, 0);

  let pkgOpt = null;
  let pkgAmt = 0;
  if (matchedClient && packagesOn) {
    for (let i = 0; i < (matchedClient.pk || []).length; i++) {
      const k = matchedClient.pk[i];
      if (k.left <= 0) continue;
      const p = pkgs.find(x => x.id === k.p);
      if (!p || !cartIds.includes(p.svc)) continue;
      const sv = svcById(p.svc);
      if (!sv) continue;
      pkgOpt = { idx: i, k, p, sv };
      break;
    }
  }

  let buyPkgOpt = null;
  let buyPkgDelta = 0;
  if (!pkgOpt && packagesOn) {
    const p = pkgs.find(x => cartIds.includes(x.svc) && svcById(x.svc) && svcById(x.svc).price * x.n - x.price > 0);
    if (p) {
      const sv = svcById(p.svc);
      buyPkgOpt = { p, sv, save: sv.price * p.n - p.price };
    }
  }

  if (pkgOpt && usePkg) pkgAmt = Math.min(subtotal, pkgOpt.sv.price);
  if (buyPkgOpt && buyPkg) buyPkgDelta = buyPkgOpt.p.price - buyPkgOpt.sv.price;

  const afterPkg = Math.max(0, subtotal - pkgAmt + buyPkgDelta);
  const offPeakAmt = offPeakPct > 0 ? Math.round(Math.max(0, subtotal - pkgAmt) * (offPeakPct / 100)) : 0;

  const loyHit = !!(loyaltyOn && matchedClient && clientVisits % loyalty.n === loyalty.n - 1);
  const loyAmt = loyHit ? Math.round(Math.max(0, subtotal - pkgAmt - offPeakAmt) * (loyalty.p / 100)) : 0;

  const afterLoy = Math.max(0, afterPkg - offPeakAmt - loyAmt);

  // Promo code discount
  const promoCheck = promoCode ? findPromo(promos, promoCode, subtotal) : { promo: null, error: null };
  const promoObj = promoCheck.error ? null : promoCheck.promo;
  let promoAmt = 0;
  if (promoObj && afterLoy > 0) {
    promoAmt = promoObj.type === 'flat'
      ? Math.min(afterLoy, Math.round(+promoObj.val || 0))
      : Math.min(afterLoy, Math.round(afterLoy * (Math.min(100, Math.max(0, +promoObj.val || 0)) / 100)));
  }

  const afterPromo = Math.max(0, afterLoy - promoAmt);

  // Referral welcome discount ($20 off first visit when visiting via ?ref= and not self-referring)
  const isSelfRef = !!(refReferrer && matchedClient && refReferrer.id === matchedClient.id);
  const refDiscAmt = refReferrer && !isSelfRef && clientVisits === 0 && afterPromo > 0
    ? Math.min(afterPromo, refFirstVisitAmt)
    : 0;
  const afterRef = Math.max(0, afterPromo - refDiscAmt);

  // Earned referral credit balance on returning client
  const refCreditAvail = Math.max(0, toCents(matchedClient?.refCredit));
  const refCreditAmt = useRefCredit && refCreditAvail > 0 ? Math.min(afterRef, refCreditAvail) : 0;
  const afterRefCredit = Math.max(0, afterRef - refCreditAmt);

  // Gift card balance
  const giftObj = giftsOn && giftCode
    ? gifts.find(g => g.code.toUpperCase() === giftCode.toUpperCase() && g.bal > 0 && (g.status || 'active') === 'active') || null
    : null;
  const giftAmt = giftObj ? Math.min(afterRefCredit, giftObj.bal) : 0;

  const total = toCents(Math.max(0, afterRefCredit - giftAmt));
  const deposit = depositOn ? Math.round(total * (depositPct / 100)) : 0;

  return {
    lines, subtotal, dur, matched: matchedClient,
    pkgOpt, pkgAmt, buyPkgOpt, buyPkgDelta,
    offPeakAmt, loyHit, loyAmt,
    promoObj, promoAmt, promoErr: promoCheck.error, promoNeedMin: promoCheck.error === 'min_spend' ? promoCheck.promo.minSpend : 0,
    refDiscAmt, refCreditAvail, refCreditAmt,
    giftObj, giftAmt, total, deposit
  };
}

export function layoutColAppts(list) {
  const sorted = [...(list || [])].sort((a, b) => a.start - b.start || b.dur - a.dur);
  const pos = new Map();
  let group = [];
  let gEnd = -1;
  const flush = () => {
    if (!group.length) return;
    const cols = [];
    group.forEach(a => {
      let ci = cols.findIndex(end => end <= a.start);
      if (ci < 0) {
        ci = cols.length;
        cols.push(a.start + a.dur);
      } else {
        cols[ci] = a.start + a.dur;
      }
      pos.set(a.id, { col: ci, n: 0 });
    });
    group.forEach(a => {
      pos.get(a.id).n = cols.length;
    });
    group = [];
    gEnd = -1;
  };
  sorted.forEach(a => {
    if (group.length && a.start >= gEnd) flush();
    group.push(a);
    gEnd = Math.max(gEnd, a.start + a.dur);
  });
  flush();
  return pos;
}

export function computeCloseout({ appts, staffList, commMap = {}, range = '7d', todayStr, activeTeamIds = [] }) {
  const todayDt = parseDate(todayStr);
  const days = range === 'today' ? [todayStr] : [...Array(7)].map((_, i) => ymd(addDays(todayDt, i - 6)));
  const inRange = (appts || []).filter(a => a.kind !== 'block' && days.includes(a.date));
  const doneRows = inRange.filter(a => a.status === 'done');
  const pay = { card: 0, tap: 0, cash: 0, dep: 0, gift: 0 };
  inRange
    .filter(a => a.status === 'done' || a.status === 'confirmed')
    .forEach(a => {
      const dep = a.deposit || 0;
      pay.dep += dep;
      if (a.status === 'done') {
        if (a.giftUsed) pay.gift += a.giftUsed.amt;
        const bal = Math.max(0, a.price - dep) + (a.tip || 0);
        const m = a.payMethod || 'card';
        pay[m] = (pay[m] || 0) + bal;
      }
    });
  const activeSet = new Set(activeTeamIds);
  const stRows = (staffList || [])
    .map(s => {
      const mine = doneRows.filter(a => a.staff === s.id);
      const rev = mine.reduce((x, a) => x + a.price, 0);
      const tips = mine.reduce((x, a) => x + (a.tip || 0), 0);
      const pct = Math.min(100, Math.max(0, commMap[s.id] ?? 50));
      const comm = Math.round(rev * (pct / 100));
      return { s, n: mine.length, rev, pct, comm, tips, payout: comm + tips };
    })
    .filter(r => r.n || activeSet.has(r.s.id));
  return { days, rows: doneRows, pay, stRows };
}

export function clean(v, k = '') {
  if (Array.isArray(v)) return v.map(x => clean(x, k));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([n, x]) => [n, clean(x, n)]));
  if (typeof v !== 'string') return v;
  if (/^(id|status|source|remind|blockReason|clientChange|state|lang|payMethod|themePreset|code|promoType)$|Ids?$/.test(k)) {
    return /^[\w-]{1,64}$/.test(v) ? v : 'invalid';
  }
  if (k === 'manageToken') return /^[A-Za-z0-9_-]{32,100}$/.test(v) ? v : undefined;
  if (/^(color|a|b|bg)$/.test(k)) return /^#[0-9a-f]{3,8}$/i.test(v) ? v : '#9b6b4a';
  if (/(Cents|Min|Pct|Left)$|^(start|sort|sessions|visits|pct|cancelH|rating|val|minSpend|uses|[0-6])$/.test(k)) {
    return +v || 0;
  }
  return v;
}

/** Only the settings that changed, so a device never writes back old copies of the others. */
export function diffBusiness(prev, cur) {
  if (prev === cur) return null;
  const was = prev ? JSON.parse(prev) : {};
  const out = Object.fromEntries(Object.entries(JSON.parse(cur)).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(was[k])));
  return Object.keys(out).length ? out : null;
}

export function diffRows(prev, cur, tables) {
  const b = { upsert: {}, delete: {} };
  let n = 0;
  const biz = diffBusiness(prev.business, cur.business);
  if (biz) {
    b.business = biz;
    n++;
  }
  for (const tbl of tables) {
    const up = [...cur[tbl]].filter(([id, j]) => prev[tbl].get(id) !== j).map(([, j]) => JSON.parse(j));
    const del = [...prev[tbl].keys()].filter(id => !cur[tbl].has(id));
    if (up.length) {
      b.upsert[tbl] = up;
      n += up.length;
    }
    if (del.length) {
      b.delete[tbl] = del;
      n += del.length;
    }
  }
  return n ? b : null;
}

export function diffRowsCount(prev, cur, tables) {
  if (!prev || !cur) return 0;
  let n = diffBusiness(prev.business, cur.business) ? 1 : 0;
  for (const tbl of tables) {
    for (const [id, j] of cur[tbl]) if (prev[tbl].get(id) !== j) n++;
    for (const id of prev[tbl].keys()) if (!cur[tbl].has(id)) n++;
  }
  return n;
}
