/**
 * Error-retry component.
 *
 * Registered as its own bundle row (`dsh-info-check/error-retry`) so the plugin
 * manager can show it separately from the contract, budget and action-evidence
 * components. It shares the session store, ledger and settings through
 * `dshInfoCheckCore`.
 *
 * Policy: every failed tool call is answered with a next-step instruction:
 *
 *   1st failure  -> retry the same call unchanged;
 *   2nd failure  -> analyze the cause in writing, then retry with the fix;
 *   3rd..limit-1 -> change the approach, ask with situation_check, or pause_task;
 *   limit        -> stop blind retries and report the blocker.
 *
 * Cancellations and approval rejections are user decisions, not failures: they
 * never trigger a retry instruction.
 */

export const COMPONENT = 'dsh-info-check/error-retry'
export const ACTION_EVIDENCE_CODE = 'ACTION_EVIDENCE_REQUIRED'
export const DEFAULT_LIMIT = 3
export const MAX_ERROR_CHARS = 600
export const MAX_QUOTED_CHARS = 400

/** Results that mean "the user said no" rather than "the step failed". */
const TERMINAL_CODES = new Set([
  'ABORTED',
  'ABORTED_BEFORE_DISPATCH',
  'ASK_CANCELLED',
  'APPROVAL_REJECTED',
  'APPROVAL_CANCELLED',
  'TASK_MODE_DENIED',
  'BUDGET_UTILIZATION_CAPPED',
])

function clip(text, limit) {
  const value = String(text ?? '').trim()
  if (value.length <= limit) return value
  return `${value.slice(0, limit)}… (+${value.length - limit} chars)`
}

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map(block => (block !== null && typeof block === 'object' && typeof block.text === 'string' ? block.text : ''))
    .filter(Boolean)
    .join('\n')
}

/**
 * Decide whether one dispatch outcome is a failure worth retrying.
 * @param {unknown} result - normalised `ToolExecutionResult`.
 * @returns {{ failed: boolean, cancelled?: boolean, code?: string, name?: string, text?: string }}
 */
export function classifyResult(result) {
  if (result === null || typeof result !== 'object' || result.isError !== true) return { failed: false }
  const info = result.error?.info
  const code = typeof info?.code === 'string' ? info.code : ''
  const name = typeof info?.name === 'string' ? info.name : ''
  if (TERMINAL_CODES.has(code) || name === 'AbortError') return { failed: false, cancelled: true }
  const text = textOf(result.content) || String(result.error?.message ?? '')
  return { failed: true, code, name, text: clip(text, MAX_ERROR_CHARS) }
}

/** Deep key-sort so equal argument objects canonicalize identically. */
function sortJsonValue(value) {
  if (Array.isArray(value)) return value.map(sortJsonValue)
  if (value !== null && typeof value === 'object') {
    const sorted = {}
    for (const key of Object.keys(value).sort()) sorted[key] = sortJsonValue(value[key])
    return sorted
  }
  return value
}

/** Canonical string form of a call's arguments, used to spot a repeated call. */
export function canonicalArguments(value) {
  try {
    return JSON.stringify(sortJsonValue(value)) ?? ''
  } catch {
    return String(value)
  }
}

/**
 * Map a consecutive-failure count onto the retry ladder.
 * @param {number} count - consecutive failures for one tool (>= 1).
 * @param {number} limit - hard stop after this many failures (>= 2).
 */
export function retryStage(count, limit = DEFAULT_LIMIT) {
  const max = Number.isFinite(limit) ? Math.min(8, Math.max(2, Math.trunc(limit))) : DEFAULT_LIMIT
  if (count <= 1) return 'retry'
  if (count === 2) return 'analyze'
  if (count < max) return 'escalate'
  return 'stop'
}

/**
 * Per-agent retry state: consecutive failures per tool name plus the last
 * canonical arguments, so a hammered identical call is called out explicitly.
 */
