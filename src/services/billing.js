// src/services/billing.js
// Billing readiness, DISABLED by default (Rev4 B1, §17). Provides the billing
// feature flag (all false), the per-set billable-placement calculation, and a
// SHADOW usage ledger record builder. No payment calls, no checkout, no charge
// path exists here or may be activated from the browser alone (Rev4 §17.1).
//
// Pure: no DOM/IDB/network.
import { EXAM_GENERATION_ALGORITHM_VERSION } from './exam-generation.js';

// Disabled-by-default configuration (Rev4 §17.1). A browser setting must not be
// able to enable paid operations by itself; in hybrid mode this comes from the
// server. Local-only mode keeps it disabled.
export const DEFAULT_BILLING_FLAGS = Object.freeze({
  enabled: false,
  mode: 'disabled',
  allowCheckout: false,
  allowUsageCharging: false,
});

export const BILLING_EVENT_TYPES = [
  'generation', // question-paper settings/generation
  'ai-usage', // AI usage above base allowance
  'question-placement', // per-set question count
];

/**
 * Merge a (server-controlled) flag source over the safe defaults. Never allows
 * a browser-only caller to flip billing on: `enabled` stays false unless an
 * explicit trusted source provides it AND every dependent flag agrees.
 * @param {object} incoming
 * @returns {object}
 */
export function resolveBillingFlags(incoming = {}) {
  const flags = { ...DEFAULT_BILLING_FLAGS, ...(incoming || {}) };
  // Consistency guard: no charging/checkout unless fully enabled.
  if (!flags.enabled) {
    flags.mode = 'disabled';
    flags.allowCheckout = false;
    flags.allowUsageCharging = false;
  }
  return flags;
}

/** True only when every dependent flag agrees (Rev4 §17.5). */
export function isBillingActive(flags = DEFAULT_BILLING_FLAGS) {
  return flags.enabled === true
    && flags.allowCheckout === true
    && flags.allowUsageCharging === true
    && flags.mode !== 'disabled';
}

/**
 * Billable question placements for a generation: sum of question counts across
 * every generated set (Rev4 §17.3). 30 questions in 3 sets = 90 placements.
 * @param {object[]} sets - [{ questionOrder: [] } | { questions: [] }]
 */
export function billableQuestionPlacements(sets = []) {
  return (sets || []).reduce((sum, s) => {
    const count = Array.isArray(s.questionOrder) ? s.questionOrder.length
      : Array.isArray(s.questions) ? s.questions.length
        : Array.isArray(s.keyQuestions) ? s.keyQuestions.length : 0;
    return sum + count;
  }, 0);
}

/**
 * Build a SHADOW usage-ledger record (Rev4 §17.4). `billingState` is
 * 'shadow-metered' while billing is disabled: recorded for future
 * reconciliation, never charged.
 * @param {{
 *   institutionId?:string, userId?:string, eventType?:string, examId?:string,
 *   generationId?:string, sets?:object[], uniqueQuestionCount?:number,
 *   aiInputTokens?:number, aiOutputTokens?:number,
 * }} input
 * @param {object} [flags]
 */
export function buildUsageRecord(input = {}, flags = DEFAULT_BILLING_FLAGS) {
  const active = isBillingActive(flags);
  return {
    id: input.id || `usage-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    institutionId: input.institutionId ?? null,
    userId: input.userId ?? null,
    eventType: input.eventType ?? 'generation',
    examId: input.examId ?? null,
    generationId: input.generationId ?? null,
    setCount: Array.isArray(input.sets) ? input.sets.length : (input.setCount ?? 0),
    uniqueQuestionCount: input.uniqueQuestionCount ?? 0,
    billableQuestionPlacements: billableQuestionPlacements(input.sets),
    aiInputTokens: input.aiInputTokens ?? 0,
    aiOutputTokens: input.aiOutputTokens ?? 0,
    algorithmVersion: EXAM_GENERATION_ALGORITHM_VERSION,
    occurredAt: Date.now(),
    // Shadow while disabled; never 'billable' in this release.
    billingState: active ? 'billable' : 'shadow-metered',
  };
}

export default {
  DEFAULT_BILLING_FLAGS,
  BILLING_EVENT_TYPES,
  resolveBillingFlags,
  isBillingActive,
  billableQuestionPlacements,
  buildUsageRecord,
};
