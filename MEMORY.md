# Registro de checkpoints del proyecto

Este archivo es un registro cronológico, breve y manual de hitos de trabajo. Sirve para retomar contexto; no es fuente de requisitos ni sustituye la evidencia durable de `specs/`. No presupongas que un runtime lo carga automáticamente: el agente principal/coordinador debe leerlo explícitamente al inicio y al reanudar trabajo, junto con las instrucciones y la spec pertinente.

## Quién y cuándo

El agente principal/coordinador es responsable de consultar y mantener este registro, también cuando delegue escritura o verificación. Añade una entrada:

- al acordar o actualizar un hito de planificación;
- tras cada acción significativa de validación, incluidas las que fallaron, quedaron bloqueadas o se omitieron, indicando el motivo;
- al terminar o pausar una tarea, con el estado y el siguiente paso.

Registra hechos observados, no intenciones como resultados ni aprobaciones inferidas. Anota fecha y hora con zona horaria si está disponible; si no, basta la fecha. Usa enlaces o rutas/evidencia verificable cuando existan; nunca inventes resultados o referencias. Las entradas de otros agentes se incorporan bajo responsabilidad del coordinador, identificando al actor cuando sea útil.

## Plantilla reutilizable

Copia una entrada por evento y elimina los campos que no correspondan, sin omitir resultado/estado ni próximo paso:

```text
- Fecha/hora (zona horaria) o fecha:
  Feature/tarea:
  Acción/tipo: planificación | validación | cierre | pausa | otro
  Resultado observado/estado: completado | fallido | bloqueado | omitido | en curso — detalle factual
  Evidencia/enlaces: comando exacto y salida resumida, ruta:línea, spec o enlace; indicar «ninguna» si no existe
  Rol/modelo y motivo de escalada: opcional; solo consulta de asesor o cambio de rol
  Próximo paso: acción concreta o «ninguno»
```

La línea «Rol/modelo y motivo de escalada» es opcional y neutra en modelo, sin fijar productos, modelos ni proveedores; se usa solo cuando se consultó a un asesor o cambió el rol, y no debe contener secretos ni datos personales o confidenciales.

No rellenes el registro con ejemplos ficticios. Empieza a añadir entradas solo cuando ocurran eventos reales.

## Precedencia, privacidad y conservación

`specs/` es la fuente de verdad para los hechos y las aprobaciones específicos de cada feature: requisitos, planes, tareas y evidencia detallada. Las reglas duraderas de `AGENTS.md` y `docs/constitution.md`, incluidas las de seguridad y los invariantes, siguen siendo obligatorias; ninguna spec las anula automáticamente. Si una spec parece contradecir una regla duradera, detén el trabajo afectado y solicita una resolución humana explícita. Ante discrepancias sobre hechos o aprobaciones de una feature, prevalece su spec aprobada: corrige o enlaza el checkpoint, no modifiques una spec aprobada silenciosamente. Este registro aporta únicamente contexto cronológico. Los resultados detallados permanecen en las specs o artefactos de validación; aquí basta un resumen fiel con referencia.

No registres secretos, credenciales, tokens, claves, datos personales ni contenido confidencial. Minimiza datos y pega solo extractos necesarios; si una salida contiene información sensible, no la copies y registra que se omitió por privacidad.

Mantén el archivo acotado: conserva los checkpoints activos y recientes; al crecer, archiva las entradas antiguas en un archivo fechado bajo `docs/archive/` solo si esa ubicación existe o se acuerda, y deja aquí un enlace/índice breve. No borres evidencia necesaria ni establezcas una caducidad automática; acuerda la ubicación y retención con la persona responsable si no hay política de archivo. Las specs y evidencias durables no se archivan ni reemplazan por este resumen.
