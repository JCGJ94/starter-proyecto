# Pi integration notes

Pi uses project `AGENTS.md` context and supports shared skills under `.agents/skills/`; see [Pi Skills](https://pi.dev/docs/skills). Keep `AGENTS.md` at the project root and optionally install `../.agents/skills/agent-workflow/SKILL.md` as the shared workflow skill. Consult `docs/constitution.md` and `docs/agent-workflow.md` for the project contract.

Pi core does **not** provide a universal native subagent loader. The skill and these notes do not start workers. If a trusted subagent integration is installed and enabled, map its own configuration to the four portable role contracts—explorer, planner, implementer, verifier—and preserve each role's scope, handoff, and verification expectations. Follow that integration's documented syntax and effective permissions; do not assume config compatibility with another runtime.

Without a verified subagent integration, use one Pi agent serially: the main agent reads the relevant project instructions and performs one bounded task, then checks its own work and reports evidence. Do not claim independent verification or parallel workers in this fallback; request a separate human/agent check when the workflow requires independence. The user controls the integration, tools, and any sandbox; role text cannot enforce filesystem boundaries.
