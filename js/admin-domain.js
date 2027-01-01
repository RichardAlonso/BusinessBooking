// Pure, DOM-free domain engine for the ListoBook Founder Admin Console.
// Handles tenant health diagnostics, quick-fix remediations, platform KPIs, and filtering.

import { parseDate, addDays, ymd } from './domain.js';

export const VALID_STATUSES = ['active', 'paused', 'suspended'];

export function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function computeTenantStats(tenant, todayStr) {
  const state = tenant?.state || {};
  const appts = (Array.isArray(state.appointments) ? state.appointments : []).filter(a => a && a.kind !== 'block');
  const todayDt = parseDate(todayStr);
  const weekAgoStr = ymd(addDays(todayDt, -6));

  let totalAppts = 0;
  let appts7d = 0;
  let totalRevCents = 0;
  let rev7dCents = 0;
  let doneCount = 0;
  let noshowCount = 0;
  let onlineCount = 0;

  for (const a of appts) {
    if (a.status === 'cancelled') continue;
    totalAppts++;
    if (a.source === 'site') onlineCount++;
    if (a.status === 'done') doneCount++;
    if (a.status === 'noshow') noshowCount++;
    const rev = a.status === 'noshow' ? (Number(a.depositCents) || 0) : (Number(a.priceCents) || 0) + (Number(a.tipCents) || 0);
    totalRevCents += rev;
    if (a.date >= weekAgoStr && a.date <= todayStr) {
      appts7d++;
      rev7dCents += rev;
    }
  }

  const finished = doneCount + noshowCount;
  const noshowRate = finished > 0 ? Math.round((noshowCount / finished) * 100) : 0;
  const onlinePct = totalAppts > 0 ? Math.round((onlineCount / totalAppts) * 100) : 0;

  return {
    totalAppts,
    appts7d,
    totalRevCents,
    rev7dCents,
    clientsCount: Array.isArray(state.clients) ? state.clients.length : 0,
    servicesCount: Array.isArray(state.services) ? state.services.length : 0,
    staffCount: Array.isArray(state.staff) ? state.staff.length : 0,
    noshowRate,
    onlinePct
  };
}

function hoursValues(hours) {
  if (!hours || typeof hours !== 'object') return [];
  if (Array.isArray(hours)) return hours;
  return [0, 1, 2, 3, 4, 5, 6].map(d => hours[d] ?? hours[String(d)] ?? null);
}

