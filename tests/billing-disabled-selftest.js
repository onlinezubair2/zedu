// Self-test for Rev4 B1: billing readiness, disabled. Verifies flags default to
// off, no charge path can activate from a browser-provided flag alone, per-set
// placements compute correctly, and usage records are shadow-metered (never
// billed) while disabled.
import { test, check, summary } from './_testkit.mjs';

const billing = await import('../src/services/billing.js');

test('all flags default to false', () => {
  const f = billing.DEFAULT_BILLING_FLAGS;
  check('enabled false', f.enabled === false);
  check('mode disabled', f.mode === 'disabled');
  check('allowCheckout false', f.allowCheckout === false);
  check('allowUsageCharging false', f.allowUsageCharging === false);
  check('billing inactive by default', billing.isBillingActive() === false);
});

test('resolveBillingFlags keeps disabled consistent', () => {
  // A caller tries to enable charging without enabling billing -> forced off.
  const f = billing.resolveBillingFlags({ enabled: false, allowCheckout: true, allowUsageCharging: true });
  check('mode forced disabled', f.mode === 'disabled');
  check('checkout forced off', f.allowCheckout === false);
  check('charging forced off', f.allowUsageCharging === false);
  check('still inactive', billing.isBillingActive(f) === false);
});

test('isBillingActive only when every flag agrees', () => {
  check('partial flags inactive', billing.isBillingActive({ enabled: true, allowCheckout: true, allowUsageCharging: false, mode: 'live' }) === false);
  check('full flags active', billing.isBillingActive({ enabled: true, allowCheckout: true, allowUsageCharging: true, mode: 'live' }) === true);
});

test('per-set billable placements = sum across sets', () => {
  const sets = [
    { questionOrder: Array(30).fill(0).map((_, i) => `q${i}`) },
    { questionOrder: Array(30).fill(0).map((_, i) => `q${i}`) },
    { questionOrder: Array(30).fill(0).map((_, i) => `q${i}`) },
  ];
  check('30x3 = 90', billing.billableQuestionPlacements(sets) === 90);
  check('empty = 0', billing.billableQuestionPlacements([]) === 0);
  check('keyQuestions variant', billing.billableQuestionPlacements([{ keyQuestions: [1, 2, 3] }]) === 3);
});

test('usage record is shadow-metered while disabled, never billed', () => {
  const rec = billing.buildUsageRecord({
    institutionId: 'i1', userId: 'u1', eventType: 'generation', examId: 'e1', generationId: 'g1',
    sets: [{ questionOrder: [1, 2] }, { questionOrder: [1, 2] }], uniqueQuestionCount: 2,
  });
  check('billingState shadow', rec.billingState === 'shadow-metered');
  check('set count', rec.setCount === 2);
  check('placements', rec.billableQuestionPlacements === 4);
  check('unique count', rec.uniqueQuestionCount === 2);
  check('has id', typeof rec.id === 'string');
});

summary();
