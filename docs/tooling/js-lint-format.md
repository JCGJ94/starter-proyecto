# Lint y formato en proyectos JavaScript/TypeScript: Oxlint y Oxfmt

Estándar de la plantilla para proyectos **nuevos** en JS/TS. No se aplica a proyectos que ya tienen ESLint o Prettier funcionando, salvo que el responsable lo apruebe. Instalar estas dependencias sigue necesitando la autorización de la spec (`docs/agent-workflow.md`).

## Qué mejora y qué no

- **Mejora:** el tiempo de lint y formato en desarrollo, en pre-commit y en CI. Medido el 2026-12-21 en un proyecto Next.js de 28 archivos:
  - Oxlint tarda 0,25 s;
  - ESLint, con la configuración de Next, tarda 2–2,8 s.

  La diferencia crece con el tamaño del proyecto.
- **No mejora:** el rendimiento de la web. Son herramientas de desarrollo, y no cambian lo que descarga el visitante ni cómo se cargan las imágenes o los vídeos.

## Configuración

- **Oxlint** es el linter principal: se ejecuta en cada cambio y en el pre-commit.
- **ESLint** se queda solo con las reglas que Oxlint aún no tiene, como algunas de Next.js, y se ejecuta en CI.
- **`eslint-plugin-oxlint`** desactiva en ESLint las reglas que ya revisa Oxlint, para no revisarlas dos veces.

`.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "react", "react-perf", "jsx-a11y", "import", "nextjs"],
  "categories": { "correctness": "error" },
  "rules": { "react/react-in-jsx-scope": "off" },
  "ignorePatterns": [".next/**", "out/**", "build/**", "next-env.d.ts"]
}
```

Quita el plugin `nextjs` si el proyecto no usa Next. Activa otras categorías (`suspicious`, `perf`) solo después de revisar sus avisos: en la prueba, `suspicious` marcó sobre todo estilo, como `no-underscore-dangle`.

`eslint.config.mjs` (Next.js):

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import oxlint from "eslint-plugin-oxlint";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...oxlint.buildFromOxlintConfigFile("./.oxlintrc.json"), // siempre al final
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
```

En un proyecto sin un framework que necesite plugins de ESLint, prescinde de ESLint.

Scripts de `package.json`:

```json
{
  "lint": "oxlint",
  "lint:full": "oxlint && eslint .",
  "format": "oxfmt",
  "format:check": "oxfmt --check"
}
```

- Usa `lint` mientras trabajas.
- Usa `lint:full` en CI y antes de entregar.
- Para migrar un ESLint existente, usa `npx @oxlint/migrate`. Revisa el resultado: en la prueba pasó 79 de 86 reglas, no migró el parser ni los ajustes de Next y desactivaba `correctness`.

## Oxfmt (formato)

- **Estado:** beta. La versión probada es la 0.83.0, del 2026-12; fíjala en `package.json`.
- **Arranque:** crea `.oxfmtrc.json` con `npx oxfmt --init`. Si el proyecto venía de Prettier, usa `npx oxfmt --migrate=prettier`.
- **Velocidad:** 21 archivos en 7 ms.
- **Formatos:** JS, TS, CSS, JSON y Markdown. Ordena las clases de Tailwind sin plugins.
- **Límite:** aún no acepta plugins de Prettier. Si el proyecto necesita uno, usa Prettier.
- **Primer commit:** formatea todo el proyecto en un commit propio, sin otros cambios.

## Fuentes

- https://oxc.rs/docs/guide/usage/linter/plugins
- https://github.com/oxc-project/oxlint-migrate
- https://npmjs.com/package/eslint-plugin-oxlint
- https://oxc.rs/blog/2026-02-24-oxfmt-beta
- https://oxc.rs/docs/guide/usage/formatter
- https://nextjs.org/docs/app/api-reference/config/eslint
