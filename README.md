# Starter de proyecto

Plantilla reutilizable para cada producto o cliente nuevo: flujo SDD portable (Claude Code, OpenCode, Codex, Pi) con un **coordinador que ejecuta el roadmap completo** tras aprobar la spec. Solo intervienes dos veces: **apruebas la spec** y **revisas el producto final** antes de publicar la primera demo.

## Empezar un proyecto

```bash
gh repo clone JCGJ94/starter-proyecto mi-cliente   # o «Use this template» en GitHub
cd mi-cliente && rm -rf .git archive && git init
```

1. Rellena `AGENTS.md` (nombre, stack, comandos) y `docs/constitution.md`. Pon los mismos comandos (instalar, lint, tipos, pruebas, build) en `.github/workflows/ci.yml`: GitHub los ejecutará en cada PR. En cuanto haya un `package.json`, `pyproject.toml` o `Cargo.toml`, la comprobación sale en rojo hasta que los pongas.
2. Deja el material del cliente en `docs/context/` (ver su README).
3. Arranca el coordinador (`claude --agent coordinator` u OpenCode con el agente `coordinator`) y pídele la spec: «Lee AGENTS.md, sección Empieza aquí, y redacta la spec 001».
4. Responde las preguntas abiertas y **aprueba la spec**, incluidas sus «Autorizaciones de ejecución».
5. El coordinador planifica, implementa y verifica tarea a tarea, con el test escrito antes de cada implementación (Playwright por defecto en webs) sin pedirte nada más. Solo se detiene en las paradas obligatorias de `docs/agent-workflow.md`.
6. Recibes el informe de demo y revisas el producto. Publicar la demo siempre lo decides tú.

`archive/v0/` guarda las notas originales de la plantilla y sus logbooks; no forma parte de un proyecto nuevo.

## Árbol

```text
├── AGENTS.md                  # instrucciones raíz y «Empieza aquí»
├── MEMORY.md                  # checkpoints cronológicos (los escribe el coordinador)
├── docs/
│   ├── constitution.md        # invariantes del proyecto
│   ├── agent-workflow.md      # puertas, bucle autónomo, paradas, evidencia
│   └── context/               # brief, investigación y activos del cliente
├── specs/_template/           # spec (con autorizaciones y criterios de demo), plan, tasks
├── tests/                     # pruebas de la integración Pi y guía de pruebas
├── .github/workflows/ci.yml   # comprobaciones en cada PR y en main
├── .agents/skills/            # skills portables: agent-workflow, landing-design
├── .claude/                   # agentes, settings.json (allowlist) y enlaces a .agents/skills
├── .opencode/agents/          # agentes y permisos OpenCode
├── .codex/agents/             # especialistas Codex
└── .pi/                       # integración Pi
```

Borra los runtimes que no uses. Si el proyecto no es una web, borra `.agents/skills/landing-design` y su enlace en `.claude/skills/`.

## Ejecución desatendida

Para que el bucle no se pare en cada edición o comando, la plantilla trae permisos acotados:

- **Claude Code:** `.claude/settings.json` usa `acceptEdits` y permite `npm`/`pnpm`/`npx`/`node` y `git status|diff|log|add|commit`. Deniega `git push`, `gh`, `git reset --hard`, `git clean`, `rm -rf`, `sudo`, CLIs de deploy (`vercel`, `netlify`, `railway`), `npm publish` y leer `.env*` y `secrets/`. Los subagentes heredan estas reglas. Si la spec autoriza otro stack (p. ej. `python`, `cargo`), añade sus comandos a `allow` antes de arrancar.
- **OpenCode:** el implementer edita sin preguntar y tiene el mismo mapa de `bash` (gana la última coincidencia); el verifier solo ejecuta build, tests y lectura de git. Comprueba la sintaxis de `permission` con tu versión: OpenCode V2 usa listas `permissions` en lugar de mapas.
- **Codex:** lanza con `--sandbox workspace-write` y la política de aprobación que prefieras; no se versiona configuración. Ahí no tiene red y solo escribe en el proyecto y en `/tmp`: si va a instalar paquetes o abrir un navegador (Playwright, recorrido de fotos), lánzalo con `npm_config_cache=/tmp/npm PLAYWRIGHT_BROWSERS_PATH=0 codex --sandbox workspace-write -c sandbox_workspace_write.network_access=true`.
- **Pi:** sin cargador de subagentes; trabajo serial.