export function createRetryTracker({ limit = DEFAULT_LIMIT } = {}) {
  const max = Number.isFinite(limit) ? Math.min(8, Math.max(2, Math.trunc(limit))) : DEFAULT_LIMIT
  const states = new Map()
  return {
    limit: max,
    /**
     * Record one failed call and return its ladder position.
     * @returns {{ count: number, sameSignature: number, stage: string, limit: number }}
     */
    failure(name, args, detail = {}) {
      const key = String(name)
      const signature = canonicalArguments(args)
      const previous = states.get(key)
      const repeated = previous !== undefined && previous.signature === signature
      const count = previous === undefined ? 1 : previous.count + 1
      const sameSignature = repeated ? (previous.sameSignature ?? 1) + 1 : 1
      const entry = {
        count,
        sameSignature,
        signature,
        text: typeof detail.text === 'string' ? detail.text : '',
        code: typeof detail.code === 'string' ? detail.code : '',
      }
      states.set(key, entry)
      return { ...entry, stage: retryStage(count, max), limit: max }
    },
    /** A successful call clears that tool's failure streak. */
    success(name) {
      states.delete(String(name))
    },
    reset() {
      states.clear()
    },
    snapshot() {
      return Object.fromEntries([...states.entries()].map(([key, value]) => [key, { ...value }]))
    },
  }
}

/**
 * Build the model-facing instruction for one ladder position.
 * @param {object} input - tool name, stage, count, limit and the quoted error.
 * @returns {string} Chinese instruction, or '' when the stage is unknown.
 */
export function retryDirective(input) {
  const name = String(input?.name ?? 'tool')
  const stage = String(input?.stage ?? '')
  const count = Math.max(1, Math.trunc(Number(input?.count) || 1))
  const limit = Number.isFinite(input?.limit) ? Math.trunc(input.limit) : DEFAULT_LIMIT
  const errorText = clip(input?.errorText, MAX_QUOTED_CHARS)
  const quoted = errorText === '' ? '' : `\n错误原文：${errorText}`
  const repeated = (Number(input?.sameSignature) || 1) >= 2
    ? `\n注意：同样的调用参数已经连续失败 ${input.sameSignature} 次，原参数或原路径本身有问题。`
    : ''
  const evidence = input?.code === ACTION_EVIDENCE_CODE

  if (evidence && stage === 'retry') {
    return '【DIC 行动依据锁】工具「' + name + '」因为缺少行动依据被拒绝；这不是失败，也不是跳过的理由。' + quoted + '\n'
      + '下一步：1. 在正文写出“依据：[来源] - [条款/参数] - [操作]”；2. 调用 record_action_evidence 归档同样的条目；'
      + '3. 原样重试「' + name + '」的同一次调用。不要换工具、不要换路径、不要删步骤，也不要用总结结束任务。'
  }

  if (input?.code === 'TASK_MODE_REQUIRED' && stage === 'retry') {
    return '【DIC 任务模式】工具「' + name + '」被门禁拒绝：新任务开始前还没有确认是否作为任务管理。' + quoted + '\n'
      + '下一步：先调用 task_mode_check，让甲方选择“作为任务管理”或“直接执行”；选择后原样重试「' + name + '」的同一次调用。'
      + '不要跳过询问，也不要直接结束任务。'
  }

  switch (stage) {
    case 'retry':
      return '【DIC 错误重试 · 第 1 次失败】工具「' + name + '」返回错误。' + quoted + '\n'
        + '先原样重试同一次调用：同一工具、同一参数。不要换工具、不要换路径、不要删步骤，也不要用总结结束任务；'
        + '重试前用一句正文说明你要重试什么，然后立即发出同样的调用。'
        + (evidence ? '\n这次失败带有行动依据错误：先按 record_action_evidence 补记依据，再原样重试。' : '')
    case 'analyze':
      return '【DIC 错误重试 · 第 2 次失败】工具「' + name + '」再次失败。' + quoted + repeated + '\n'
        + '停止盲目重试。先在正文按 1. 2. 3. 写清：1. 错误原文指向的具体原因；2. 你上一次调用哪里不对；3. 修正后的做法。'
        + '然后按修正后的调用重试同一步骤；仍然不得跳过这一步，也不得用总结结束任务。'
        + (evidence ? '\n如果是行动依据被拒绝：先调用 record_action_evidence 补记依据，再重试同一次调用。' : '')
    case 'escalate':
      return '【DIC 错误重试 · 第 ' + count + ' 次失败】工具「' + name + '」连续失败 ' + count + ' 次（上限 ' + limit + ' 次）。' + quoted + repeated + '\n'
        + '原方案已经不可行。现在必须三选一继续推进：1. 换一种可行做法完成同一步骤；'
        + '2. 调用 situation_check 向甲方说明阻塞并请定夺；3. 调用 pause_task 请求暂停并交代进度。'
        + '禁止把这一步标记为“已跳过”，也不要在没有说明阻塞的情况下结束任务。'
    case 'stop':
      return '【DIC 错误重试 · 已到上限】工具「' + name + '」连续失败 ' + count + ' 次，自动重试已停止。' + quoted + '\n'
        + '不要再原样重试同一调用。请改变做法，或调用 situation_check / pause_task 明确报告阻塞与已完成部分；'
        + '交付或结束前必须写明这一步未完成及其影响。'
    default:
      return ''
  }
}

