# Proposal

## Why

La UI usa tokens para color, tema y tipografía, pero conserva una capa de valores literales de Tailwind y de estilo inline: unos 66 `-[Npx]`/`-[0.14em]` en 18 archivos, además de `#000` en máscaras y un `20px` inline. Parte son equivalentes exactos de la escala generada, parte son dimensiones de layout/componente sin token (sidebar, header, avatar, segmented, logo) y parte son ajustes ópticos. Esto debilita la fuente única que el design system acaba de documentar y hace que un cambio global de tamaño o ritmo requiera editar pantallas a mano.

## What Changes

- Se sustituyen los valores arbitrarios que ya equivalen a la escala o a un estilo tipográfico publicado, sin cambio visual.
- Se añaden tokens semánticos para las dimensiones que hoy no tienen nombre: `size/avatar-*`, `size/control-*`, `size/sidebar-*`, `size/header`, `size/row-*`, `size/top-expense-*`, `size/hairline`, offsets de layout, `letterSpacing/*` y `screens/*` (360/390).
- Se reemplazan los literales inline (`20px` en `account-panel`) y los `#000` de máscaras cuando exista token equivalente; las marcas externas y los ajustes ópticos inevitables quedan en una allowlist documentada.
- Se amplía el guard de tokens para que `npm test` falle ante un `-[Npx]` nuevo no permitido en `packages/ui` y `apps/web`.
- Se actualiza `docs/desarrollo/ui-design-system.md` con los tokens nuevos y la política de excepciones.

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- (none) — es un refactor de tokens y tooling; el comportamiento observable de la UI no cambia y la obligación de no usar literales ya vive en `producto/fundaciones-ui`. Por eso el change declara `skip_specs: true`.

## Impact

- Código: `packages/tokens/src/tokens.ts`, `packages/tokens/scripts/generate.ts`, `packages/tokens/generated/*`; componentes de `packages/ui` y `apps/web`.
- Documentación: `docs/desarrollo/ui-design-system.md`, `docs/desarrollo/desviaciones.md`.
- Pruebas: `packages/tokens/src/tokens.test.ts`, `packages/ui/src/catalog.test.ts` o un guard nuevo; E2E de las pantallas tocadas.
- Sin cambios de dominio, datos, API ni migraciones.
- Depende del change `ui-audit-design-system` (referencia AI-readable y guard del catálogo).
