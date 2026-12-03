# Proposal

## Why

`pages/account-detail.tsx` mantenía dentro del componente un `useLayoutEffect`
de más de cien líneas que calculaba topes de sticky, altura de la gráfica,
máscara inferior y relleno de la columna derecha. Era lógica de geometría
enterrada en JSX, imposible de probar sin montar la pantalla.

## What Changes

- `lib/account-detail-layout.ts` con `computeHeroTop`, `computeChartHeight`,
  `computeRightMask` y `computeRightPad`.
- `hooks/use-account-detail-layout.ts` con el efecto, observadores y listeners;
  recibe los refs de la pantalla.
- `account-detail.tsx` conserva refs y JSX y solo invoca el hook.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/pages/account-detail.tsx`, nuevos
  `lib/account-detail-layout.ts` y `hooks/use-account-detail-layout.ts`.
- Pruebas en `test/apps/web/src/lib/account-detail-layout.test.ts`.
- Sin cambios de markup, clases ni comportamiento.
