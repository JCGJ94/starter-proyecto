# Project memory checkpoints

## Objective and scope

Make the copyable starter's `project/MEMORY.md` a useful, compact chronological checkpoint log for planning, meaningful verification actions (including failures and blocks), and task closure. Align the actual read/write contract in `project/AGENTS.md` and `project/docs/agent-workflow.md`, plus the starter onboarding sentence in `project/README.md` so it does not contradict the new contract. Preserve `specs/` as durable source of truth; do not suggest automatic cross-runtime loading or confuse this root file with Claude auto memory. User approved this scope before T4. Do not touch existing OpenCode roles or the unfinished Pi extension. Documentation follows the starter's Spanish convention. No Git repository exists here; branch and work-unit commit unavailable.

## Evidence and constraints

- Current root `project/MEMORY.md` is only a brief transient-context warning, without checkpoint schema or update cadence.
- `project/AGENTS.md` and `project/docs/agent-workflow.md` currently put authoritative requirements/plans/tasks/evidence in `specs/`; preserve that ordering and human approvals.
- Official docs: Codex AGENTS.md https://developers.openai.com/codex/guides/agents-md ; OpenCode rules https://opencode.ai/docs/rules ; Claude memory https://code.claude.com/docs/en/memory . None grants universal autoload to this project's custom root MEMORY.md.
- Documentation-only change: no meaningful executable RED/GREEN. Run focused structural/contract readback and independent documentation verification. Route: one delegated writer for 4 nontrivial related files (mandatory multi-file write rule), then independent verifier. No task commits in this non-Git directory.

## Tasks

- [x] M1 — Design and align the memory checkpoint contract. Edited only `project/MEMORY.md`, `project/AGENTS.md`, `project/docs/agent-workflow.md`, `project/README.md`. Evidence: delegated writer reported 9/9 structural assertions and readback; first independent verification caught an ambiguous specs-versus-safety precedence sentence and stale README plan-only approval, both corrected by the writer. Second independent read-only recheck found the four-document memory contract PASS. No meaningful RED/GREEN for documentation, no Git commit possible.
- [x] M2 — Independently verify alignment and close. Independent read-only recheck PASS across all four docs: manual read on start/resume, coordinator ownership and checkpoint cadence, factual event schema, privacy/retention, durable-safety precedence, and plan+tasks approval. First independent check had found two issues, both fixed and rechecked. Writer reported a 9/9 structural check before those corrections; second verifier used targeted read-only pattern checks, not a shell suite. No functional test/RED/GREEN for passive docs; runtime loading/effective permissions not tested. Native ASSESS unavailable because no Git worktree; no Git commit possible. Pre-existing T4 issue: README Codex planner still says read-only while AGENTS.md says workspace-write; left untouched.

## Progress and next step

M1 and M2 complete. Resume the separate portable-runtime-agents feature at its unfinished Pi extension T3b, then T4 (including the pre-existing Codex planner README contradiction). This is a copyable starter, so its `project/MEMORY.md` contains a reusable blank schema, not fabricated checkpoints from development of this template.
