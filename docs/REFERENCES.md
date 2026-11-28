# References and Acknowledgements

This file records the academic sources and third-party software used by `dsh-info-check`.

## Academic sources

The budget forecast is an engineering heuristic, not a reproduction of any paper's exact formula or code.

### ACEM

- Mohammad El-Ramly. *ACEM: A Cost Estimation Model for Agentic Software Engineering.* arXiv:2608.02582, 2026.
- DOI: https://doi.org/10.48550/arXiv.2608.02582
- Used for: the concepts of Revision Factor and Context Factor.
- Relationship: inspired / approximate. This project combines both into a single revision/context factor of `1.18`; it does not use ACEM's calibration constants.

### TokenCast

- Chaoqian Ouyang, Ling Yue, Libin Zheng, Hanghui Guo, Shengxiang Xu, YiShu Wang, Ran Li, Jian Yin, Shaowu Pan, Shimin Di. *TokenCast: Forecasting Token Consumption During LLM Agent Execution.* arXiv:2609.35760, 2026.
- DOI: https://doi.org/10.48550/arXiv.2609.35760
- Used for: segment-level cost thinking and the observation that context growth affects later calls.
- Relationship: inspired. This project forecasts per milestone rather than using TokenCast's learned segment representation.

### How Do AI Agents Spend Your Money?

- Longju Bai, Zhemin Huang, Xingyao Wang, Jiao Sun, Rada Mihalcea, Erik Brynjolfsson, Alex Pentland, Jiaxin Pei. *How Do AI Agents Spend Your Money? Analyzing and Predicting Token Consumption in Agentic Coding Tasks.* arXiv:2604.22750, 2026.
- DOI: https://doi.org/10.48550/arXiv.2604.22750
- Used for: the assumption that pre-execution estimates tend to underestimate input tokens, and for the uncertainty band.
- Relationship: inspired. The coefficients in `lib/forecast.js` are local engineering estimates, not fitted to this paper's data.

### Context Inflation

- Tommaso Turchi, Lorenzo Palazzo. *Context Inflation: The Hidden Cost of AI Coding Agents in Real-World Repositories.* GoodIT '26, pp. 28–33, ACM, 2026.
- DOI: https://doi.org/10.1145/3794786.3830732
- Used for: including file and test counts as explicit input-side drivers.
- Relationship: inspired. No code or text from the paper is copied.

## Third-party software

- **DeepSeek Harness / `@deepseek-ai/dsh-client-ui-conversation`** — MIT, https://github.com/deepseek-ai/deepseek-harness. Runtime peer; the plugin uses DSH client services and slots.
- **`@kenz1117/dsh-ui-usage-billing`** — MIT, https://github.com/kenz1117/dsh-ui-usage-billing. Used as the preferred source for CNY cost and model pricing; if absent, the plugin falls back to token estimates.

The plugin does not bundle these packages; they are provided by the installed DSH profile.

## Verification

The citations above were checked against arXiv and Crossref on 2026-11-28. If a source or package changes, re-check the title, authors, year, venue, DOI, version, and license before publishing.
