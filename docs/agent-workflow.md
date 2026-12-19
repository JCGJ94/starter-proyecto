# Flujo de trabajo del agente

Este contrato complementa la constitución. Mantén los archivos de feature como fuente de verdad de requisitos, plan, tareas y evidencia. Las definiciones nativas de OpenCode, Claude Code y Codex, y la skill compartida opcional, son adaptadores delgados: asignan roles y enlazan aquí; no reemplazan ni duplican este flujo. Pi requiere una integración externa para ejecutar subagentes (ver `.pi/README.md`).

## 1. Clasificar el cambio

Para un cambio pequeño, local y de bajo riesgo, usa una nota breve de objetivo, límites y comprobación en la tarea o entrega. No impongas el ciclo completo de SDD sin necesidad. Si aparece ambigüedad, contradicción, riesgo material o alcance que crece, detente y acuerda el siguiente paso.

Antes de editar código, tanto en cambios pequeños como en features sustanciales, inspecciona proporcionalmente el área afectada, las convenciones del proyecto, las versiones de dependencias instaladas y las comprobaciones aplicables; en cambios pequeños limita la inspección a lo local pertinente, sin explorar todo el repositorio. Prioriza fuentes locales y recupera evidencia adicional de forma dirigida cuando una duda o cambio material lo requiera. Si un comportamiento externo no se puede confirmar localmente, prefiere documentación oficial relevante para la versión instalada y usa Context7 solo si está disponible y resulta útil; cita la fuente consultada e indica cualquier discrepancia con el código instalado o los requisitos aprobados. Si la herramienta o documentación necesaria no está disponible, declara esa limitación; nunca afirmes consultas no realizadas ni fuerces documentación externa para cambios verificables localmente. La evidencia nueva que contradiga el enfoque, bloquee el trabajo o cambie el alcance exige detener la parte afectada, registrar el hallazgo y replantear los artefactos correspondientes antes de continuar.

Para una feature sustancial el flujo tiene **solo dos puertas humanas**: aprobar la spec y revisar el producto final. Todo lo intermedio lo ejecuta el coordinador de forma autónoma.

### Puerta 1 — aprobación de la spec

1. Redacta `spec.md` a partir de `specs/_template/spec.md`: necesidad, alcance, exclusiones, requisitos funcionales (RF) con criterios observables, **criterios de demo** y la sección **«Autorizaciones de ejecución»** (stack, dependencias permitidas, comandos permitidos, rutas editables y acciones prohibidas).
2. El verificador hace QA de la spec (modo A) y el coordinador resuelve con la persona las preguntas abiertas.
3. La persona responsable **aprueba explícitamente la spec** y lo registra en ella (`Estado: aprobada — fecha`). Esa aprobación autoriza todo lo listado en «Autorizaciones de ejecución» y el roadmap completo de la feature; nada más.

### Ejecución autónoma (sin puertas humanas intermedias)

4. El planner redacta juntos `plan.md` y `tasks.md`. El verificador revisa el plan (modo A-plan): cada RF tiene al menos una tarea, cada tarea tiene una comprobación observable, toda tarea con comportamiento comprobable declara el test que se escribe primero (Playwright por defecto en webs) o el motivo de «no aplica», y nada sale de las autorizaciones. Con veredicto conforme, el coordinador anota `Plan: validado — fecha` en `tasks.md`; no requiere aprobación humana.
5. Bucle del roadmap, **reanudable**: en cada iteración el coordinador relee `tasks.md`, toma la primera tarea que no esté `verificada` y:
   1. asigna esa única tarea al implementador, con rutas y comprobaciones autorizadas;
   2. pide al verificador el modo B para esa tarea;
   3. ante hallazgos, permite como máximo dos ciclos de rework;
   4. actualiza `tasks.md` (estado y evidencia) y añade un checkpoint en `MEMORY.md`;
   5. si el proyecto usa Git, pide al implementador el commit local de la tarea verificada y pasa a la siguiente.
   El estado vive en los archivos, nunca en la memoria de la conversación: tras una compactación o en una sesión nueva, el bucle continúa donde se quedó.
