import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeSlug,
  diagnoseBusiness,
  applyQuickFix,
  diffState,
  computeTenantStats,
  computePlatformMetrics,
  filterTenants
} from '../js/admin-domain.js';

const TODAY = '2027-01-01';

function makeHealthyTenant(overrides = {}) {
  const base = {
    id: 'biz_bella',
    slug: 'bellastudio',
    status: 'active',
    ownerEmail: 'owner@bellastudio.com',
    plan: 'Pro',
    lastSyncAt: '2027-01-01T10:00:00Z',
    notes: '',
    state: {
      business: {
        type: 'salon',
        name: 'Bella Studio',
        area: 'South Tampa',
        address: '214 S Howard Ave, Tampa',
        phone: '(813) 555-0190',
        color: '#9b6b4a',
        hours: { 0: null, 1: [540, 1080], 2: [540, 1080], 3: [540, 1080], 4: [540, 1080], 5: [540, 1080], 6: [540, 1020] },
        features: { bundles: true, packages: true, loyalty: true, gifts: true, gallery: true, waitlist: true, deposit: true },
        loyalty: { visits: 10, pct: 50 }
      },
      categories: [{ id: 'cat_nails', en: 'Nails', es: 'Uñas' }, { id: 'cat_hair', en: 'Hair', es: 'Cabello' }],
      staff: [{ id: 'stf_1', name: 'Ana', color: '#9b6b4a', categoryIds: ['cat_nails', 'cat_hair'] }],
      services: [
        { id: 'svc_1', categoryId: 'cat_nails', en: 'Gel Manicure', es: 'Manicura Gel', priceCents: 4500, durationMin: 45 },
        { id: 'svc_2', categoryId: 'cat_hair', en: 'Blowout', es: 'Secado', priceCents: 6500, durationMin: 60 }
      ],
      bundles: [{ id: 'bun_1', en: 'Glow Duo', es: 'Dúo Glow', discountPct: 15, serviceIds: ['svc_1', 'svc_2'] }],
      packages: [{ id: 'pkg_1', serviceId: 'svc_1', en: '5x Gel', es: '5x Gel', sessions: 5, priceCents: 20000 }],
      clients: [{ id: 'cli_1', name: 'Sofia', phone: '(813) 555-0101', lang: 'es' }],
      clientPackages: [],
      giftCards: [],
      photos: [],
      waitlist: [],
      appointments: [
        { id: 'apt_1', kind: 'appt', date: '2026-12-30', start: 600, durationMin: 45, status: 'done', source: 'site', priceCents: 4500, tipCents: 900, depositCents: 900 },
        { id: 'apt_2', kind: 'appt', date: '2027-01-01', start: 660, durationMin: 60, status: 'confirmed', source: 'walkin', priceCents: 6500, tipCents: 0, depositCents: 0 }
      ]
    }
  };
  return { ...base, ...overrides };
}

test('sanitizeSlug normalizes accents, punctuation, and case', () => {
  assert.equal(sanitizeSlug('  Café & Salón Ñoño!!  '), 'cafe-salon-nono');
  assert.equal(sanitizeSlug('Sharp___Line--Barbers'), 'sharp-line-barbers');
  assert.equal(sanitizeSlug(''), '');
});

test('diagnoseBusiness reports healthy 100 score for well-configured tenant with canonical 0..6 hours object', () => {
  const res = diagnoseBusiness(makeHealthyTenant(), TODAY);
  assert.equal(res.status, 'healthy');
  assert.equal(res.score, 100);
  assert.equal(res.issues.length, 0);
});

test('diagnoseBusiness flags critical closed_all_week and no_services', () => {
  const t = makeHealthyTenant();
  t.state.services = [];
  t.state.business.hours = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  const res = diagnoseBusiness(t, TODAY);
  assert.equal(res.status, 'critical');
  assert.ok(res.issues.some(i => i.code === 'no_services'));
  assert.ok(res.issues.some(i => i.code === 'closed_all_week' && i.fixCode === 'restore_default_hours'));
  assert.ok(res.score <= 40);
});

test('diagnoseBusiness detects unassigned category, missing contact, broken bundle/package, high no-show, and stale sync', () => {
  const t = makeHealthyTenant({ lastSyncAt: '2026-12-01T00:00:00Z' });
  t.state.staff[0].categoryIds = ['cat_nails']; // cat_hair is now unassigned
  t.state.business.address = '';
  t.state.business.phone = '';
  t.state.bundles[0].serviceIds = ['svc_1', 'svc_deleted'];
  t.state.packages[0].serviceId = 'svc_deleted';
  t.state.appointments = [
    { id: 'a1', kind: 'appt', date: '2026-12-28', status: 'noshow', priceCents: 5000, depositCents: 0 },
    { id: 'a2', kind: 'appt', date: '2026-12-29', status: 'noshow', priceCents: 5000, depositCents: 0 },
    { id: 'a3', kind: 'appt', date: '2026-12-30', status: 'done', priceCents: 5000, tipCents: 0 },
    { id: 'a4', kind: 'appt', date: '2026-12-31', status: 'done', priceCents: 5000, tipCents: 0 }
  ];

  const res = diagnoseBusiness(t, TODAY);
  assert.equal(res.status, 'warning');
  const codes = new Set(res.issues.map(i => i.code));
  assert.ok(codes.has('unassigned_category'));
  assert.ok(codes.has('no_contact'));
  assert.ok(codes.has('broken_bundle'));
  assert.ok(codes.has('broken_package'));
  assert.ok(codes.has('high_noshow_rate'));
  assert.ok(codes.has('stale_sync'));
});

