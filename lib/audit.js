import { readFileSync } from 'node:fs'

const SKILL = readFileSync(new URL('../skills/dic-agent-auditor/SKILL.md', import.meta.url), 'utf8')

/**
 * Optional audit subagent run before delivery/settlement cards.
 *
 * The auditor is a fresh in-process child. It receives the draft card payload
 * plus a bounded transcript of the session (assistant reasoning/text, tool
 * calls and tool results), then answers a small structured verdict. Failure
 * to start or parse the auditor is advisory: the card still opens, with an
 * explicit "audit unavailable" note.
 */
function blockText(blocks) {
  if (!Array.isArray(blocks)) return typeof blocks === 'string' ? blocks : ''
  return blocks.map((block) => {
    if (block === null || typeof block !== 'object') return ''
    if (block.type === 'text') return block.text ?? ''
    if (block.type === 'reasoning') return `[思考] ${block.text ?? ''}`
    if (block.type === 'tool-call') return `[工具调用] ${block.name ?? ''} ${block.arguments ?? ''}`
    return ''
  }).filter(Boolean).join('\n')
}

export function executionTranscript(session, limit = 36000) {
  const events = typeof session?.snapshotEvents === 'function' ? session.snapshotEvents() : []
  const lines = []
  for (const event of events) {
    if (event === null || typeof event !== 'object') continue
    const data = event.data ?? {}
    if (event.type === 'user/message') {
      lines.push(`[用户] ${blockText(data.message?.content)}`)
    } else if (event.type === 'assistant/message') {
      lines.push(`[助手] ${blockText(data.message?.content)}`)
    } else if (event.type === 'tool/call') {
      lines.push(`[工具调用] ${data.name ?? ''} ${String(data.arguments ?? '').slice(0, 1200)}`)
    } else if (event.type === 'tool/result') {
      lines.push(`[工具结果] ${blockText(data.message?.content).slice(0, 1800)}`)
    }
  }
  const text = lines.join('\n\n')
  return text.length <= limit ? text : `…（较早记录已截断）…\n\n${text.slice(-limit)}`
}

function promptFor(kind, payload, contract, transcript, light = false, focus = '') {
  return [
    SKILL.trim(),
    '',
    light ? '本次为轻量复核：监理已负责阶段质量，只报告明显矛盾。' : '本次为完整审计。',
    `卡片类型：${kind === 'delivery' ? '交付确认' : '预算结算'}`,
    ...(light ? ['轻量模式：监理子 agent 已负责阶段质量，请只检查完成项/关键数字是否与记录明显矛盾。'] : []),
    ...(light && focus !== '' ? ['【监理交接重点】', focus] : []),
    '',
    '【待审计的卡片内容】',
    JSON.stringify(payload, null, 2),
    '',
    '【当前任务的合同记录】',
    JSON.stringify({
      taskBook: contract?.taskBook,
      milestones: contract?.initial?.milestones,
      initial: contract?.initial?.amount,
      extra: contract?.extra,
      forecast: contract?.initial?.forecast,
      acceptances: contract?.acceptances,
      budgetReviews: contract?.budgetReviews,
      situations: contract?.situations,
      actionEvidence: contract?.actionEvidence,
      supervisions: contract?.supervisions,
      delivery: contract?.delivery,
      settlement: contract?.settlement,
    }, null, 2).slice(0, 18000),
    '',
    '【执行记录：思考 + 工具调用 + 结果】',
    transcript,
    '',

    '只输出 JSON，不要 markdown：',
    '{"faithful":true|false,"summary":"一句话结论","issues":["具体问题，最多 8 条"]}',
  ].join('\n')
}

function parseVerdict(result) {
  if (result?.structured !== null && typeof result?.structured === 'object') return result.structured
  const text = Array.isArray(result?.output)
    ? result.output.map(block => block?.type === 'text' ? block.text : '').join('\n')
    : ''
  const match = /\{[\s\S]*\}/.exec(text)
  if (match === null) return undefined
  try {
    return JSON.parse(match[0])
  } catch {
    return undefined
  }
}

