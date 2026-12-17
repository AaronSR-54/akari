# Tasks

## 1. Enlace del resultado de movimiento al detalle

- [x] 1.1 En `apps/web/src/components/shell/search-dialog.tsx`, cambiar el `href` de cada resultado de movimiento de `/movimientos` a `/movimientos/${encodeURIComponent(movement.id)}`, manteniendo `onClick={onClose}`, y verificar que `npm run typecheck` y `npm run lint` pasan.
- [x] 1.2 Añadir en `e2e/shell.spec.ts` una prueba que abra el buscador global con `Control+k`, escriba un concepto del seed demo, pulse el resultado de movimiento y compruebe que se cierra el diálogo y se abre `/movimientos/<id>` con el detalle del movimiento seleccionado; verificar que falla antes del cambio de 1.1 o que reproduce el comportamiento actual de ir a `/movimientos` sin filtrar.

## 2. Verificación

- [x] 2.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 2.2 Ejecutar `npm run e2e` (o el spec `e2e/shell.spec.ts` afectado) y comprobar que el nuevo recorrido y el resto de la suite pasan.

## Workflow follow-up

- Archivar el change cuando la revisión esté aprobada y abrir la PR.
- Mover la tarjeta `nmtvesut8inp` a DONE y limpiar el claim tras el merge.
