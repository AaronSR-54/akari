# Tasks

> Todo el refactor vive en la rama `refactor`, junto al resto de changes.

## 1. Geometría

- [x] 1.1 Crear `lib/account-detail-layout.ts` con `computeHeroTop`, `computeChartHeight`, `computeRightMask` y `computeRightPad`, con pruebas.
- [x] 1.2 Crear `hooks/use-account-detail-layout.ts` con el efecto, `ResizeObserver`, scroll y resize; mismos topes, máscara y relleno.
- [x] 1.3 Cablear `account-detail.tsx` para usar el hook y retirar el `useLayoutEffect` del componente.

## 2. Cierre

- [x] 2.1 Ejecutar `typecheck`, `lint`, `test` y `build`.
- [x] 2.2 Revisar el detalle de cuenta con datos de ejemplo en escritorio y móvil.
