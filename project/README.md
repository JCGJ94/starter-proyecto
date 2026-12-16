# Starter de proyecto: guía de instalación

Este starter ofrece un flujo SDD portátil, neutral respecto a herramientas, modelos, lenguaje y framework. Copia **solo el contenido de esta carpeta** a la raíz del proyecto de destino; no copies los materiales v0 del repositorio que lo contiene.

## Árbol

```text
project-root/
├── AGENTS.md                         # instrucciones raíz completas y contrato del proyecto
├── MEMORY.md                         # contexto transitorio, no reglas
├── .agents/skills/agent-workflow/    # opcional; no instalado por defecto
├── .opencode/agents/                 # opcional; no instalado por defecto
├── .claude/agents/                   # opcional; no instalado por defecto
├── .codex/agents/                    # opcional; no instalado por defecto
├── .pi/                              # notas de integración opcionales; no instaladas por defecto
├── docs/
│   ├── constitution.md               # invariantes duraderas del proyecto
│   ├── agent-workflow.md             # ciclo de trabajo y evidencia
│   └── codex-adapter.md              # opcional; solo para Codex
├── specs/
│   └── 001-example/                  # ejemplo ilustrativo: reemplazar o eliminar
│       ├── spec.md                   # requisitos y criterios verificables
│       ├── plan.md                   # propuesta técnica pendiente de aprobación
│       └── tasks.md                  # unidades de trabajo y evidencia
└── tests/
    └── README.md                     # pruebas aplicables, sin comandos asumidos
```

No hay `src/` por defecto; créala solo si el proyecto la necesita. `project/` es el nuevo starter. Los materiales v0 que están junto a esta carpeta son referencias históricas y no se copian al proyecto generado. Los adaptadores que siguen son delgados y opcionales: remiten al contrato portable en `docs/agent-workflow.md` y a los roles raíz en `AGENTS.md`; no son una segunda metodología. Instala solo los runtimes que realmente uses. La sintaxis y capacidades son nativas de cada runtime, no una interfaz común.

## Primeros pasos

1. Personaliza `docs/constitution.md` con propósito, límites e invariantes reales; elimina ejemplos y marcadores.
2. Revisa y reemplaza/elimina `specs/001-example/`: es solo una muestra, no un compromiso de producto.
3. Usa `MEMORY.md` como registro manual y breve de checkpoints: el agente principal/coordinador lo lee explícitamente al iniciar y reanudar, y anota planificación, validaciones significativas (también fallidas, bloqueadas u omitidas) y cierre/pausa con resultado observado, evidencia y próximo paso. No presupongas carga automática ni lo confundas con la memoria automática de Claude Code; `specs/` sigue siendo la fuente de verdad. Sigue la plantilla y las reglas de privacidad/conservación del archivo.
4. Declara comandos y herramientas existentes en `tests/README.md`; no inventes comandos ni un stack.
5. Lee `docs/agent-workflow.md` antes de encargar trabajo. Las aprobaciones las da una persona, nunca el agente.
6. Al habilitar un runtime, conserva `AGENTS.md` y sigue la configuración correspondiente abajo. Verifica las versiones, herramientas y controles efectivos en tu instalación.

## OpenCode

