# Changelog / 更新日志

All notable user-facing changes are documented here. DSH compatibility is pinned by `engines.dsh`.

此处记录所有面向用户的重要变更；中文为英文条目的对照翻译。DSH 兼容性由 `engines.dsh` 固定。

## 0.3.4 — 2026-12-02

- Added the task-mode gate: with dsh-info-check enabled, a new task first asks "manage as an engineering task?" through `task_mode_check`. Choosing "manage" starts the task book, budget, milestone, and action-evidence flow; choosing "run directly" keeps plain chat with no task cards or evidence lock, while error retry still applies. The gate denies material tools until the user chooses, and task-mode denials are terminal for error retry.
  - 中文：新增任务模式门禁。启用 dsh-info-check 后，新任务先通过 `task_mode_check` 询问“这次是否作为工程任务管理”。选择“作为任务管理”进入任务书、预算、里程碑与行动依据流程；选择“直接执行”保持普通对话，不弹任务卡、不要求行动依据，但 error retry 仍然生效。用户选择前门禁拒绝实质操作；任务模式拒绝对 error retry 属于终止错误。
- Added "预算的充分使用" (full budget utilization): after the last milestone is accepted and before delivery, the signed budget is compared with the whole-session cost. Below 50% with the audit enabled, the audit deepens its review; otherwise the delivery result lists executable extra checks. Extra spend is capped at 20% of the signed budget; once the cap is reached, extra work stops and only delivery and settlement may continue. When triggered, the delivery card and ledger record the ratio, cap, and remaining allowance; otherwise only the delivery record holds it.
  - 中文：新增“预算的充分使用”。最后一个里程碑验收后、交付前，按“会话总费用 ÷ 签约总预算”比较使用情况。低于 50% 且审计开启时，审计加深审查；审计关闭时，交付结果返回可执行的加强项。额外使用上限为签约总预算的 20%，到上限后停止额外工作，只允许交付与结算。触发时交付卡与台账记录使用率、上限与剩余额度；未触发时只写交付记录。
- Added the separate `dsh-info-check/error-retry` bundle component: every failed tool call gets a retry-first instruction (retry unchanged -> analyze and fix -> change approach or report), with a configurable 2-8 failure limit and exclusions for user cancellations and approval rejections. Action-evidence denials now carry a structured `ACTION_EVIDENCE_REQUIRED` error so the same component can require "record the basis, then retry the identical call".
  - 中文：新增独立的 `dsh-info-check/error-retry` 组件。任何工具失败都先原样重试，再次失败先分析并修正，达到上限后换做法或报告；上限可设 2–8 次，用户取消与审批拒绝不触发。行动依据拒绝带 `ACTION_EVIDENCE_REQUIRED` 结构化错误，组件据此要求“先补记依据，再原样重试同一调用”。
- Debugged the error-retry chain: the stale action-evidence test now asserts the current contract (evidence lives in the task archive, not the ledger timeline), the unused host import was removed, and rejected action-evidence calls carry structured error identity.
  - 中文：调试 error retry 链路：过期测试改为断言当前契约（行动依据只进任务档案，不进台账时间线），移除宿主未使用的导入，行动依据拒绝带结构化错误身份。
- Added an interrupted task state for sessions that stop before delivery or an approved pause, and repaired task 2611291859's persisted state.
  - 中文：新增“已中断”任务状态，用于交付或获准暂停前就结束的会话；并修复任务 2611291859 的持久化状态。
- Action-evidence denials now instruct the agent to record and retry the same tool instead of skipping. Added a pause_task tool and a turn-stopping delivery gate: an active task cannot end before confirm_delivery or an approved pause.
  - 中文：行动依据拒绝时要求 agent 补记依据并原样重试，而不是跳过。新增 `pause_task` 与 turn-stopping 交付门禁：任务未调用 `confirm_delivery` 或未获准暂停前不能结束。
- Task archive entries show a state chip and the contractor session ID; material tools are locked until a fresh action-evidence entry exists, with state-order denials for acceptance, review, delivery, settlement and budget signing.
  - 中文：任务档案显示状态标签与乙方 session ID；没有新的行动依据前锁定实质工具，并对验收、审核、交付、结算与预算签约按状态顺序拒绝。
