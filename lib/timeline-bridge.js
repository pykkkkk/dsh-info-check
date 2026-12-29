/**
 * Mirror DIC phases and milestones into the experimental Timeline task tree.
 *
 * The DIC task archive stays the source of truth. When Timeline is enabled, DIC
 * writes one tree per DIC task whose top-level tasks are:
 * - `dic:brief`: 确定任务书和预算 (task book + two budget rounds + signing)
 * - `dic-<milestone>`: each milestone and its acceptance
 * - `dic:delivery`: 交付验收 (final delivery confirmation)
 * Timeline is an optional experimental plugin: every failure here is logged and
 * never blocks the DIC flow.
 */
import { isManaged } from './task-mode.js'

export const TIMELINE_TASK_PREFIX = 'dic-'
export const TIMELINE_BRIEF_TASK_ID = 'dic:brief'
export const TIMELINE_DELIVERY_TASK_ID = 'dic:delivery'
export const TIMELINE_BRIEF_TITLE = '任务书+预算'
export const TIMELINE_DELIVERY_TITLE = '交付验收'

const DONE_DECISIONS = new Set(['accepted', 'timeout', 'skipped'])
const DELIVERED_DECISIONS = new Set(['confirmed', 'timeout', 'skipped'])
const MAX_TITLE = 120
const MAX_DESCRIPTION = 320
const MAX_NOTE = 400
const MAX_DETAILS = 4000
const MAX_TASK_ID = 80

function text(value, limit) {
  const raw = value === undefined || value === null ? '' : String(value)
  return raw.trim().slice(0, limit)
}

/** Stable Timeline task id for one DIC milestone. */
export function timelineTaskId(milestoneId) {
  const raw = text(milestoneId, MAX_TASK_ID)
  return text(`${TIMELINE_TASK_PREFIX}${raw === '' ? 'milestone' : raw}`, MAX_TASK_ID)
}

/** Validate and normalize the milestone list used by DIC and Timeline. */
export function normalizeMilestones(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const result = []
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue
    const id = text(item.id, MAX_TASK_ID)
    if (id === '' || seen.has(id)) continue
    const title = text(item.title, MAX_TITLE) || id
    const amount = Number(item.amount)
    seen.add(id)
    result.push({
      id,
      title,
      ...(Number.isFinite(amount) && amount >= 0 ? { amount } : {}),
    })
  }
  return result
}

/** Description of the DIC task tree; the contract id is its stable marker. */
export function timelineTreeDescription(state) {
  const source = state !== null && typeof state === 'object' ? state : {}
  const taskNumber = text(source.taskNumber, 40)
  const contractId = text(source.contractId, 80)
  const head = taskNumber === '' ? 'DIC 任务' : `DIC 任务 ${taskNumber}`
  const description = contractId === '' ? head : `${head}（${contractId}）`
  return text(description, MAX_DESCRIPTION)
}

function matchMilestone(milestones, value) {
  const needle = text(value, 200)
  if (needle === '') return undefined
  const byId = milestones.find(item => item.id === needle)
  if (byId !== undefined) return byId
  return milestones.find(item => item.title === needle)
}

function latestAcceptanceByMilestone(milestones, acceptances) {
  const latest = new Map()
  if (!Array.isArray(acceptances)) return latest
  for (const item of acceptances) {
    if (item === null || typeof item !== 'object') continue
    const milestone = matchMilestone(milestones, item.milestone)
    if (milestone === undefined) continue
    latest.set(milestone.id, item)
  }
  return latest
}

function acceptanceDetails(item) {
  if (item === null || typeof item !== 'object') return ''
  const parts = []
  if (text(item.summary, 2000) !== '') parts.push(`完成：${text(item.summary, 2000)}`)
  if (text(item.evidence, 2000) !== '') parts.push(`验证：${text(item.evidence, 2000)}`)
  if (text(item.gaps, 1000) !== '') parts.push(`风险：${text(item.gaps, 1000)}`)
  const files = Array.isArray(item.files)
    ? item.files.map(file => text(file, 300)).filter(Boolean)
    : []
  if (files.length > 0) parts.push(`文件：${files.join('、')}`)
  return text(parts.join('\n'), MAX_DETAILS)
}

