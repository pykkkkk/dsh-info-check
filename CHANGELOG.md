# Changelog

All notable user-facing changes are documented here. DSH compatibility is
pinned by `engines.dsh`.

## 0.3.4 — unreleased (local, not published)

- Added the task-mode gate: with dsh-info-check enabled, a new task first asks "manage as an engineering task?" through `task_mode_check`. Choosing "manage" starts the task book, budget, milestone, and action-evidence flow; choosing "run directly" keeps plain chat with no task cards or evidence lock, while error retry still applies. The gate denies material tools until the user chooses, and task-mode denials are terminal for error retry.
- Added "预算的充分使用" (full budget utilization): after the last milestone is accepted and before delivery, the signed budget is compared with the whole-session cost. Below 50% with the audit enabled, the audit deepens its review; otherwise the delivery result lists executable extra checks. Extra spend is capped at 20% of the signed budget; once the cap is reached, extra work stops and only delivery and settlement may continue. When triggered, the delivery card and ledger record the ratio, cap, and remaining allowance; otherwise only the delivery record holds it.

- Added the separate `dsh-info-check/error-retry` bundle component: every failed tool call gets a retry-first instruction (retry unchanged -> analyze and fix -> change approach or report), with a configurable 2-8 failure limit and exclusions for user cancellations and approval rejections. Action-evidence denials now carry a structured `ACTION_EVIDENCE_REQUIRED` error so the same component can require "record the basis, then retry the identical call".
- Debugged the error-retry chain: the stale action-evidence test now asserts the current contract (evidence lives in the task archive, not the ledger timeline), the unused host import was removed, and rejected action-evidence calls carry structured error identity.

- Added an interrupted task state for sessions that stop before delivery or an approved pause, and repaired task 2611291859's persisted state.

- Action-evidence denials now instruct the agent to record and retry the same tool instead of skipping. Added a pause_task tool and a turn-stopping delivery gate: an active task cannot end before confirm_delivery or an approved pause.

- Task archive entries show a state chip and the contractor session ID; material tools are locked until a fresh action-evidence entry exists, with state-order denials for acceptance, review, delivery, settlement and budget signing.

- Supervisor prompts for later milestones now send only the task book and plan, relying on the same child's retained context instead of resending prior acceptances and reviews.
- Action evidence stays in the task-archive subentry and is no longer appended to the ledger timeline.

- Task archive entries now show a short task title. info_check accepts an optional title; older tasks fall back to a cleaned, truncated first goal line.

- Settlement and budget reviews now require the live usage-billing measurement and use the task delta from the signed baseline; they fail closed instead of accepting a planned amount when measurement is unavailable.
- Added a `tools/pre-execute` guard that requires a fresh `record_action_evidence` entry before every material operation, so one milestone summary cannot authorize multiple actions.
- `/dsh-info-check status` now reports the effective supervisor and audit switches for diagnosing stale plugin configuration.

- Action evidence is split into the separate `dsh-info-check/action-evidence` bundle component; the shared core service exposes the same store and ledger.
- User-visible action evidence: before material operations the agent reports `依据：[来源] - [条款/参数] - [操作]` in ordinary text, records the same entries with `record_action_evidence`, archives them as a task-archive subentry, and the audit agent checks the evidence list.
- Local HTTP routes now reject cross-origin and mismatched Host requests; standards writes require JSON and return generic errors.
- Client peer dependency, icon, and reproducible script gates are declared; duplicate policy/tool registration is handled idempotently.
- Situation alignment answers, including boundary confirmations, are treated as a pause inside the task rather than a terminal response; the agent is instructed to continue execution and only end when the task is genuinely complete or the user pauses.
- Added `docs/REFERENCES.md` with verifiable academic citations and explicit notes that the forecast formulas are engineering approximations; added software acknowledgements in `THIRD_PARTY_NOTICES.md`.

## 0.3.3 — 2026-11-27

- Budget execution uses a conversation-header icon that toggles a floating chart window anchored left of the sidebar, so it does not cover the task archive.
- Ordinary tool calls and background bash jobs are hard-limited by the configurable timeout (default 180 seconds); background jobs are killed on expiry. Supervisor/audit subagents are explicitly exempt from this limit.

## 0.3.2 — 2026-11-27

- Task archive ledger is now an accordion: opening one task closes the previous one.
- Supervisor signals `accept` / `minor` / `major`: `minor` lets the main agent fix and retry without re-review; `major` requires re-review. Lightweight audit focuses on minor fixes and overlooked details.
- Budget plan round 2 keeps the client total and milestone edits; the live chart and budget card no longer reset them during polling.
- Budget chart and task progress bar collapse into a small floating pill and can be reopened instead of being closed permanently.
- Main agent emits brief in-chat progress reports during execution, without opening a card.
- Configurable tool/background timeout (default 180 seconds) is enforced on ordinary tool calls and background bash jobs; after a timeout the agent stops waiting, diagnoses, and either changes approach or extends the limit. Supervisor/audit subagents are explicitly exempt.
- Optional supervisor subagent before every milestone acceptance: it reviews the work and evidence against the contract with a fair, independent, autonomous standard; a failed review returns a required-changes list without opening the acceptance card, and a passed review is attached to the card and task archive. One supervisor child is reused per conversation and its id is persisted; when enabled, the delivery/settlement audit switches to lightweight mode.