- Supervisor prompts for later milestones now send only the task book and plan, relying on the same child's retained context instead of resending prior acceptances and reviews.
  - 中文：后续里程碑的监理提示词只发送任务书与计划，复用同一子 agent 的上下文，不再重发此前的验收与审核记录。
- Action evidence stays in the task-archive subentry and is no longer appended to the ledger timeline.
  - 中文：行动依据只保留在任务档案子条目中，不再追加到台账时间线。
- Task archive entries now show a short task title. info_check accepts an optional title; older tasks fall back to a cleaned, truncated first goal line.
  - 中文：任务档案显示短标题；`info_check` 支持可选标题，旧任务回退为清理并截断后的首句目标。
- Settlement and budget reviews now require the live usage-billing measurement and use the task delta from the signed baseline; they fail closed instead of accepting a planned amount when measurement is unavailable.
  - 中文：结算与预算审核要求 usage-billing 实时计量，并使用签约基线后的任务增量；计量不可用时失败关闭，而不是接受计划金额。
- Added a `tools/pre-execute` guard that requires a fresh `record_action_evidence` entry before every material operation, so one milestone summary cannot authorize multiple actions.
  - 中文：新增 `tools/pre-execute` 门禁，每次实质操作前都要求一条新的 `record_action_evidence`，一条里程碑摘要不能授权多次操作。
- `/dsh-info-check status` now reports the effective supervisor and audit switches for diagnosing stale plugin configuration.
  - 中文：`/dsh-info-check status` 现在报告实际生效的监理与审计开关，便于诊断过期插件配置。
- Action evidence is split into the separate `dsh-info-check/action-evidence` bundle component; the shared core service exposes the same store and ledger.
  - 中文：行动依据拆为独立的 `dsh-info-check/action-evidence` 组件；共享核心服务暴露同一份存储与台账。
- User-visible action evidence: before material operations the agent reports `依据：[来源] - [条款/参数] - [操作]` in ordinary text, records the same entries with `record_action_evidence`, archives them as a task-archive subentry, and the audit agent checks the evidence list.
  - 中文：用户可见的行动依据：实质操作前用普通正文写出“依据：[来源] - [条款/参数] - [操作]”，用 `record_action_evidence` 归档同样条目，作为任务档案子条目，并由审计 agent 检查该列表。
- Local HTTP routes now reject cross-origin and mismatched Host requests; standards writes require JSON and return generic errors.
  - 中文：本地 HTTP 路由拒绝跨域与 Host 不匹配的请求；标准写入要求 JSON，并返回通用错误。
- Client peer dependency, icon, and reproducible script gates are declared; duplicate policy/tool registration is handled idempotently.
  - 中文：声明客户端 peer 依赖、图标与可复现脚本门禁；重复的策略/工具注册按幂等处理。
- Situation alignment answers, including boundary confirmations, are treated as a pause inside the task rather than a terminal response; the agent is instructed to continue execution and only end when the task is genuinely complete or the user pauses.
  - 中文：情况对接答复（含边界确认）视为任务内暂停，而不是终止响应；要求 agent 继续执行，只有任务真正完成或用户暂停才结束。
- Added `docs/REFERENCES.md` with verifiable academic citations and explicit notes that the forecast formulas are engineering approximations; added software acknowledgements in `THIRD_PARTY_NOTICES.md`.
  - 中文：新增 `docs/REFERENCES.md`，记录可核验的学术引用，并明确预测公式是工程近似；在 `THIRD_PARTY_NOTICES.md` 增加软件致谢。

## 0.3.3 — 2026-11-27

- Budget execution uses a conversation-header icon that toggles a floating chart window anchored left of the sidebar, so it does not cover the task archive.
  - 中文：预算执行曲线使用会话头部图标开关浮动窗口，停靠在侧边栏左侧，不遮挡任务档案。
- Ordinary tool calls and background bash jobs are hard-limited by the configurable timeout (default 180 seconds); background jobs are killed on expiry. Supervisor/audit subagents are explicitly exempt from this limit.
  - 中文：普通工具调用与后台 bash 任务受可配置超时硬限制（默认 180 秒），到期终止后台任务；监理/审计子 agent 明确不受此限制。