function deliveryDetails(item) {
  if (item === null || typeof item !== 'object') return ''
  const parts = []
  if (text(item.completion, 2000) !== '') parts.push(`完成：${text(item.completion, 2000)}`)
  if (text(item.delivered, 2000) !== '') parts.push(`交付：${text(item.delivered, 2000)}`)
  if (text(item.gaps, 1000) !== '') parts.push(`风险：${text(item.gaps, 1000)}`)
  if (text(item.evidence, 1000) !== '') parts.push(`验证：${text(item.evidence, 1000)}`)
  return text(parts.join('\n'), MAX_DETAILS)
}

function pausedNote(paused) {
  const reason = text(paused?.reason, 300)
  return text(reason === '' ? '任务已暂停。' : `任务已暂停：${reason}`, MAX_NOTE)
}

function interruptedNote(interrupted) {
  const reason = text(interrupted?.reason, 300)
  return text(reason === '' ? '任务已中断，等待恢复。' : `任务已中断：${reason}`, MAX_NOTE)
}

function deliveryDoneNote(item) {
  if (item?.decision === 'timeout') return '交付确认超时，按确认处理。'
  if (item?.decision === 'skipped') return '交付步骤已跳过，按确认处理。'
  return '交付已确认。'
}

function milestoneDescription(milestone) {
  let description = `DIC 里程碑 ${milestone.id}：${milestone.title}`
  if (milestone.amount !== undefined) {
    description += ` · 预算 ¥${milestone.amount}`
  }
  return text(description, MAX_DESCRIPTION)
}

/**
 * Compute the Timeline task state that mirrors the current DIC task state.
 * Phases and milestones are top-level tasks; group semantics stay Timeline's.
 */
