/**
 * "预算的充分使用" (full budget utilization).
 *
 * After the last milestone is accepted and before delivery, if the session
 * cost is below 50% of the signed budget, the audit may deepen its review.
 * The extra spend caused by that deepening is capped at 20% of the signed
 * budget. The ratio uses the whole-session cost, per the client choice, while
 * budget reviews and settlement use the task delta from the signed baseline.
 */

export const UTILIZATION_TRIGGER_RATIO = 0.5
export const UTILIZATION_EXTRA_RATIO = 0.2

export function round2(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.round(number * 100) / 100
}

/**
 * Build the utilization plan for one delivery attempt.
 * @param {{ total?: number, spent?: number, previous?: object, unavailable?: boolean }} input
 */
export function planUtilization(input = {}) {
  const total = Math.max(0, Number(input.total) || 0)
  const spent = Math.max(0, Number(input.spent) || 0)
  const unavailable = input.unavailable === true
  const ratio = total > 0 ? spent / total : 1
  const triggered = !unavailable && total > 0 && ratio < UTILIZATION_TRIGGER_RATIO
  const cap = round2(total * UTILIZATION_EXTRA_RATIO)
  const previousStart = Number(input.previous?.startSpent)
  const startSpent = triggered && Number.isFinite(previousStart) ? Math.max(0, previousStart) : spent
  const extraUsed = triggered ? round2(Math.max(0, spent - startSpent)) : 0
  const extraRemaining = triggered ? round2(Math.max(0, cap - extraUsed)) : 0
  const capped = triggered && cap > 0 && extraUsed >= cap - 0.000001
  return {
    total, spent, ratio,
    percent: Math.round(ratio * 100),
    triggered, unavailable,
    cap,
    startSpent: triggered ? startSpent : undefined,
    extraUsed, extraRemaining, capped,
  }
}

function money(value) {
  return `¥${round2(value).toFixed(2)}`
}

/** Durable record of one utilization decision (delivery record + ledger event). */
export function utilizationRecord(plan) {
  if (plan === undefined || plan === null || plan.total <= 0) return undefined
  return {
    triggered: plan.triggered === true,
    unavailable: plan.unavailable === true,
    total: plan.total,
    spent: plan.spent,
    percent: plan.percent,
    cap: plan.cap,
    extraUsed: plan.extraUsed,
    extraRemaining: plan.extraRemaining,
    capped: plan.capped === true,
  }
}

/** Executable extra checks returned to the agent when utilization is low. */
export function utilizationTasks(plan) {
  if (plan === undefined || plan === null || plan.triggered !== true) return []
  return [
    '补做边界条件验证：空输入、异常路径、权限/沙箱失败各留一条可复核证据。',
    '补做回归验证：至少重跑受影响的既有测试，并记录命令与结果。',
    '补做证据一致性核对：交付说明中的每个完成项都要有对应文件、命令或测试结果。',
    `额外使用上限 ${money(plan.cap)}，当前剩余 ${money(plan.extraRemaining)}；超出即停止额外工作。`,
  ]
}

/** Card text appended to the delivery confirmation. */
export function utilizationNote(plan, options = {}) {
  if (plan === undefined || plan === null || plan.total <= 0) return ''
  if (plan.unavailable === true) {
    return '\n\n【预算的充分使用】\n费用计量暂不可用，本次不计算使用率，也不启动加强审查。'
  }
  const auditEnabled = options.auditEnabled === true
  const deepened = options.deepened === true
  const header = `\n\n【预算的充分使用】\n口径：会话总费用 ÷ 签约总预算。已使用 ${money(plan.spent)} / ${money(plan.total)}（${plan.percent}%）。`
  if (plan.triggered !== true) {
    return `${header}\n未低于 50%，不启动加强审查。`
  }
  const amount = `额外使用上限 ${money(plan.cap)}，已用 ${money(plan.extraUsed)}，剩余 ${money(plan.extraRemaining)}。`
  const state = deepened
    ? '低于 50%，审计子 agent 已加深审查。'
    : plan.capped === true
      ? '低于 50%，但已到 20% 上限：本次不加深审查。'
      : auditEnabled
        ? '低于 50%，审计未完成，未加深审查。'
        : '低于 50%，审计子 agent 未开启：本次不加深审查。加强项见交付结果 utilization_tasks。'
  return `${header}\n${state}${amount}${plan.capped === true ? '\n已到 20% 上限：停止额外工作，只完成交付与结算。' : ''}`
}

/** Focus text handed to the deepened audit subagent. */
export function utilizationAuditFocus(plan) {
  if (plan === undefined || plan === null || plan.triggered !== true) return ''
  return [
    `预算的充分使用：当前使用率 ${plan.percent}%（低于 50%）。请提高审查强度：`,
    '补充边界条件、回归覆盖和证据一致性核查，并指出还能补做哪些验证；',
    `额外使用上限 ${money(plan.cap)}，当前剩余 ${money(plan.extraRemaining)}，不要提出超出该上限的工作量；`,
    ...(plan.capped === true ? ['已到 20% 上限，只做交付前最终确认，不再扩展范围。'] : []),
  ].join('\n')
}

/** One-line machine-readable summary returned by confirm_delivery. */
export function utilizationLine(plan) {
  if (plan === undefined || plan === null || plan.total <= 0) return ''
  return `会话费用 ${money(plan.spent)} / 签约 ${money(plan.total)}（${plan.percent}%）；触发加强：${plan.triggered === true ? '是' : '否'}；额外上限 ${money(plan.cap)}，剩余 ${money(plan.extraRemaining)}${plan.capped === true ? '（已到上限）' : ''}`
}
