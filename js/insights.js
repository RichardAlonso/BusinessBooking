// Numbers behind the owner's Insights tab. Pure and DOM-free; everything is worked out from the
// appointments the app already has.
import { ymd, parseDate, addDays, staffHours } from './domain.js';

export const RANGES = [7, 30, 90];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const money = a => a.price + (a.tip || 0);

export const daysBetween = (from, n) => [...Array(n)].map((_, i) => ymd(addDays(parseDate(from), i)));

/** Change against the period before, in percent. Null when there is nothing to compare with. */
export const delta = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

function period({ appts, from, to, firstVisit, svcById }) {
  const all = appts.filter(a => a.kind !== 'block' && a.date >= from && a.date <= to);
  const done = all.filter(a => a.status === 'done');
  const revenue = done.reduce((s, a) => s + money(a), 0);
  const online = done.filter(a => a.src === 'site').length;
  const visits = new Map();
  done.forEach(a => { if (a.client) visits.set(a.client, (visits.get(a.client) || 0) + 1); });
  const clients = visits.size;
  const fresh = [...visits.keys()].filter(c => firstVisit.get(c) >= from).length;
  const repeat = [...visits.values()].filter(n => n > 1).length;
  const noshow = all.filter(a => a.status === 'noshow').length;
  const cancelled = all.filter(a => a.status === 'cancelled').length;

  // What promos, bundles, packages and add-ons bring in, next to an ordinary visit.
  const extra = a => a.items.some(i => svcById(i)?.addon);
  const plain = done.filter(a => !a.promoUsed && !a.label && !a.pkgUsed && !a.pkgBought && !extra(a));
  const avg = list => (list.length ? list.reduce((s, a) => s + a.price, 0) / list.length : 0);
  const base = avg(plain);
  const part = (list, compare = true) => ({
    n: list.length,
    revenue: list.reduce((s, a) => s + a.price, 0),
    avg: avg(list),
    lift: compare && list.length && base ? delta(avg(list), base) : null
  });
  // an extra is measured against the same visit without it, not against other services
  const addonPart = list => {
    const p = part(list, false), added = list.reduce((s, a) => s + a.items.reduce((x, i) => x + (svcById(i)?.addon ? svcById(i).price : 0), 0), 0);
    return { ...p, lift: p.revenue > added ? Math.round(added / (p.revenue - added) * 100) : null };
  };
  return {
    visits: done.length, revenue, avg: done.length ? revenue / done.length : 0,
    online, onlinePct: pct(online, done.length),
    clients, fresh, returning: clients - fresh, freshPct: pct(fresh, clients), returningPct: clients ? 100 - pct(fresh, clients) : 0,
    repeat, repeatPct: pct(repeat, clients),
    noshow, noshowPct: pct(noshow, done.length + noshow), cancelled, cancelPct: pct(cancelled, all.length),
    plainAvg: base,
    promo: part(done.filter(a => a.promoUsed)), bundle: part(done.filter(a => a.label)),
    // a visit paid with a prepaid session costs $0 that day, so its average says nothing
    pkg: part(done.filter(a => a.pkgUsed || a.pkgBought), false),
    addon: addonPart(done.filter(extra)),
    done
  };
}

/** How many visits were under way in each hour of the week, and how many such hours there were. */
function heatmap({ appts, dates, hours }) {
  const open = Object.values(hours || {}).filter(Boolean);
  const live = appts.filter(a => a.kind !== 'block' && (a.status === 'done' || a.status === 'confirmed') && dates.has(a.date));
  const from = Math.floor(Math.min(...open.map(h => h[0]), ...live.map(a => a.start), 24 * 60) / 60);
  const to = Math.ceil(Math.max(...open.map(h => h[1]), ...live.map(a => a.start + a.dur), 0) / 60);
  const cols = [];
  for (let h = from; h < to; h++) cols.push(h);
  const rows = [1, 2, 3, 4, 5, 6, 0].map(dow => ({
    dow,
    cells: cols.map(h => ({ h, n: 0, open: !!hours?.[dow] && hours[dow][0] < (h + 1) * 60 && hours[dow][1] > h * 60 }))
  }));
  const rowOf = new Map(rows.map(r => [r.dow, r]));
  live.forEach(a => {
    const row = rowOf.get(parseDate(a.date).getDay());
    row.cells.forEach(c => { if (a.start < (c.h + 1) * 60 && a.start + a.dur > c.h * 60) c.n++; });
  });
  const flat = rows.flatMap(r => r.cells.map(c => ({ dow: r.dow, ...c })));
  const openCells = flat.filter(c => c.open);
  const by = (list, f) => [...list].sort(f)[0] || null;
  const max = Math.max(0, ...flat.map(c => c.n));
  return {
    cols, rows, max,
    busiest: max ? by(flat, (a, b) => b.n - a.n) : null,
    quietest: max ? by(openCells, (a, b) => a.n - b.n) : null
  };
}

/** Booked minutes ÷ working minutes for each person. Blocked time and days off don't count as working time. */
function utilization({ appts, dates, staff, hours }) {
  return staff.map(s => {
    let openMin = 0;
    dates.forEach(d => { const h = staffHours(s, hours, d); if (h) openMin += h[1] - h[0]; });
    const mine = appts.filter(a => a.staff === s.id && dates.has(a.date));
    const sum = list => list.reduce((x, a) => x + a.dur, 0);
    openMin -= sum(mine.filter(a => a.kind === 'block' && a.status !== 'cancelled'));
    const booked = sum(mine.filter(a => a.kind !== 'block' && a.status !== 'cancelled'));
    return { s, booked, open: Math.max(0, openMin), pct: openMin > 0 ? Math.min(100, pct(booked, openMin)) : 0 };
  });
}

/** `days` ending today, against the same number of days before. */
export function computeInsights({ appts, staff, hours, svcById, todayStr, days }) {
  const from = ymd(addDays(parseDate(todayStr), 1 - days));
  const prevFrom = ymd(addDays(parseDate(from), -days));
  const prevTo = ymd(addDays(parseDate(from), -1));
  const firstVisit = new Map();
  (appts || []).forEach(a => {
    if (a.kind === 'block' || a.status !== 'done' || !a.client) return;
    if (!firstVisit.has(a.client) || a.date < firstVisit.get(a.client)) firstVisit.set(a.client, a.date);
  });
  const cur = period({ appts, from, to: todayStr, firstVisit, svcById });
  const prev = period({ appts, from: prevFrom, to: prevTo, firstVisit, svcById });
  const list = daysBetween(from, days), dates = new Set(list);

  // one bar a day for a week, one a week for longer ranges (the last bar ends today)
  const step = days <= 7 ? 1 : 7;
  const series = [];
  for (let end = list.length; end > 0; end -= step) {
    const part = new Set(list.slice(Math.max(0, end - step), end));
    const rows = cur.done.filter(a => part.has(a.date));
    series.unshift({ from: list[Math.max(0, end - step)], to: list[end - 1], n: rows.length, v: rows.reduce((s, a) => s + money(a), 0) });
  }
  return {
    days, from, to: todayStr, cur, prev, series,
    heat: heatmap({ appts, dates, hours }),
    util: utilization({ appts, dates, staff, hours })
  };
}
