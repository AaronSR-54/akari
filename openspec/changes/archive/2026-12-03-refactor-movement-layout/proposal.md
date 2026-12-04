# Proposal

## Why

`movements.tsx` y `movement-detail.tsx` todavía contenían efectos de scroll y de
altura dentro de la pantalla. Eran lógica de navegador con listeners,
`requestAnimationFrame` y medidas que no se podía probar ni reutilizar.

## What Changes

- `hooks/use-movements-scroll.ts`: saldo compacto en móvil y fecha visible.
- `hooks/use-detail-columns-height.ts`: alto disponible de las columnas de
  detalle en escritorio.
- Ambas pantallas conservan su JSX y sus refs; solo invocan el hook.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `pages/movements.tsx`, `pages/movement-detail.tsx` y dos hooks nuevos.
- Sin cambios de comportamiento, clases ni textos.
