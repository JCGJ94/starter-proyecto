# Spec NNN — [nombre de la feature]

> Plantilla. Copia esta carpeta a `specs/NNN-nombre/` y rellénala. Borra las indicaciones entre corchetes.

**Estado:** borrador | aprobada — [fecha] por [persona]

La aprobación de esta spec es la **única aprobación humana** antes de la revisión final del producto. Al aprobarla autorizas el roadmap completo y todo lo listado en «Autorizaciones de ejecución»; nada más (ver `docs/agent-workflow.md`).

## Necesidad

[Quién lo necesita, qué problema resuelve y por qué ahora.]

## Alcance

- [Comportamiento incluido.]

## Fuera de alcance

- [Exclusiones deliberadas.]

## Requisitos funcionales

- **RF-1:** [comportamiento observable]. **Evidencia:** [prueba, inspección o demostración que lo confirma].
- **RF-2:** [incluye casos negativos o límite cuando importen]. **Evidencia:** [...]

## Criterios de demo

Lo que la persona revisará en la puerta 2 antes de publicar la primera demo.

- [Ej.: la home carga en móvil y escritorio sin errores de consola.]
- [Ej.: el CTA principal lleva a reservar.]

## Autorizaciones de ejecución

Todo lo que no figure aquí obliga al coordinador a parar y preguntar.

- **Stack:** [lenguaje, framework, versión].
- **Dependencias permitidas:** [paquetes o «las que requiera el stack elegido, sin servicios de pago»].
- **Tests (obligatorio):** Playwright por defecto para webs (`npx playwright install`, `npx playwright test`); runner unitario si hay lógica (p. ej. Vitest, `npx vitest run`). Si no hay tests, escribe «sin tests» y el motivo.
- **Comandos permitidos:** [p. ej. `npm install`, `npm run dev`, `npm run build`, `npm test`].
- **Rutas editables:** [p. ej. todo el repo salvo `docs/context/` y `.env*`].
- **Servicios externos:** [ninguno | APIs concretas sin coste].
- **Prohibido sin preguntar:** deploy, publicación, push/PR/merge, datos reales, secretos, servicios de pago.

## Riesgos y preguntas abiertas

- [Pregunta con opciones cerradas; debe resolverse antes de aprobar.]
