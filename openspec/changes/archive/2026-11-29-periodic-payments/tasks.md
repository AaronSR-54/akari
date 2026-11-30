# Tasks

## 1. Dominio: ciclo de vida de las recurrencias

- [x] 1.1 Añadir `paused?: boolean` a `Recurrence` y excluir las recurrencias pausadas de `upcomingPayments`, `projectMonthEnd` y los avisos; verificar con pruebas en `packages/domain/src/recurrence.test.ts`, `accounts.test.ts` y `notifications.test.ts`.
- [x] 1.2 Implementar `updateRecurrence` con las mismas validaciones que el alta y conservando identificador, cuenta y divisa; verificar con pruebas de servicio para edición válida e inválida.
- [x] 1.3 Implementar `setRecurrencePaused` con avance de `nextDate` a la siguiente ocurrencia futura al reanudar; verificar con pruebas para pausa, reanudación con fecha pasada y reanudación con fecha futura.
- [x] 1.4 Implementar `deleteRecurrence` y verificar que los movimientos enlazados se conservan en las pruebas de servicio.

## 2. Dominio: planes de cuotas largos

- [x] 2.1 Crear la función pura `resolveInstallmentPlanInput` que derive cuotas, total y fecha de fin desde las combinaciones de datos conocidos; verificar con pruebas de tabla para las cuatro combinaciones y los errores de datos insuficientes o incoherentes.
- [x] 2.2 Ampliar `createInstallmentPlan` con `endDate`, `installmentAmountMinor` y `paidInstallments` usando el resolutor; verificar que el plan persistido conserva la forma actual, que `installmentProgress` y `nextInstallment` reflejan las cuotas ya pagadas y que las validaciones existentes siguen pasando.
- [x] 2.3 Implementar `deleteInstallmentPlan`; verificar con una prueba que elimina el plan y mantiene los movimientos registrados.

## 3. Datos y sincronización

- [x] 3.1 Mapear `paused` en `packages/data/src/sync/mapping.ts` con lectura tolerante a la ausencia del campo; actualizar `mapping.test.ts` para ida y vuelta.
- [x] 3.2 Añadir `supabase/migrations/20261128100500_recurrence_paused.sql` idempotente y verificar el mapeo con los datos de prueba de backup y seed.

## 4. Web: formularios y modales de pago

- [x] 4.1 Adaptar `RecurrenceForm` a una lista de cuentas con selector, preselección y modo edición; verificar con pruebas de componente para alta con cuenta, edición y validaciones.
- [x] 4.2 Adaptar `InstallmentPlanForm` al selector de datos conocidos con resumen calculado antes de guardar y campo de cuotas ya pagadas; verificar con pruebas de componente para las cuatro combinaciones y los errores.
- [x] 4.3 Actualizar `RecurrenceDialog` e `InstallmentPlanDialog` para aceptar varias cuentas y modo edición; verificar que el detalle de cuenta los sigue abriendo con su cuenta fija.

## 5. Web: panel de pagos y navegación

- [x] 5.1 Crear `PaymentsScreen` en `/pagos` con una lista agrupada por mes, resumen del compromiso mensual, filtro «Todo / Recurrentes / A plazos», filas con cuenta y próxima fecha, estados vacíos y acciones de alta; verificar con pruebas de componente para listado, filtro y estados vacíos.
- [x] 5.2 Añadir el destino «Pagos» a `nav.ts` y `routeTitles`, y actualizar las pruebas de shell para el cuarto destino en escritorio, tablet y móvil.
- [x] 5.3 Enlazar el detalle de cuenta y el detalle de plan con el panel y añadir el borrado del plan desde `/cuotas/<id>`; verificar con pruebas de componente y que la navegación conserva los datos de la cuenta.
- [x] 5.4 Cubrir `/pagos` en accesibilidad básica (roles, nombres accesibles y foco) con las pruebas existentes de shell y componentes.

## 6. Documentación

- [x] 6.1 Actualizar `docs/desarrollo/arquitectura.md` con la ruta `/pagos`, el destino de navegación, el modelo de pausa y las reglas de los planes con datos parciales; verificar que la tabla de rutas y el flujo de datos mencionan las piezas nuevas.

## 7. Verificación e integración

- [x] 7.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y corregir cualquier fallo.
- [x] 7.2 Escribir el E2E de `/pagos` (listado, alta de recurrencia, pausa y plan largo) y dejarlo preparado sin ejecutarlo hasta que se pida.
- [x] 7.3 Revisar el frontal del worktree con `npm run preview:worktree` y comprobar el recorrido manual de alta, pausa y plan largo.

