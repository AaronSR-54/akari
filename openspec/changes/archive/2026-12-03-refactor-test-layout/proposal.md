# Proposal

## Why

Los 74 archivos de test están repartidos por `apps/web/src`, `packages/*/src`, `scripts/` y el `tests/` de la raíz. No hay una estructura única: los tests viven mezclados con el código de producción, cada paquete tiene su propio `include` de TypeScript y el único test transversal (el guard de arquitectura) está en una carpeta distinta del resto. Eso dificulta ver de un vistazo qué está probado y qué no, y hace que mover o dividir un módulo arrastre tests y configuración.

La decisión es una carpeta `test/` en la raíz que replique la estructura de `src` de cada workspace, con alias para no llenar los imports de `../../../../`.

## What Changes

- Nueva raíz `test/` con la misma estructura que el código:
  - `test/apps/web/src/...` para `apps/web/src/...`.
  - `test/packages/<paquete>/src/...` para `packages/<paquete>/src/...`.
  - `test/scripts/...` para los tests de `scripts/`.
  - `test/architecture-layers.test.mjs` para el guard transversal.
- Se mueven los 74 archivos de test; `e2e/` se queda donde está porque usa Playwright y otro runner.
- Nuevos alias en Vitest y en el proyecto de TypeScript de los tests: `@web/*`, `@domain/*`, `@data/*`, `@ui/*`, `@tokens/*`, `@scripts/*` y `@test/*`.
- Nuevo `test/helpers/paths.ts` con `REPO_ROOT`, `WEB_SRC`, `UI_SRC`, `TOKENS_SRC`, etc., para los tests que leen archivos fuente o documentación.
- Nuevo `test/tsconfig.json` y un `typecheck` de raíz que incluye el árbol de tests; hoy los tests se comprueban porque viven dentro de cada workspace, y al moverlos hay que mantener esa garantía.
- `vitest.config.ts` pasa a incluir solo `test/**` (más `scripts` si se deja alguno allí) y añade los alias.
- Actualización de `docs/desarrollo/arquitectura.md` y `convenciones.md` con la nueva ubicación y la regla para tests nuevos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es una mudanza de tests y configuración; no cambia comportamiento ni aserciones. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- **Tests**: 74 archivos movidos; imports, `vi.mock`, rutas de `__dirname`/`import.meta.url` y fixtures re-apuntados.
- **Configuración**: `vitest.config.ts`, `test/tsconfig.json` (nuevo), script `typecheck` de `package.json`, `eslint.config.mjs` si hace falta.
- **Documentación**: `arquitectura.md`, `convenciones.md` y la nota de código nuevo.
- **Sin dependencias nuevas** y sin cambios en `e2e/`.
- **Riesgo principal**: tests que leen archivos fuente o documentación por ruta relativa (`design-system`, `bank-icon`, `favicon`, `dates`, `layout`, `tokens` y el guard); se tratan uno a uno y se verifica su ejecución, no solo el typecheck.