## 0.3.2 — 2026-11-27

- Task archive ledger is now an accordion: opening one task closes the previous one.
  - 中文：任务档案台账改为手风琴：打开一个任务会收起上一个。
- Supervisor signals `accept` / `minor` / `major`: `minor` lets the main agent fix and retry without re-review; `major` requires re-review. Lightweight audit focuses on minor fixes and overlooked details.
  - 中文：监理信号分为 `accept` / `minor` / `major`：`minor` 由主 agent 小修后重试，不再回传监理；`major` 必须重新提交监理。轻量审计聚焦 minor 修改与被忽略的细节。
- Budget plan round 2 keeps the client total and milestone edits; the live chart and budget card no longer reset them during polling.
  - 中文：第 2 轮预算方案保留甲方修改的总预算与里程碑金额；轮询期间实时曲线与预算卡不再重置这些修改。
- Budget chart and task progress bar collapse into a small floating pill and can be reopened instead of being closed permanently.
  - 中文：预算曲线与任务进度条可收起为小浮标并重新打开，而不是永久关闭。
- Main agent emits brief in-chat progress reports during execution, without opening a card.
  - 中文：主 agent 执行中用简短正文汇报进度，不弹卡。
- Configurable tool/background timeout (default 180 seconds) is enforced on ordinary tool calls and background bash jobs; after a timeout the agent stops waiting, diagnoses, and either changes approach or extends the limit. Supervisor/audit subagents are explicitly exempt.
  - 中文：可配置的工具/后台超时（默认 180 秒）作用于普通工具与后台 bash 任务；超时后 agent 停止等待、分析原因，并换做法或临时放宽。监理/审计子 agent 明确豁免。
- Optional supervisor subagent before every milestone acceptance: it reviews the work and evidence against the contract with a fair, independent, autonomous standard; a failed review returns a required-changes list without opening the acceptance card, and a passed review is attached to the card and task archive. One supervisor child is reused per conversation and its id is persisted; when enabled, the delivery/settlement audit switches to lightweight mode.
  - 中文：每个里程碑验收前可选启动独立监理子 agent，按合同以公正、独立、自主的标准审查完成内容与证据；未通过时返回返工清单、不弹验收卡，通过时把结论附到验收卡与任务档案。同一对话复用同一个监理子 agent 并持久化其 id；开启监理后，交付/结算审计自动降为轻量模式。

## 0.3.1 — 2026-11-24

- Task archive entries use a ten-digit task number (`YYMMDDHHmm`) at task start; each task is stored separately with its project contract, milestone budget, acceptance reports, budget reviews, delivery details, ledger timeline, and final settlement financial table. The archive has totals and search.
  - 中文：任务档案在任务开始时生成十位任务编号（`YYMMDDHHmm`）；每个任务独立保存项目合同、里程碑预算、验收报告、预算审核、交付详情、台账时间线与最终结算财务表。档案支持合计与搜索。
- Budget forecast: `forecast_budget` converts milestone difficulty, files, tests, and quality into input/output token estimates using the current model's CNY/MTok prices, with a reserve and confidence band. Round 1 of `confirm_budget` requires the forecast.
  - 中文：预算预测：`forecast_budget` 按当前模型的人民币/百万 token 单价，把里程碑难度、文件数、测试数与质量要求换算为输入/输出 token 估算，并给出备用金与置信区间；`confirm_budget` 第 1 轮必须带预测。
- Task archive tabs: **Ledger**, **Quality standard**, and **Budget standard**. The standard tabs load the local `.dsh-info-check/*-standard.md` files and save edits back to disk.
  - 中文：任务档案标签页：**台账**、**质量标准**、**预算标准**。标准页读取本地 `.dsh-info-check/*-standard.md` 并把修改写回磁盘。
- Boundary guard: `accept_milestone` requires a boundary declaration; a changed boundary is rejected unless a `situation_check(kind=boundary)` was answered in the current milestone window. Silent scope/region relaxation is no longer accepted.
  - 中文：边界门禁：`accept_milestone` 必须声明边界；边界发生变化时，除非当前里程碑窗口内已有 answered 的 `situation_check(kind=boundary)`，否则拒绝验收。不再接受静默放宽范围或地区。
