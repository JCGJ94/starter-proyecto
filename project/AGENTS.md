# [Nombre del proyecto]

[Describe en una o dos frases qué hace el proyecto, para quién y qué problema resuelve.]

## Propósito y stack

- **Lenguaje y runtime:** [completar con lo confirmado; indicar «pendiente» si no está decidido].
- **Framework y servicios:** [solo los realmente utilizados].
- **Datos y persistencia:** [tecnología real o «no aplica / pendiente»].
- **Pruebas:** [herramientas reales o «pendiente»].

No conviertas ejemplos de esta plantilla en decisiones del proyecto.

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

- **Persona responsable:** define alcance y prioridades, aprueba explícitamente las specs y planes sustanciales, decide excepciones y acepta el resultado.
- **Agente coordinador:** el agente principal ordinario que conduce la conversación, determina alcance y fase, solicita aprobaciones humanas, asigna trabajo acotado y sintetiza la entrega. No presupongas que existe una configuración nativa que convierta un especialista en agente principal.
- **Agente implementador:** trabaja solo dentro del alcance y los archivos autorizados; mantiene tareas y evidencia; nunca se aprueba a sí mismo.
- **Verificador independiente:** contrasta requisitos con evidencia y comunica discrepancias; no sustituye la aceptación humana.
- **Asesor opcional (bajo demanda):** el coordinador **puede** consultar un agente asesor de mayor capacidad solo cuando (a) una premisa crítica del plan esté sin probar antes de la aprobación de la spec de un trabajo arriesgado, (b) un hallazgo persista tras los ciclos acotados de rework, o (c) el cambio afecte a seguridad o a datos irreversibles. El informe del asesor es consultivo —evalúa premisas, expone riesgos y opciones— y **nunca implementa, aprueba, sustituye pruebas ni reemplaza la aceptación humana**; el coordinador conserva la decisión. No es una puerta obligatoria para tareas pequeñas y verificadas, y la política es neutra en modelo: no fija productos, modelos ni proveedores.
- La aprobación no se infiere del silencio ni de la salida de otro agente. Delegar solo cuando el runtime lo soporte y sus capacidades estén verificadas.

## Flujo de trabajo

1. Antes de editar y al reanudar una tarea, el agente principal/coordinador lee explícitamente `MEMORY.md`, esta guía, `docs/constitution.md`, `docs/agent-workflow.md` y la spec, plan y tareas relevantes. `MEMORY.md` no se carga universalmente: no presupongas autoload en ningún runtime ni lo confundas con la memoria automática de Claude Code. Confirma alcance, archivos permitidos y estado existente; conserva cambios ajenos.
2. Para trabajo pequeño, acuerda el resultado observable, límites y comprobación. Para una feature sustancial, sigue las puertas de spec y plan aprobados descritas en `docs/agent-workflow.md`; aborda una tarea acotada cada vez. Antes de editar código, inspecciona proporcionalmente el área afectada, las convenciones del proyecto, las versiones de dependencias instaladas y las comprobaciones aplicables; en cambios pequeños limita la inspección a lo local pertinente, sin explorar todo el repositorio. Prioriza fuentes locales y recupera evidencia adicional de forma dirigida cuando una duda o cambio material lo requiera. Si un comportamiento externo no se puede confirmar localmente, prefiere documentación oficial relevante para la versión instalada y usa Context7 solo si está disponible y resulta útil; cita la fuente consultada e indica cualquier discrepancia con el código instalado o los requisitos aprobados. Si la herramienta o documentación necesaria no está disponible, declara esa limitación; nunca afirmes consultas no realizadas ni fuerces documentación externa para cambios verificables localmente.
3. Si comportamiento, alcance, seguridad o una decisión requerida siguen sin resolverse y afectan al cambio, detente: formula la pregunta concreta y opciones cerradas; no adivines ni implementes esa parte. Si nueva evidencia contradice el enfoque aprobado, bloquea o cambia alcance, detén la parte afectada, registra la evidencia y replantea; revisa los artefactos afectados y solicita de nuevo las aprobaciones exigidas antes de continuar.
4. Usa comandos confirmados y comprobaciones proporcionales al riesgo y alcance; registra comandos y resultados exactos, incluidos fallos, omisiones y comprobaciones no disponibles, sin declarar completo mientras quede una requerida pendiente. Aplica RED/GREEN solo cuando una prueba de comportamiento significativa sea viable; explica la excepción documental o no ejecutable. El agente principal/coordinador registra en `MEMORY.md` checkpoints reales de planificación, cada validación significativa (también fallida, bloqueada u omitida, con motivo) y el cierre o pausa de la tarea, siguiendo allí la plantilla, privacidad y política de conservación. Las specs siguen siendo la fuente de verdad.
5. Pide verificación independiente cuando corresponda y deja la aceptación final a una persona. Entrega resumen, archivos, evidencia, validación, riesgos y revisión pendiente según el flujo.

### Adaptador Codex

Codex usa al agente principal ordinario como coordinador; sigue este `AGENTS.md` y `docs/agent-workflow.md` para conservar responsabilidad de usuario, alcance, aprobaciones y entrega. No crees ni presupongas un TOML de agente principal. Los TOML en `.codex/agents/` describen solo especialistas que el coordinador puede invocar.

Para trabajo sustancial, el coordinador puede pedir al explorer un mapa limitado con hallazgos sustentados por `ruta:línea`, dependencias y dudas explícitas. El planner entrega primero una propuesta de `spec.md` como borrador; el verificador realiza QA preaprobación (modo A), y solo después de aprobación humana explícita de la spec el planner propone juntos `plan.md` y `tasks.md`. Ningún borrador ni resultado de especialista aprueba contenido. Después de aprobación explícita de ambos, asigna una sola tarea aprobada a un implementador, indicando sus rutas autorizadas y comprobaciones. Solicita al verificador independiente el mapeo de cada RF a evidencia y resultado (modo B); mantén separada la evidencia de ejecución de comandos del juicio independiente. Una comprobación requerida fallida o bloqueada no es conforme ni puede presentarse como verde; informa el impedimento y deja la decisión correspondiente a la persona.

Codex requiere en cada agente delegado `name`, `description` y `developer_instructions`. `sandbox_mode` describe el sandbox del agente (aquí `read-only` para explorer y verifier; `workspace-write` para planner que redacta artefactos y para implementer), no impone una lista de rutas. En particular, `workspace-write` no garantiza aislamiento por ruta: el coordinador debe instruir el alcance exacto y no afirmar que Codex lo hace cumplir. Las políticas efectivas también dependen de configuración y política externa. El planner solo puede redactar los artefactos de su fase en rutas autorizadas; no escribe código. Si un modo de verificación no puede ejecutar una comprobación requerida bajo su sandbox de solo lectura, debe informar bloqueado con honestidad, no cambiar permisos ni declarar verde.

## Documentación relacionada

- `docs/constitution.md` — propósito, límites e invariantes aprobados.
- `docs/agent-workflow.md` — proceso, puertas de aprobación, evidencia y entrega.
- `specs/` — fuente de verdad de requisitos, planes y tareas de cada feature.
- `MEMORY.md` — registro manual, breve y cronológico de checkpoints; debe leerse explícitamente y no se carga universalmente. No sustituye reglas ni la fuente de verdad `specs/`.
- `README.md` — instalación y configuración de este starter.
