# Advisory escalation policy

## Objective and authorization

User approved steps 1+2 of the harness-pattern proposal: add an optional consultative high-capacity advisor policy with observable risk triggers, and a per-task route/escalation record field, to the copyable starter. Edit only `project/AGENTS.md`, `project/docs/agent-workflow.md`, `project/MEMORY.md`. Constraints: model-neutral (no fixed model IDs or providers), advisor output is advisory only (never implements, approves, or replaces tests/human acceptance), triggers are risk/premise-critical/persisted-finding — not a mandatory pre-plan ceremony, no `approvals_reviewer` claims, no mandatory architect role, keep SDD gates, one-writer rule, memory checkpoint ownership and Spanish convention intact. Root `project/MEMORY.md` gains the optional route field in its checkpoint template but stays a blank starter schema (no real events). Do not advance portable-runtime T3b/T4. Directory is not Git: no commit possible.

## Requirements

- `AGENTS.md`: one conditional clause — coordinator MAY consult a higher-capacity advisor when (a) a critical plan premise is unproven before spec approval of risky work, (b) a finding persists after the bounded rework cycles, or (c) change touches security/irreversible data. Advisor report is consultative (premises evaluated, risks, options); coordinator decides; not a gate for small verified tasks.
- `agent-workflow.md`: matching brief clause in the verify/close section (escalation path), without contradicting the two-rework-cycle rule or final human acceptance.
- `MEMORY.md`: extend checkpoint template with optional `Rol/modelo y motivo de escalada` field (and an explicit line that it is optional and model-neutral). No fabricated entries.
- Documentation-only: no meaningful RED/GREEN; writer runs focused structural checks; independent verifier rechecks. Route: one delegated writer, then independent verifier.

## Tasks

- [x] A1 — Implemented the three-file slice. `project/AGENTS.md` gained one advisory clause (Roles y aprobación) with the three triggers, consultative-only limits, coordinator decision, small-task exemption and model neutrality; `project/docs/agent-workflow.md` gained the brief matching clause in section 4 after the two-rework-cycle rule; `project/MEMORY.md` gained the optional route field (`Rol/modelo y motivo de escalada:`) plus an optional/model-neutral/no-secrets sentence, blank schema preserved. Writer reported focused structural greps (one clause per file, zero `approvals_reviewer`/vendor tokens in new text, gates intact) and `git status` confirming non-Git (no diff/commit possible). No meaningful RED/GREEN for docs.
- [x] A2 — Independent read-only verification PASS on all six checks with path:line evidence: single clause per file (AGENTS.md:47, agent-workflow.md:45), advisory-only limits, no mandatory gate/architect (zero `arquitecto` hits), model-neutral new text, blank MEMORY schema with optional field (MEMORY.md:25,29), and intact spec/plan+tasks gates, two-rework rule, retrieval-led rules and checkpoint ownership. Verifier flagged two design-correct notes: workflow brief clause does not repeat the literal "never implements/approves" verbs (covered by AGENTS.md:47, no contradiction) and MEMORY.md intentionally has no trigger clause. Pre-existing-line provenance unverifiable without Git; no runtime/model smoke (docs only).

## Next step

A1 and A2 complete. The advisory policy and route field are in the starter; step 3 (measured pilot before any automatic routing) remains a future user decision. Do not advance portable-runtime T3b/T4 without separate request. No Git commit possible (non-Git directory).