export function desiredTasks({ milestones, state, override } = {}) {
  const list = normalizeMilestones(milestones)
  if (list.length === 0) return []
  const source = state !== null && typeof state === 'object' ? state : {}
  const paused = override?.paused !== undefined
    ? override.paused
    : (source.paused ?? null)
  const interrupted = override?.interrupted !== undefined
    ? override.interrupted
    : (source.interrupted ?? null)
  const latest = latestAcceptanceByMilestone(list, source.acceptances)
  const done = new Set()
  const pausedByAcceptance = new Set()
  for (const [id, item] of latest) {
    if (DONE_DECISIONS.has(item?.decision)) done.add(id)
    else if (item?.decision === 'paused') pausedByAcceptance.add(id)
  }
  const delivered = source.delivery !== null
    && source.delivery !== undefined
    && typeof source.delivery === 'object'
    && DELIVERED_DECISIONS.has(source.delivery.decision)
  const signed = source.signed === true || delivered
  const pendingReview = source.pendingReview ?? null
  const current = list.find(item => !done.has(item.id))
  const allAccepted = current === undefined

  let briefStatus = 'active'
  let briefNote = '任务书已确认，等待预算方案与签约。'
  if (delivered || signed) {
    briefStatus = 'done'
    briefNote = '任务书与预算已确认并签约。'
  } else if (paused !== null && paused !== undefined) {
    briefStatus = 'paused'
    briefNote = pausedNote(paused)
  } else if (interrupted !== null && interrupted !== undefined) {
    briefStatus = 'blocked'
    briefNote = interruptedNote(interrupted)
  }
  const tasks = [{
    id: TIMELINE_BRIEF_TASK_ID,
    title: TIMELINE_BRIEF_TITLE,
    description: 'DIC 阶段任务：任务书确认与两轮预算签约。',
    status: briefStatus,
    note: briefNote,
    details: '',
  }]

  for (const milestone of list) {
    const id = timelineTaskId(milestone.id)
    const isDone = delivered || done.has(milestone.id)
    const isCurrent = !delivered && signed && current !== undefined && current.id === milestone.id
    let status
    let note
    let details = ''
    if (isDone) {
      status = 'done'
      const acceptance = latest.get(milestone.id)
      note = text(acceptance?.summary, MAX_NOTE) || '里程碑已验收通过。'
      details = acceptanceDetails(acceptance)
    } else if (isCurrent) {
      if (paused !== null && paused !== undefined) {
        status = 'paused'
        note = pausedNote(paused)
      } else if (interrupted !== null && interrupted !== undefined) {
        status = 'blocked'
        note = interruptedNote(interrupted)
      } else if (pausedByAcceptance.has(milestone.id)) {
        status = 'paused'
        note = '用户在验收时暂停了任务。'
      } else if (pendingReview !== null && pendingReview !== undefined) {
        status = 'blocked'
        note = text(`等待预算审核（review_budget）：${String(pendingReview)}。`, MAX_NOTE)
      } else if (signed) {
        status = 'active'
        note = '当前里程碑，进行中；完成后调用 accept_milestone 验收。'
      } else {
        status = 'pending'
        note = '预算待签约，暂未开始。'
      }
    } else {
      status = 'pending'
      note = signed ? '待开始。' : '预算待签约，暂未开始。'
    }
    tasks.push({
      id,
      title: text(`验收${milestone.id}`, MAX_TITLE) || milestone.id,
      description: milestoneDescription(milestone),
      status,
      note,
      details,
    })
  }

  let deliveryStatus = 'pending'
  let deliveryNote = '待所有里程碑验收后开始。'
  let deliveryDetail = ''
  if (delivered) {
    deliveryStatus = 'done'
    deliveryNote = deliveryDoneNote(source.delivery)
    deliveryDetail = deliveryDetails(source.delivery)
  } else if (allAccepted) {
    if (paused !== null && paused !== undefined) {
      deliveryStatus = 'paused'
      deliveryNote = pausedNote(paused)
    } else if (interrupted !== null && interrupted !== undefined) {
      deliveryStatus = 'blocked'
      deliveryNote = interruptedNote(interrupted)
    } else if (pendingReview !== null && pendingReview !== undefined) {
      deliveryStatus = 'blocked'
      deliveryNote = text(`等待预算审核（review_budget）：${String(pendingReview)}。`, MAX_NOTE)
    } else if (source.delivery !== null
      && source.delivery !== undefined
      && typeof source.delivery === 'object'
      && source.delivery.decision === 'adjust') {
      deliveryStatus = 'active'
      deliveryNote = '交付确认被要求调整，待重新提交（confirm_delivery）。'
    } else {
      deliveryStatus = 'active'
      deliveryNote = '里程碑全部完成，等待交付确认（confirm_delivery）。'
    }
  }
  tasks.push({
    id: TIMELINE_DELIVERY_TASK_ID,
    title: TIMELINE_DELIVERY_TITLE,
    description: 'DIC 阶段任务：里程碑全部完成后的交付确认。',
    status: deliveryStatus,
    note: deliveryNote,
    details: deliveryDetail,
  })
  return tasks
}

function isDicOwnedTaskId(id) {
  return id === TIMELINE_BRIEF_TASK_ID
    || id === TIMELINE_DELIVERY_TASK_ID
    || id.startsWith(TIMELINE_TASK_PREFIX)
}

/**
 * Diff the current Timeline tasks against the DIC mirror state.
 * Group tasks keep their derived status; their note and details still sync.
 */
