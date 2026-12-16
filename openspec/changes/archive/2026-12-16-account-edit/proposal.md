# Proposal

## Why

La edición y el borrado de cuentas ya existen en la app, pero cambiar el saldo de una cuenta existente modifica el saldo inicial y sigue aplicando todos los movimientos anteriores. Si la persona lleva tiempo sin registrar movimientos ni pagos y quiere fijar el saldo real que ve en el banco, el saldo resultante se desvía por todo lo antiguo. Actualizar el saldo debe establecerse como saldo de referencia al día de la modificación, de modo que los movimientos previos dejen de afectar a la cuenta.

## What Changes

- La edición de una cuenta ocurre en el modal `AccountDialog` sobre su detalle, reutilizando el alta, con las acciones de guardar y eliminar dentro del mismo modal y sin ruta de edición propia. Muestra el **saldo actual** a la fecha de hoy y, si cambia, lo guarda como saldo anclado al momento de la edición; los movimientos anteriores dejan de aplicarse a partir de ese momento.
- La cuenta gana un anclaje de saldo (importe y momento): los cálculos de saldo lo usan para la fecha del anclaje y posteriores, conservando el histórico de los días y meses anteriores sin reescribir ni borrar movimientos.
- Los cálculos que muestran saldo (detalle de cuenta, resumen, gráfica del mes, saldo antes y después de un movimiento, previsión de fin de mes y avisos) respetan el anclaje; en el mes del anclaje la gráfica refleja el salto como cambio de saldo y no como ingreso o gasto.
- Guardar la edición sin cambiar el saldo mantiene el comportamiento actual y no crea un anclaje nuevo. Crear una cuenta sigue exigiendo un saldo inicial mayor que cero; actualizar el saldo de una existente admite cero y valores negativos.
- Se añade la migración SQL de Supabase para las columnas del anclaje y se actualiza el mapeo de sincronización; Dexie no necesita cambio de versión porque no hay índices nuevos.
- Se retira la ruta `/cuentas/[id]/editar` y la pantalla de edición dedicada; la edición y el borrado se abren en `AccountDialog` desde el detalle, y se actualizan la navegación, la spec de shell, las pruebas de dominio, sincronización, formularios y E2E, y la documentación de arquitectura.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/finanzas-personales`: la edición y el borrado de cuentas ocurren en un modal sobre el detalle, sin ruta de edición, y la edición actualiza el saldo como saldo de referencia al día de la modificación; el saldo y los agregados describen ese anclaje.
- `producto/shell-web`: las rutas de cuenta se reducen a `/cuentas/{id}` y la edición dentro del modal no cambia la ruta ni la vuelta.

## Impact

- `packages/domain`: anclaje en `Account` y cálculo de saldo (`calculateAccountBalance`, `calculateAccountBalanceAfterMovement`, `calculateAccountBalanceBeforeMovement`, `currentMonthMovements`, `projectMonthEnd`), además de `updateAccount`.
- `packages/data`: mapeo de sincronización de `accounts` y nueva migración SQL en `supabase/migrations/`.
- `apps/web`: `AccountDialog` reutilizado para editar y eliminar, detalle de cuenta como punto de entrada, hook `useAccountEditActions`, retirada de la ruta `/cuentas/[id]/editar` y de `AccountEditScreen`, hook `useAccountForm`, libs `account-form` y `account-detail`, `nav.ts` y composición de la gráfica del mes en el resumen.
- Pruebas de dominio, data, hooks, componentes y E2E; documentación de arquitectura.