export function diagnoseBusiness(tenant, todayStr) {
  const issues = [];
  const state = tenant?.state || {};
  const biz = state.business || {};
  const status = VALID_STATUSES.includes(tenant?.status) ? tenant.status : 'active';
  const categories = Array.isArray(state.categories) ? state.categories : [];
  const staff = Array.isArray(state.staff) ? state.staff : [];
  const services = Array.isArray(state.services) ? state.services : [];
  const bundles = Array.isArray(state.bundles) ? state.bundles : [];
  const packages = Array.isArray(state.packages) ? state.packages : [];
  const hours = hoursValues(biz.hours);
  const appts = (Array.isArray(state.appointments) ? state.appointments : []).filter(a => a && a.kind !== 'block');

  if (status === 'suspended') {
    issues.push({
      code: 'suspended',
      severity: 'critical',
      title: 'Account suspended',
      detail: 'Public booking page and dashboard sync are disabled while suspended.',
      fixCode: 'reactivate_business'
    });
  } else if (status === 'paused') {
    issues.push({
      code: 'paused',
      severity: 'warning',
      title: 'Booking page paused',
      detail: 'New client bookings are paused. Reactivate when the merchant is ready.',
      fixCode: 'reactivate_business'
    });
  }

  if (services.length === 0) {
    issues.push({
      code: 'no_services',
      severity: 'critical',
      title: 'No services configured',
      detail: 'Clients cannot book because this business has 0 services on its menu.',
      fixCode: null
    });
  }

  const openDays = hours.filter(h => Array.isArray(h) && h.length === 2 && Number(h[1]) > Number(h[0]));
  if (openDays.length === 0) {
    issues.push({
      code: 'closed_all_week',
      severity: 'critical',
      title: 'Closed all 7 days',
      detail: 'All opening hours are empty or closed, so availability returns zero slots.',
      fixCode: 'restore_default_hours'
    });
  }

  const usedCatIds = new Set(services.map(s => s.categoryId).filter(Boolean));
  const orphanedCats = [...usedCatIds].filter(cid => !staff.some(st => Array.isArray(st.categoryIds) && st.categoryIds.includes(cid)));
  if (orphanedCats.length > 0) {
    const names = orphanedCats
      .map(cid => categories.find(c => c.id === cid)?.en || cid)
      .join(', ');
    issues.push({
      code: 'unassigned_category',
      severity: 'warning',
      title: 'Unassigned service categories',
      detail: `No active team member is assigned to: ${names}. Clients cannot book those services.`,
      fixCode: 'assign_orphaned_categories'
    });
  }

  const hasAddr = String(biz.address || '').trim().length > 0;
  const hasPhone = String(biz.phone || '').trim().length > 0;
  if (!hasAddr && !hasPhone) {
    issues.push({
      code: 'no_contact',
      severity: 'warning',
      title: 'Missing address & phone',
      detail: 'Neither an address nor a phone number is set for the Visit Us section.',
      fixCode: null
    });
  }

  const svcIds = new Set(services.map(s => s.id));
  const brokenBundles = bundles.filter(b => {
    const ids = Array.isArray(b.serviceIds) ? b.serviceIds : [];
    const valid = ids.filter(id => svcIds.has(id));
    return valid.length !== ids.length || valid.length < 2;
  });
  if (brokenBundles.length > 0) {
    issues.push({
      code: 'broken_bundle',
      severity: 'warning',
      title: 'Broken bundle references',
      detail: `${brokenBundles.length} bundle(s) point to deleted services or fewer than 2 items.`,
      fixCode: 'prune_broken_refs'
    });
  }

  const brokenPackages = packages.filter(p => !svcIds.has(p.serviceId));
  if (brokenPackages.length > 0) {
    issues.push({
      code: 'broken_package',
      severity: 'warning',
      title: 'Broken prepaid package references',
      detail: `${brokenPackages.length} prepaid package(s) reference a missing service.`,
      fixCode: 'prune_broken_refs'
    });
  }

  const finished = appts.filter(a => a.status === 'done' || a.status === 'noshow');
  if (finished.length >= 4) {
    const noshows = finished.filter(a => a.status === 'noshow').length;
    const rate = noshows / finished.length;
    if (rate > 0.25) {
      issues.push({
        code: 'high_noshow_rate',
        severity: 'warning',
        title: `Elevated no-show rate (${Math.round(rate * 100)}%)`,
        detail: `${noshows} of ${finished.length} completed visits were no-shows. Recommend enabling booking deposits.`,
        fixCode: null
      });
    }
  }

  if (status === 'active' && tenant?.lastSyncAt && todayStr) {
    const syncDateStr = String(tenant.lastSyncAt).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(syncDateStr)) {
      const diffMs = parseDate(todayStr).getTime() - parseDate(syncDateStr).getTime();
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffDays > 14) {
        issues.push({
          code: 'stale_sync',
          severity: 'info',
          title: `Inactive sync (${diffDays}d ago)`,
          detail: 'No merchant dashboard updates synced in over two weeks.',
          fixCode: null
        });
      }
    }
  }

  let penalty = 0;
  for (const iss of issues) {
    if (iss.severity === 'critical') penalty += 30;
    else if (iss.severity === 'warning') penalty += 12;
    else penalty += 5;
  }
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const healthStatus = issues.some(i => i.severity === 'critical')
    ? 'critical'
    : issues.some(i => i.severity === 'warning')
      ? 'warning'
      : 'healthy';

  return { status: healthStatus, score, issues };
}