Push, PR, merge, deploy y datos reales quedan siempre fuera: el coordinador para y te pregunta. Estas reglas no son un sandbox: el aislamiento real lo da el entorno (VPS, contenedor).

## Skills

Las skills viven en `.agents/skills/` (estándar Agent Skills, las leen Codex, Pi y OpenCode). `.claude/skills/<skill>` son enlaces simbólicos a esas carpetas para Claude Code. En Windows sin `core.symlinks` el enlace aparece como un archivo de texto; en Linux o macOS funciona tras clonar.

**Recorrido de fotos con una sola orden** (`landing-design`). El scroll lleva de la calle a la mesa, y allí cada plato o producto se monta solo. Sin vídeo. Deja las fotos en una carpeta, los datos del negocio en `docs/context/`, y pide:

> Haz la landing con el recorrido de fotos. Las fotos están en `<carpeta>`.

El agente te contesta una vez, con la spec y lo que le falte: textos, permiso para el modelo de imágenes y para instalar. Apruébala y sigue hasta el final.

- Agente: cualquiera que pueda ver imágenes. Cuenta con más de media hora para cinco fotos; si Codex llega a su límite de uso, lo hecho queda en el proyecto.
- Fotos: el interior y cada plato; la fachada es opcional. Valen las de redes sociales, aunque estén torcidas: el modelo de imágenes las endereza y tú les das el visto bueno.
- Herramientas: `sharp`, `playwright` y un modelo que edite fotos. Sin ese modelo hacen falta fotos rectas, y otras iguales hechas quitando cosas.
- Claude Code pregunta antes de cada imagen de Codex. Para dejarlo solo, añade `Bash(codex exec *)` a `allow`; vale para cualquier orden de Codex, también sin sandbox.
- Detalle: `.agents/skills/landing-design/references/photo-journey.md`.

## OpenCode