## 0.3.1 — 2026-11-24

- Task archive entries use a ten-digit task number (`YYMMDDHHmm`) at task start; each task is stored separately with its project contract, milestone budget, acceptance reports, budget reviews, delivery details, ledger timeline, and final settlement financial table. The archive has totals and search.
- Budget forecast: `forecast_budget` converts milestone difficulty, files, tests, and quality into input/output token estimates using the current model's CNY/MTok prices, with a reserve and confidence band. Round 1 of `confirm_budget` requires the forecast.
- Task archive tabs: **Ledger**, **Quality standard**, and **Budget standard**. The standard tabs load the local `.dsh-info-check/*-standard.md` files and save edits back to disk.
- Boundary guard: `accept_milestone` requires a boundary declaration; a changed boundary is rejected unless a `situation_check(kind=boundary)` was answered in the current milestone window. Silent scope/region relaxation is no longer accepted.
- Global language setting: Auto / Chinese / English applies to settings, the task archive, all plugin panels, progress, and control labels.
- Settings split into **Current** (this conversation's enable switch) and **Global** (persisted defaults) tabs.
- Optional audit agent: before delivery and settlement cards, a child agent checks the draft claims against the execution transcript and shows a faithful/issues verdict in the card and ledger timeline.
- Situation alignment SDK: the `situation_check` tool opens a shared-style card with a read-only question, selectable agent suggestions, and a free-form opinion; timeout/close continues with the agent's understanding, and every action is recorded in the task timeline.
- Windows desktop reminders use the browser Notification API, matching `dsh-ui-usage-billing`: the Host queues dialog events, the Client polls and raises a native system notification, with a one-click permission prompt.
- Task-level live budgeting: budget sign-off records a whole-session cost baseline; `budget-live` returns current cost minus that baseline as `task-delta`, so earlier conversation spend is never charged to the new task.
- Live budget chart: a right-side floating panel plots cumulative actual spend and red dashed cumulative milestone budget thresholds, refreshed from billing with token-estimate fallback.

## 0.3.0 — 2026-11-20

### Added

- Engineering-contract workflow: the user is the client and the agent is the
  contractor.
- Task book with goal, quality bar, scope boundaries, and milestones.
- Budget plan card immediately after the task book: one editable total budget
  plus an editable budget for every milestone, with fixed `m1`/`m2` labels,
  content-only milestone inputs, direct numeric editing, and inline validation
  that the milestone sum cannot exceed the total. The remainder is shown as
  reserve budget.
- Budget usage uses a line-by-line text/data grid and shows the milestone's
  initial budget directly above cumulative spend; adding budget is a choice
  inside the card, with the amount input shown only when selected.
- Budget settlement is a financial-report table.
- Budget amounts are CNY; actual usage comes from
  `@kenz1117/dsh-ui-usage-billing` when installed, otherwise from a token-usage
  estimate read from the session log.
- Two-round budget confirmation: the user confirms the first plan, the agent
  rethinks and explains adjustments, then the user confirms the signed plan.
- Budget sign-off: quote, breakdown, assumptions, risks, negotiation, and a
  signed initial budget before execution.
- Milestone budget review: cumulative spend, remaining budget, extra requests,
  approval/denial, and pause.
- Final budget settlement with a client rating.
- Learned budget standard, injected into later task instructions.
- Complete workflow flowchart in `docs/FLOW.md`.

### Changed

- Acceptance and budget review are separate gates: accept a milestone, then
  review its budget before the next milestone.
- Milestones and their budget are locked to the confirmed plan.

## 0.2.2 — 2026-11-18

### Added

- Task progress bar above the message box: one line-drawn stone tablet per
  milestone, per-conversation state, hover titles, reset/dismiss, and hiding
  after delivery.
- Task retrospectives written to one local file, with a short summary returned
  at delivery.
- A maintained user quality standard, regenerated from completed reviews and
  injected into later tasks.
- A free-form quality-standard input in Settings, saved into
  `.dsh-info-check/quality-standard.md`.
- File-location links in Settings for the ledger, retrospective, and quality
  standard.
- Offline installation self-check and a smaller install smoke test.
- Supervision mode: strict checks or advisory.

### Changed

- A confirmed milestone plan stays fixed for the rest of the task.
- Acceptance must reference a newly changed deliverable; finished work cannot
  be batch-accepted as later milestones.
- Milestone acceptance no longer interrupts the conversation.

### Fixed

- Historical sessions no longer fail to load when progress projection data is
  malformed.
- Settings file-location actions now open reliably.
- Progress and retrospective counts stay consistent after edits, retries, and
  reloads.

### Future

- Broader visual regression coverage.
- More cross-platform checks.
- Optional task-list integration for teams that already track work there.

## 0.2.1 — 2026-11-16

- Detail questions: option toggles, free-form “Other” input, and auto-growing
  answer boxes.
- Milestone acceptance: pause task and result-file links.
- Milestone confirmation shows the milestone id and title.
- Top-right X means skip, not cancel.