## 8. Rediseño navegable del panel de pagos

- [x] 8.1 Convertir cada fila de `/pagos` en un enlace completo al detalle del pago y retirar de las filas los botones de editar, pausar, reanudar y eliminar; verificar con pruebas de componente que las filas enlazan a `/recurrentes/<id>` y `/cuotas/<id>` y que no hay botones de acción por fila.
- [x] 8.2 Crear `/recurrentes/<id>` con el detalle de la recurrencia, enlace a la cuenta, edición en modal, pausa o reanudación y finalización con confirmación; verificar con pruebas de componente para el detalle, la pausa y el borrado con vuelta a `/pagos`, y con `npm run typecheck`.
- [x] 8.3 Actualizar el E2E de `/pagos` para navegar por las filas y dejar la pausa y el borrado en los detalles; verificar que el spec compila sin ejecutarlo.
- [x] 8.4 Ejecutar `npm run lint`, `npm test` y `npm run build` tras el rediseño.

## 9. Calendario de pagos y coherencia de detalles

- [x] 9.1 Extender `Calendar` con marcadores por día que muestren el importe en verde y el aviso de vencido; verificar con pruebas de componente del widget.
- [x] 9.2 Crear `PaymentCalendar` con vistas de calendario y lista paginada que empieza por las pendientes, fondos por estado para los días con pago, pagos pasados y próximos, y acción «Cambiar fecha»; verificar con pruebas de componente para ambas vistas, fondos y edición.
- [x] 9.3 Añadir el caso de uso para cambiar la primera cuota de un plan y verificar con pruebas que recalcula el calendario y conserva el progreso.
- [x] 9.4 Alinear el detalle de recurrencia con el de cuotas e integrar `PaymentCalendar` en ambos; verificar con pruebas de componente de las dos páginas.
- [x] 9.5 Actualizar E2E y documentación del calendario y la fecha base; ejecutar `npm run lint`, `npm test` y `npm run build`.

## 10. Finalización de planes y panel con calendario

- [x] 10.1 Añadir `finishedAt` al plan, los casos de uso de finalizar y reactivar, la exclusión de próximos pagos y avisos, la sincronización y la migración SQL; verificar con pruebas de dominio, datos y componentes.
- [x] 10.2 Retirar «Registrar cuota» del detalle, añadir la finalización y reactivación sin perder datos y exigir escribir «eliminar» para el borrado definitivo; verificar con pruebas de componente.
- [x] 10.3 Mostrar el calendario agregado bajo las altas de `/pagos`, con los mismos fondos por estado que el detalle, y animar el compromiso mensual con un ticker al cambiar de filtro; verificar con pruebas de componente y revisión visual.
- [x] 10.4 Actualizar specs, diseño y documentación; ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`.

- [x] 10.5 Repetir cada cuota en el mes de su vencimiento, proyectar las recurrencias doce meses completos y mostrar el número de pagos y el total del mes en su cabecera; verificar con pruebas de componente y ampliar los datos de ejemplo.

- [x] 10.6 Limitar «Próximas cuotas» del resumen a los cuatro planes más próximos con acceso a `/pagos`, separar y compactar los marcadores del calendario y añadir un resumen del día al pasar el ratón; verificar con pruebas de componente y E2E.
- [x] 10.7 Retirar el nombre del plan y la numeración repetida de la tarjeta de progreso del detalle y alinear la vista de lista con las filas del resto de la app.

- [x] 10.8 Editar un plan desde una modal única con concepto, cuenta, importe total, cuotas, primera cuota y frecuencia, conservando el progreso, y mover allí «Finalizar plan» y «Eliminar plan»; verificar con pruebas de dominio, componente y E2E.

- [x] 10.9 Paginar la lista en orden cronológico desde el bloque del próximo pago, de cinco en cinco, y ajustar el alto para no forzar scroll en el detalle; verificar con pruebas de componente y medidas a 1024, 1280 y 1440.

- [x] 10.10 Dejar en la lista solo los pagos pendientes desde hoy, con un aviso cuando no queda ninguno y remitiendo el historial al calendario; verificar con pruebas de componente.

## Workflow follow-up

- Archivar el change cuando la persona lo pida expresamente.
- Abrir la PR con `gh pr create` solo tras el archivado solicitado.
- Ejecutar el E2E cuando la persona lo pida.
