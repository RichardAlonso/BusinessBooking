// Founder analytics: numbers for the whole platform, worked out from the businesses already loaded
// in the console. Money follows computeTenantStats: cancelled visits don't count, and a no-show
// counts only the deposit. Visits still to come are left out.
import { ymd, addDays, csvCell } from './domain.js';
import { diagnoseBusiness } from './admin-domain.js';
import { PLAN_ORDER, normalizePlan, normalizeBillingStatus, computeBusinessMrrCents, computePlatformBilling, effectiveEntitlements, trialDaysLeft } from './plans.js';

export const RANGES = ['7', '30', '90', 'all'];
const QUIET_DAYS = 14;
const NEW_DAYS = 14;
const parse = s => new Date(`${s}T12:00:00`);
const shift = (s, n) => ymd(addDays(parse(s), n));
const between = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const pct = (n, of) => (of ? Math.round(n / of * 100) : 0);

const visitsOf = t => (Array.isArray(t?.state?.appointments) ? t.state.appointments : []).filter(a => a && a.kind !== 'block' && a.date);
const money = a => (a.status === 'noshow' ? Number(a.depositCents) || 0 : (Number(a.priceCents) || 0) + (Number(a.tipCents) || 0));

function tally(visits, from, to) {
  const r = { gmvCents: 0, bookings: 0, online: 0, done: 0, noshow: 0 };
  for (const a of visits) {
    if (a.status === 'cancelled' || a.date < from || a.date > to) continue;
    r.bookings++; r.gmvCents += money(a);
    if (a.source === 'site') r.online++;
    if (a.status === 'done') r.done++;
    if (a.status === 'noshow') r.noshow++;
  }
  return { ...r, onlinePct: pct(r.online, r.bookings), noshowPct: pct(r.noshow, r.done + r.noshow) };
}

/** Days for a week or a month, weeks for a quarter, months beyond that. Oldest first. */
export function periods(from, to) {
  const n = between(from, to) + 1, out = [];
  if (n > 190) {
    for (let d = from; d <= to;) {
      const [y, m] = d.split('-').map(Number), last = ymd(new Date(y, m, 0, 12));
      out.push({ from: d, to: last < to ? last : to }); d = shift(last, 1);
    }
    return out;
  }
  const step = n > 31 ? 7 : 1;
  for (let end = to; end >= from; end = shift(end, -step)) {
    const start = shift(end, 1 - step);
    out.unshift({ from: start < from ? from : start, to: end });
  }
  return out;
}

