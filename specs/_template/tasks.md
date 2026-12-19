# Tareas NNN — [nombre de la feature]

> El coordinador relee este archivo en cada iteración y toma la primera tarea no `verificada`. El estado vive aquí, no en la conversación.

**Plan:** borrador | validado — [fecha] (verificador, modo A-plan)

Estados de tarea: `pendiente` → `en curso` → `implementada` → `verificada` | `bloqueada`.

| ID | RF | Tarea (resultado observable) | Test primero (RED) | Comprobación | Estado | Evidencia / commit |
|---|---|---|---|---|---|---|
| T1 | RF-1 | [Qué existe al terminar] | [`tests/e2e/rf1.spec.ts`: qué afirma] o «no aplica: motivo» | [Comando o inspección] | pendiente | |
| T2 | RF-2 | [...] | [...] | [...] | pendiente | |
| TF | todos | Pase final: verificador modo B sobre todos los RF + build/preview | suite completa | `npx playwright test` + build | pendiente | |

## Registro RF → evidencia

| RF | Evidencia | Resultado | Quién lo ejecutó |
|---|---|---|---|
| RF-1 | | sin verificar | |