const STATE_TABLES = ['categories', 'staff', 'services', 'bundles', 'packages', 'clients', 'clientPackages', 'giftCards', 'photos', 'waitlist', 'appointments'];
const BIZ_KEYS = ['type', 'name', 'area', 'address', 'phone', 'color', 'features', 'hours', 'loyalty', 'themePreset', 'cancelH', 'intakeOn', 'brandCopy', 'faqs', 'commMap', 'promos', 'reviews', 'discounts', 'templates'];

/**
 * Only what was edited, so bookings made after the console loaded are left alone.
 * "blocked" lists changed settings that can't be saved this way.
 */
export function diffState(prev, next) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const batch = { upsert: {}, delete: {} };
  let count = 0;
  const pb = prev?.business || {}, nb = next?.business || {};
  const keys = Object.keys({ ...pb, ...nb }).filter(k => !['slug', 'unset'].includes(k) && !same(pb[k], nb[k]));
  const blocked = keys.filter(k => !BIZ_KEYS.includes(k) || nb[k] === undefined);
  const biz = keys.filter(k => !blocked.includes(k));
  if (biz.length) { batch.business = Object.fromEntries(biz.map(k => [k, nb[k]])); count += biz.length; }
  for (const tb of STATE_TABLES) {
    if (!Array.isArray(next?.[tb])) continue;
    const old = new Map((prev?.[tb] || []).map(r => [r.id, r]));
    const ids = new Set(next[tb].map(r => r.id));
    const up = next[tb].filter(r => !same(old.get(r.id), r));
    const del = [...old.keys()].filter(id => !ids.has(id));
    if (up.length) batch.upsert[tb] = up;
    if (del.length) batch.delete[tb] = del;
    count += up.length + del.length;
  }
  return { batch, count, blocked };
}

export function applyQuickFix(tenant, fixCode) {
  const next = deepClone(tenant);
  if (!next.state) next.state = {};
  if (!next.state.business) next.state.business = {};

  if (fixCode === 'restore_default_hours') {
    next.state.business.hours = {
      0: null,
      1: [540, 1080],
      2: [540, 1080],
      3: [540, 1080],
      4: [540, 1080],
      5: [540, 1080],
      6: [540, 1080]
    };
    return { tenant: next, changed: true, summary: 'Restored default Mon–Sat 9:00 AM–6:00 PM hours.' };
  }

  if (fixCode === 'assign_orphaned_categories') {
    const services = Array.isArray(next.state.services) ? next.state.services : [];
    const staff = Array.isArray(next.state.staff) ? next.state.staff : (next.state.staff = []);
    const usedCatIds = [...new Set(services.map(s => s.categoryId).filter(Boolean))];
    const orphaned = usedCatIds.filter(cid => !staff.some(st => Array.isArray(st.categoryIds) && st.categoryIds.includes(cid)));
    if (!orphaned.length) return { tenant: next, changed: false, summary: 'All categories already have assigned team members.' };
    if (!staff.length) {
      staff.push({ id: `stf_owner${Date.now().toString(36)}`, name: 'Owner', color: '#9b6b4a', sort: 0, categoryIds: [...orphaned], hours: null, timeOff: [] });
    } else {
      const target = staff[0];
      target.categoryIds = [...new Set([...(target.categoryIds || []), ...orphaned])];
    }
    return { tenant: next, changed: true, summary: `Assigned ${orphaned.length} orphaned category(s) to ${staff[0].name}.` };
  }

  if (fixCode === 'prune_broken_refs') {
    const services = Array.isArray(next.state.services) ? next.state.services : [];
    const svcIds = new Set(services.map(s => s.id));
    const oldBunLen = (next.state.bundles || []).length;
    const oldPkgLen = (next.state.packages || []).length;
    let changed = false;

    next.state.bundles = (Array.isArray(next.state.bundles) ? next.state.bundles : [])
      .map(b => {
        const cleanIds = (b.serviceIds || []).filter(id => svcIds.has(id));
        if (cleanIds.length !== (b.serviceIds || []).length) changed = true;
        return { ...b, serviceIds: cleanIds };
      })
      .filter(b => b.serviceIds.length >= 2);
    if (next.state.bundles.length !== oldBunLen) changed = true;

    next.state.packages = (Array.isArray(next.state.packages) ? next.state.packages : []).filter(p => svcIds.has(p.serviceId));
    if (next.state.packages.length !== oldPkgLen) changed = true;

    return {
      tenant: next,
      changed,
      summary: changed ? 'Pruned broken service references from bundles and packages.' : 'No broken references found.'
    };
  }

  if (fixCode === 'reactivate_business') {
    const changed = next.status !== 'active';
    next.status = 'active';
    return { tenant: next, changed, summary: 'Reactivated business account to Active.' };
  }

  if (fixCode === 'pause_business') {
    const changed = next.status !== 'paused';
    next.status = 'paused';
    return { tenant: next, changed, summary: 'Paused public bookings for this business.' };
  }

  if (fixCode === 'suspend_business') {
    const changed = next.status !== 'suspended';
    next.status = 'suspended';
    return { tenant: next, changed, summary: 'Suspended business account.' };
  }

  return { tenant: next, changed: false, summary: 'Unknown quick fix.' };
}

