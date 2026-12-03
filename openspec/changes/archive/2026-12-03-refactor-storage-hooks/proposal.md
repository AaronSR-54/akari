# Proposal

## Why

`login.tsx`, `onboarding.tsx` y `settings.tsx` seguían importando `@akari/data`
directamente, así que el guard de capas mantenía tres excepciones congeladas.
La lógica de comprobación de datos locales, carga de ejemplos y mantenimiento
del almacenamiento vivía dentro de las pantallas, junto a `toast` y navegación.

## What Changes

- `useHasLocalData` para la comprobación de `login`.
- `useDemoDataLoader` para la carga de ejemplos de `onboarding` y `settings`.
- `useSettingsStorage` con estado de almacenamiento, exportación, importación,
  carga de demo y reseteo.
- `lib/storage-error.ts`, `lib/external-links.ts`, `lib/download.ts` y
  `formatBytes` en `lib/format.ts` para sacar del componente el resto de I/O y
  constantes.
- El guard baja de **5 a 2 excepciones** (`providers` y `cloud-provider`), y la
  documentación de deuda congelada se actualiza.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/pages/login.tsx`, `onboarding.tsx`, `settings.tsx`.
- Nuevos hooks en `components/hooks/` y módulos en `apps/web/src/lib/`.
- `test/architecture-layers.test.mjs` y
  `docs/desarrollo/convenciones-componentes.md`.
- Sin dependencias nuevas. Fuera de alcance: dividir la UI de onboarding o de
  ajustes en más componentes.
