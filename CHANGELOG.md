# Changelog / 更新日志

All notable user-facing changes are documented here. DSH compatibility is pinned by `engines.dsh`.

此处记录所有面向用户的重要变更；中文为英文条目的对照翻译。DSH 兼容性由 `engines.dsh` 固定。

## 0.4.0 — 2026-12-30

Aligned the package version with DSH 0.4, moved global settings to the DSH plugin page, and declared compatibility with DSH 0.4.0.
版本与 DSH 0.4 对齐，全局设置迁移到 DSH 插件页，并声明兼容 DSH 0.4.0。

### 新增 / Added

- Global settings moved to the DSH plugin page configuration tab (`plugins.bundle.config`): UI language, milestone count, expectation level, tool/background timeout, auto-skip timer, detail question count, new-conversation default, ledger switch and path, supervision mode, audit and supervisor subagents, error retry and limit, and automatic retrospective. Saving submits only the global fields.
  - 中文：全局设置迁移到 DSH 插件页的设置子页（`plugins.bundle.config`）：界面语言、里程碑数量、期望程度、工具/后台超时、自动计时、细节问题数、新对话默认开启、台账开关与路径、监督方式、审计与监理子 agent、错误重试与上限、自动复盘；保存时只提交全局字段。

### 变更 / Changed

- The in-conversation settings dialog keeps only the current-conversation switch, the current workspace quality standard, and file locations; saving updates only `qualityStandard`.
  - 中文：会话内设置弹窗只保留当前对话开关、当前工作区质量标准与文件位置；保存时只更新 `qualityStandard`。
- Version bumped to 0.4.0 to match DSH 0.4; `engines.dsh` and DSH client peer dependencies now use `^0.4.0-rc.2`, covering the current DSH 0.4.0-rc.2 and later 0.4.x releases including 0.4.0.
  - 中文：版本升级为 0.4.0，与 DSH 0.4 对齐；`engines.dsh` 与 DSH 客户端 peer 依赖改为 `^0.4.0-rc.2`，兼容当前 DSH 0.4.0-rc.2 及后续 0.4.x（含 0.4.0）。
- Client injection adds `@deepseek-ai/dsh-client-ui-plugin-manager` to register the plugin page settings form.
  - 中文：客户端注入新增 `@deepseek-ai/dsh-client-ui-plugin-manager`，用于注册插件页设置表单。

### 验证 / Verification

- All 19 test files (including client smoke) pass; `self-check --dsh-version 0.4.0-rc.2` reports 57 passed; `minimal-test` passes.
  - 中文：19 个测试文件（含 client smoke）全部通过；`self-check --dsh-version 0.4.0-rc.2` 57 项通过；`minimal-test` 通过。
- Plugin page rendering and saving still need a manual check in DSH 0.4.0-rc.2 after reloading DIC (no browser DOM screenshot).
  - 中文：插件页设置渲染与保存需重载 DIC 插件后在 DSH 0.4.0-rc.2 中人工确认（未做浏览器 DOM 截图）。

## 0.3.5 — 2026-12-29

兼容 DSH 0.4.0-rc.1，新增 Timeline 任务树同步，并修复任务档案列表的列对齐。

### 新增

- Timeline 任务树同步：启用 Timeline 插件时，把“任务书+预算”、各里程碑验收和“交付验收”单向同步进任务树，节点状态随验收、预算审核、暂停与交付确认更新。

### 修复

- 任务档案列表：表头与行统一为 6 列，标题超过 10 字截断并悬停显示全名，不再换行压住日期。
- 兼容 DSH 0.4.0-rc.1：`engines.dsh` 改为 `^0.4.0-rc.1`，客户端注入改用 `remote:commands` 与 `remote:settings`。
- 监理与审计子 agent 不再使用 `outputSchema` 或 `structured`，改为校验 `stopReason` 后解析最终文本输出。
- 进度投影在状态未变化时复用引用与视图；后台任务监听 `detached` 事件并按会话读取任务。

### 验证

- 18 个测试文件与 client smoke 共 19 个测试文件全部通过；self-check 57 项通过。
- 在 DSH 0.4.0-rc.1 桌面 profile 启用：3 个组件行均为 active，宿主工具与客户端槽位注册可见。
- Timeline 任务树同步在三里程碑任务上实地回放通过：节点状态与验收、预算审核、交付结果一致。

## 0.3.4 — 2026-12-02

本版本新增任务模式询问与“预算的充分使用”，并收敛错误重试与任务档案。

### 新增

- 任务模式询问：新任务先问是否作为工程任务管理；直接执行时不弹任务卡、不要求行动依据，error retry 仍生效。
- 预算的充分使用：末个里程碑后按会话费用检查使用率；低于 50% 且审计开启时加深审查，额外使用上限 20%。
- error retry 独立组件：失败先原样重试，再分析修正，默认 3 次上限。
- 任务档案：`task_archive` 只读查询，会话只留摘要。
- 监理与审计职责移入 `skills/*/SKILL.md`。

### 修复

- 行动依据只进任务档案，不再写台账时间线。
- 结算与预算审核使用实测任务增量，计量不可用时失败关闭。
- 后续里程碑的监理提示只发任务书与计划。

### 验证

- 隐私检查：0 项发现。
- 12 个测试、self-check 55 项通过。
- 兼容 DSH 0.2.2-rc.5。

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