test('applyQuickFix resolves closed hours, orphaned categories, broken refs, and status transitions immutably', () => {
  const orig = makeHealthyTenant({ status: 'suspended' });
  orig.state.business.hours = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  orig.state.staff[0].categoryIds = ['cat_nails'];
  orig.state.bundles[0].serviceIds = ['svc_1', 'svc_missing'];
  orig.state.packages[0].serviceId = 'svc_missing';

  let step = applyQuickFix(orig, 'reactivate_business');
  assert.equal(step.changed, true);
  assert.equal(step.tenant.status, 'active');
  assert.equal(orig.status, 'suspended'); // immutable

  step = applyQuickFix(step.tenant, 'restore_default_hours');
  assert.equal(step.changed, true);
  assert.equal(Object.values(step.tenant.state.business.hours).filter(Boolean).length, 6);

  step = applyQuickFix(step.tenant, 'assign_orphaned_categories');
  assert.equal(step.changed, true);
  assert.ok(step.tenant.state.staff[0].categoryIds.includes('cat_hair'));

  step = applyQuickFix(step.tenant, 'prune_broken_refs');
  assert.equal(step.changed, true);
  assert.equal(step.tenant.state.bundles.length, 0);
  assert.equal(step.tenant.state.packages.length, 0);

  const after = diagnoseBusiness(step.tenant, TODAY);
  assert.equal(after.status, 'healthy');
  assert.equal(after.score, 100);
});

test('computeTenantStats & computePlatformMetrics aggregate bookings, GMV, and health accurately', () => {
  const t1 = makeHealthyTenant();
  const t2 = makeHealthyTenant({ id: 'biz_2', slug: 'sharpline', status: 'paused' });
  t2.state.business.type = 'barber';
  t2.state.appointments = [
    { id: 'b1', kind: 'appt', date: '2026-12-10', status: 'done', source: 'site', priceCents: 4000, tipCents: 500 },
    { id: 'b2', kind: 'appt', date: '2027-01-01', status: 'cancelled', source: 'site', priceCents: 4000, tipCents: 0 },
    { id: 'b3', kind: 'block', date: '2027-01-01', status: 'confirmed', priceCents: 0 }
  ];

  const s1 = computeTenantStats(t1, TODAY);
  assert.equal(s1.totalAppts, 2);
  assert.equal(s1.appts7d, 2);
  assert.equal(s1.totalRevCents, 4500 + 900 + 6500);
  assert.equal(s1.onlinePct, 50);

  const s2 = computeTenantStats(t2, TODAY);
  assert.equal(s2.totalAppts, 1); // cancelled and block excluded
  assert.equal(s2.appts7d, 0);
  assert.equal(s2.totalRevCents, 4500);

  const m = computePlatformMetrics([t1, t2], TODAY);
  assert.equal(m.totalBusinesses, 2);
  assert.equal(m.activeCount, 1);
  assert.equal(m.pausedCount, 1);
  assert.equal(m.needsAttentionCount, 1);
  assert.equal(m.totalAppts7d, 2);
  assert.equal(m.gmv7dCents, 11900);
  assert.equal(m.gmvAllCents, 16400);
  assert.equal(m.byVertical.salon, 1);
  assert.equal(m.byVertical.barber, 1);
});

test('filterTenants filters by search query, status, vertical, and health', () => {
  const t1 = makeHealthyTenant();
  const t2 = makeHealthyTenant({ id: 'biz_2', slug: 'sharpline', status: 'suspended', ownerEmail: 'carlos@sharpline.co' });
  t2.state.business.name = 'Sharp Line Barbers';
  t2.state.business.type = 'barber';

  const list = [t1, t2];
  assert.equal(filterTenants(list, { query: 'carlos' }, TODAY).length, 1);
  assert.equal(filterTenants(list, { status: 'inactive' }, TODAY)[0].id, 'biz_2');
  assert.equal(filterTenants(list, { vertical: 'barber' }, TODAY)[0].id, 'biz_2');
  assert.equal(filterTenants(list, { health: 'critical' }, TODAY)[0].id, 'biz_2');
  assert.equal(filterTenants(list, { health: 'healthy' }, TODAY)[0].id, 'biz_bella');
});

test('diffState sends only edited rows and names settings it cannot save', () => {
  const prev = { business: { name: 'A', phone: '1', bufferMin: 10, unset: ['faqs'] }, clients: [{ id: 'c1', name: 'Ana' }, { id: 'c2', name: 'Bo' }, { id: 'c3', name: 'Cy' }], services: [] };
  const next = { business: { name: 'B', phone: '1', bufferMin: 10 }, clients: [{ id: 'c1', name: 'Ana' }, { id: 'c2', name: 'Bob' }] };
  const { batch, count, blocked } = diffState(prev, next);
  assert.deepEqual(batch, { business: { name: 'B' }, upsert: { clients: [{ id: 'c2', name: 'Bob' }] }, delete: { clients: ['c3'] } });
  assert.equal(count, 3);
  assert.deepEqual(blocked, []);
  assert.equal(diffState(prev, prev).count, 0);
  assert.deepEqual(diffState(prev, { business: { ...prev.business, bufferMin: 20 } }).blocked, ['bufferMin']);
});