/** The plan a business asked for and hasn't been given yet. Events come newest first. */
export function waitingRequest(t) {
  const last = [...(Array.isArray(t?.billingEvents) ? t.billingEvents : [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  return last?.eventType === 'upgrade_requested' ? normalizePlan(last.toPlan || last.plan) : null;
}

/** Businesses that need a hand, most urgent first. Each has reasons: {k, n?, d?, level}. */
export function watchlist(tenants, todayStr, now = new Date()) {
  const rank = { crit: 0, warn: 1, info: 2 }, out = [];
  for (const t of tenants) {
    const why = [], visits = visitsOf(t), live = (t.status || 'active') === 'active';
    const plan = normalizePlan(t.plan), bs = normalizeBillingStatus(t.billingStatus), left = trialDaysLeft({ billingStatus: bs, trialEndsAt: t.trialEndsAt }, now);
    if (bs === 'past_due' && plan !== 'Starter') why.push({ k: 'pastDue', level: 'crit' });
    if (bs === 'trialing' && left !== null && left <= 0) why.push({ k: 'trialOver', level: 'warn' });
    else if (bs === 'trialing' && left !== null && left <= 3) why.push({ k: 'trialEnds', n: left, level: 'warn' });
    const want = waitingRequest(t);
    if (want) why.push({ k: 'wants', d: want, level: 'info' });
    if (live) {
      const fresh = t.createdAt && between(String(t.createdAt).slice(0, 10), todayStr) < NEW_DAYS;
      // upcoming visits count too: a business with a full week ahead isn't leaving
      const busy = visits.some(a => a.status !== 'cancelled' && a.date > shift(todayStr, -QUIET_DAYS));
      if (!fresh && !busy) why.push({ k: 'quiet', n: QUIET_DAYS, level: 'warn' });
      const r = tally(visits, shift(todayStr, -89), todayStr);
      if (r.done + r.noshow >= 4 && r.noshowPct >= 20) why.push({ k: 'noshow', n: r.noshowPct, level: 'warn' });
    }
    const crit = diagnoseBusiness(t, todayStr).issues.filter(i => i.severity === 'critical');
    if (crit.length) why.push({ k: 'health', d: crit[0].title, n: crit.length, level: 'crit' });
    if (why.length) { why.sort((a, b) => rank[a.level] - rank[b.level]); out.push({ id: t.id, name: t.state?.business?.name || t.slug, why }); }
  }
  return out.sort((a, b) => rank[a.why[0].level] - rank[b.why[0].level] || b.why.length - a.why.length || a.name.localeCompare(b.name));
}

export function computeAnalytics(tenants, todayStr, range = '30', now = new Date()) {
  const list = Array.isArray(tenants) ? tenants : [], all = list.map(t => [t, visitsOf(t)]);
  const first = all.flatMap(([, v]) => v).reduce((m, a) => (a.date < m ? a.date : m), shift(todayStr, -6));
  const from = range === 'all' ? first : shift(todayStr, 1 - Number(range)), to = todayStr, days = between(from, to) + 1;
  const every = all.flatMap(([, v]) => v), cur = tally(every, from, to);
  const prev = range === 'all' ? null : tally(every, shift(from, -days), shift(from, -1));

  const rows = all.map(([t, v]) => {
    const b = t.state?.business || {}, plan = normalizePlan(t.plan), bs = normalizeBillingStatus(t.billingStatus), d = diagnoseBusiness(t, todayStr);
    return {
      id: t.id, name: b.name || t.slug, slug: t.slug, type: b.type || 'other', area: b.area || '', owner: t.ownerEmail || '', status: t.status || 'active',
      plan, billingStatus: bs, trialEndsAt: t.trialEndsAt || null, mrrCents: computeBusinessMrrCents({ plan, billingStatus: bs }), createdAt: t.createdAt || '', lastSyncAt: t.lastSyncAt || '',
      clients: Array.isArray(t.state?.clients) ? t.state.clients.length : 0, health: d.status, score: d.score, ...tally(v, from, to)
    };
  });
  const live = rows.filter(r => r.status === 'active'), used = live.filter(r => r.bookings).length, bill = computePlatformBilling(list);

  const plans = PLAN_ORDER.map(p => {
    const mine = rows.filter(r => effectiveEntitlements(r, now).effectivePlan === p), mrr = mine.reduce((s, r) => s + r.mrrCents, 0);
    return { plan: p, n: mine.length, mrrCents: mrr, sharePct: pct(mrr, bill.mrrCents) };
  });
  const by = {};
  rows.forEach(r => { const g = by[r.type] ||= { type: r.type, n: 0, gmvCents: 0, bookings: 0 }; g.n++; g.gmvCents += r.gmvCents; g.bookings += r.bookings; });
  const spans = periods(from, to), series = spans.map(p => ({ ...p, gmvCents: 0, bookings: 0 }));
  for (const a of every) {
    if (a.status === 'cancelled' || a.date < from || a.date > to) continue;
    const p = series.find(x => a.date >= x.from && a.date <= x.to);
    p.gmvCents += money(a); p.bookings++;
  }
  return {
    range, from, to, days, cur, prev, rows, series, plans, bill,
    trialsLapsed: list.filter(t => normalizePlan(t.plan) !== 'Starter' && normalizeBillingStatus(t.billingStatus) === 'trialing' && effectiveEntitlements(t).effectivePlan === 'Starter').length,
    liveCount: live.length, usedCount: used, activePct: pct(used, live.length),
    verticals: Object.values(by).sort((a, b) => b.gmvCents - a.gmvCents || b.n - a.n),
    watch: watchlist(list, todayStr, now)
  };
}

export const SORTS = { gmv: 'gmvCents', bookings: 'bookings', online: 'onlinePct', clients: 'clients' };
export const leaderboard = (rows, sort) => [...rows].sort((a, b) => b[SORTS[sort] || 'gmvCents'] - a[SORTS[sort] || 'gmvCents'] || b.gmvCents - a.gmvCents || a.name.localeCompare(b.name));

/** A spreadsheet of every business with its plan and its numbers for the period. */
export function analyticsCsv(A) {
  const usd = c => (c / 100).toFixed(2);
  const head = ['Business', 'Booking page', 'Type', 'Area', 'Owner email', 'Status', 'Plan', 'Billing', 'Trial ends', 'MRR (USD)', `GMV ${A.from} to ${A.to} (USD)`, 'Bookings', 'Online %', 'No-show %', 'Clients', 'Health', 'Signed up', 'Last sync'];
  const rows = leaderboard(A.rows, 'gmv').map(r => [r.name, `listobook.com/${r.slug}`, r.type, r.area, r.owner, r.status, r.plan, r.plan === 'Starter' ? 'free' : r.billingStatus, String(r.trialEndsAt || '').slice(0, 10), usd(r.mrrCents), usd(r.gmvCents), r.bookings, r.onlinePct, r.noshowPct, r.clients, `${r.health} (${r.score})`, String(r.createdAt).slice(0, 10), String(r.lastSyncAt).slice(0, 10)]);
  const total = ['TOTAL', '', '', '', '', '', '', '', '', usd(A.bill.mrrCents), usd(A.cur.gmvCents), A.cur.bookings, A.cur.onlinePct, A.cur.noshowPct, A.rows.reduce((s, r) => s + r.clients, 0), '', '', ''];
  return '\ufeff' + [head, ...rows, total].map(r => r.map(csvCell).join(',')).join('\r\n');
}

/* ---------- drawing (HTML and CSS only) ---------- */
/** A round number at or above the highest value, for the top gridline. */
export function niceTop(max) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map(k => k * p).find(k => k >= max);
}

export function analyticsHtml(A, h, ui) {
  const { tr, trf, esc, $$, lang } = h, loc = lang === 'es' ? 'es-US' : 'en-US';
  const usd = c => $$(Math.round(c / 100)), day = (s, o = { month: 'short', day: 'numeric' }) => parse(s).toLocaleDateString(loc, o);
  const span = p => (p.from === p.to ? day(p.from) : `${day(p.from)} – ${day(p.to)}`);
  const pill = (now, was, pts) => {
    if (!A.prev || (!was && !pts) || (pts && !A.prev.bookings)) return '';
    const d = pts ? now - was : Math.round((now - was) / was * 100), cls = !d ? '' : (d > 0) === (pts !== 'down') ? ' up' : ' dn';
    return `<span class="dlt${cls}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : ''}${d}${pts ? ' pts' : '%'} ${esc(tr('anVs'))}</span>`;
  };
  const kpi = (l, v, sub, p = '') => `<div class="kpi"><div class="kpi-l">${esc(l)}</div><div class="kpi-v num">${esc(String(v))}</div><div class="kpi-s">${esc(sub)}</div>${p}</div>`;
  const chart = (key, title, fmt) => {
    const top = niceTop(Math.max(...A.series.map(p => (key === 'gmvCents' ? p[key] / 100 : p[key])))) * (key === 'gmvCents' ? 100 : 1), n = A.series.length, mid = Math.floor((n - 1) / 2);
    return `<div class="acard"><h3>${esc(title)}</h3><div class="cols" role="group" aria-label="${esc(title)}"><div class="grid" aria-hidden="true">${[1, .5, 0].map(f => `<i style="bottom:${f * 100}%"><em class="num">${esc(fmt(top * f))}</em></i>`).join('')}</div><div class="plot">${A.series.map(p => `<button type="button" class="col" data-tip="${esc(span(p))}" data-val="${esc(fmt(p[key]))}" aria-label="${esc(`${span(p)}: ${fmt(p[key])}`)}"><i style="height:${p[key] / top * 100}%"></i></button>`).join('')}</div></div>
      <div class="xax" aria-hidden="true"><span>${esc(day(A.series[0].from))}</span>${n > 4 ? `<span>${esc(day(A.series[mid].from))}</span>` : ''}<span>${esc(day(A.to))}</span></div></div>`;
  };
  const bars = (rows) => { const mx = Math.max(1, ...rows.map(r => r.v)); return `<div class="hb">${rows.map(r => `<div class="hbr"><span>${esc(r.l)}</span><div><i style="width:${r.v / mx * 100}%"></i></div><b class="num">${esc(r.t)}</b><small>${esc(r.s)}</small></div>`).join('')}</div>`; };
  const typeName = k => (COPY_TYPES[lang] || COPY_TYPES.en)[k] || k;
  const top = leaderboard(A.rows, ui.sort), shown = ui.all ? top : top.slice(0, 10);
  const why = w => trf('wl_' + w.k, { n: w.n, d: w.d });

  return `<div class="an-bar"><div class="pills" role="group" aria-label="${esc(tr('anRange'))}">${RANGES.map(r => `<button class="pill" data-aact="anRange" data-v="${r}" aria-pressed="${A.range === r}">${esc(r === 'all' ? tr('anAll') : trf('anDays', { n: r }))}</button>`).join('')}</div>
      <span class="asmall gmute">${esc(`${day(A.from, { month: 'short', day: 'numeric', year: 'numeric' })} – ${day(A.to, { month: 'short', day: 'numeric', year: 'numeric' })}`)}</span><button class="abtn-ghost-dark" data-aact="anCsv">↓ ${esc(tr('anCsv'))}</button></div>
    <div class="kpis an-kpis">${kpi(tr('anMrr'), usd(A.bill.mrrCents), trf('anArr', { v: usd(A.bill.arrCents) }))}${kpi(tr('anMix'), A.bill.payingCount, trf('anMixS', { t: A.bill.trialingCount, c: A.bill.compedCount, f: A.bill.freeCount }))}${kpi(tr('anActive'), A.activePct + '%', trf('anActiveS', { a: A.usedCount, b: A.liveCount }))}
      ${kpi(tr('anGmv'), usd(A.cur.gmvCents), tr('anGmvS'), pill(A.cur.gmvCents, A.prev?.gmvCents))}${kpi(tr('anBook'), A.cur.bookings, tr('anBookS'), pill(A.cur.bookings, A.prev?.bookings))}${kpi(tr('anOnline'), A.cur.onlinePct + '%', trf('anOnlineS', { n: A.cur.online }), pill(A.cur.onlinePct, A.prev?.onlinePct, 'up'))}${kpi(tr('anNoshow'), A.cur.noshowPct + '%', trf('anNoshowS', { n: A.cur.noshow }), pill(A.cur.noshowPct, A.prev?.noshowPct, 'down'))}</div>
    <div class="an-2">${chart('gmvCents', tr('anGmvT'), usd)}${chart('bookings', tr('anBookT'), v => String(Math.round(v)))}</div>
    <details class="an-tbl"><summary>${esc(tr('anTable'))}</summary><div class="scrollx"><table class="atab"><thead><tr><th>${esc(tr('anPeriod'))}</th><th class="r">${esc(tr('anGmv'))}</th><th class="r">${esc(tr('anBook'))}</th></tr></thead><tbody>${A.series.map(p => `<tr><td>${esc(span(p))}</td><td class="r num">${esc(usd(p.gmvCents))}</td><td class="r num">${p.bookings}</td></tr>`).join('')}</tbody></table></div></details>
    <div class="an-2"><div class="acard"><h3>${esc(tr('anPlans'))}</h3>${bars(A.plans.map(p => ({ l: p.plan, v: p.n, t: String(p.n), s: trf('anPlanS', { v: usd(p.mrrCents), p: p.sharePct }) })))}</div>
      <div class="acard"><h3>${esc(tr('anVert'))}</h3>${bars(A.verticals.map(x => ({ l: typeName(x.type), v: x.gmvCents, t: usd(x.gmvCents), s: trf('anVertS', { n: x.n, b: x.bookings }) })))}</div></div>
    <div class="acard"><div class="an-hd"><h3>${esc(tr('anTop'))}</h3><div class="pills" role="group" aria-label="${esc(tr('anSort'))}">${Object.keys(SORTS).map(k => `<button class="pill" data-aact="anSort" data-v="${k}" aria-pressed="${ui.sort === k}">${esc(tr('anS_' + k))}</button>`).join('')}</div></div>
      <div class="scrollx"><table class="atab"><thead><tr><th>#</th><th>${esc(tr('bizName'))}</th><th>${esc(tr('planLbl'))}</th><th class="r">${esc(tr('anGmv'))}</th><th class="r">${esc(tr('anBook'))}</th><th class="r">${esc(tr('anS_online'))}</th><th class="r">${esc(tr('anNoshow'))}</th><th class="r">${esc(tr('statClients'))}</th></tr></thead><tbody>${shown.map((r, i) => `<tr><td class="num">${i + 1}</td><td><button type="button" class="lnk" data-aact="anOpen" data-v="${esc(r.id)}">${esc(r.name)}</button><small>${esc(typeName(r.type))}</small></td><td>${esc(r.plan)}</td><td class="r num">${esc(usd(r.gmvCents))}</td><td class="r num">${r.bookings}</td><td class="r num">${r.onlinePct}%</td><td class="r num">${r.noshowPct}%</td><td class="r num">${r.clients}</td></tr>`).join('')}</tbody></table></div>
      ${top.length > 10 ? `<button class="abtn-xs" data-aact="anMore" style="margin-top:10px">${esc(ui.all ? tr('anLess') : trf('anMore', { n: top.length }))}</button>` : ''}</div>
    <div class="acard"><h3>${esc(tr('anWatch'))}</h3><p class="asmall gmute">${esc(tr('anWatchP'))}</p>${A.watch.length ? `<div class="wl">${A.watch.map(w => `<div class="wlr"><button type="button" class="lnk" data-aact="anOpen" data-v="${esc(w.id)}">${esc(w.name)}</button><div>${w.why.map(x => `<span class="wy ${x.level}">${x.level === 'crit' ? '⚠ ' : ''}${esc(why(x))}</span>`).join('')}</div></div>`).join('')}</div>` : `<div class="ok-box">${esc(tr('anWatchOk'))}</div>`}</div>
    <div class="an-tip" id="anTip" hidden><b></b><span></span></div>`;
}
const COPY_TYPES = {
  en: { salon: 'Salon', barber: 'Barber', spa: 'Spa', fitness: 'Fitness', clinic: 'Clinic', pet: 'Pet care', immigration: 'Immigration', other: 'Other' },
  es: { salon: 'Salón', barber: 'Barbería', spa: 'Spa', fitness: 'Fitness', clinic: 'Clínica', pet: 'Mascotas', immigration: 'Inmigración', other: 'Otro' }
};
