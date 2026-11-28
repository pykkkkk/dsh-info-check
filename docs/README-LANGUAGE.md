# README language policy

## Decision

`dsh-info-check` uses:

- `README.md` — Chinese primary README;
- `README.en.md` — English mirror;
- both files cross-link at the top.

## Source

This layout was explicitly chosen by the project owner in the task book on
2026-11-28: “README.md 中文 + README.en.md 英文”. The task book was accepted
with that choice, together with the instruction “DSH 插件的 README 以中文为主
README”.

## Consequence for quality-readme-maker

The skill's hard requirement H4 expects `README.md` in English and
`README.zh-CN.md` in Chinese. Because the owner selected a Chinese-first
`README.md` with an English `README.en.md`, H4 does not apply to this repository.

The README is therefore reported as **release-ready with a confirmed H4
deviation**, not as fully passing H4. Validation must report the results for both
files separately and must not claim “no hard-requirement gaps”.

## Invariants

- Chinese and English section structures should remain aligned.
- Both language links must be present and point to the existing file.
- Facts, commands, limitations, licenses, and screenshots must describe the same
  project state in both files.
- If the owner later switches to the standard layout, rename/translate to
  `README.md` (English) + `README.zh-CN.md` (Chinese) and re-run the README gate.