export function planTaskPatches(tasks, desired) {
  const list = Array.isArray(tasks)
    ? tasks.filter(task => task !== null && typeof task === 'object' && typeof task.id === 'string')
    : []
  const byId = new Map(list.map(task => [task.id, task]))
  const desiredIds = new Set()
  const patches = []
  for (const want of Array.isArray(desired) ? desired : []) {
    if (want === null || typeof want !== 'object' || typeof want.id !== 'string' || want.id === '') continue
    if (desiredIds.has(want.id)) continue
    desiredIds.add(want.id)
    const have = byId.get(want.id)
    if (have === undefined) {
      patches.push({
        id: want.id,
        title: want.title,
        description: want.description,
        status: want.status,
        ...(want.note === undefined || want.note === '' ? {} : { note: want.note }),
        ...(want.details === undefined || want.details === '' ? {} : { details: want.details }),
      })
      continue
    }
    const group = list.some(child => child.parent === want.id && child.status !== 'retired')
    const patch = { id: want.id }
    let changed = false
    if ((have.title ?? '') !== want.title) {
      patch.title = want.title
      changed = true
    }
    if ((have.description ?? '') !== want.description) {
      patch.description = want.description
      changed = true
    }
    if ((have.note ?? '') !== (want.note ?? '')) {
      patch.note = want.note ?? ''
      changed = true
    }
    if ((have.details ?? '') !== (want.details ?? '')) {
      patch.details = want.details ?? ''
      changed = true
    }
    if (!group && have.status !== want.status) {
      patch.status = want.status
      if (want.note === undefined || want.note === '') patch.note = 'DIC 任务状态更新。'
      changed = true
    }
    if (changed) patches.push(patch)
  }
  for (const task of list) {
    if (!isDicOwnedTaskId(task.id)) continue
    if (desiredIds.has(task.id) || task.status === 'retired') continue
    patches.push({
      id: task.id,
      status: 'retired',
      subtree: true,
      note: 'DIC 任务节点已移出计划。',
    })
  }
  return patches
}

/**
 * Create the optional bridge between DIC task state and Timeline.
 * @param {object} options - plugin dependencies.
 * @param {object} options.ctx - plugin context with `tools` and optional `timeline`.
 * @param {object} options.budgetStore - DIC budget store.
 */
