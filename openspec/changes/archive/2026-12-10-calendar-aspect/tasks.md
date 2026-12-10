# Tasks

## 1. Rejilla fluida con celdas cuadradas

- [x] 1.1 Quitar el tope y el centrado artificial de `Calendar`: la rejilla de días ocupa el ancho de su panel y las celdas usan `aspect-square`; verificar en Pagos y Movimientos a 900 y 1920 px que llena el panel y las celdas son cuadradas.
- [x] 1.2 Documentar la regla de proporción y ancho en `docs/desarrollo/ui-design-system.md`; verificar que la ficha de `Calendar` y la decisión quedan actualizadas.

## 2. Pruebas

- [x] 2.1 Ajustar `test/packages/ui/src/calendar.test.tsx` para comprobar la celda cuadrada y la cabecera de 24 px; verificar con `npx vitest run test/packages/ui/src/calendar.test.tsx`.
- [x] 2.2 Actualizar `e2e/payments.spec.ts` para comprobar que la rejilla ocupa el ancho interior del panel, que la celda es cuadrada y que crece de 900 a 1920 px; verificar con `npm run e2e:worktree` filtrando Pagos.
- [x] 2.3 Pasar `e2e/date-picker.spec.ts`, `e2e/planner.spec.ts` y `e2e/movement-detail.spec.ts` para confirmar que los selectores de fecha y los detalles siguen bien; verificar con `npm run e2e:worktree`.

## 3. Verificación final

- [x] 3.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; verificar que todo pasa sin errores.
- [x] 3.2 Ejecutar la suite E2E completa con `npm run e2e:worktree`; verificar que no hay regresiones fuera del calendario.

## Workflow follow-up

- Archivar el change y abrir la PR cuando la persona revise y apruebe.
- Mover las tarjetas a `DONE` y limpiar el claim tras el merge confirmado.