export function computePlatformMetrics(tenants, todayStr) {
  const list = Array.isArray(tenants) ? tenants : [];
  let activeCount = 0;
  let pausedCount = 0;
  let suspendedCount = 0;
  let needsAttentionCount = 0;
  let criticalCount = 0;
  let totalAppts7d = 0;
  let totalApptsAll = 0;
  let gmv7dCents = 0;
  let gmvAllCents = 0;
  let totalClients = 0;
  const byVertical = {};

  for (const tenant of list) {
    const st = VALID_STATUSES.includes(tenant.status) ? tenant.status : 'active';
    if (st === 'active') activeCount++;
    else if (st === 'paused') pausedCount++;
    else if (st === 'suspended') suspendedCount++;

    const diag = diagnoseBusiness(tenant, todayStr);
    if (diag.status !== 'healthy') needsAttentionCount++;
    if (diag.status === 'critical') criticalCount++;

    const stats = computeTenantStats(tenant, todayStr);
    totalAppts7d += stats.appts7d;
    totalApptsAll += stats.totalAppts;
    gmv7dCents += stats.rev7dCents;
    gmvAllCents += stats.totalRevCents;
    totalClients += stats.clientsCount;

    const v = tenant?.state?.business?.type || 'other';
    byVertical[v] = (byVertical[v] || 0) + 1;
  }

  return {
    totalBusinesses: list.length,
    activeCount,
    pausedCount,
    suspendedCount,
    needsAttentionCount,
    criticalCount,
    totalAppts7d,
    totalApptsAll,
    gmv7dCents,
    gmvAllCents,
    totalClients,
    byVertical
  };
}

export function filterTenants(tenants, filters = {}, todayStr) {
  const q = String(filters.query || '').trim().toLowerCase();
  const statusF = filters.status || 'all';
  const verticalF = filters.vertical || 'all';
  const healthF = filters.health || 'all';

  return (Array.isArray(tenants) ? tenants : []).filter(t => {
    const biz = t?.state?.business || {};
    const st = VALID_STATUSES.includes(t.status) ? t.status : 'active';

    if (statusF !== 'all') {
      if (statusF === 'inactive') {
        if (st === 'active') return false;
      } else if (st !== statusF) {
        return false;
      }
    }

    if (verticalF !== 'all' && (biz.type || 'other') !== verticalF) return false;

    if (healthF !== 'all') {
      const diag = diagnoseBusiness(t, todayStr);
      if (healthF === 'attention' && diag.status === 'healthy') return false;
      if (healthF === 'critical' && diag.status !== 'critical') return false;
      if (healthF === 'healthy' && diag.status !== 'healthy') return false;
    }

    if (q) {
      const hay = [
        biz.name,
        t.slug,
        t.ownerEmail,
        biz.area,
        biz.type,
        t.plan,
        t.notes
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}
