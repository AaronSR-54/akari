# Proposal

## Why

Los hooks viven en `apps/web/src/components/hooks/`, pero no son componentes: son
estado, efectos y orquestación. Además hay tres hooks sueltos en
`apps/web/src/lib/`, que debería quedar solo para lógica pura.

## What Changes

- `apps/web/src/hooks/` como carpeta hermana de `components/`.
- Secciones: `data/`, `cloud/`, `forms/`, `layout/` y `screens/`.
- Los tres hooks de `lib/` (`use-carousel`, `use-fit-count`, `use-min-width`)
  pasan a `hooks/layout/`.
- `hooks/index.ts` reexporta los hooks de datos para conservar el barrel.
- Guard de capas y documentación actualizados.

## Fuera de alcance

- Mover o agrupar los componentes por feature. Va en otro change.
- Cambiar comportamiento, textos o markup.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- 44 archivos movidos y sus imports, incluidos los tests de hooks.
- `test/architecture-layers.test.mjs` y
  `docs/desarrollo/convenciones-componentes.md`.
- Sin cambios funcionales.
