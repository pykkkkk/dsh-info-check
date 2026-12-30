# dsh-info-check — engineering-contract plugin for DeepSeek Harness

dsh-info-check manages a DeepSeek Harness task as a small engineering contract: the user is the client and the agent is the contractor. It confirms the task book, locks a CNY budget, accepts each milestone with evidence, and settles the budget at delivery.

[![Version](https://img.shields.io/badge/version-0.4.0-4D6BFE?style=flat-square&labelColor=1F1F1F)](https://github.com/pykkkkk/dsh-info-check/releases)
[![License](https://img.shields.io/badge/license-MIT-4D6BFE?style=flat-square&labelColor=1F1F1F)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-0.4.0-4D6BFE?style=flat-square&labelColor=1F1F1F)](https://github.com/deepseek-ai/deepseek-harness)

![dsh-info-check](docs/social-preview.png)

English | [中文](README.md)

Agents often start executing immediately. Misunderstandings then surface only at delivery, when rework is most expensive.

dsh-info-check adds four confirmation points to the workflow, so you can review the report at each key step before deciding whether to continue.

## Quick start

1. Install `dsh-info-check@0.4.0` from the DSH plugin page, or run `npm install dsh-info-check@0.4.0`.
2. Reload the plugin and turn on **Info checker** in the current conversation, or run `/dsh-info-check on`.
3. Give the agent a task. It will present a task book, a budget plan, per-milestone acceptance, and finally delivery and settlement.

## Who it's for

- Individuals who want the agent to confirm scope before executing;
- teams that need per-milestone acceptance and budget control;
- maintainers who want task books, budgets, acceptances, action evidence, and settlements on record.

It does not replace model capability and does not guarantee success. It makes **scope, quality, cost, and process evidence** visible.

## Contents

- [Quick start](#quick-start)
- [Who it's for](#who-its-for)
- [At a glance](#at-a-glance)
- [Task archive page](#task-archive-page)
- [Install](#install)
- [Project workflow](#project-workflow)
- [Privacy](#privacy)
- [License](#license)

## At a glance

| Capability | What it does |
| --- | --- |
| Task book | Confirms objective, acceptance criteria, out-of-scope items, and milestones before execution. |
| Budget | Forecasts from token rates, signs after two rounds, reviews per milestone, and settles against measured usage. |
| Acceptance | Requires files and evidence for each milestone before the next step. |
| Supervisor / audit | Optional independent subagents check completion and numbers against the contract. |
| Action evidence | Records source, clause, and operation before every material action for later review. |
| Error retry | Retries a failed call unchanged first, then analyzes the cause; at the limit the agent must change approach or report, never skip silently. |

## Task archive page

![Task archive: ledger view](docs/screenshots/11-task-archive.png)

After the budget plan is confirmed, the sidebar gains a **Task archive** entry. Each task appears as a collapsible item; click it to expand:

- project objective;
- delivery gate: a task cannot end without a successful confirm_delivery; if it must stop, use pause_task and wait for user approval, then the state becomes paused.
- task title: info_check may provide an 8–24 character title; otherwise the first goal sentence is shortened automatically;
- quality requirements;
- scope boundaries;
- milestone budget table;
- acceptance and change terms;
- acceptance reports with each milestone's completion, delivered files, evidence, and gaps/risks;
- action evidence: the skill/file, clause/parameter, and operation cited before each material action;
- budget review records and a final settlement financial table (initial budget, extra, total, actual usage, variance, rating);
- ledger timeline;
- whether the budget is signed and the last update time;
- workflow state: task book pending, budget pending, executing, budget review pending, delivery pending, settled;
- contractor session ID: the current session ID is shown in the task book and task archive;
- task number in `YYMMDDHHmm` (10 digits), e.g. `2601010100` means 2026-01-01 01:00.

The header shows total tasks, signed, settled, and total budget, with search by task title, task number, or task-book content. Items are sorted by latest update; each task is stored separately and does not overwrite older tasks. The page refreshes every four seconds.

The task archive has three tabs:

- **Ledger**: the task list, contracts, acceptance records, and settlements above;
- **Quality standard**: reads and edits `.dsh-info-check/quality-standard.md`;
- **Budget standard**: reads and edits `.dsh-info-check/budget-standard.md`.

Reload reads the local file; Save locally writes it back to the same Markdown file. Generated statistics may refresh after retrospective/settlement; the manual section is preserved.

## Budget forecast and live chart

After the task book is confirmed, call `forecast_budget` to estimate tokens with the current model's CNY token prices, then pass the returned forecast to `confirm_budget`. Round 1 without a forecast is rejected. The budget card shows the model, input/output tokens, estimated CNY, confidence band, and assumptions.

The rule, coefficients, and references are in [docs/PREDICTION.md](docs/PREDICTION.md). Actual spending still comes from usage-billing.

After sign-off, a **Budget** icon appears in the conversation header utilities; clicking it opens a floating budget window anchored just left of the sidebar instead of covering the task archive:

- the line shows cumulative actual usage after the task starts, measured from the whole-session cost baseline captured at budget sign-off;
- the Y axis is CNY;
- each milestone's cumulative budget is a red dashed threshold;
- it refreshes every three seconds from billing, falling back to token estimation.

Click the header budget icon again to close the floating window; switching main panels does not turn it into a separate page.

## Audit agent

Settings has an optional **Audit agent** switch, off by default.

When enabled, before the delivery confirmation and budget settlement cards open, an independent audit subagent:

- reads the task's execution record (reasoning, tool calls, tool results);
- compares it with the contract, acceptances, budget reviews, and situation records;
- checks whether completion, delivery, limits, actual usage, and variance are faithful;
- appends a `faithful / issues` verdict to the card and writes it to the task ledger timeline.

The audit is an advisory gate, not a replacement for the agent's work. If the subagent cannot start, the card shows an "audit unavailable" warning rather than silently passing. When the supervisor is enabled, the audit becomes a lightweight check of key completion claims and figures only, avoiding duplicate deep review.

## Task archive and context compression

Task book, budget, acceptance, action evidence, delivery, and settlement details live in the task archive; the conversation keeps only a one-line summary and the task number. Call `task_archive` when a detail is needed:

1. `overview`: task number, title, milestones, accepted items, and current state;
2. `contract` / `budget`: the task book and budget/review records;
3. `acceptances` / `evidence`: acceptance reports and action evidence;
4. `delivery` / `settlement`: delivery confirmation and settlement;
5. Pass `taskNumber` to read a historical task; omit it for the current session.

## Supervisor and auditor skills

The supervisor subagent receives the `dic-agent-supervisor` skill: process completion, contract coverage, evidence, missing items, boundaries, and rework signals.
The auditor subagent receives the `dic-agent-auditor` skill: it checks the rationality and legality of actions from action evidence plus supervisor opinions and changes.
Their duties live in `skills/*/SKILL.md`; prompts only carry contract, milestone, and execution data instead of repeating the duties.

## Task mode and full budget utilization

When dsh-info-check is on for a conversation, each new task first opens a **task mode** card asking whether to manage it as an engineering task.

1. **Manage as a task**: task book -> budget sign-off -> milestone acceptance -> delivery and settlement, with action evidence before every material operation.
2. **Run directly**: plain chat with no task book, budget, milestone, or evidence cards; failed tools still follow error retry.
3. Timeout or closing the card means "run directly". Before the user chooses, the gate denies material tools so the question cannot be skipped.
4. In direct mode each new user prompt asks again, because plain chat has no task boundary; calls inside one task do not ask twice.

**Full budget utilization**: after the last milestone is accepted and before delivery, the plugin compares the whole-session cost with the signed total budget.

1. Below 50% with the audit enabled, the audit subagent deepens its review (boundaries, regression, evidence consistency); with the audit disabled, the delivery result returns an executable checklist (utilization_tasks).
2. Extra spend from that work is capped at 20% of the signed budget; once the cap is reached, extra work stops and only delivery and settlement continue.
3. When triggered, the delivery card and ledger record the ratio, cap, spent extra, and remaining allowance (otherwise only the delivery record holds it); the client can still refuse or pause.

## Error-retry component

`dsh-info-check/error-retry` is a separate bundle component, on by default, that handles every failed tool call:

1. **First failure**: retry the identical call (same tool, same arguments); do not switch tools, change paths, drop steps, or end the task with a summary.
2. **Second failure**: write the cause, what the previous call got wrong, and the corrected approach in the reply, then retry with the fix.
3. **Before the limit (when it is set to 4 or higher)**: consecutive failures must change the approach, or report the blocker via `situation_check` / `pause_task`.
4. **At the limit**: blind retries stop; the agent must change approach or report the unfinished step.

Action-evidence denials carry the `ACTION_EVIDENCE_REQUIRED` error code, so the component explicitly requires "record the basis with `record_action_evidence`, then retry the identical call". User cancellations, approval rejections, and interruptions are not failures and never trigger a retry. The limit is configurable from 2 to 8 (default 3). The component is active only while dsh-info-check is enabled for the conversation.

## Supervisor subagent

Settings has an optional **Supervisor subagent**, off by default.

When enabled, every `accept_milestone` call first starts an independent supervisor that reviews the current milestone against the confirmed contract. The same conversation reuses the same supervisor child, so it keeps the context of earlier milestone reviews instead of starting cold for every check.

- whether the work covers the contract requirements and stays in scope;
- whether the evidence is real and verifiable;
- whether incomplete items, risks, or limits are hidden;
- whether boundary changes are declared honestly;
- it does not reject for extra work outside the contract.

A major-rework review returns `supervisor-rework` with a required-changes list and does not open the acceptance card; the main agent revises and retries. After an accept or a minor fix, the card opens with the supervisor's verdict attached.

The supervisor returns one of three signals:

- `accept`: proceed directly to acceptance;
- `minor`: small fixes only; the main agent fixes them and retries without re-sending to the supervisor;
- `major`: major rework, then re-submit to the supervisor.

When the supervisor is enabled, the audit (if also enabled) is lightweight and focuses on whether the `minor` fixes landed and on other overlooked details.

The supervisor is fair, independent, and autonomous: it protects the client strictly, judges only against the contract, and does not over-demand from the contractor. Reviews are stored in the task archive.

If a key boundary (region, scope, data, acceptance rule, budget) must change during execution, the agent must first call `situation_check` with `kind=boundary`, explain the original constraint, proposed change, and impact, and obtain a user answer. `accept_milestone` now requires `boundary.changed`; when true, acceptance is hard-rejected unless this milestone has an answered boundary alignment (timeout and close do not count).

## Situation alignment card

`dsh-info-check` exposes a generic `situation_check` tool that any plugin or skill can call when it is unsure during execution:

- **Current question**: read-only;
- **Agent suggestions**: one or more selectable options;
- **User opinion**: free-form input.

The card uses the existing `PanelShell` and button components and supports a countdown. If the user does not answer, closes the card, or it times out, the tool returns `timeout/cancelled` and the agent continues with its own understanding. Every choice or opinion is written to the task ledger timeline and shown in the Task archive.

A situation-alignment card is a pause inside the task, not a terminal response. After the user answers or confirms a boundary change, the agent continues the current task and moves to the next step; it ends only when the task is genuinely complete or the user pauses/ends it.

## Desktop reminders

On Windows, a system notification appears in the bottom-right corner when a plugin confirmation card opens:

- task book confirmation;
- budget plan confirmation/sign-off;
- milestone acceptance;
- budget review;
- delivery confirmation;
- budget settlement rating;
- optional retrospective prompt.

It follows the same approach as `dsh-ui-usage-billing`: the Host records dialog events, the Client polls them, and calls the browser `Notification` API. The first time, click **Enable desktop notifications** in the bottom-right corner and allow notifications for the site. No BurntToast or PowerShell tray process is needed.

If the site permission is denied, system notifications are off, or Focus Assist is on, Windows may suppress the notification.

## Task progress

A progress bar appears just above the message box. Each milestone is a line-drawn stone tablet: progress moves forward faster, stops near the next tablet while it waits for acceptance, reaches the tablet when you accept, and finishes at the end after delivery, then hides. It reappears when the next task confirms its plan.

Hover a tablet to see the milestone title. Progress is saved per conversation and survives switching, refreshing, or restoring the session. The milestone list is locked after plan confirmation and cannot grow or shrink before the task ends. The × only collapses the bar into a pill; click the pill to reopen. Use `/dsh-info-check reset` to clear it completely.

If the experimental Timeline plugin (`@deepseek-ai/dsh-timeline`) is enabled as well, DIC mirrors task stages into a Timeline task tree one-way: one tree per DIC task, whose top-level tasks are 「任务书+预算」 (id `dic:brief`), one acceptance task per milestone (id `dic-<milestone id>`, titled 「验收m1」 and so on, with the milestone name and deliverables in its description), and 「交付验收」 (id `dic:delivery`). The tree is created when the task book is confirmed: the task book/budget task is in progress while the acceptance tasks and delivery are pending. After budget signing the task book/budget task is done and the current milestone's acceptance task becomes active. Acceptance marks that task done with the acceptance summary and evidence; the next milestone's acceptance task is blocked until its budget review is approved, then becomes active. Once the last milestone's review is approved the delivery task becomes active, and delivery confirmation marks it done. A pending budget review, pause, or interruption is reflected in the current task's status. DIC owns these nodes, so do not edit them with `timeline_tasks`. When the current milestones already appear in a task tree, DIC hides its own floating progress bar to avoid showing progress twice. When Timeline is off, nothing is synced and the DIC flow is unchanged.

During execution the main agent reports progress in one or two ordinary sentences, without opening a card, saying what it is doing and what comes next.

Before a material action (tool call, document rewrite, file edit), it also writes plain-text evidence lines:

```text
Basis: [skill or file] - [clause/section/parameter/rule] - [operation]
```

Action evidence is now a separate component, `dsh-info-check/action-evidence`, listed separately from the contract/budget/quality components in the plugin manager. It shares the `dshInfoCheckCore` service and the same task state.

## Screenshots

| Intent check | Plan confirmation |
|---|---|
| [![Intent check](docs/screenshots/01-intent-check.png)](docs/screenshots/01-intent-check.png) | [![Plan confirmation](docs/screenshots/02-plan-confirmation.png)](docs/screenshots/02-plan-confirmation.png) |
| **Milestone acceptance** | **Delivery confirmation** |
| [![Milestone acceptance](docs/screenshots/03-milestone-acceptance.png)](docs/screenshots/03-milestone-acceptance.png) | [![Delivery confirmation](docs/screenshots/04-delivery-confirmation.png)](docs/screenshots/04-delivery-confirmation.png) |

**Task progress**

[![Task progress](docs/screenshots/08-progress-bar.png)](docs/screenshots/08-progress-bar.png)

**Budget plan**

[![Budget plan](docs/screenshots/10-budget-plan.png)](docs/screenshots/10-budget-plan.png)

**Budget settlement**

[![Budget settlement](docs/screenshots/09-budget-settlement.png)](docs/screenshots/09-budget-settlement.png)

**Settings**

[![Settings](docs/screenshots/07-settings.png)](docs/screenshots/07-settings.png)

## Install

Install it from the **Plugins** page in DSH:

```text
dsh-info-check
```

Or use npm:

```sh
npm install dsh-info-check@0.4.0
```

Refresh the page after installing. A small underlined **Info checker** switch will appear next to the agent preset.

Compatible with DSH `0.4.0` (including `0.4.0-rc.2` and later `0.4.x`).

## Check after install

From the plugin install directory, run:

```sh
node scripts/minimal-test.mjs
```

It checks package.json, entry files, the bundle, and the client loader id in a few seconds. For the fuller offline check:

```sh
node scripts/self-check.mjs
```

## Project workflow

Each task is handled like a small engineering contract:

1. **Task book**: the agent restates the goal, quality bar, out-of-scope items, and milestones; the user reviews and edits it.
2. **Budget plan**: right after the task book, the budget plan card shows a total budget in CNY and a budget for each milestone; the user edits both directly, the milestone label is fixed (`m1`, `m2`), the content input holds only the milestone text, the sum cannot exceed the total, and the remainder is the reserve.
3. **Two rounds**: after the first confirmation, the agent rethinks and explains its adjustments; the second confirmation signs the budget and locks the milestones.
4. **Execution and acceptance**: finish one milestone, then accept that milestone.
5. **Budget review**: a text display box plus a numeric display; whether to add budget is a choice inside the card, and the amount input appears only after choosing to add.
6. **Delivery and settlement**: confirm delivery, then rate the budget in a financial-report table; the ledger feeds the quality and budget standards.

See **[docs/FLOW.md](docs/FLOW.md)** for the full flowchart and stage table.

## What it adds

### A moment to align on the goal

Before substantive work, the agent restates what it understands, asks a few questions that actually affect the result, and lists the quality bar, out-of-scope items, and milestones.

You can edit that checklist directly and add your own requirements.

### One plan confirmation

Once the goal is clear, the agent proposes a plan. You confirm it once, so the work does not keep stopping for the same decision.

The milestone section shows which step you are on and what it covers.

### Acceptance after every milestone

After each milestone, the agent reports what was completed, how it was verified, and what is still open.

The report is read-only. You can:

- **Accept** and move to the next milestone;
- **Request rework**, add a reason, and let the agent revise it;
- **Pause the task**, so the agent summarizes the current progress and stops.

### A final sign-off before delivery

Before the final result, the agent explains how complete it is, what it delivers, what is limited, and how it was verified. Nothing is delivered until you confirm.

## Usage

### Working with the cards

- Every point has its own box and number; long text makes the box grow.
- Every confirmation ends with a free-form **Notes** field.
- Drag the right edge to widen a dialog; double-click to reset it.
- The three timed cards have a countdown and a **Stop timer** button.
- Options can be clicked again to clear them, and each question has an **Other** field for your own answer.
- Acceptance reports can list result files; click a path to open its location.
- The top-right **X** means skip: continue with the agent's version without interrupting the task.

## Switch and settings

The **Info checker** switch next to the title only affects the current conversation.

Click the underlined words to open the conversation settings:

- **Current conversation and workspace**: toggles only this conversation (effective immediately), edits the current workspace's quality standard, and opens the ledger, retrospective, quality-standard, and budget-standard locations.

Global settings moved to **DSH Plugins page → dsh-info-check → Settings**. There you can adjust:

- UI language: Auto / 中文 / English;
- Supervisor subagent;
- error retry on/off and limit (2-8, default 3): a failed call is retried unchanged once, then the next attempt must follow an analysis of the cause;
- Tool/background timeout: 180 seconds by default; on expiry the wait is aborted and background work is stopped. Supervisor/audit subagents are exempt;

- the number of milestones;
- the expectation level: perfect, good, or pass;
- the auto-skip timeout;
- how many detail questions the agent asks;
- whether new conversations start with the plugin on;
- whether to keep a ledger, and where to put it;
- whether retrospectives run automatically;
- supervision mode: strict checks or advisory;

The quality standard and file locations depend on the current workspace and stay in the conversation settings; saving writes `.dsh-info-check/quality-standard.md`.

Changes take effect immediately after saving; no restart is needed.

Useful commands:

```text
/dsh-info-check on
/dsh-info-check off
/dsh-info-check status
/dsh-info-check retrospective
/dsh-info-check quality
/dsh-info-check quality rebuild
```

## Retrospectives and quality standard

After each confirmed delivery, the plugin summarizes the task's acceptance results, rework and adjustment reasons, and your notes into one retrospective file: `.dsh-info-check/retrospectives.md`, and returns a short retrospective summary with the delivery. Acceptance events are persisted so a plugin reload does not lose the current task's review.

Retrospectives run automatically by default. If you turn off **Auto retrospective** in settings, the plugin asks whether to add the task to the retrospective when you confirm delivery.

Every three completed tasks, the plugin updates `.dsh-info-check/quality-standard.md` from the accumulated retrospectives. That standard is included in later task instructions so the agent can follow your acceptance habits more closely. The manual section is preserved, and the standard is length-limited.

Budget settlements also accumulate into `.dsh-info-check/budget-standard.md`, updated every three settlements for later quotes; the manual section is preserved.

Retrospectives and the quality standard stay in the current workspace; nothing is uploaded or sent over the network.

## Minimal example

```text
You: create a test file in this directory, modify it once, then delete it.

Agent: presents a task book with three milestones
You: confirm the task book

Agent: presents the budget plan
You: confirm two rounds

Agent: execute m1 -> acceptance -> budget review
Agent: execute m2 -> acceptance -> budget review
Agent: execute m3 -> acceptance -> budget review

Agent: delivery confirmation -> budget settlement
```

Each milestone submits at least one real file with its path and verification
evidence. Budget is the plan; settlement uses the measured usage-billing task
cost.

## FAQ

**Q: The plugin is on, but the component is off.**  
A: Plugin loading and per-conversation enablement are separate. Turn on
**Info checker**, or run `/dsh-info-check on`; use
`/dsh-info-check status` to see the current state.

**Q: Why did the supervisor or audit not appear?**  
A: Both are off by default and must be enabled in settings. Run
`/dsh-info-check status` to see the effective switches. If the switch does not
change immediately, reload the plugin; restart DSH if it still does not apply.

**Q: Why is settlement different from the budget plan?**  
A: The plan is an estimate; settlement reads the actual task cost from
usage-billing. If measurement is unavailable, the current version refuses to
settle instead of falling back to the planned amount.

**Q: Why are there many action-evidence entries?**  
A: Every material operation needs its own entry. Multiple file or command
operations in one milestone produce multiple entries.

## Privacy

- No network calls, telemetry, analytics, or remote fonts.
- Your choices are written to `.dsh-info-check/ledger.md` in the current session directory; retrospectives and the quality standard stay in the current workspace too.
- Retrospectives include your feedback and notes, but only for later local tasks; nothing is uploaded.
- It is a tool for keeping the process visible, not a security boundary; turning it off or skipping a card does not forcibly block the agent.

## References and acknowledgements

Academic sources, use locations, and modification notes are in [docs/REFERENCES.md](docs/REFERENCES.md). The papers inspire the estimation mechanism; the formulas are engineering approximations, not verbatim reproductions.

Third-party software and licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Special thanks to:

- DeepSeek Harness: <https://github.com/deepseek-ai/deepseek-harness>
- `@kenz1117/dsh-ui-usage-billing`: <https://github.com/kenz1117/dsh-ui-usage-billing>

## Contributing

Issues and pull requests are welcome. Before submitting, run:

```sh
npm run typecheck
npm test
```

Do not include local paths, credentials, real user data, or unverified external citations.

## License

MIT. Copyright (c) 2026 pykkkkk (Wenhao Liu). See [LICENSE](LICENSE).