6. Al terminar todas las tareas, el verificador hace un pase final de todos los RF y de la build o preview acordada.

### Paradas obligatorias

El coordinador detiene el trabajo afectado y hace **una** pregunta con opciones cerradas solo si:

- una acción necesaria no está cubierta por «Autorizaciones de ejecución» (dependencia nueva, comando, ruta, servicio);
- falta una decisión de producto o los requisitos se contradicen;
- un hallazgo persiste tras dos ciclos de rework;
- la acción es irreversible o externa: deploy, publicación, push, PR o merge, datos reales, secretos o servicios de pago.

Si cambian los requisitos, se revisa la spec y se vuelve a la puerta 1.

### Puerta 2 — revisión final del producto

7. El coordinador entrega el informe de demo: cómo arrancar o previsualizar, matriz RF → evidencia, comprobaciones ejecutadas, riesgos y pendientes.
8. La persona revisa el producto y lo acepta o pide cambios. **Publicar la demo es siempre decisión humana.**

Los requisitos ambiguos, incompatibles o pendientes de decisión detienen el trabajo: no los resuelvas inventando. Una aprobación nunca se infiere del silencio, de un borrador ni de un permiso de herramienta; la única aprobación humana intermedia es la de la spec.

## 2. Implementar con evidencia

Antes de editar y al reanudar una tarea, el agente principal/coordinador lee explícitamente `MEMORY.md` junto con instrucciones y artefactos relevantes. No presupongas que ese archivo se carga automáticamente en ningún runtime ni lo confundas con la memoria automática de Claude Code. Antes de delegar, comunica el contexto pertinente; el coordinador conserva la responsabilidad de incorporar checkpoints.

Antes de editar, confirma alcance autorizado, archivos permitidos y estado existente; conserva cambios ajenos. No expandas el alcance por conveniencia. Actualiza `tasks.md` con estado y evidencia observada, no con intención.

Mantén en `MEMORY.md` un registro cronológico conciso: checkpoint de cada hito de planificación, acción de validación significativa (incluida fallida, bloqueada u omitida, con motivo) y cierre o pausa de tarea. El agente principal/coordinador es responsable de leerlo al inicio/reanudación y registrar los hechos, también si otro agente ejecutó la acción. Usa la plantilla y política de privacidad/conservación del propio archivo. Fecha, feature/tarea, tipo de acción, resultado/estado observado, evidencia/enlaces y próximo paso son los campos mínimos. No fabriques entradas ni resultados. `specs/` conserva la fuente de verdad de requisitos, planes, tareas y evidencia detallada; ante discrepancia prevalecen las specs y las reglas duraderas, no la memoria transitoria. Registra en el checkpoint referencias breves, no dupliques contenido durable.

Si la spec autoriza un runner (Playwright por defecto en webs), el test de la tarea se escribe y se ve fallar antes de implementar. Aplica RED/GREEN cuando haya una prueba ejecutable, relevante y razonable para el comportamiento: primero observa que la prueba nueva o ajustada falla por la razón esperada; luego realiza el cambio mínimo y observa que pasa. Ejercita casos negativos o alternativos pertinentes. No inventes fases RED/GREEN para documentación, trabajo no comprobable con pruebas ejecutables o cuando no aplique; explica la excepción y ejecuta las comprobaciones disponibles.

Usa exclusivamente comandos y herramientas confirmados para este proyecto; los comandos y dependencias listados en «Autorizaciones de ejecución» de la spec aprobada cuentan como confirmados y autorizados. No supongas lenguaje, framework, runner, build, lint o dependencias. Elige comprobaciones proporcionales al alcance y riesgo; registra los comandos exactos ejecutados y su resultado, y separa lo no ejecutado, fallido, bloqueado o no disponible. No declares completa una tarea con comprobaciones requeridas pendientes.

