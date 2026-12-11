# Tasks

## 1. Quitar la máscara de la card compacta

- [x] 1.1 Añadir en `apps/web/app/globals.css` la excepción para `html[data-compact-balance='true'] [data-shell-scroll]` que anula `mask-image` y `-webkit-mask-image`; verificar que la regla solo se activa en móvil con la card compacta y no afecta al resto de pantallas.
- [x] 1.2 Ampliar la prueba móvil de la card compacta en `e2e/accounts-movements.spec.ts` para comprobar que `[data-shell-scroll]` tiene `mask-image: none` con la card visible y que la máscara vuelve al subir; verificar con el caso concreto de Playwright.

## 2. Reservar el alto de la cabecera en la card

- [x] 2.1 Añadir al contenido de `[data-balance-compact]` un `padding-top` calculado como `calc(env(safe-area-inset-top, 0px) + var(--size-header) + var(--space-1))`; verificar que la card sigue fija en `top: 0`, a todo el ancho y con la redondez inferior intacta.
- [x] 2.2 Ampliar la misma prueba E2E para comprobar que la etiqueta de fecha, el importe y el buscador quedan por debajo de la píldora `[data-mobile-actions]` y que el buscador sigue visible en 390 × 844 y 320 × 720; verificar con Playwright móvil.

## 3. Documentación de UI

- [x] 3.1 Añadir la decisión a `docs/desarrollo/ui-design-system.md`: la card compacta de Movimientos no hereda la máscara y reserva el alto de la cabecera; actualizar la descripción de la pantalla de Movimientos si hace falta.
- [x] 3.2 Revisar que la documentación menciona el trade-off de perder el desvanecido inferior mientras la card está visible; verificar que coincide con el CSS y la prueba.

## 4. Verificación final

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; verificar que terminan sin errores.
- [x] 4.2 Ejecutar `npm run e2e` y confirmar que la prueba nueva pasa junto al resto.
- [x] 4.3 Revisar en el frontal móvil (`npm run preview:worktree`) el scroll de Movimientos en tema claro y oscuro; verificar que no hay máscara en la card ni solape con los botones.
- [x] 4.4 Revisar que no se han versionado artefactos ignorados ni cambios fuera del alcance; verificar con `git status`.

## 5. Cabecera compacta de Pagos

- [x] 5.1 Ampliar la excepción de `apps/web/app/globals.css` a `html[data-compact-payments='true'] [data-shell-scroll]` y añadir el mismo `padding-top` a la card `[data-payments-compact]`; verificar que conserva el mes, el total y el carril semanal.
- [x] 5.2 Alinear el botón «Filtros» de Pagos con el importe y añadir un buscador a todo el ancho al final de la cabecera, sin tapar ni desplazar el carril semanal.

## 6. Búsqueda y filtros de Pagos

- [x] 6.1 Añadir `query` al hook `use-payments-screen` y aplicarlo con `filterPaymentEntries(entries, filter, query)` al listado, al compromiso mensual y al estado vacío.
- [x] 6.2 Montar en `payments.tsx` una `Modal` «Filtros» con `SlidingTabs` de tipo y «Limpiar filtros» cuando haya filtros activos; el buscador por concepto vive en la cabecera, no en la hoja.
- [x] 6.3 Añadir pruebas unitarias de `filterPaymentEntries` que combinen tipo y búsqueda, incluyendo mayúsculas y espacios sobrantes.

## 7. Verificación de Pagos

- [x] 7.1 Ampliar `e2e/payments.spec.ts` para comprobar `mask-image: none`, ausencia de solape con `[data-mobile-actions]`, botón «Filtros» alineado con el importe y buscador visible en la cabecera en 390 × 844 y 320 × 720.
- [x] 7.2 Comprobar en el E2E que buscar un concepto desde la cabecera acota el listado, que la hoja conserva el tipo sin repetir el buscador, que el estado vacío ofrece limpiar y que al limpiar vuelven todos los pagos.
- [x] 7.3 Actualizar `docs/desarrollo/ui-design-system.md` con la decisión de Pagos y la descripción de su cabecera compacta.
- [x] 7.4 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`; revisar el frontal en claro, oscuro y 320 px.

## 8. Cabeceras idénticas

- [x] 8.1 Mantener el selector de cuenta en la cabecera compacta de Movimientos y no mostrarlo en Pagos.
- [x] 8.2 Añadir el carril semanal a la cabecera compacta de Movimientos, sincronizado con la fecha visible.
- [x] 8.3 Ampliar los E2E de ambas cabeceras para comprobar el orden de filas, la alineación de «Filtros» con el importe y el filtrado por búsqueda.
- [x] 8.4 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`; revisar el frontal en claro, oscuro y 320 px.

## 9. Buscador en la hoja de filtros

- [x] 9.1 Quitar el buscador por concepto de las cabeceras compactas de Movimientos y Pagos y mostrarlo dentro de la hoja «Filtros» de ambas.
- [x] 9.2 Ajustar los E2E para comprobar que la cabecera no tiene buscador y que la hoja lo contiene y filtra.
- [x] 9.3 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`; revisar el frontal en claro, oscuro y 320 px.

## 10. Título y cifras animadas

- [x] 10.1 Añadir el h1 de la pantalla («Movimientos» / «Pagos») en la franja superior de ambas cabeceras compactas, alineado con la píldora de acciones.
- [x] 10.2 Usar `TickerNumber` en el saldo del hero y de la card compacta de Movimientos, como en Pagos.
- [x] 10.3 Repetir `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`; revisar el frontal en claro, oscuro y 320 px.

## Workflow follow-up

- Archivar el change, publicar la rama y abrir la PR cuando la revisión esté lista.
- Mover la tarjeta `jfs5i15xfzq7` a `DONE` tras abrir la PR y limpiar el worktree tras el merge.
