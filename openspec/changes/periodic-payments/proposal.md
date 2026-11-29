# Proposal

## Why

Hoy los dos tipos de pago periódico —las suscripciones o facturas que se repiten y las compras que se pagan a plazos— se crean y consultan sueltos dentro de cada cuenta. Las recurrencias solo se pueden crear y listar: no se pueden editar, pausar ni finalizar. Los planes de cuotas exigen importe total y un número de cuotas cerrado, así que no representan hipotecas o préstamos largos cuando la persona solo recuerda el importe total o la fecha en la que termina de pagar. Sin un lugar común y sin esas piezas, la gestión de los pagos periódicos queda repartida y no refleja la realidad de un pago largo.

## What Changes

- **Panel global «Pagos»** en `/pagos` y en la navegación principal, que reúne los pagos de todas las cuentas y separa con claridad dos secciones: **Recurrentes** (suscripciones, facturas, alquiler, ingresos periódicos) y **A plazos** (compras, hipotecas y préstamos).
- **Gestión de recurrencias**: editar concepto, importe, categoría, frecuencia, próxima fecha y fecha de fin; pausar y reanudar; finalizar. Una recurrencia pausada deja de aparecer en próximos pagos y avisos y no se registra hasta reanudarla.
- **Planes largos con datos parciales**: el alta de un plan acepta distintas combinaciones de datos conocidos —importe total, número de cuotas o fecha de fin, e importe de cada cuota— y deriva el dato que falte. Permite indicar cuántas cuotas ya estaban pagadas para que el progreso refleje el estado real de una hipoteca o un préstamo en curso.
- **Gestión de planes**: eliminar un plan desde el panel y desde su detalle, conservando los movimientos ya registrados.
- **Alta desde cualquier cuenta** en los formularios abiertos desde `/pagos`, con preselección de cuenta y sin salir de la ruta.
- **Persistencia y sincronización** del estado de pausa de las recurrencias, con migración de la base remota y conservación de los datos locales existentes.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `finanzas-personales`: la distinción explícita entre recurrentes y pagos a plazos, la gestión del ciclo de vida de las recurrencias y los planes de cuotas largos configurados con datos parciales.
- `avisos`: los pagos de recurrencias pausadas dejan de aparecer en el panel de avisos.
- `shell-web`: la navegación principal incorpora el destino «Pagos».

## Impact

- `packages/domain`: tipos (`Recurrence.paused`), cálculos de recurrencia y plan (`endDate` derivada, estado de pausa) y casos de uso nuevos o ampliados (`createRecurrence` con importes opcionales, `updateRecurrence`, `setRecurrencePaused`, `deleteRecurrence`, `createInstallmentPlan` con datos parciales, `deleteInstallmentPlan`).
- `packages/data`: mapeo y sincronización de `Recurrence.paused`; nueva migración SQL en `supabase/migrations/`.
- `packages/ui`: reutilización de componentes existentes; posibles ajustes en los formularios para el selector de datos conocidos.
- `apps/web`: ruta `/pagos`, entrada en `nav.ts`, hooks de listado y mutación, formularios y modales adaptados al ámbito global, paneles de la cuenta con acceso al panel.
- Pruebas de dominio, datos y web, y un E2E nuevo para `/pagos` (se ejecutará cuando se pida).