export async function auditBeforeCard({ ctx, agent, kind, payload, contract, signal, light = false, focus = '', timeoutSeconds = 0 }) {
  const transcript = (() => {
    try {
      return executionTranscript(agent?.session, light ? 12000 : 36000)
    } catch {
      return '(执行记录读取失败)'
    }
  })()
  const prompt = promptFor(kind, payload, contract, transcript, light, focus)
  const controller = new AbortController()
  const timer = Number(timeoutSeconds) > 0
    ? setTimeout(() => controller.abort(), Number(timeoutSeconds) * 1000)
    : undefined
  const forwardAbort = () => controller.abort()
  signal?.addEventListener('abort', forwardAbort, { once: true })
  let activation
  try {
    const subagents = ctx.get?.('subagents')
    if (subagents === undefined) {
      return { status: 'unavailable', faithful: null, summary: '审计子 agent 服务不可用。', issues: [] }
    }
    activation = await subagents.startActivation({
      provider: 'spawn',
      label: kind === 'delivery' ? 'audit-delivery' : 'audit-settlement',
      name: `auditor-${Date.now().toString(36)}`,
      prompt: [{ type: 'text', text: prompt }],
      parent: agent,
      signal: controller.signal,
      delivery: 'parent',
      outputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          faithful: { type: 'boolean' },
          summary: { type: 'string' },
          issues: { type: 'array', items: { type: 'string' } },
        },
        required: ['faithful', 'summary', 'issues'],
      },
    })
    const result = await activation.result
    const parsed = parseVerdict(result)
    if (parsed === undefined || typeof parsed.faithful !== 'boolean') {
      return { status: 'unparsed', faithful: null, summary: '审计子 agent 未返回可解析结论。', issues: [] }
    }
    return {
      status: 'audited',
      light,
      faithful: parsed.faithful === true,
      summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 500) : '',
      issues: Array.isArray(parsed.issues) ? parsed.issues.filter(item => typeof item === 'string').slice(0, 8) : [],
    }
  } catch (error) {
    return {
      status: 'failed',
      faithful: null,
      summary: `审计子 agent 未能完成：${String(error?.message ?? error).slice(0, 240)}`,
      issues: [],
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    signal?.removeEventListener('abort', forwardAbort)
    if (activation !== undefined) await activation.dispose?.().catch(() => {})
  }
}

/** Exported for tests: the full prompt sent to the audit child. */
export { promptFor as auditorPrompt }

export function supervisorAuditFocus(contract) {
  const reviews = Array.isArray(contract?.supervisions) ? contract.supervisions : []
  const minor = []
  for (const review of reviews) {
    if (review?.signal === 'minor' || review?.decision === 'minor') {
      for (const item of (Array.isArray(review.requiredChanges) ? review.requiredChanges : [])) minor.push(item)
    }
  }
  if (minor.length === 0) {
    return '监理已按合同审查各里程碑。请重点检查验收/交付中可能被忽略的细枝末节和遗漏，不要重复全面审查。'
  }
  return [
    '监理已按合同审查各里程碑，并标记了以下 minor 修改。请重点核对这些修改是否真的落实，',
    '同时检查其他可能被忽略的细枝末节；不要重复全面审查：',
    ...minor.map((item, index) => `${index + 1}. ${item}`),
  ].join('\n')
}

export function auditNote(audit) {
  if (audit === undefined) return ''
  const verdict = audit.faithful === true ? '通过' : audit.faithful === false ? '发现问题' : '未能完成'
  const issues = Array.isArray(audit.issues) && audit.issues.length > 0
    ? `\n${audit.issues.map((item, index) => `${index + 1}. ${item}`).join('\n')}`
    : ''
  return `\n\n【审计 agent${audit.light === true ? '（轻量）' : ''}】\n结论：${verdict}\n${audit.summary ?? ''}${issues}`
}
