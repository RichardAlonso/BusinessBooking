import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  esc, $$, onCoral, safeApiUrl, socialUrl, mapsUrl, safeLogoSrc, csvCell, refSlugOf,
  staffHours, isStaffOff, freeAt, slotScore, computeSlots,
  buildChainGroups, chainAt, chainSlots, recurPlan,
  isOffPeak, bundleUpgradeOpt, smartAddons, findPromo,
  calcBookingPricing, layoutColAppts, computeCloseout,
  clean, diffRows, diffRowsCount, normDisc, serverPricing
} from '../js/domain.js';

const HOURS = {
  0: [600, 960],
  1: null,
  2: [540, 1140],
  3: [540, 1140],
  4: [540, 1140],
  5: [540, 1200],
  6: [540, 1080]
};

const SVC = [
  { id: 'gelmani', cat: 'nails', price: 40, dur: 45 },
  { id: 'pedi', cat: 'nails', price: 45, dur: 50 },
  { id: 'art', cat: 'nails', price: 10, dur: 15 },
  { id: 'cut', cat: 'hair', price: 55, dur: 60 },
  { id: 'lashset', cat: 'lash', price: 120, dur: 90 }
];
const svcById = id => SVC.find(s => s.id === id);

const STAFF = [
  { id: 'ana', name: 'Ana', c: '#ff5a3c', does: ['nails'], hours: null, timeOff: [] },
  { id: 'carla', name: 'Carla', c: '#138a92', does: ['hair'], hours: { ...HOURS, 2: [600, 900] }, timeOff: ['2026-06-10'] },
  { id: 'luz', name: 'Luz', c: '#e3a008', does: ['lash', 'nails'], hours: null, timeOff: [] }
];

