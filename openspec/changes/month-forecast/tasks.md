# Tasks

## 1. Modelo, persistencia y sincronización

- [x] 1.1 Añadir `PlannedMovement` a `packages/domain/src/types.ts`, exportarlo y ampliar `Repositories`/`PlannedMovementRepository` en `ports.ts`; verificar que el dominio compila con `npm run typecheck`.
- [x] 1.2 Crear la tabla Dexie `plannedMovements` (esquema v7), el repositorio en `packages/data/src/repositories.ts` y la migración sin pérdida de datos; verificar con una prueba de migración que una base v6 conserva sus datos y expone la tabla nueva.
- [x] 1.3 Añadir `plannedMovements` a `SYNC_TABLES`, `REMOTE_TABLE`, el mapeo remoto, los repositorios rastreados y la migración `supabase/migrations/20261130130000_planned_movements.sql` con permisos, RLS y trigger; verificar el mapeo ida y vuelta y la validez de la tabla en las pruebas de sincronización.
- [x] 1.4 Incluir `plannedMovements` en la copia exportable, la validación de copias antiguas y la restauración; verificar exportación/importación y el caso de una copia sin partidas.
- [x] 1.5 Añadir partidas de ejemplo al seed, subir `DEMO_SEED_VERSION` y comprobar que la demo las carga y que se descartan al vincular una cuenta.

## 2. Dominio del plan de caja

- [x] 2.1 Implementar los casos de uso de partidas: crear, editar, eliminar, marcar como cobrada/pagada y desmarcar, con validación de cuenta, importe, fecha, concepto y borrado condicionado; verificar con pruebas unitarias la idempotencia, el vínculo determinista y los errores.
- [x] 2.2 Ampliar el selector del planificador para incluir partidas manuales, ordenarlas con el resto, conservar su mes al marcarlas y detectar el movimiento vinculado; verificar con pruebas de partidas pendientes, pagadas, vencidas y con el mismo concepto.
- [x] 2.3 Calcular el resumen de caja por divisa con saldo de cuentas incluidas, arrastre de meses anteriores, cobros y pagos pendientes, resultado y faltante; verificar con pruebas de dinero suficiente, insuficiente, varias divisas y mes pasado.

## 3. Pantalla y formulario

- [x] 3.1 Añadir el hook `usePlannedMovements` y el formulario/diálogo de alta y edición con tipo, cuenta, importe, concepto, categoría, fecha y nota, incluida la eliminación confirmada de una partida pendiente; verificar con pruebas de componente y `jest-axe`.
- [x] 3.2 Integrar las partidas en `/planificador`: botón de alta, filas editables, acciones de marcar/desmarcar, estado vacío y recálculo por `useLiveQuery`; verificar con pruebas de componente que una partida marcada crea el movimiento y una desmarcada lo elimina.
- [x] 3.3 Sustituir la cabecera de previsión por el resumen de caja del mes actual y futuro («Te falta / Te quedan», saldo al empezar, cobros y pagos pendientes) y mantener el resultado real en meses pasados y la previsión del mes siguiente; verificar con pruebas de componente los casos suficiente, insuficiente, varias divisas y mes pasado.
- [x] 3.4 Mantener los accesos desde `/pagos` y el resumen, el título de ruta y el deep link `/movimientos?movimiento=<id>`; verificar que la navegación principal sigue con cuatro destinos y que las pruebas existentes pasan.

## 4. Documentación y E2E

- [x] 4.1 Documentar en `docs/desarrollo/arquitectura.md` la entidad de partidas, el plan combinado, la fórmula de caja, el marcado/desmarcado, la migración SQL y el límite de importes reales; verificar que describe el comportamiento implementado.
- [x] 4.2 Actualizar `e2e/planner.spec.ts` para añadir una partida, comprobar el resumen de caja, marcarla, abrir su movimiento y desmarcarla; dejar el spec listo sin ejecutar `npm run e2e` hasta que se pida.

## 5. Verificación

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 5.2 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: añadir, editar, marcar y desmarcar una partida, comprobar «Te falta / Te quedan», meses pasados y el enlace al movimiento; verificar que no hay desbordes ni cambios en la navegación principal.

## 6. Rediseño de la pantalla de planificación (diciembre 2026)

- [x] 6.1 Integrar la planificación como pestaña de Pagos en `/pagos/planificacion`, con el selector de vistas compartido, la navegación de Pagos activa y el enlace desde `/pagos`.
- [x] 6.2 Añadir al dominio la serie diaria de caja por divisa y el punto más bajo del mes, con pruebas de mínimo negativo, mínimo positivo y varias divisas.
- [x] 6.3 Sustituir el resumen de caja por el hero, manteniendo el aviso del punto más bajo.
- [x] 6.4 Añadir el calendario de caja al panel con `Calendar`/`dayBadges`, navegación de mes controlada, detalle del día y mínimo.
- [x] 6.5 Pasar el alta de partida a botón secundario y ajustar el panel hundido, la previsión y los estados de mes pasado.
- [x] 6.6 Actualizar specs, documentación de arquitectura y pruebas de pantalla.
- [x] 6.7 Verificar con typecheck, lint, test y build; dejar el E2E actualizado sin ejecutarlo hasta que se pida.

## 7. Cambio de vista y lista por días (diciembre 2026)

- [x] 7.1 Mover la cabecera y el selector de Pagos a un layout persistente, centrar el selector en la cabecera de escritorio a partir de `xl` (bajo el título en móvil y pantallas menores) y precargar ambas vistas.
- [x] 7.2 Animar el cambio de vista: la píldora se desliza y el contenido entra desde el lado de la vista destino, con `prefers-reduced-motion` desactivado.
- [x] 7.3 Agrupar el plan por días con cabecera de recuento y neto por divisa, como las secciones de mes de Pagos, y quitar la fecha repetida de la fila.
- [x] 7.4 Actualizar specs, documentación, design system y pruebas de componente.
- [x] 7.5 Retirar el desglose plegable de la caja; el hero conserva el cierre y el punto más bajo, y el calendario y la lista explican el mes.

## Workflow follow-up

- Aplicar la migración SQL `20261130130000_planned_movements.sql` en Supabase antes de sincronizar.
- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