export function createTimelineBridge({ ctx, budgetStore }) {
  let sequence = 0

  function timelineService() {
    try {
      return ctx.get?.('timeline')
    } catch {
      return undefined
    }
  }

  function resolveTool(agent, name) {
    try {
      const visible = ctx.tools?.get?.(name, agent)
      if (visible !== undefined) return { mode: 'batch', definition: visible }
    } catch {
      // A PTC tool root exposes only its program entry; try registrations below.
    }
    try {
      const registered = ctx.tools?.getRegistration?.(name, agent)
      if (registered !== undefined) return { mode: 'direct', definition: registered }
    } catch {
      // A missing registry or scope means Timeline is unavailable.
    }
    return undefined
  }

  function available(agent) {
    const session = agent?.session
    if (session === undefined) return false
    const timeline = timelineService()
    if (timeline === undefined || typeof timeline.stateOf !== 'function') return false
    if (typeof timeline.available === 'function') {
      try {
        if (timeline.available(session) !== true) return false
      } catch {
        return false
      }
    }
    if (typeof ctx.tools?.execute !== 'function' && typeof ctx.tools?.getRegistration !== 'function') return false
    return resolveTool(agent, 'timeline_tasks') !== undefined
      && resolveTool(agent, 'timeline_tree') !== undefined
  }

  async function runTool(agent, name, args, signal) {
    const callId = `dic:${String(agent.session.id)}:${name}:${Date.now().toString(36)}:${++sequence}`
    const resolved = resolveTool(agent, name)
    if (resolved?.mode === 'direct') {
      const value = await resolved.definition.execute(args, {
        callId,
        name,
        arguments: args,
        agent,
        signal: signal ?? new AbortController().signal,
        rootCallId: callId,
        deferContext() {},
        concludeTurn() {},
      })
      const rendered = typeof resolved.definition.output?.render === 'function'
        ? resolved.definition.output.render(args, value)
        : []
      const content = Array.isArray(rendered)
        ? rendered.map(block => (typeof block?.text === 'string' ? block.text : '')).join('')
        : ''
      return { isError: false, content, value }
    }
    const batch = await ctx.tools.execute({
      calls: [{ type: 'tool-call', id: callId, name, arguments: JSON.stringify(args) }],
      signal: signal ?? new AbortController().signal,
      agent,
    })
    const first = Array.isArray(batch?.results) ? batch.results[0] : undefined
    const result = first?.result
    const content = Array.isArray(result?.content)
      ? result.content.map(block => (typeof block?.text === 'string' ? block.text : '')).join('')
      : ''
    let value
    try {
      value = content === '' ? undefined : JSON.parse(content)
    } catch {
      value = undefined
    }
    return { isError: result?.isError === true, content, value }
  }

  /**
   * Bring the Timeline tree in line with the current DIC state.
   * @param {object} agent - live agent owning the session.
   * @param {object} [options] - explicit milestones (before signing), overrides and signal.
   * @returns {Promise<object>} a small result for tests and diagnostics.
   */
  async function sync(agent, options = {}) {
    try {
      const session = agent?.session
      if (session === undefined) return { synced: false, reason: 'no-session' }
      if (!available(agent)) return { synced: false, reason: 'timeline-unavailable' }
      const timeline = timelineService()
      const loaded = await budgetStore?.load?.(session)
      if (loaded === undefined || loaded === null) return { synced: false, reason: 'no-task' }
      const state = loaded.state ?? {}
      if (typeof state.taskBook !== 'string' || state.taskBook === '') {
        return { synced: false, reason: 'no-task' }
      }
      if (!isManaged(state)) return { synced: false, reason: 'direct-mode' }
      const milestones = normalizeMilestones(options.milestones ?? state.initial?.milestones)
      if (milestones.length === 0) return { synced: false, reason: 'no-milestones' }
      const readTrees = () => {
        const view = timeline.stateOf(session)?.view
        return Array.isArray(view?.trees) ? view.trees : []
      }
      const marker = text(state.contractId, 80) || text(state.taskNumber, 40) || String(session.id)
      const findTree = trees => trees.find(
        tree => typeof tree?.description === 'string' && tree.description.includes(marker),
      )
      let tree = findTree(readTrees())
      if (tree === undefined) {
        const created = await runTool(agent, 'timeline_tree', {
          action: 'start',
          title: text(state.taskTitle, MAX_TITLE) || 'DIC 任务',
          description: timelineTreeDescription(state),
        }, options.signal)
        if (created.isError) {
          throw new Error(created.content === '' ? 'Timeline task tree creation failed' : created.content)
        }
        const trees = readTrees()
        tree = findTree(trees)
        if (tree === undefined && typeof created.value?.activeTree === 'string') {
          tree = trees.find(item => item.id === created.value.activeTree)
        }
        if (tree === undefined) throw new Error('Timeline task tree could not be located after creation')
      }
      const desired = desiredTasks({ milestones, state, override: options.override })
      const patches = planTaskPatches(tree.tasks, desired)
      if (patches.length === 0) return { synced: true, tree: tree.id, patches: 0 }
      const updated = await runTool(agent, 'timeline_tasks', { tree: tree.id, tasks: patches }, options.signal)
      if (updated.isError) {
        throw new Error(updated.content === '' ? 'Timeline task update failed' : updated.content)
      }
      return { synced: true, tree: tree.id, patches: patches.length }
    } catch (error) {
      try {
        ctx.logger?.warn?.('[dsh-info-check] Timeline sync failed: %o', error)
      } catch {
        // Logging must never break the DIC flow.
      }
      return {
        synced: false,
        reason: 'failed',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  return { sync, available }
}