- Global language setting: Auto / Chinese / English applies to settings, the task archive, all plugin panels, progress, and control labels.
  - 中文：全局语言设置：自动 / 中文 / English，作用于设置、任务档案、所有插件面板、进度与控制标签。
- Settings split into **Current** (this conversation's enable switch) and **Global** (persisted defaults) tabs.
  - 中文：设置分为**当前**（本对话开关）与**全局**（持久化默认值）两个标签。
- Optional audit agent: before delivery and settlement cards, a child agent checks the draft claims against the execution transcript and shows a faithful/issues verdict in the card and ledger timeline.
  - 中文：可选审计 agent：交付与结算卡弹出前，由子 agent 对照执行记录核对卡片声明，并在卡片与台账时间线显示“如实/问题”结论。
- Situation alignment SDK: the `situation_check` tool opens a shared-style card with a read-only question, selectable agent suggestions, and a free-form opinion; timeout/close continues with the agent's understanding, and every action is recorded in the task timeline.
  - 中文：情况对接 SDK：`situation_check` 打开统一样式卡片，包含只读问题、可选建议与自由意见；超时/关闭时按 agent 理解继续执行，所有动作写入任务时间线。
- Windows desktop reminders use the browser Notification API, matching `dsh-ui-usage-billing`: the Host queues dialog events, the Client polls and raises a native system notification, with a one-click permission prompt.
  - 中文：Windows 桌面提醒使用浏览器 Notification API，与 `dsh-ui-usage-billing` 一致：Host 排队对话框事件，Client 轮询并弹出系统通知，提供一键授权。
- Task-level live budgeting: budget sign-off records a whole-session cost baseline; `budget-live` returns current cost minus that baseline as `task-delta`, so earlier conversation spend is never charged to the new task.
  - 中文：任务级实时预算：预算签约记录整会话费用基线；`budget-live` 返回当前费用减基线后的 `task-delta`，此前的对话花销不计入新任务。
- Live budget chart: a right-side floating panel plots cumulative actual spend and red dashed cumulative milestone budget thresholds, refreshed from billing with token-estimate fallback.
  - 中文：实时预算曲线：右侧浮动面板绘制累计实际费用与红色虚线里程碑累计预算阈值，从 billing 刷新，失败时回退 token 估算。

## 0.3.0 — 2026-11-20

### Added / 新增

- Engineering-contract workflow: the user is the client and the agent is the contractor.
  - 中文：工程合同流程：用户是甲方，agent 是乙方。
- Task book with goal, quality bar, scope boundaries, and milestones.
  - 中文：任务书包含目标、完成标准、范围边界与里程碑。
- Budget plan card immediately after the task book: one editable total budget plus an editable budget for every milestone, with fixed `m1`/`m2` labels, content-only milestone inputs, direct numeric editing, and inline validation that the milestone sum cannot exceed the total. The remainder is shown as reserve budget.
  - 中文：任务书之后紧接着预算方案卡：一个可编辑总预算加每个里程碑可编辑预算，固定 `m1`/`m2` 标签，里程碑只填内容，数字直接编辑，并内联校验里程碑合计不超过总预算；余额显示为备用预算。
- Budget usage uses a line-by-line text/data grid and shows the milestone's initial budget directly above cumulative spend; adding budget is a choice inside the card, with the amount input shown only when selected.
  - 中文：预算使用以逐行文本/数据网格展示，并在累计花费上方显示该里程碑初始预算；追加预算作为卡内选项，选中后才显示金额输入。
- Budget settlement is a financial-report table.
  - 中文：预算结算是财务报表式表格。
- Budget amounts are CNY; actual usage comes from `@kenz1117/dsh-ui-usage-billing` when installed, otherwise from a token-usage estimate read from the session log.
  - 中文：预算以人民币计；实际使用优先来自环境中提供的 `@kenz1117/dsh-ui-usage-billing`，否则读取会话日志的 token 估算。
- Two-round budget confirmation: the user confirms the first plan, the agent rethinks and explains adjustments, then the user confirms the signed plan.
  - 中文：预算两轮确认：用户确认第 1 轮方案，agent 重新思考并说明调整，用户再次确认后才签约。
- Budget sign-off: quote, breakdown, assumptions, risks, negotiation, and a signed initial budget before execution.
  - 中文：预算签约：报价、分解、假设、风险、协商，执行前签署初始预算。
- Milestone budget review: cumulative spend, remaining budget, extra requests, approval/denial, and pause.
  - 中文：里程碑预算审核：累计花费、剩余预算、追加请求、批准/拒绝与暂停。
- Final budget settlement with a client rating.
  - 中文：最终预算结算，由甲方评价。
- Learned budget standard, injected into later task instructions.
  - 中文：学习得到的预算标准，注入后续任务说明。
- Complete workflow flowchart in `docs/FLOW.md`.
  - 中文：`docs/FLOW.md` 中的完整流程图。

### Changed / 变更

- Acceptance and budget review are separate gates: accept a milestone, then review its budget before the next milestone.
  - 中文：验收与预算审核是两个独立门禁：先验收里程碑，再审核其预算，才能进入下一里程碑。
- Milestones and their budget are locked to the confirmed plan.
  - 中文：里程碑及其预算锁定为已确认方案。

## 0.2.2 — 2026-11-18

### Added / 新增

- Task progress bar above the message box: one line-drawn stone tablet per milestone, per-conversation state, hover titles, reset/dismiss, and hiding after delivery.
  - 中文：消息框上方的任务进度条：每个里程碑一块线描石碑，按对话保存状态，悬停显示标题，可重置/关闭，交付后隐藏。
- Task retrospectives written to one local file, with a short summary returned at delivery.
  - 中文：任务复盘写入单个本地文件，交付时返回简短摘要。
- A maintained user quality standard, regenerated from completed reviews and injected into later tasks.
  - 中文：维护式用户质量标准，由已完成复盘再生成，并注入后续任务。
- A free-form quality-standard input in Settings, saved into `.dsh-info-check/quality-standard.md`.
  - 中文：设置中的自由质量标准输入，保存到 `.dsh-info-check/quality-standard.md`。
- File-location links in Settings for the ledger, retrospective, and quality standard.
  - 中文：设置中提供台账、复盘与质量标准的文件位置链接。
- Offline installation self-check and a smaller install smoke test.
  - 中文：离线安装自检与更小的安装烟雾测试。
- Supervision mode: strict checks or advisory.
  - 中文：监督方式：严格门禁或仅提醒。

### Changed / 变更

- A confirmed milestone plan stays fixed for the rest of the task.
  - 中文：已确认的里程碑计划在任务剩余期间固定。
- Acceptance must reference a newly changed deliverable; finished work cannot be batch-accepted as later milestones.
  - 中文：验收必须引用新修改的交付物；已完成工作不能当作后续里程碑批量验收。
- Milestone acceptance no longer interrupts the conversation.
  - 中文：里程碑验收不再中断对话。

### Fixed / 修复

- Historical sessions no longer fail to load when progress projection data is malformed.
  - 中文：进度投影数据损坏时，历史会话不再加载失败。
- Settings file-location actions now open reliably.
  - 中文：设置里的文件位置操作现在能可靠打开。
- Progress and retrospective counts stay consistent after edits, retries, and reloads.
  - 中文：编辑、重试与重载后，进度与复盘计数保持一致。

### Future / 未来

- Broader visual regression coverage.
  - 中文：更广的视觉回归覆盖。
- More cross-platform checks.
  - 中文：更多跨平台检查。
- Optional task-list integration for teams that already track work there.
  - 中文：为已有任务清单的团队提供可选集成。

## 0.2.1 — 2026-11-16

- Detail questions: option toggles, free-form “Other” input, and auto-growing answer boxes.
  - 中文：细节问题：选项可切换、自由填写“其他”，答案框自动增高。
- Milestone acceptance: pause task and result-file links.
  - 中文：里程碑验收：暂停任务与结果文件链接。
- Milestone confirmation shows the milestone id and title.
  - 中文：里程碑确认显示里程碑 id 与标题。
- Top-right X means skip, not cancel.
  - 中文：右上角 X 表示跳过，不是取消。
