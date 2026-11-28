# Tasks

## 1. Saldo del resumen

- [x] 1.1 Invertir el orden del bloque de saldo: importe primero y «Saldo total · fecha» debajo
- [x] 1.2 Igualar el hueco interno a `gap-1` y añadir `lg:pt-3 lg:pb-3` para que el bloque mida 107 px en escritorio
- [x] 1.3 Marcar el saludo de altura cero como `lg:hidden` para no reservar un hueco extra bajo la cabecera
- [x] 1.4 Incluir `/` en `flushContent` del shell para que el `main` arranque a 56 px como en el detalle de cuenta
- [x] 1.5 Reservar 10 px sobre la gráfica (`lg:pt-2.5`) para que el punto más alto no se corte bajo la cabecera

## 2. Pruebas y documentación

- [x] 2.1 Añadir en `e2e/dashboard.spec.ts` que el importe va antes que la etiqueta y que en escritorio el bloque arranca a 72 px y mide 107 px
- [x] 2.2 Actualizar el delta de `producto/dashboard-hero` con el saldo alineado al detalle de cuenta
- [x] 2.3 Anotar en `docs/desarrollo/arquitectura.md` que el resumen arranca a sangre bajo la cabecera
- [x] 2.4 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`
- [x] 2.5 Ejecutar `npm run e2e:worktree` al final, cuando se pida

## 3. Revisión visual

- [x] 3.1 Revisar el resumen y el detalle de cuenta en 1440, 900 y 390 px
- [x] 3.2 Detener el frontal con `npm run preview:worktree:stop` antes de archivar

## Workflow follow-up

- Archivar el change en la rama `balance-card-height`, commitear solo su alcance y abrir la PR con `node scripts/kan-sync.mjs pr-body balance-card-height`.
- Mover la tarjeta a `DONE` con `node scripts/kan-sync.mjs done balance-card-height --pr <url>` sin hacer merge.
