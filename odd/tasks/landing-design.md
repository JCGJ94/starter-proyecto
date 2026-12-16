# landing-design skill

Objective: portable, agent-agnostic skill plus design libraries for one-shot landing pages, merging `skiills/cinematic-scroll-web-design-3D` and `skiills/web-design-toolkit`.
Branch: preview-spec-template-review. Test runner: none (docs); checks are frontmatter validation and a portability grep.

## Specs

- S1: "Quiero un analizi pofundo de estas biblotecas de diseño moderno con ia para mis futuras landinngs pages, ideas es llevarlo a plantillas y crear skills q me permitar reutilizar estos aprendizaje el modelo se volvera mas capas cada ves"
- S2: Option A chosen: merge both skills into `landing-design` with `learnings.md`, no starter template yet.
- S3: "no quieorqn ue depende de un video quero ue tambien con buena imagens se puede recrear ese video con eso modleso nuevos capaces"
- S4: "no quieor una skill para claude la quiero multiagente para cualquiera que lea la skill"
- S5: "quiero una bibloteca o varias biblotecas de diseño para que la ia pueda aprende tener opciones y pude dejar mejor resultado loq ue llamamo one shot"
- Assumption (S4): "multiagente" = readable and runnable by any agent (Agent Skills open format, no vendor tool names), plus a Roles section a multi-agent harness can split.

## Tasks

| ID | Specs | Owner | Status | Commit |
|---|---|---|---|---|
| T1 | S2–S5 | main | done | d16c1ad |

## Log

- L1 (2026-12-16): S1 verbatim, with the pasted list of 8 resources and "ademas ya tenia una skill media que echa que quieor que la compares y era con el mismo objetivo en /skills de este projecto".
- L2 (2026-12-16): user reply "A" plus S3–S5.
- L3: Evidence: recordmee.com, 3d.site.recordmee.com, skill.lounchpad.com return Vercel `402 DEPLOYMENT_DISABLED`. Scrolltide terms §3 forbid redistributing templates or prompts, modified or not. shadcn/ui is MIT. agentskills.io spec: `name` must match the directory, description ≤1024 chars, SKILL.md under 500 lines.
- L4: [AMBAR] New module `skills/landing-design/` (correct spelling); the untracked `skiills/` folder is left untouched.
- L5: Decision: CTA and 3D patterns are written as general practice, not as observed from cta.gallery or recordmee, because no screenshots were inspected and recordmee is offline.
- L6 (2026-12-16): User approved deleting the untracked `skiills/` folder ("si"); 8 files removed. Its content is superseded by `skills/landing-design/`.
