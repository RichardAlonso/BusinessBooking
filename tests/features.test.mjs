import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bufferOf, freeAt, addonsFor, dropLoneAddons, diffBusiness } from '../js/domain.js';
import { DEFAULT_TEMPLATES, PLACEHOLDERS, templateText, fillTemplate, setTemplate, reminderState } from '../js/messages.js';
import { computeInsights, delta } from '../js/insights.js';
import { computeAnalytics, analyticsCsv, periods, niceTop, waitingRequest, watchlist, leaderboard } from '../js/analytics.js';
import { I } from '../js/i18n.js';

const SVC = [
  { id: 'cut', cat: 'hair', dur: 60, price: 50, buf: 30 }, { id: 'dry', cat: 'hair', dur: 30, price: 30, buf: 0 },
  { id: 'mask', cat: 'hair', dur: 15, price: 20, addon: true }, { id: 'art', cat: 'nails', dur: 15, price: 10, addon: true }
];
const svcById = id => SVC.find(s => s.id === id);
const HOURS = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, [540, 1080]]));
const team = [{ id: 'a', does: ['hair'], hours: null, timeOff: [] }];

describe('Clean-up time and add-ons', () => {
  it('keeps the longest clean-up of a visit free after it, in both directions', () => {
    assert.equal(bufferOf(['cut', 'dry', 'gone'], svcById), 30);
    const appts = [{ id: 1, staff: 'a', date: '2027-01-06', start: 600, dur: 60, status: 'confirmed', buf: 30, items: ['cut'] }];
    const free = (start, dur, own = 0) => freeAt({ sid: 'a', date: '2027-01-06', start, dur, own, staffList: team, businessHours: HOURS, appts, buf: 10 });
    assert.equal(free(675, 30), false);
    assert.equal(free(690, 30), true);
    assert.equal(free(560, 30, 30), false, "the new visit's own clean-up would run into the next one");
    assert.equal(free(560, 30, 0), true);
  });
  it('offers an add-on only next to a service of its category, and drops it when left alone', () => {
    assert.deepEqual(addonsFor({ cartIds: ['cut'], services: SVC, staffList: team, svcById }).map(s => s.id), ['mask']);
    assert.deepEqual(addonsFor({ cartIds: [], services: SVC, staffList: team, svcById }), []);
    const drop = cart => dropLoneAddons({ cart, svcById, itemsOf: c => [c.id] }).map(c => c.id);
    assert.deepEqual(drop([{ k: 's', id: 'cut' }, { k: 's', id: 'mask' }]), ['cut', 'mask']);
    assert.deepEqual(drop([{ k: 's', id: 'mask' }]), []);
  });
  it('sends only the settings that changed', () => {
    const j = JSON.stringify;
    assert.deepEqual(diffBusiness(j({ name: 'A', cancelH: 24, hours: { 1: null } }), j({ name: 'B', cancelH: 24, hours: { 1: null } })), { name: 'B' });
  });
});

describe('Messages and reminders', () => {
  it('fills every blank, in both languages, in every default text', () => {
    const vars = Object.fromEntries(PLACEHOLDERS.map(p => [p, `<${p}>`]));
    for (const kind of Object.keys(DEFAULT_TEMPLATES)) for (const lg of ['en', 'es']) assert.doesNotMatch(fillTemplate(templateText({}, kind, lg), vars), /\{\w+\}/);
    assert.match(templateText({}, 'reminder', 'es'), /\{manageLink\}/);
  });
  it('keeps one language edited and the other original; blank goes back to the original', () => {
    const t = setTemplate({}, 'reminder', 'en', 'See you {date}');
    assert.equal(templateText(t, 'reminder', 'en'), 'See you {date}');
    assert.equal(templateText(t, 'reminder', 'es'), templateText({}, 'reminder', 'es'));
    assert.equal(templateText(setTemplate(t, 'reminder', 'en', ''), 'reminder', 'en'), templateText({}, 'reminder', 'en'));
  });
  it('tells where a reminder stands', () => {
    const s = x => reminderState({ status: 'confirmed', date: '2027-01-06', ...x }, '2027-01-05');
    assert.deepEqual([s({}), s({ remAt: 'x' }), s({ remAt: 'x', okAt: 'y' }), s({ status: 'cancelled', chg: 'cancelled' }), s({ kind: 'block' }), s({ date: '2027-01-01' })], ['none', 'reminded', 'confirmed', 'client_cancelled', null, null]);
  });
});