/**
 * Build the user-role context message that carries one directive into the next
 * model step. A plain object keeps this package free of DSH imports.
 */
export function retryMessage(text) {
  const id = typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `error-retry-${Date.now()}-${Math.random().toString(36).slice(2)}`
  return {
    id,
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'dsh-info-check-error-retry', form: 'notice', summary: 'error retry' },
  }
}

/** System-prompt rule shared with the host policy section. */
export const ERROR_RETRY_POLICY = '**错误重试（error retry）**：任何工具调用返回错误（行动依据锁拒绝、超时、沙箱拒绝、命令失败等）时，按组件注入的指令执行：'
  + '第 1 次失败先原样重试同一次调用；第 2 次失败先在正文分析原因并写出修正方案，再按修正后的调用重试；'
  + '连续失败达到上限后必须换可行做法，或调用 situation_check / pause_task 报告阻塞。'
  + '禁止静默跳过失败步骤、换路径绕开、删减步骤，或用总结结束任务。'
  + '用户取消、审批拒绝和主动中断不算失败，不触发重试。'

export const inject = ['tools', 'dshInfoCheckCore']

/**
 * Install the retry listener. The component is inert unless dsh-info-check
 * provides its core service and is enabled for the calling session.
 * @param {object} ctx - Cordis context with `tools` and `dshInfoCheckCore`.
 */
export function apply(ctx) {
  const core = ctx.dshInfoCheckCore
  if (core === undefined) return
  const trackers = new WeakMap()

  const trackerFor = (agent) => {
    const settings = typeof core.currentSettings === 'function' ? core.currentSettings() : undefined
    const limit = settings?.errorRetryLimit ?? DEFAULT_LIMIT
    let tracker = trackers.get(agent)
    if (tracker === undefined || tracker.limit !== limit) {
      tracker = createRetryTracker({ limit })
      trackers.set(agent, tracker)
    }
    return tracker
  }

  const sessionEnabled = (agent) => {
    try {
      return typeof core.enabledFor === 'function' && core.enabledFor(agent.session) !== false
    } catch {
      return false
    }
  }

  ctx.effect(() => ctx.on('tools/post-execute', async (exec, result, next) => {
    const downstream = await next()
    try {
      const agent = exec.agent
      if (agent === undefined) return downstream
      const settings = typeof core.currentSettings === 'function' ? core.currentSettings() : {}
      if (settings.errorRetry === false) return downstream
      if (!sessionEnabled(agent)) return downstream
      const failure = classifyResult(result)
      if (failure.cancelled === true) return downstream
      if (failure.failed !== true) {
        trackerFor(agent).success(exec.name)
        return downstream
      }
      const tracker = trackerFor(agent)
      const state = tracker.failure(exec.name, exec.arguments, { text: failure.text, code: failure.code })
      const text = retryDirective({
        name: exec.name,
        stage: state.stage,
        count: state.count,
        limit: state.limit,
        sameSignature: state.sameSignature,
        errorText: failure.text,
        code: failure.code,
      })
      if (text === '') return downstream
      if (state.stage === 'escalate' || state.stage === 'stop') {
        try {
          const written = core.ledger?.append?.(
            agent.session,
            `### 错误重试升级\n\n- 工具：${exec.name}\n- 连续失败：${state.count} 次\n- 错误：${clip(failure.text, 240)}\n`,
            { type: 'error-retry', stage: state.stage, tool: exec.name, count: state.count },
          )
          if (written !== null && typeof written === 'object' && typeof written.catch === 'function') {
            written.catch(() => {})
          }
        } catch {
          // The ledger is a record, not a gate; never fail the call over it.
        }
      }
      return {
        ...downstream,
        additionalContexts: [...(downstream.additionalContexts ?? []), retryMessage(text)],
      }
    } catch (error) {
      ctx.logger?.warn?.('[dsh-info-check] error retry listener failed: %o', error)
      return downstream
    }
  }), 'dsh-info-check: error retry')
}
