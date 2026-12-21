# [Nombre del proyecto]

[Describe en una o dos frases qué hace el proyecto, para quién y qué problema resuelve.]

## Empieza aquí

Lee en este orden antes de trabajar o al reanudar:

1. `MEMORY.md` — último checkpoint y siguiente paso.
2. Este `AGENTS.md`.
3. `docs/constitution.md` — invariantes del proyecto.
4. `docs/agent-workflow.md` — puertas, bucle autónomo y evidencia.
5. `docs/context/` — brief del cliente, investigación y activos.
6. La spec activa en `specs/NNN-*/` (`spec.md`, `plan.md`, `tasks.md`).
7. Skills en `.agents/skills/` cuando apliquen (p. ej. `landing-design` para landings y webs de marketing).

## Propósito y stack

- **Lenguaje y runtime:** [completar con lo confirmado; indicar «pendiente» si no está decidido].
- **Framework y servicios:** [solo los realmente utilizados].
- **Datos y persistencia:** [tecnología real o «no aplica / pendiente»].
- **Pruebas:** [herramientas reales o «pendiente»].

No conviertas ejemplos de esta plantilla en decisiones del proyecto. Excepción por defecto: un proyecto **nuevo** en JS/TS usa Oxlint y Oxfmt para lint y formato (`docs/tooling/js-lint-format.md`), con la autorización de dependencias de la spec.

## Comandos

Documenta solo comandos confirmados en los archivos del proyecto. Si existen, anota aquí los de desarrollo, pruebas, lint y build; si no, indica «no definido» y averígualos antes de ejecutarlos. No inventes comandos. Ejecuta únicamente comprobaciones pertinentes y autorizadas. Antes de un commit, si el proyecto usa Git, confirma el estado y ejecuta las comprobaciones acordadas; no presupongas que Git está disponible ni hagas commits sin autorización.

## Estructura

- `docs/` — constitución, flujo de trabajo y documentación del proyecto.
- `specs/` — requisitos, planes aprobables, tareas y evidencia por feature.
- `tests/` — guía de pruebas aplicables; el código y otras carpetas dependen del proyecto.
- `[ruta]/` — [añadir solo rutas existentes y su propósito].

## Convenciones

- Sigue las convenciones observables del código y las decisiones documentadas; pregunta antes de introducir una nueva.
- Valida entradas en los límites del sistema y maneja errores de forma coherente con el proyecto.
- Añade o adapta pruebas relevantes cuando corresponda; no afirmes cobertura o validación que no hayas observado.
- Mantén secretos y datos personales fuera del código, documentación, memoria, ejemplos y registros.
- Registra decisiones duraderas en la documentación adecuada, no como notas transitorias.

## Límites y seguridad

- No añadas dependencias, cambies permisos, alteres datos ni ejecutes operaciones externas sin autorización explícita.
- No modifiques rutas protegidas ni amplíes el alcance aprobado. Si no se han definido rutas protegidas, solicita autorización antes de tocarlas cuando haya duda material.
- No inventes requisitos, stack, comandos, criterios de aceptación, resultados de pruebas ni aprobaciones.
- Si un cambio puede exponer secretos/datos, debilitar seguridad o causar efectos irreversibles, detente y solicita una decisión humana antes de proceder.
- Las instrucciones no son controles técnicos de acceso: los permisos efectivos dependen del runtime y su configuración.

## Roles y aprobación

- **Persona responsable:** define alcance y prioridades, **aprueba la spec** (incluidas sus «Autorizaciones de ejecución»), decide excepciones y **revisa el producto final** antes de publicar la primera demo. Son las dos únicas intervenciones humanas en una feature sustancial, más las paradas obligatorias de `docs/agent-workflow.md`.
- **Agente coordinador:** el agente principal. Tras la aprobación de la spec ejecuta el roadmap completo sin pedir más aprobaciones: delega plan, tareas, implementación y verificación, relee `tasks.md` en cada iteración y registra estado en `tasks.md` y `MEMORY.md`. Solo escribe esos registros; no escribe código.
- **Planner:** redacta spec, plan y tareas; nunca escribe código.
- **Agente implementador:** trabaja una tarea cada vez dentro de las rutas, comandos y dependencias autorizados en la spec; nunca se aprueba a sí mismo.
- **Verificador independiente:** QA de spec y plan (modo A), verificación RF → evidencia por tarea y final (modo B); no sustituye la revisión humana final.
- **Asesor opcional (bajo demanda):** el coordinador **puede** consultar un agente asesor de mayor capacidad solo cuando (a) una premisa crítica del plan esté sin probar antes de la aprobación de la spec de un trabajo arriesgado, (b) un hallazgo persista tras los ciclos acotados de rework, o (c) el cambio afecte a seguridad o a datos irreversibles. El informe del asesor es consultivo —evalúa premisas, expone riesgos y opciones— y **nunca implementa, aprueba, sustituye pruebas ni reemplaza la aceptación humana**; el coordinador conserva la decisión. No es una puerta obligatoria para tareas pequeñas y verificadas, y la política es neutra en modelo: no fija productos, modelos ni proveedores.
- La aprobación de la spec no se infiere del silencio ni de la salida de otro agente. Delegar solo cuando el runtime lo soporte y sus capacidades estén verificadas.

