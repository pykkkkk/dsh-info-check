/**
 * Action evidence component.
 *
 * Registered as its own bundle row so the plugin manager can show it separately
 * from the contract/budget/quality components. It shares the core store and
 * ledger through dsh-info-check's `dshInfoCheckCore` service.
 */

const TOOL_NAME = 'record_action_evidence'

export function createActionEvidenceTool({ enabledFor, budgetStore, ledger }) {
  return {
    name: TOOL_NAME,
    description: '记录本次操作的用户可视“行动依据”：来源、具体条款/章节/参数/规则、对应操作。'
      + '在执行工具调用、改写文档、修改文件等实质操作前，先在对话中用普通正文写“依据：[来源] - [条款] - [操作]”，'
      + '同时调用本工具归档；不要弹卡、不要停下来等用户。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        basis: {
          type: 'array', minItems: 1, maxItems: 12,
          items: {
            type: 'object', additionalProperties: false,
            properties: {
              source: { type: 'string', description: 'skill、文件、文档、包或论文名称。' },
              reference: { type: 'string', description: '具体条款、章节、参数、公式或规则。' },
              action: { type: 'string', description: '这条依据支持的操作。' },
            },
            required: ['source', 'reference', 'action'],
          },
        },
        summary: { type: 'string', description: '可选：一句话说明这组行动依据。' },
        milestone: { type: 'string', description: '可选：所属里程碑。' },
      },
      required: ['basis'],
    },
    output: {
      schema: {
        type: 'object', additionalProperties: false,
        properties: {
          recorded: { type: 'boolean' },
          count: { type: 'number' },
        },
        required: ['recorded', 'count'],
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(args, exec) {
      const agent = exec.agent
      if (agent === undefined) throw new Error('record_action_evidence requires a live agent')
      if (!enabledFor(agent.session)) throw new Error('dsh-info-check is disabled for this conversation')
      const basis = (Array.isArray(args?.basis) ? args.basis : [])
        .filter(item => item !== null && typeof item === 'object')
        .map(item => ({
          source: String(item.source ?? '').trim().slice(0, 240),
          reference: String(item.reference ?? '').trim().slice(0, 800),
          action: String(item.action ?? '').trim().slice(0, 800),
        }))
        .filter(item => item.source !== '' && item.reference !== '' && item.action !== '')
      if (basis.length === 0) throw new Error('at least one complete basis entry is required')
      const summary = typeof args?.summary === 'string' ? args.summary.trim().slice(0, 1200) : ''
      const milestone = typeof args?.milestone === 'string' ? args.milestone.trim().slice(0, 200) : ''
      await budgetStore.recordActionEvidence(agent.session, { basis, summary, milestone })
      await ledger.append(agent.session, `行动依据\n${basis.map(item => `- ${item.source} - ${item.reference} - ${item.action}`).join('\n')}`, {
        type: 'action-evidence',
        count: basis.length,
      }).catch(() => {})
      return { recorded: true, count: basis.length }
    },
    presentCall(args) {
      return {
        card: 'generic',
        title: '行动依据',
        kind: 'other',
        content: [{
          type: 'text',
          text: (Array.isArray(args?.basis) ? args.basis : [])
            .map(item => `依据：${item?.source ?? ''} - ${item?.reference ?? ''} - ${item?.action ?? ''}`)
            .join('\n'),
        }],
      }
    },
  }
}

export const inject = ['tools', 'dshInfoCheckCore']

export function apply(ctx) {
  const core = ctx.dshInfoCheckCore
  if (core === undefined) return
  ctx.effect(() => {
    if (ctx.tools.get?.(TOOL_NAME) !== undefined) return () => {}
    return ctx.tools.register(createActionEvidenceTool(core))
  }, 'dsh-info-check: action evidence tool')
}
