# Portable runtime agents

## Objective and scope

Adapt the approved OpenCode coordinator + explorer, planner, implementer and verifier workflow to Codex, Claude Code and Pi in the copyable `project/` starter. The parent owns scope, approvals and delivery; specialists hand back bounded evidence. Pi additionally receives a project-contained extension launching actual isolated child Pi processes. No stack-specific commands, model IDs, global skill/MCP assumptions, or false claims about path isolation. Do not modify the established OpenCode agents. No Git repository exists at this path; work-unit commits and a feature branch are unavailable, not silently omitted.

## Decisions and boundaries

- User authorized all three adaptations and expressly selected a Pi extension instead of a documentation-only optional integration.
- Codex native `.codex/agents/*.toml` are spawned specialists; its main coordinator contract belongs in project `AGENTS.md`, not a fictitious primary TOML.
- Claude Code supports a project `.claude/agents/coordinator.md` launched explicitly with `claude --agent coordinator`; limit its spawnable specialists to the four roles.
- Pi core does not auto-discover agent role definitions; use a project `.pi/extensions/` tool and project-local role prompts, with process-level tool allowlists, no nested extension loading, and serial writing. This does not constitute a filesystem sandbox or proof of human approval.
- Official references: https://developers.openai.com/codex/subagents ; https://code.claude.com/docs/en/sub-agents ; Pi local `docs/cli.md`, `docs/extensions.md` and `examples/extensions/subagent/`.

## Tasks

- [x] T1 — Adapt Codex specialists and main coordination. Edited `project/AGENTS.md` and `project/.codex/agents/{explorer,planner,implementer,verifier}.toml`. Evidence: writer's focused check passed; independent verifier found the planner sandbox contradiction in `AGENTS.md`, corrected it, then independently rechecked PASS and parsed all four TOMLs (`TOML OK`). No Codex runtime or effective permissions check; no Git commit (not a repository).
- [x] T2 — Adapt Claude Code coordinator and specialists. Edited `project/.claude/agents/{coordinator,explorer,planner,implementer,verifier}.md`. Evidence: independent static review PASS; exact PyYAML parser command returned `YAML OK: 5`. Runtime loading, delegation and effective permissions untested; no Git commit (not a repository).
- [x] T3 — Add Pi role prompts. Edited `project/.pi/agents/{explorer,planner,implementer,verifier}.md`. Evidence: independent content review PASS; exact structural check returned `4 role prompts present`. Prompts are not auto-loaded by Pi core and have no standalone runtime proof; no Git commit (not a repository).
- [ ] T3b (in progress) — Implement Pi extension and focused tests. Edit only `project/.pi/extensions/portable-agents.ts`, `project/.pi/extensions/portable-agents-core.mjs`, `project/tests/pi-subagents.test.mjs`. Acceptance: tool dispatches only declared roles to distinct child Pi processes, restricts tool selection per role, disables inherited extensions in children, avoids recursion, bounds output and handles failure/cancel, uses one child per call and no parallel writer; role prompts are loaded from project-local files. Test-first meaningful helper behavior (RED then GREEN), focused tests and Pi extension load smoke where possible. Evidence: pending.
- [ ] T4 — Align installation, runtime caveats and complete independent verification. Edit only `project/.pi/README.md`, `project/README.md`, `project/docs/agent-workflow.md`, `project/AGENTS.md` if needed. Acceptance: accurately explain Codex main, Claude `--agent`, Pi extension installation/trust and limitations, test/permission evidence versus runtime proof; no contradictory serial fallback. Run structural and focused checks; report any unavailable real-model/permission smoke. Evidence: pending.

## Progress and next step

T1, T2 and T3 independently checked. T3b in progress; write focused tests RED before implementing behavior, then independently verify. Keep the Engram mirror and visible TODOs synchronized across task transitions. A separate verifier runs applicable checks after each writer; mark a task done only after outcomes and checks are observed. No branch or commit can be made because the target is not a Git repository.