- `.opencode/agents/` incluye `coordinator.md` (agente primario) y cuatro especialistas: `explorer`, `planner`, `implementer`, `verifier`.
- OpenCode carga las definiciones de agente desde ese directorio. La configuración usa frontmatter nativo `mode` y `permission`; revisa la referencia oficial [Agents](https://opencode.ai/docs/agents/) para tu versión.
- El coordinador delega según necesidad; los especialistas consultan siempre `AGENTS.md` y `docs/agent-workflow.md`. Sus prompts solo asignan el rol y el formato de handoff.

## Claude Code

- Claude Code actual carga `AGENTS.md` automáticamente cuando no hay un `CLAUDE.md` aplicable. Este starter no instala un puente `CLAUDE.md`; conserva `AGENTS.md` como instrucciones canónicas.
- Un `CLAUDE.md` del proyecto o de un directorio ancestro puede tener precedencia y evitar que se apliquen estas instrucciones. Comprueba la jerarquía efectiva: importa `@AGENTS.md` desde el `CLAUDE.md` existente o configura Claude Code para cargar las instrucciones del proyecto; no dupliques aquí otra política.
- Versiones antiguas que no carguen `AGENTS.md` pueden requerir un puente explícito si el usuario decide habilitarlo. No se incluye ni se crea ese puente por defecto.
- `.claude/agents/` contiene los roles nativos. Claude Code descubre agentes Markdown con frontmatter `name`, `description` y `tools`; conserva esas definiciones independientes de este archivo.
- Revisa [Sub-agents](https://code.claude.com/docs/en/sub-agents) y la versión instalada. El verificador incluye `Bash` para ejecutar comandos de prueba/build/lint del proyecto autorizados por el coordinador. Esos comandos pueden tener efectos secundarios: `Bash` no impone no-escritura; aprobaciones y permisos efectivos dependen de Claude Code, la configuración del usuario y políticas del runtime. Si una comprobación requerida no puede ejecutarse con los permisos efectivos, informa bloqueo; no declares que pasó y pide decisión humana o un verificador aislado aprobado explícitamente.

## Codex

- En `.codex/agents/` cada especialista es un TOML independiente con `name`, `description`, `developer_instructions` y `sandbox_mode`.
- Codex descubre subagentes allí cuando la versión y configuración del usuario admiten subagentes. `read-only` se usa para explorer y verifier; planner (redacta artefactos) e implementer usan `workspace-write`. Detalle en la sección «Adaptador Codex» de `AGENTS.md`.
- Codex documenta estos modos de sandbox, no una lista portable de rutas editables: `workspace-write` no restringe al agente a las rutas citadas en sus instrucciones sin una política externa. Explorer y verifier conservan `read-only`; el verifier solo ejecuta comprobaciones permitidas en ese sandbox. Si una prueba requerida necesita escribir, no declares verde ni cambies silenciosamente a `workspace-write`: informa bloqueo y pide decisión humana o un verificador aislado aprobado explícitamente. La revisión independiente de requisitos/RF es distinta de la ejecución independiente de pruebas; registra ambas por separado. Confirma sandbox, approvals y configuración activa antes de confiar en límites. Consulta [Subagents](https://developers.openai.com/codex/subagents).

## Pi

- Pi lee instrucciones `AGENTS.md` y admite skills compartidas en `.agents/skills/`; consulta [Skills](https://pi.dev/docs/skills) y confirma la versión instalada.
- Usa `.agents/skills/agent-workflow/SKILL.md` y conserva `AGENTS.md`. El archivo `.pi/README.md` describe cómo mapear los contratos de rol si tu integración de subagentes de confianza los soporta.
- El núcleo de Pi no incluye un cargador universal de subagentes. Sin una integración configurada y verificada, usa un solo agente principal de forma serial; no supongas que estos archivos lanzan workers. El fallback serial no constituye verificación independiente: una persona distinta del implementador debe hacer la revisión externa. No declares completa la tarea si una comprobación requerida no se ejecutó; registra el bloqueo y solicita decisión humana o un verificador aislado aprobado.

## Elección opcional de modelos

No se fija ningún proveedor ni ID de modelo. Si el runtime permite asignar modelos por rol, el equipo puede elegir modelos disponibles localmente: por ejemplo, uno rápido para exploración y uno más capaz para arquitectura solo cuando la complejidad lo justifique. Selecciona también el nivel de esfuerzo disponible en ese runtime. Omite estas asignaciones si la versión no las admite; no copies sintaxis entre runtimes.

## Elegir el tamaño de proceso

Usa la ruta pequeña para un cambio acotado, local y de bajo riesgo: aclara el resultado observable, restricciones y comprobación; implementa y entrega evidencia. Si hay requisitos ambiguos, contradicciones o impacto amplio, para y pregunta. No hace falta fabricar una spec completa para un cambio realmente pequeño.

Usa el ciclo SDD completo para una feature sustancial: spec con RF verificables y «Autorizaciones de ejecución» → **aprobación humana de la spec** → bucle autónomo (plan validado por el verificador, una tarea cada vez, verificación por tarea y pase final) → **revisión humana del producto**. Si cambian los requisitos, se vuelve a aprobar la spec.

## Nota de seguridad

Los prompts y archivos de instrucciones expresan reglas de trabajo, pero por sí solos **no pueden imponer ni garantizar permisos del sistema**. Los controles efectivos dependen del runtime, su versión, sandbox, configuración del usuario y políticas externas. Configúralos y verifícalos por separado. No guardes secretos en estos documentos.