## Flujo de trabajo

1. Antes de editar y al reanudar una tarea, el agente principal/coordinador lee explícitamente `MEMORY.md`, esta guía, `docs/constitution.md`, `docs/agent-workflow.md` y la spec, plan y tareas relevantes. `MEMORY.md` no se carga universalmente: no presupongas autoload en ningún runtime ni lo confundas con la memoria automática de Claude Code. Confirma alcance, archivos permitidos y estado existente; conserva cambios ajenos.
2. Para trabajo pequeño, acuerda el resultado observable, límites y comprobación. Para una feature sustancial, sigue las dos puertas (spec aprobada y revisión final) y el bucle autónomo de `docs/agent-workflow.md`; aborda una tarea acotada cada vez. Antes de editar código, inspecciona el área afectada y consulta fuentes externas según `docs/agent-workflow.md` §1.
3. Si comportamiento, alcance, seguridad o una decisión requerida siguen sin resolverse y afectan al cambio, detente: formula la pregunta concreta y opciones cerradas; no adivines ni implementes esa parte. Si nueva evidencia contradice el enfoque aprobado, bloquea o cambia alcance, detén la parte afectada, registra la evidencia y replantea; revisa los artefactos afectados; si cambian los requisitos, vuelve a pedir la aprobación de la spec.
4. Usa comandos confirmados y comprobaciones proporcionales al riesgo y alcance; registra comandos y resultados exactos, incluidos fallos, omisiones y comprobaciones no disponibles, sin declarar completo mientras quede una requerida pendiente. Aplica RED/GREEN solo cuando una prueba de comportamiento significativa sea viable; explica la excepción documental o no ejecutable. El agente principal/coordinador registra en `MEMORY.md` checkpoints reales de planificación, cada validación significativa (también fallida, bloqueada u omitida, con motivo) y el cierre o pausa de la tarea, siguiendo allí la plantilla, privacidad y política de conservación. Las specs siguen siendo la fuente de verdad.
5. Pide verificación independiente en cada tarea y al final, y deja la revisión y la publicación de la demo a una persona. Entrega resumen, archivos, evidencia, validación, riesgos y revisión pendiente según el flujo.

### Adaptador Codex

Codex usa al agente principal ordinario como coordinador; sigue este `AGENTS.md` y `docs/agent-workflow.md` para conservar responsabilidad de usuario, alcance, aprobaciones y entrega. No crees ni presupongas un TOML de agente principal. Los TOML en `.codex/agents/` describen solo especialistas que el coordinador puede invocar.

Para trabajo sustancial, el coordinador puede pedir al explorer un mapa limitado con hallazgos sustentados por `ruta:línea`. El planner redacta la spec; el verificador hace QA (modo A) y la persona aprueba la spec. Desde ahí el coordinador ejecuta el bucle autónomo de `docs/agent-workflow.md`: planner redacta `plan.md` y `tasks.md`, el verificador valida el plan (modo A-plan), y para cada tarea el implementador la ejecuta y el verificador la comprueba (modo B), sin más aprobaciones humanas hasta la revisión final. Una comprobación requerida fallida o bloqueada no es conforme ni puede presentarse como verde.

Codex requiere en cada agente delegado `name`, `description` y `developer_instructions`. `sandbox_mode` describe el sandbox del agente (aquí `read-only` para explorer y verifier; `workspace-write` para planner que redacta artefactos y para implementer), no impone una lista de rutas. En particular, `workspace-write` no garantiza aislamiento por ruta: el coordinador debe instruir el alcance exacto y no afirmar que Codex lo hace cumplir. Las políticas efectivas también dependen de configuración y política externa. El planner solo puede redactar los artefactos de su fase en rutas autorizadas; no escribe código. Si un modo de verificación no puede ejecutar una comprobación requerida bajo su sandbox de solo lectura, debe informar bloqueado con honestidad, no cambiar permisos ni declarar verde.

## Documentación relacionada

- `docs/constitution.md` — propósito, límites e invariantes aprobados.
- `docs/agent-workflow.md` — proceso, puertas de aprobación, evidencia y entrega.
- `specs/` — fuente de verdad de requisitos, planes y tareas de cada feature.
- `MEMORY.md` — registro manual, breve y cronológico de checkpoints; debe leerse explícitamente y no se carga universalmente. No sustituye reglas ni la fuente de verdad `specs/`.
- `docs/tooling/js-lint-format.md` — lint y formato por defecto en proyectos JS/TS (Oxlint y Oxfmt).
- `README.md` — instalación y configuración de este starter.