## 3. Delegar y proteger cambios

Usa delegación solo si el runtime la soporta realmente y el rol delegado tiene instrucciones y capacidades verificadas. No supongas que un archivo de agente crea o inicia un subagente. El agente principal conserva la responsabilidad de alcance, aprobaciones, revisión y entrega. En el modo autónomo, el coordinador solo escribe los registros (`MEMORY.md` y el estado de `specs/*/tasks.md`); el código y los artefactos los escriben el planner y el implementador.

Para cambios con varios agentes, asigna un único escritor para el conjunto de archivos que puedan solaparse. Lecturas y verificaciones independientes pueden ejecutarse aparte; los escritores no trabajan en paralelo sobre el mismo árbol compartido. Espera cada handoff y revisa sus rutas y evidencia antes de continuar. El sandbox y permisos heredados los determina el runtime y la configuración del usuario; las instrucciones de rol no son una barrera de seguridad ni garantizan restricción por ruta. No concedas aprobaciones en nombre de una persona.

## 4. Verificar y cerrar

Una persona o agente **independiente del implementador** contrasta cada RF de la spec con evidencia concreta (prueba, inspección o demostración apropiada), incluidos casos límite acordados. Registra la relación RF → evidencia → resultado y discrepancias. Esta revisión independiente de los RF no equivale a ejecutar pruebas independientemente: registra quién/qué runtime ejecutó cada comando y su resultado por separado. No declares un RF verificado sin evidencia, y no sustituyas verificación independiente por el autocontrol del implementador. Si una comprobación requerida no está disponible o no puede ejecutarse con los permisos efectivos, no declares la tarea completa; informa bloqueo y solicita decisión humana o un verificador aislado aprobado explícitamente.

La aceptación final y cualquier excepción son humanas. Ante fallo, registra alcance afectado, evidencia, diagnóstico confirmado o hipótesis claramente etiquetada, y siguiente opción recomendada. Permite como máximo **dos ciclos acotados de rework** sobre el mismo hallazgo: cada ciclo debe tener causa/objetivo delimitado y comprobación. Si tras dos ciclos persiste, aparece un hallazgo nuevo fuera de alcance o se requiere decisión, detente y escala a la persona responsable con opciones; no sigas ampliando intentos.

En los mismos supuestos —premisa crítica sin probar para trabajo arriesgado antes de aprobar su spec, hallazgo persistente tras los ciclos acotados de rework, o cambios que afecten a seguridad o a datos irreversibles— el coordinador puede consultar, si lo estima útil, a un asesor consultivo externo (neutro en modelo). Su informe alimenta al coordinador, pero la persona sigue siendo el punto de decisión. Esta consulta no añade un ciclo extra de rework, no sustituye pruebas ni verificación independiente, y no reemplaza la aceptación final humana.

## 5. Formato de entrega

Cierra cada tarea con estos campos, incluso si algunos indican que no aplican:

- **Estado:** `completado` | `parcial` | `bloqueado` | `requiere_decisión`.
- **Resumen:** resultado y motivo.
- **Archivos:** rutas y cambios realizados.
- **Evidencia TDD:** RED, GREEN y casos alternativos/refactor cuando apliquen; declarar explícitamente cuando no aplique.
- **Validación:** comando exacto y resultado observado; o qué quedó sin ejecutar y por qué.
- **Riesgos/bloqueos:** pendientes reales o ninguno.
- **Revisión:** rutas y comportamientos a comprobar, incluyendo mapeo RF → evidencia.
- **Decisión requerida:** pregunta concreta, opciones cerradas y respuesta necesaria, si la hay.

No declares completado si queda una validación requerida fallida o una aprobación pendiente. Los estados no reemplazan la explicación de evidencia y riesgos.