- Copia `project/.opencode/agents/` a `.opencode/agents/` en la raíz del proyecto. Incluye `coordinator.md` (agente primario) y cuatro especialistas: `explorer`, `planner`, `implementer`, `verifier`.
- OpenCode carga las definiciones de agente desde ese directorio. La configuración usa frontmatter nativo `mode` y `permission`; revisa la referencia oficial [Agents](https://opencode.ai/docs/agents/) para tu versión.
- El coordinador delega según necesidad; los especialistas consultan siempre `AGENTS.md` y `docs/agent-workflow.md`. Sus prompts solo asignan el rol y el formato de handoff.

## Claude Code

- Claude Code actual carga `AGENTS.md` automáticamente cuando no hay un `CLAUDE.md` aplicable. Este starter no instala un puente `CLAUDE.md`; conserva `AGENTS.md` como instrucciones canónicas.
- Un `CLAUDE.md` del proyecto o de un directorio ancestro puede tener precedencia y evitar que se apliquen estas instrucciones. Comprueba la jerarquía efectiva: importa `@AGENTS.md` desde el `CLAUDE.md` existente o configura Claude Code para cargar las instrucciones del proyecto; no dupliques aquí otra política.
- Versiones antiguas que no carguen `AGENTS.md` pueden requerir un puente explícito si el usuario decide habilitarlo. No se incluye ni se crea ese puente por defecto.
- Copia `project/.claude/agents/` a `.claude/agents/` en la raíz si necesitas los roles nativos. Claude Code descubre agentes Markdown con frontmatter `name`, `description` y `tools`; conserva esas definiciones independientes de este archivo.
- Revisa [Sub-agents](https://code.claude.com/docs/en/sub-agents) y la versión instalada. El verificador incluye `Bash` para ejecutar comandos de prueba/build/lint del proyecto autorizados por el coordinador. Esos comandos pueden tener efectos secundarios: `Bash` no impone no-escritura; aprobaciones y permisos efectivos dependen de Claude Code, la configuración del usuario y políticas del runtime. Si una comprobación requerida no puede ejecutarse con los permisos efectivos, informa bloqueo; no declares que pasó y pide decisión humana o un verificador aislado aprobado explícitamente.

## Codex

- Copia `project/.codex/agents/` a `.codex/agents/` en la raíz. Cada especialista es un TOML independiente con `name`, `description`, `developer_instructions` y `sandbox_mode`.
- Codex descubre subagentes allí cuando la versión y configuración del usuario admiten subagentes. `read-only` se usa para explorer y verifier; planner (redacta artefactos) e implementer usan `workspace-write`. Detalle en `docs/codex-adapter.md`.
- Codex documenta estos modos de sandbox, no una lista portable de rutas editables: `workspace-write` no restringe al agente a las rutas citadas en sus instrucciones sin una política externa. Explorer y verifier conservan `read-only`; el verifier solo ejecuta comprobaciones permitidas en ese sandbox. Si una prueba requerida necesita escribir, no declares verde ni cambies silenciosamente a `workspace-write`: informa bloqueo y pide decisión humana o un verificador aislado aprobado explícitamente. La revisión independiente de requisitos/RF es distinta de la ejecución independiente de pruebas; registra ambas por separado. Confirma sandbox, approvals y configuración activa antes de confiar en límites. Consulta [Subagents](https://developers.openai.com/codex/subagents).

## Pi

- Pi lee instrucciones `AGENTS.md` y admite skills compartidas en `.agents/skills/`; consulta [Skills](https://pi.dev/docs/skills) y confirma la versión instalada.
- Copia `.agents/skills/agent-workflow/SKILL.md` y conserva `AGENTS.md`. El archivo `.pi/README.md` describe cómo mapear los contratos de rol si tu integración de subagentes de confianza los soporta.
- El núcleo de Pi no incluye un cargador universal de subagentes. Sin una integración configurada y verificada, usa un solo agente principal de forma serial; no supongas que estos archivos lanzan workers. El fallback serial no constituye verificación independiente: una persona distinta del implementador debe hacer la revisión externa. No declares completa la tarea si una comprobación requerida no se ejecutó; registra el bloqueo y solicita decisión humana o un verificador aislado aprobado.

## Elección opcional de modelos

No se fija ningún proveedor ni ID de modelo. Si el runtime permite asignar modelos por rol, el equipo puede elegir modelos disponibles localmente: por ejemplo, uno rápido para exploración y uno más capaz para arquitectura solo cuando la complejidad lo justifique. Selecciona también el nivel de esfuerzo disponible en ese runtime. Omite estas asignaciones si la versión no las admite; no copies sintaxis entre runtimes.

## Elegir el tamaño de proceso

Usa la ruta pequeña para un cambio acotado, local y de bajo riesgo: aclara el resultado observable, restricciones y comprobación; implementa y entrega evidencia. Si hay requisitos ambiguos, contradicciones o impacto amplio, para y pregunta. No hace falta fabricar una spec completa para un cambio realmente pequeño.

Usa el ciclo SDD completo para una feature sustancial: redactar spec y criterios RF verificables; obtener aprobación humana explícita de la spec; preparar juntos plan y tareas y obtener aprobación humana explícita de ambos antes de implementar; después ejecutar una tarea acotada por vez. La aprobación del plan no aprueba cambios posteriores de alcance. Requisitos sin resolver detienen el trabajo afectado.

## Nota de seguridad

Los prompts y archivos de instrucciones expresan reglas de trabajo, pero por sí solos **no pueden imponer ni garantizar permisos del sistema**. Los controles efectivos dependen del runtime, su versión, sandbox, configuración del usuario y políticas externas. Configúralos y verifícalos por separado. No guardes secretos en estos documentos.