describe('Formatting, security & contrast helpers', () => {
  it('formats currency with thousands commas', () => {
    assert.equal($$(0), '$0');
    assert.equal($$(45), '$45');
    assert.equal($$(1250), '$1,250');
    assert.equal($$(123456.7), '$123,456.70');
  });

  it('escapes HTML special characters', () => {
    assert.equal(esc('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
  });

  it('selects WCAG-accessible foreground text in onCoral', () => {
    assert.equal(onCoral('#9b6b4a'), '#fff');    // Warm Editorial (L≈0.1816 -> white 4.53:1)
    assert.equal(onCoral('#ff5a3c'), '#1e1916'); // Coral (L≈0.237 -> dark 4.67:1)
    assert.equal(onCoral('#c9a875'), '#1e1916'); // Midnight Gold
    assert.equal(onCoral('#1f4e8c'), '#fff');    // Deep Blue
    assert.equal(onCoral('invalid'), '#fff');
  });

  it('restricts ?api= to same-origin or localhost', () => {
    assert.equal(safeApiUrl('https://evil.example/api', 'https://cita.app'), '');
    assert.equal(safeApiUrl('javascript:alert(1)', 'https://cita.app'), '');
    assert.equal(safeApiUrl('https://cita.app/v2/', 'https://cita.app'), 'https://cita.app/v2');
    assert.equal(safeApiUrl('http://localhost:4000/', 'https://cita.app'), 'http://localhost:4000');
    assert.equal(safeApiUrl('http://127.0.0.1:8080', 'https://cita.app'), 'http://127.0.0.1:8080');
  });

  it('neutralizes CSV spreadsheet formula injection', () => {
    assert.equal(csvCell('=CMD()'), `"'=CMD()"`);
    assert.equal(csvCell('+1234'), `"'+1234"`);
    assert.equal(csvCell('-50'), `"'-50"`);
    assert.equal(csvCell('@SUM(A1)'), `"'@SUM(A1)"`);
    assert.equal(csvCell('Ana "Pro"'), `"Ana ""Pro"""`);
  });

  it('normalizes client referral slugs cleanly', () => {
    assert.equal(refSlugOf({ name: 'María González' }), 'mariagonzale');
    assert.equal(refSlugOf({ name: 'Jessica Tran' }), 'jessicatran');
    assert.equal(refSlugOf({}), 'friend');
  });

  it('normalizes social handles/URLs and blocks unsafe schemes', () => {
    assert.equal(socialUrl('ig', '@bellastudio'), 'https://instagram.com/bellastudio');
    assert.equal(socialUrl('ig', 'instagram.com/bella.studio'), 'https://instagram.com/bella.studio');
    assert.equal(socialUrl('tt', '@bellastudio'), 'https://tiktok.com/@bellastudio');
    assert.equal(socialUrl('fb', 'bellastudio'), 'https://facebook.com/bellastudio');
    assert.equal(socialUrl('ig', 'http://instagram.com/bella'), 'https://instagram.com/bella');
    assert.equal(socialUrl('ig', 'javascript:alert(1)'), '');
    assert.equal(socialUrl('fb', 'data:text/html,hi'), '');
    assert.equal(socialUrl('ig', '   '), '');
  });

  it('builds Google Maps search URLs and validates logo data URLs', () => {
    assert.equal(mapsUrl('123 Main St, Tampa, FL'), 'https://www.google.com/maps/search/?api=1&query=123%20Main%20St%2C%20Tampa%2C%20FL');
    assert.equal(mapsUrl('  '), '');
    const okPng = 'data:image/png;base64,iVBORw0KGgo=';
    assert.equal(safeLogoSrc(okPng), okPng);
    assert.equal(safeLogoSrc('data:image/svg+xml;base64,PHN2Zz4='), '');
    assert.equal(safeLogoSrc('javascript:alert(1)'), '');
    assert.equal(safeLogoSrc('https://evil.example/logo.png'), '');
  });
});

describe('Per-staff schedules, time-off & availability', () => {
  it('inherits business hours when staff.hours is null', () => {
    assert.deepEqual(staffHours(STAFF[0], HOURS, '2026-06-09'), [540, 1140]); // Tuesday
    assert.equal(staffHours(STAFF[0], HOURS, '2026-06-08'), null);           // Monday closed
  });

  it('applies custom staff shifts clamped to business hours', () => {
    assert.deepEqual(staffHours(STAFF[1], HOURS, '2026-06-09'), [600, 900]); // Carla Tue 10:00-15:00
    assert.equal(freeAt({ sid: 'carla', date: '2026-06-09', start: 540, dur: 60, staffList: STAFF, businessHours: HOURS, appts: [] }), false);
    assert.equal(freeAt({ sid: 'carla', date: '2026-06-09', start: 600, dur: 60, staffList: STAFF, businessHours: HOURS, appts: [] }), true);
    assert.equal(freeAt({ sid: 'carla', date: '2026-06-09', start: 870, dur: 60, staffList: STAFF, businessHours: HOURS, appts: [] }), false);
  });

  it('blocks entire day when staff has time-off date', () => {
    assert.equal(isStaffOff(STAFF[1], '2026-06-10'), true);
    assert.equal(staffHours(STAFF[1], HOURS, '2026-06-10'), null);
    assert.equal(freeAt({ sid: 'carla', date: '2026-06-10', start: 660, dur: 60, staffList: STAFF, businessHours: HOURS, appts: [] }), false);
  });

  it('respects 10-minute buffer between appointments but ignores cancelled appointments', () => {
    const appts = [
      { id: 1, staff: 'ana', date: '2026-06-09', start: 600, dur: 45, status: 'confirmed' },
      { id: 2, staff: 'ana', date: '2026-06-09', start: 720, dur: 45, status: 'cancelled' }
    ];
    assert.equal(freeAt({ sid: 'ana', date: '2026-06-09', start: 645, dur: 45, staffList: STAFF, businessHours: HOURS, appts }), false);
    assert.equal(freeAt({ sid: 'ana', date: '2026-06-09', start: 655, dur: 45, staffList: STAFF, businessHours: HOURS, appts }), true);
    assert.equal(freeAt({ sid: 'ana', date: '2026-06-09', start: 720, dur: 45, staffList: STAFF, businessHours: HOURS, appts }), true);
  });

  it('scores gap-free slots higher than orphan-gap slots', () => {
    const appts = [{ id: 1, staff: 'ana', date: '2026-06-09', start: 600, dur: 50, status: 'confirmed' }];
    const adjacent = slotScore({ sid: 'ana', date: '2026-06-09', start: 660, dur: 45, staffList: STAFF, businessHours: HOURS, appts });
    const orphan = slotScore({ sid: 'ana', date: '2026-06-09', start: 680, dur: 45, staffList: STAFF, businessHours: HOURS, appts });
    assert.ok(adjacent > orphan);
    assert.ok(adjacent >= 3);
  });

  it('computes open slots respecting same-day 60m lead time', () => {
    const sl = computeSlots({
      date: '2026-06-09', dur: 60, staffIds: ['carla'], staffList: STAFF,
      businessHours: HOURS, appts: [], todayStr: '2026-06-09', nowMin: 660
    });
    assert.ok(sl.length > 0);
    assert.ok(sl.every(x => x.m >= 720 && x.m + 60 <= 900));
  });
});

describe('Multi-provider chaining & recurring plans', () => {
  it('builds minimal chain groups when no single provider covers all services', () => {
    const groups = buildChainGroups({ svcIds: ['gelmani', 'cut'], svcById, staffList: STAFF });
    assert.equal(groups.length, 2);
    assert.deepEqual(groups[0].ids, ['gelmani']);
    assert.deepEqual(groups[1].ids, ['cut']);
    assert.equal(buildChainGroups({ svcIds: ['gelmani', 'pedi'], svcById, staffList: STAFF }), null);
  });

  it('chains back-to-back legs across providers respecting custom shifts', () => {
    const groups = buildChainGroups({ svcIds: ['gelmani', 'cut'], svcById, staffList: STAFF });
    const legs = chainAt({ groups, date: '2026-06-09', start: 570, staffList: STAFF, businessHours: HOURS, appts: [], svcById });
    assert.ok(legs);
    assert.equal(legs[0].staff, 'ana');
    assert.equal(legs[1].staff, 'carla');
    assert.equal(legs[1].start, 615);
    const sl = chainSlots({ groups, date: '2026-06-10', staffList: STAFF, businessHours: HOURS, appts: [], svcById, todayStr: '2026-06-09', nowMin: 540 });
    assert.equal(sl.length, 0); // Carla is on time-off on 2026-06-10
  });

  it('schedules 2 follow-up visits for recurring cadences', () => {
    const plan = recurPlan({
      baseDate: '2026-06-09', start: 600, dur: 45, staffIds: ['ana'],
      cadence: '2w', staffList: STAFF, businessHours: HOURS, appts: [],
      todayStr: '2026-06-09', nowMin: 480
    });
    assert.equal(plan.length, 2);
    assert.equal(plan[0].date, '2026-06-23');
    assert.equal(plan[1].date, '2026-07-07');
  });
});

describe('Conversion funnels, promos, referrals & pricing engine', () => {
  const bundles = [{ id: 'b1', en: 'Mani + Pedi', items: ['gelmani', 'pedi'], off: 10 }];
  const promos = [
    { id: 'pr1', code: 'FLASH15', type: 'pct', val: 15, minSpend: 0, active: true, uses: 0 },
    { id: 'pr2', code: 'VIP25', type: 'flat', val: 25, minSpend: 100, active: true, uses: 0 },
    { id: 'pr3', code: 'OLD', type: 'pct', val: 50, minSpend: 0, active: false, uses: 0 }
  ];

  it('detects off-peak windows (Tue-Thu 10:00-13:59)', () => {
    assert.equal(isOffPeak('2026-06-09', 600), true);  // Tue 10:00
    assert.equal(isOffPeak('2026-06-09', 840), false); // Tue 14:00
    assert.equal(isOffPeak('2026-06-12', 660), false); // Fri 11:00
  });

  it('triggers bundle upgrade nudge for partial AND full item overlap', () => {
    const partial = bundleUpgradeOpt({ cart: [{ k: 's', id: 'gelmani' }], cartIds: ['gelmani'], bundles, bundlesOn: true, svcById });
    assert.equal(partial?.b.id, 'b1');
    const full = bundleUpgradeOpt({ cart: [{ k: 's', id: 'gelmani' }, { k: 's', id: 'pedi' }], cartIds: ['gelmani', 'pedi'], bundles, bundlesOn: true, svcById });
    assert.equal(full?.b.id, 'b1');
    assert.equal(full?.save, 8);
  });

  it('suggests relevant add-ons in the same category', () => {
    const addons = smartAddons({ cartIds: ['gelmani'], services: SVC, staffList: STAFF, svcById });
    assert.equal(addons[0].id, 'art');
  });

  it('validates promo codes including active status and minimum spend', () => {
    assert.equal(findPromo(promos, 'flash15', 40).promo.code, 'FLASH15');
    assert.equal(findPromo(promos, 'VIP25', 60).error, 'min_spend');
    assert.equal(findPromo(promos, 'VIP25', 120).error, null);
    assert.equal(findPromo(promos, 'OLD', 120).error, 'not_found');
  });

  it('stacks off-peak, promo code, first-visit referral, referral credit, and gift card accurately', () => {
    const pr = calcBookingPricing({
      lines: [{ price: 100, dur: 60 }], cartIds: ['cut'],
      matchedClient: null, pkgs: [], packagesOn: false,
      offPeakPct: 15, loyaltyOn: true, loyalty: { n: 10, p: 50 }, clientVisits: 0,
      promos, promoCode: 'FLASH15', refReferrer: { id: 'c2', name: 'Jessica Tran' },
      useRefCredit: false, giftsOn: true, gifts: [{ code: 'BELLA-1', bal: 10, status: 'active' }],
      giftCode: 'BELLA-1', depositOn: true, depositPct: 20, svcById
    });
    // 100 - 15 (off-peak 15%) = 85; 15% of 85 = 13 -> 72; referral -$20 -> 52; gift -$10 -> 42; deposit 20% = 8
    assert.equal(pr.offPeakAmt, 15);
    assert.equal(pr.promoAmt, 13);
    assert.equal(pr.refDiscAmt, 20);
    assert.equal(pr.giftAmt, 10);
    assert.equal(pr.total, 42);
    assert.equal(pr.deposit, 8);
  });

  it('prevents self-referral and applies returning client earned referral credit', () => {
    const jessica = { id: 'c2', name: 'Jessica Tran', refCredit: 20, pk: [] };
    const pr = calcBookingPricing({
      lines: [{ price: 60, dur: 60 }], cartIds: ['cut'],
      matchedClient: jessica, pkgs: [], packagesOn: false,
      loyaltyOn: false, clientVisits: 0,
      promos: [], refReferrer: jessica, useRefCredit: true,
      giftsOn: false, gifts: [], depositOn: false, svcById
    });
    assert.equal(pr.refDiscAmt, 0);
    assert.equal(pr.refCreditAmt, 20);
    assert.equal(pr.total, 40);
  });
});

describe('Honest prices', () => {
  const est = { subtotal: 40, buyPkgOpt: { p: { price: 180 }, sv: { price: 40 } } };

  it('shows cents only when there are any', () => {
    assert.equal($$(45.5), '$45.50');
    assert.equal($$(40), '$40');
    assert.equal($$(0.1 + 0.2), '$0.30');
  });

  it('gives no automatic discount unless the owner chose one', () => {
    assert.equal(normDisc(undefined), null);
    assert.deepEqual(normDisc({ offPeakPct: 900, referral: 'yes' }), { offPeakPct: 50, referral: false });
    assert.equal(calcBookingPricing({ lines: [{ price: 40, dur: 45 }], svcById }).total, 40);
  });

  it('never shows a discount the server did not confirm', () => {
    const pr = serverPricing(est, { totalCents: 4000 }, { promoCode: 'FLASH15', wantBuyPkg: true });
    assert.equal(pr.total, 40);
    assert.equal(pr.promoAmt + pr.offPeakAmt + pr.refDiscAmt + pr.buyPkgDelta, 0);
    assert.ok(pr.promoRejected && pr.buyPkgRejected);
  });

  it('shows the discounts and total the server did confirm', () => {
    const pr = serverPricing(est, { totalCents: 2890, promoCents: 510, offPeakCents: 600 }, { promoCode: 'FLASH15' });
    assert.deepEqual([pr.total, pr.promoAmt, pr.offPeakAmt, pr.promoRejected], [28.9, 5.1, 6, false]);
    assert.equal(serverPricing(est, { totalCents: 18000 }, { wantBuyPkg: true }).buyPkgDelta, 140);
  });
});

describe('Calendar layout, closeout accounting & sync diffing', () => {
  it('assigns non-overlapping side-by-side columns for overlapping appointments', () => {
    const pos = layoutColAppts([
      { id: 'a', start: 600, dur: 60 },
      { id: 'b', start: 630, dur: 60 },
      { id: 'c', start: 700, dur: 30 }
    ]);
    assert.equal(pos.get('a').n, 2);
    assert.equal(pos.get('b').n, 2);
    assert.notEqual(pos.get('a').col, pos.get('b').col);
    assert.equal(pos.get('c').n, 1);
  });

  it('counts only completed appointments in closeout revenue & payroll (not uncollected confirmed)', () => {
    const appts = [
      { id: 1, staff: 'ana', date: '2026-06-09', price: 100, deposit: 20, tip: 15, payMethod: 'card', status: 'done' },
      { id: 2, staff: 'ana', date: '2026-06-09', price: 80, deposit: 16, tip: 0, status: 'confirmed' },
      { id: 3, staff: 'ana', date: '2026-06-09', price: 50, deposit: 0, status: 'noshow' }
    ];
    const cl = computeCloseout({ appts, staffList: STAFF, commMap: { ana: 60 }, range: 'today', todayStr: '2026-06-09', activeTeamIds: ['ana'] });
    assert.equal(cl.pay.dep, 36);   // 20 + 16 collected deposits
    assert.equal(cl.pay.card, 95);  // (100 - 20) + 15 tip from completed visit only
    assert.equal(cl.stRows[0].rev, 100);
    assert.equal(cl.stRows[0].comm, 60);
    assert.equal(cl.stRows[0].payout, 75);
  });

  it('sanitizes untrusted cloud payload fields via clean() while preserving FAQs and storefront copy', () => {
    const bad = clean({
      id: 'ok_1',
      code: 'BAD CODE<>',
      color: 'red;background:url(x)',
      priceCents: '4500',
      brandCopy: { banner: '10% off this week', ig: '@bella', logo: 'data:image/png;base64,AAAA' },
      faqs: [{ id: 'faq_1', q: 'Is parking free?', ans: 'Yes, behind the studio.' }]
    });
    assert.equal(bad.id, 'ok_1');
    assert.equal(bad.code, 'invalid');
    assert.equal(bad.color, '#9b6b4a');
    assert.equal(bad.priceCents, 4500);
    assert.equal(bad.brandCopy.banner, '10% off this week');
    assert.equal(bad.faqs[0].q, 'Is parking free?');
    assert.equal(bad.faqs[0].ans, 'Yes, behind the studio.');
  });

  it('computes exact sync diffs and pending change counts', () => {
    const tables = ['services'];
    const prev = { business: '{"name":"A"}', services: new Map([['s1', '{"id":"s1"}'], ['s2', '{"id":"s2"}']]) };
    const cur = { business: '{"name":"B"}', services: new Map([['s1', '{"id":"s1","p":1}'], ['s3', '{"id":"s3"}']]) };
    assert.equal(diffRowsCount(prev, cur, tables), 4); // business + s1 update + s3 insert + s2 delete
    const diff = diffRows(prev, cur, tables);
    assert.equal(diff.business.name, 'B');
    assert.equal(diff.upsert.services.length, 2);
    assert.deepEqual(diff.delete.services, ['s2']);
  });
});
