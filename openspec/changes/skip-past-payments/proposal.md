# Proposal

## Why

Cuando se da de alta un plan de plazos o una recurrencia que empezó en el pasado —una hipoteca, un préstamo de coche o una suscripción— el registro automático convierte en movimientos **todas** las ocurrencias vencidas, incluidas las anteriores al alta. Esos pagos ya estaban hechos y normalmente ya están reflejados en el saldo inicial, así que vuelven a restar del saldo y aparecen como gasto del mes actual. El campo «Cuotas ya pagadas» solo lo evita si se rellena a mano, y las recurrencias no tienen un equivalente.

## What Changes

- **Las ocurrencias anteriores al alta no se materializan**: el registro automático SHALL saltar las cuotas y ocurrencias cuya fecha de vencimiento es anterior al día de alta de la entidad y SHALL avanzar su progreso sin crear movimientos.
- **Planes de plazos**: al crear un plan cuya primera cuota es anterior al alta, las cuotas ya vencidas SHALL contarse como pagadas y MUST NOT generar movimientos; el progreso y el importe pendiente reflejan esa situación desde el primer momento. «Cuotas ya pagadas» sigue disponible para indicar un número mayor.
- **Recurrencias**: al crear o editar una recurrencia con una próxima fecha anterior al alta, la fecha SHALL avanzar a la primera ocurrencia igual o posterior al alta; MUST NOT generarse movimientos por los periodos anteriores.
- **Las ocurrencias desde el alta sí se materializan**: las de hoy se registran como hasta ahora y las que venzan después se convierten en movimientos cuando llegue su fecha. La recuperación de atrasos se mantiene para entidades creadas antes de las ocurrencias pendientes, por ejemplo si la app estuvo cerrada varios días.
- **Sin cambios de datos**: no hay columnas nuevas, migración de Dexie ni SQL. El comportamiento se aplica en la siguiente pasada del registro automático, incluso sobre entidades creadas antes de este cambio.
- **Demo de validación**: el seed incluye un plan «Coche» dado de alta hoy con 25 cuotas anteriores ya pagadas y sin movimientos, para revisar en la app que solo las cuotas futuras cuentan.

## Capabilities

### New Capabilities

<!-- Ninguna: el comportamiento pertenece a las finanzas personales. -->

### Modified Capabilities

- `producto/finanzas-personales`: el registro automático deja de materializar ocurrencias anteriores al alta, los planes con cuotas pasadas empiezan con esas cuotas como pagadas y las recurrencias avanzan su próxima fecha al alta.

## Impact

- `packages/domain`: regla de corte por `createdAt` en `registerDuePayments`, ajuste del progreso de planes y de la próxima fecha de recurrencias al crear o editar, y helpers puros con pruebas.
- `packages/data`: plan «Coche» en el seed demo con las cuotas anteriores al alta ya pagadas y sin movimientos, versión del seed actualizada y prueba de los datos.
- `apps/web`: texto de ayuda de «Cuotas ya pagadas» y del alta de recurrencias; sin cambios de rutas ni de componentes de presentación.
- `docs/desarrollo/arquitectura.md`: flujo del registro automático y límite de las ocurrencias anteriores al alta.
- `e2e`: escenario de plan creado hoy con cuotas de hace dos años y recurrencia con próxima fecha pasada.
- Sin cambios en Supabase, Dexie, copias de seguridad ni grupos.
