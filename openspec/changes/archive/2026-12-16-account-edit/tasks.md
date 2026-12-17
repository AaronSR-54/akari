# Tasks

## 1. Dominio del saldo anclado

- [x] 1.1 Añadir `BalanceAnchor` y `balanceAnchors` a `Account` en `packages/domain/src/types.ts` y construir el libro ordenado de movimientos y anclajes en `packages/domain/src/accounts.ts` (fecha de negocio `date`, instante `at`, orden por fecha, instante e id, reinicio del acumulado en cada anclaje); verificar con pruebas unitarias de cuenta sin anclajes, con un anclaje y con varios, movimientos anteriores y posteriores, movimientos del mismo día antes y después del instante del anclaje, anclaje con importe cero o negativo y listas vacías.
- [x] 1.2 Hacer que `calculateAccountBalance`, `calculateAccountBalanceAfterMovement` y `calculateAccountBalanceBeforeMovement` usen el libro con anclajes; verificar con pruebas de saldo a fechas anteriores, iguales y posteriores al anclaje, saldo antes y después de movimientos previos y posteriores al anclaje, y conservación del histórico de fechas anteriores sin reescribir movimientos.
- [x] 1.3 Añadir un helper puro de deltas de anclaje por cuenta y extender `currentMonthMovements` con ajustes de saldo opcionales que solo alteren `balanceMinor`; verificar con pruebas de mes sin anclajes, anclaje dentro del mes, anclaje en un mes anterior, varios anclajes y comprobación de que `expenseMinor`, `incomeMinor`, `netMinor` y `count` no cambian, y de que `projectMonthEnd`, `aggregateBalances` y los avisos usan el saldo anclado.
- [x] 1.4 Cambiar `updateAccount` para aceptar un `today` opcional, comparar el saldo recibido con el saldo actual calculado y añadir un anclaje con `nowIso()` solo cuando cambie, conservando `initialBalanceMinor` y los anclajes previos; validar que el saldo del anclaje es un entero y admitir cero y negativo; verificar con pruebas de saldo cambiado, saldo igual sin anclaje nuevo, varios anclajes sucesivos, movimiento posterior a la actualización, movimiento del mismo día creado después, edición solo de nombre/banco, movimiento posterior con el reloj técnico de `recordMovement` y rechazo de saldo inicial cero al crear.

## 2. Datos, sincronización y migración

- [x] 2.1 Mapear `balanceAnchors` hacia y desde `balance_anchors` en `packages/data/src/sync/mapping.ts`; verificar con pruebas de ida y vuelta con lista de anclajes, sin anclajes y con fila remota sin la columna (se lee como sin anclajes).
- [x] 2.2 Añadir `supabase/migrations/20261215120000_account_balance_anchors.sql` con `alter table public.accounts add column if not exists balance_anchors jsonb;` y comprobar con el mapeo de sincronización que las cuentas sin anclaje no cambian y que las que lo tienen lo conservan.
- [x] 2.3 Mantener Dexie sin cambio de `SCHEMA_VERSION` (propiedad no indexada) y verificar con `test/packages/data/src/backup.test.ts` que una copia antigua sin `balanceAnchors` se restaura y que una copia nueva conserva los anclajes.

## 3. Edición de cuenta en la web

- [x] 3.1 Ajustar `apps/web/src/lib/account-form.ts` para precargar el saldo actual en edición y distinguir la validación de alta (saldo inicial mayor que cero) de la de edición (solo obligatorio y válido, sin bloquear cero o negativo), actualizando `test/apps/web/src/lib/account-form.test.ts`.
- [x] 3.2 Pasar el saldo actual a `useAccountForm`, enviar `appNow()` como `today` a `updateAccount` y verificar con `test/apps/web/src/hooks/forms/use-account-form.test.ts` que editar sin tocar el saldo no crea anclaje y editarlo sí.
- [x] 3.3 Hacer que `AccountDetailScreen` calcule el saldo actual con `calculateAccountBalance` y lo pase al modal de edición; etiquetar «Saldo actual» con la ayuda de que se fija como saldo de hoy y los movimientos anteriores dejan de aplicarse, mantener «Saldo inicial» en el alta y sustituir el enlace «Editar» por un botón a la derecha, justo encima de la caja de «Últimos movimientos», que abre el modal; verificar con `test/apps/web/src/components/pages/account-detail.test.tsx` y las pruebas del formulario de cuenta.
- [x] 3.4 Pasar los ajustes de anclaje a `currentMonthMovements` desde `buildAccountMonthView` en `apps/web/src/lib/account-detail.ts` y desde `getOverview` en `packages/domain/src/services.ts` para que la gráfica del mes y del resumen reflejen el salto sin contarlo como ingreso o gasto; verificar con las pruebas existentes de detalle de cuenta y resumen añadiendo casos con anclaje en el mes.

- [x] 3.5 Extender `AccountDialog` para editar una cuenta existente y exponer «Eliminar cuenta», con el título y botón de edición, y crear `useAccountEditActions` para la confirmación y el borrado; verificar con `test/apps/web/src/components/account-dialog.test.tsx` y `test/apps/web/src/hooks/screens/use-account-edit-actions.test.ts`.
- [x] 3.6 Retirar la ruta `/cuentas/[id]/editar`, la página `AccountEditScreen` y sus referencias en `nav.ts`, la navegación y la spec de shell; verificar con `test/apps/web/src/lib/nav.test.ts`, `test/apps/web/src/components/shell/sidebar.test.tsx` y `openspec validate account-edit --strict`.

## 4. Documentación y verificación

- [x] 4.1 Documentar en `docs/desarrollo/arquitectura.md` el anclaje de saldo, el cálculo del libro con reinicios y la columna `balance_anchors`; verificar que el documento coincide con el comportamiento implementado y que no hay componentes nuevos que registrar en `docs/desarrollo/ui-design-system.md`.
- [x] 4.2 Añadir o actualizar E2E de edición de cuenta en modal para comprobar que actualizar el saldo con movimientos previos deja el saldo actual en el importe introducido, que un movimiento nuevo registrado después vuelve a afectarlo, que editar el nombre sin cambiar el saldo no lo altera, que el saldo negativo o cero no bloquea la edición y que editar/eliminar no cambian de ruta.
- [x] 4.3 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 4.4 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: edición de cuenta con saldo actual precargado, ayuda del campo, guardado con saldo actualizado y gráfica del mes con el salto.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
