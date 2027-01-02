import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANS,
  normalizePlan,
  effectiveEntitlements,
  isFeatureAllowed,
  planRequiredFor,
  trialDaysLeft,
  computeBusinessMrrCents,
  computePlatformBilling
} from '../js/plans.js';

const NOW = new Date('2027-01-01T12:00:00Z');

test('Starter ($0), Pro ($29), Studio ($59) limits and required tiers match spec', () => {
  assert.equal(PLANS.Starter.priceCents, 0);
  assert.equal(PLANS.Starter.maxStaff, 1);
  assert.equal(PLANS.Starter.maxMonthlyBookings, 40);
  assert.equal(PLANS.Pro.priceCents, 2900);
  assert.equal(PLANS.Pro.maxStaff, 5);
  assert.equal(PLANS.Studio.priceCents, 5900);
  assert.equal(PLANS.Studio.maxStaff, null);

  assert.equal(planRequiredFor('bundles'), 'Pro');
  assert.equal(planRequiredFor('promos'), 'Pro');
  assert.equal(planRequiredFor('deposit'), 'Studio');
  assert.equal(planRequiredFor('removeBranding'), 'Studio');
  assert.equal(normalizePlan('free'), 'Starter');
});

test('effectiveEntitlements downgrades expired trials and canceled accounts to Starter', () => {
  const activeTrial = { plan: 'Studio', billingStatus: 'trialing', trialEndsAt: '2027-01-10T12:00:00Z' };
  assert.equal(isFeatureAllowed(activeTrial, 'deposit', NOW), true);
  assert.equal(trialDaysLeft(activeTrial, NOW), 9);

  const expiredTrial = { plan: 'Studio', billingStatus: 'trialing', trialEndsAt: '2026-12-30T12:00:00Z' };
  assert.equal(effectiveEntitlements(expiredTrial, NOW).effectivePlan, 'Starter');
  assert.equal(isFeatureAllowed(expiredTrial, 'bundles', NOW), false);

  const canceled = { plan: 'Pro', billingStatus: 'canceled' };
  assert.equal(effectiveEntitlements(canceled, NOW).effectivePlan, 'Starter');
  assert.equal(effectiveEntitlements(canceled, NOW).maxStaff, 1);
});

test('founder planOverrides unlock individual gated features or custom staff limits', () => {
  const starterWithOverride = {
    plan: 'Starter',
    billingStatus: 'active',
    planOverrides: { bundles: true, maxStaff: 3 }
  };
  const ent = effectiveEntitlements(starterWithOverride, NOW);
  assert.equal(ent.features.bundles, true);
  assert.equal(ent.features.deposit, false);
  assert.equal(ent.maxStaff, 3);
});

test('computeBusinessMrrCents and computePlatformBilling aggregate MRR, ARR, and status counts', () => {
  assert.equal(computeBusinessMrrCents({ plan: 'Starter', billingStatus: 'active' }), 0);
  assert.equal(computeBusinessMrrCents({ plan: 'Pro', billingStatus: 'active' }), 2900);
  assert.equal(computeBusinessMrrCents({ plan: 'Studio', billingStatus: 'comped' }), 0);
  assert.equal(computeBusinessMrrCents({ plan: 'Studio', billingStatus: 'trialing' }), 0);

  const summary = computePlatformBilling([
    { plan: 'Pro', billingStatus: 'active' },
    { plan: 'Studio', billingStatus: 'active' },
    { plan: 'Studio', billingStatus: 'comped' },
    { plan: 'Studio', billingStatus: 'trialing' },
    { plan: 'Pro', billingStatus: 'canceled' },
    { plan: 'Starter', billingStatus: 'active' }
  ]);
  assert.equal(summary.mrrCents, 2900 + 5900);
  assert.equal(summary.arrCents, (2900 + 5900) * 12);
  assert.equal(summary.payingCount, 2);
  assert.equal(summary.compedCount, 1);
  assert.equal(summary.trialingCount, 1);
  assert.equal(summary.canceledCount, 1);
  assert.equal(summary.freeCount, 1);
  assert.deepEqual(summary.byPlan, { Starter: 2, Pro: 1, Studio: 3 });
});
