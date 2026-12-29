/**
 * Task-mode helpers: a DIC conversation either runs as an engineering
 * contract ("managed") or as plain chat with error retry only ("direct").
 *
 * The mode is asked once per new task. In managed mode a contract task is
 * active until settlement, pause or interruption. In direct mode there is no
 * task boundary, so a new user turn asks again.
 */

export const TASK_MODE_ID = 'task-mode'
export const MANAGED_MODE = 'managed'
export const DIRECT_MODE = 'direct'
export const MANAGED_LABEL = '作为任务管理（推荐）'
export const DIRECT_LABEL = '直接执行'

/** Normalize a stored mode value; anything unknown reads as "not chosen". */
export function normalizeMode(value) {
  return value === MANAGED_MODE || value === DIRECT_MODE ? value : null
}

/** A contract task is active until settlement, pause or interruption. */
export function activeContract(state) {
  if (state === null || typeof state !== 'object') return false
  if (typeof state.taskBook !== 'string' || state.taskBook === '') return false
  if (state.settlement !== null && state.settlement !== undefined) return false
  if (state.paused !== null && state.paused !== undefined) return false
  if (state.interrupted !== null && state.interrupted !== undefined) return false
  return true
}

/**
 * Managed flow is allowed in managed mode, and for legacy contracts created
 * before the mode field existed (while that contract is still active).
 */
export function isManaged(state) {
  const mode = normalizeMode(state?.mode)
  if (mode !== null) return mode === MANAGED_MODE
  return activeContract(state)
}

/** Whether this call must ask "manage as a task?" before doing anything. */
export function needsTaskMode(state, turn) {
  const mode = normalizeMode(state?.mode)
  // A managed task already in progress owns its contract. Before the task book
  // exists, the mode choice covers the rest of the turn it was made in, so a
  // managed session can reach info_check and create its task book. A later turn
  // without an active contract starts a new task and asks again.
  if (mode === MANAGED_MODE && activeContract(state)) return false
  if (mode === MANAGED_MODE || mode === DIRECT_MODE) {
    const current = Number(turn)
    const chosen = Number(state?.modeTurn)
    if (!Number.isFinite(current) || !Number.isFinite(chosen)) return false
    return current > chosen
  }
  return !activeContract(state)
}
