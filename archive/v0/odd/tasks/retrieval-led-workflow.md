# Retrieval-led workflow safeguards

## Objective and authorization

User explicitly approved the exact proposal to integrate conditional retrieval-led exploration, replanning and proportional verification into the existing copyable starter, without changing its identity or approval gates. Edit only `project/AGENTS.md` and `project/docs/agent-workflow.md`; preserve Spanish convention and do not advance portable-runtime T3b/T4 or alter role adapters. Root `project/MEMORY.md` is a starter template and should remain unpopulated with this repository's implementation activity; track real progress here and in Engram. Directory is not Git: no branch/commit possible.

## Requirements and evidence

- Before modifying code, inspect affected area, conventions, dependency versions and applicable checks proportionately; no obligatory repository-wide search for a tiny change.
- If an API or external behavior cannot be confirmed locally, consult relevant docs for the installed version (prefer official source; Context7 when available and helpful); compare with project code and approved requirements, cite source and conflict. If tools are unavailable, report limitation; do not invent consultation or force external lookup for locally verifiable changes.
- If evidence contradicts plan, blocks or changes scope: stop affected work, record evidence, replan; obtain renewed human approvals whenever currently approved artifacts change. Preserve SDD gates.
- Verify proportionately and record observed results, failures, skipped/unavailable required checks; do not mark complete with required checks outstanding.
- Official Context7 freshness caveat: https://context7.com/docs/library-updates — refresh may be asynchronous; external retrieval cannot override installed code or approved specs.
- Passive documentation; no meaningful RED/GREEN. Structural contract comparison and independent read-only check instead. Route: one bounded delegated writer for two nontrivial files, then independent verifier. No Git commit possible.

## Tasks

- [x] R1 — Integrated proportional pre-code local inspection and conditional version-specific official docs/Context7 with citations, transparency, evidence-triggered replanning and applicable verification in `project/AGENTS.md` and `project/docs/agent-workflow.md`. First writer reported 7 checks passing but independent verifier found missing explicit local-inspection and retrieval safeguards (targeted check exit 1). Delegated correction reported 31/31 structural assertions passing; parent readback found small-change rule grammatically nested under substantive feature and moved it outside that scope. Independent final read-only check confirmed both sizes are covered without changing approval gates. Documentation has no meaningful RED/GREEN; no Git commit possible.
- [x] R2 — Independently verified both docs against approved text and approval/memory gates. First verifier found omissions (targeted script exit 1); delegated correction reported 31/31 assertions, second verifier reported 9/9 targeted checks PASS, final read-only verifier PASS for small/substantial scope, approval order, retrieval conditions and memory checkpoints. Final verifier did not run a shell command or runtime smoke test; documentation-only no functional tests. Native ASSESS unavailable outside a Git worktree; no commit possible.

## Next step

R1 and R2 done. Resume separate portable-runtime-agents feature at Pi extension T3b, then T4 when the user requests it; no runtime behavior was verified in this documentation slice. Starter `project/MEMORY.md` remains blank schema intentionally, not this template repository's event log.