describe('Owner insights', () => {
  const v = (date, client, x = {}) => ({ staff: 'a', date, start: 600, dur: 60, items: ['cut'], price: 50, status: 'done', src: 'site', client, ...x });
  const appts = [v('2027-01-05', 1), v('2027-01-06', 1, { items: ['cut', 'mask'], price: 75 }), v('2027-01-06', 2, { start: 700, src: 'walkin' }), v('2027-01-04', 3, { status: 'noshow' }), v('2027-01-03', 3, { status: 'cancelled' }), v('2026-12-28', 2)];
  const R = computeInsights({ appts, staff: team, hours: HOURS, svcById, todayStr: '2027-01-06', days: 7 });
  it('counts new, returning, repeat, missed and cancelled', () => {
    assert.deepEqual([R.from, R.to, R.cur.visits, R.cur.revenue, R.prev.visits], ['2026-12-31', '2027-01-06', 3, 175, 1]);
    assert.deepEqual([R.cur.fresh, R.cur.returning, R.cur.repeat, R.cur.noshowPct, R.cur.cancelPct], [1, 1, 1, 25, 20]);
    assert.deepEqual([R.cur.addon.n, R.cur.addon.lift, delta(3, 0), delta(3, 2)], [1, 36, null, 50]);
  });
  it('measures how full people are and finds the busiest hour', () => {
    assert.deepEqual([R.util[0].booked, R.util[0].open, R.util[0].pct], [240, 7 * 540, 6]);
    assert.ok(R.heat.busiest.n >= 1);
    assert.equal(R.series.reduce((s, x) => s + x.v, 0), 175);
  });
});

describe('Founder analytics', () => {
  const a = (date, x = {}) => ({ kind: 'appt', date, status: 'done', source: 'site', priceCents: 5000, tipCents: 1000, depositCents: 1000, ...x });
  const biz = (id, x, appointments) => ({ id, slug: id, status: 'active', plan: 'Pro', billingStatus: 'active', createdAt: '2026-01-01T00:00:00Z', billingEvents: [], ...x, state: { business: { name: id, type: x.type || 'salon', hours: HOURS }, clients: [{}, {}], appointments } });
  const now = new Date('2027-01-06T12:00:00Z');
  const T = [
    biz('big', {}, [a('2027-01-05'), a('2027-01-04', { status: 'noshow' }), a('2027-01-03', { status: 'cancelled' }), a('2026-12-25', { source: 'walkin' }), a('2027-02-01')]),
    biz('=quiet', { plan: 'Studio', type: 'pet', billingEvents: [{ eventType: 'plan_updated', createdAt: '2026-01-01' }, { eventType: 'upgrade_requested', toPlan: 'Studio', createdAt: '2026-02-01' }] }, [a('2026-10-01')]),
    biz('trial', { billingStatus: 'trialing', trialEndsAt: '2027-01-08T00:00:00Z', plan: 'Studio' }, [a('2027-01-06')])
  ];
  const A = computeAnalytics(T, '2027-01-06', '7', now);
  it('counts money like the rest of the console and leaves future visits out', () => {
    assert.deepEqual([A.cur.bookings, A.cur.gmvCents, A.cur.noshowPct, A.prev.bookings, A.activePct], [3, 13000, 33, 1, 67]);
    assert.deepEqual([A.bill.mrrCents, A.plans.map(p => p.sharePct)], [8800, [0, 33, 67]]);
    assert.equal(A.series.reduce((s, p) => s + p.gmvCents, 0), A.cur.gmvCents);
    assert.equal(computeAnalytics(T, '2027-01-06', 'all', now).cur.bookings, 5);
    assert.equal(leaderboard(A.rows, 'gmv')[0].id, 'big');
  });
  it('covers the whole period without gaps', () => {
    for (const [from, n] of [['2026-12-31', 7], ['2026-10-09', 13], ['2025-12-15', 14]]) {
      const p = periods(from, '2027-01-06');
      assert.deepEqual([p.length, p[0].from, p.at(-1).to], [n, from, '2027-01-06']);
    }
    assert.deepEqual([0, 7, 41, 950].map(niceTop), [4, 8, 60, 1000]);
  });
  it('lists who needs help and why', () => {
    const w = Object.fromEntries(watchlist(T, '2027-01-06', now).map(x => [x.id, x.why.map(y => y.k)]));
    assert.ok(w['=quiet'].includes('quiet') && w['=quiet'].includes('wants'));
    assert.ok(w.trial.includes('trialEnds'));
    assert.equal(waitingRequest(T[0]), null);
  });
  it('exports a safe spreadsheet with a total', () => {
    const rows = analyticsCsv(A).split('\r\n');
    assert.equal(rows.length, 5);
    assert.ok(rows.some(r => r.startsWith(`"'=quiet"`)));
    assert.match(rows[4], /"88\.00","130\.00","3"/);
  });
});

it('every text exists in both languages', () => assert.deepEqual(Object.keys(I.en).sort(), Object.keys(I.es).sort()));
