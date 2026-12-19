---
name: agent-workflow
description: Follow the project's portable role, approval, handoff, and evidence workflow. Use for scoped planning, implementation, delegation, verification, or running an approved spec's roadmap autonomously.
---

# Project workflow

Before work, read the project-root `AGENTS.md`, `docs/constitution.md`, and `docs/agent-workflow.md`; then consult the relevant spec, plan, and task files. Follow those documents as the source of truth for scope, approvals, tests, handoffs, and evidence. The human approves the spec and reviews the final product; between those gates the coordinator runs plan, tasks, implementation and verification without further approvals, re-reading `tasks.md` each iteration. Stop only for the mandatory stops in `docs/agent-workflow.md`; never grant approvals yourself.

This skill provides no runtime permissions and does not launch agents. Use only native, verified runtime capabilities. Keep one writer for overlapping files, avoid background parallel writers, and report exact checks and observed results. See `docs/agent-workflow.md` for the full portable contract.
