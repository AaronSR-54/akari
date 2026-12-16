# Design

## Context

La cuenta guarda un `initialBalanceMinor` y el saldo se calcula sumando o restando todos los movimientos de la cuenta hasta la fecha consultada (`calculateAccountBalance` en `packages/domain/src/accounts.ts`). La app ya tenía una pantalla dedicada `/cuentas/[id]/editar` y el borrado: el formulario precargaba el saldo inicial y `updateAccount` lo modificaba en sitio. Este change retira esa ruta y lleva la edición y el borrado al modal del detalle. Con movimientos antiguos, fijar el saldo real del banco desde esa pantalla produce un importe distinto del esperado porque todo el historial se sigue aplicando. Ver `proposal.md` para la motivación y el delta de `producto/finanzas-personales` para el comportamiento.

## Goals / Non-Goals

**Goals:**

- Que actualizar el saldo de una cuenta existente lo fije como saldo de referencia a la fecha de la edición y deje de aplicar los movimientos anteriores.
- Que el saldo actual, la gráfica del mes, la previsión, los agregados, los avisos y el saldo antes/después de un movimiento usen la misma regla.
- Conservar el histórico anterior a cada actualización sin borrar ni reescribir movimientos.
- Sincronizar el anclaje con Supabase y mantener compatibilidad con cuentas, copias y filas antiguas.
- Permitir saldo actual cero o negativo al editar sin bloquear el formulario.

**Non-Goals:**

- No se crean movimientos sintéticos de ajuste ni categorías nuevas.
- No cambian los cálculos de gasto, ingresos, categorías, límites ni «Mayores gastos»: el anclaje corrige el saldo, no el gasto.
- No se reescribe el pasado de anclajes ya guardados ni se eliminan movimientos.
- No se cambia el alta de cuentas: sigue exigiendo saldo inicial mayor que cero.

## Decisions

### Anclaje en la cuenta, no movimiento de ajuste

Se añade a `Account` una lista opcional `balanceAnchors?: BalanceAnchor[] | null`, con `BalanceAnchor = { date: string; at: string; amountMinor: number }` (`date` es la fecha de negocio `YYYY-MM-DD`, `at` el instante ISO 8601 de la edición y `amountMinor` el importe en la unidad menor de la divisa de la cuenta). Cada elemento es una corrección de saldo: el día `date`, en el orden de `at`, el saldo de la cuenta pasa a ser `amountMinor`, sin importar los movimientos anteriores.

*Alternativa descartada:* insertar un movimiento de ajuste por la diferencia. Contaminaría listados, categorías, estadísticas de gasto e ingresos, recurrentes y exportaciones, y haría imposible distinguir un ajuste de un movimiento real sin añadir otra marca al modelo de movimientos.

Se guarda una lista y no un único par importe/fecha para que varias actualizaciones a lo largo del tiempo no se pisen: el saldo de un mes antiguo sigue usando el anclaje que estaba vigente entonces. En la nube se añade una columna `balance_anchors jsonb` en `public.accounts`, al estilo de `members`.

### Libro con reinicios: fecha de negocio y desempate por instante

La regla se implementa con un libro ordenado de eventos: los movimientos (con su `date` y `createdAt`) y los anclajes (con su `date` y su `at`). Se ordena por fecha de negocio `YYYY-MM-DD`, después por instante (`createdAt` o `at`) y, a igualdad, por identificador; un anclaje reinicia el saldo acumulado a `amountMinor` y un movimiento suma o resta. El saldo a una fecha se obtiene plegando los eventos con fecha igual o anterior a esa fecha, partiendo de `initialBalanceMinor`.

`date` sale del reloj de negocio que se pasa al caso de uso (`today`; la web envía `appNow()`), mientras que `at` usa el reloj técnico `nowIso()` como `Movement.createdAt`. Para que ambos relojes coincidan en el orden, `recordMovement` sella el movimiento con `nowIso()` (igual que el resto de creadores de movimientos) y mantiene el `today` recibido solo para el corte por alta de recurrencias; así un movimiento creado después de la edición queda por detrás del anclaje incluso con el reloj fijo de demo y E2E. El anclaje cae en el día que ve la persona y ordena correctamente los movimientos del mismo día: los registrados antes de la edición quedan absorbidos por el reinicio y los registrados después vuelven a afectar al saldo.

`calculateAccountBalance`, `calculateAccountBalanceAfterMovement` y `calculateAccountBalanceBeforeMovement` usan ese libro. Un movimiento con fecha anterior al último anclaje consultado no altera el saldo de hoy; uno del mismo día y creado después sí. El histórico de fechas anteriores a un anclaje se calcula con los anclajes anteriores o con el saldo inicial.

### Gráfica del mes sin inflar ingresos ni gastos

`currentMonthMovements` recibe opcionalmente ajustes de saldo ya calculados (`{ date: string; amountMinor: number }`) y los suma solo a la línea acumulada `balanceMinor` de cada día, nunca a `expenseMinor`, `incomeMinor`, `netMinor` ni `count`. Un helper puro de dominio calcula los deltas de anclaje de una o varias cuentas para el mes: por cada anclaje, `amountMinor` menos el saldo de la cuenta justo antes de ese anclaje. Al sumar ese delta al final del día del anclaje, el saldo acumulado de la gráfica coincide con el del libro sin contar el salto como ingreso ni gasto.

`buildAccountMonthView` (detalle de cuenta) y `getOverview` (gráfica del resumen) pasan los ajustes de las cuentas implicadas. `monthOverMonthExpenses`, los repartos por categoría, los límites y el gasto diario siguen leyendo solo movimientos y no cambian.

### `updateAccount` interpreta el saldo enviado como saldo de hoy

El formulario de edición envía el mismo `AccountInput` (con `initialBalanceMinor` como campo de saldo). `updateAccount` carga la cuenta y sus movimientos, calcula el saldo actual con `calculateAccountBalance` a `today` (opcional, para que la web pase `appNow()` y coincida con el reloj fijo de demo y E2E) y:

- Si el saldo recibido es distinto del actual, añade `{ at: nowIso(), amountMinor }` a `balanceAnchors` y conserva `initialBalanceMinor` y los anclajes anteriores.
- Si es igual (por ejemplo, se edita el nombre y el formulario no toca el saldo), no crea anclaje.
- Si no se envía `initialBalanceMinor`, solo actualiza el resto de campos.

`initialBalanceMinor` sigue validándose mayor que cero al crear. El saldo del anclaje MUST ser un entero; se admite cero y negativo, porque el saldo actual puede serlo y editar otro dato no debe quedar bloqueado. No se renombra el campo para no romper el payload compartido ni los llamadores existentes en sincronización y pruebas.

### Edición y borrado en el modal del detalle

`AccountDialog` crece para aceptar una cuenta existente y un saldo actual opcional: en modo edición cambia el título a «Editar cuenta», el botón de guardado a «Guardar cambios», añade la acción destructiva «Eliminar cuenta» en el pie y, al guardar, cierra la modal sin navegar. El detalle abre `AccountDialog` desde el botón «Editar» situado a la derecha, justo encima de la caja de «Últimos movimientos», y confirma el borrado en una `Modal` propia, igual que los detalles de plazos y recurrencias. `useAccountEditActions` concentra el estado de edición, la confirmación y `deleteAccount`, y la ruta `/cuentas/[id]/editar`, `AccountEditScreen` y su entrada en `nav.ts` se eliminan. `AccountDialog` sigue siendo una modal sobre la pantalla actual, coherente con el alta y con el resto de detalles.

*Alternativa descartada:* mantener la ruta `/cuentas/[id]/editar` y una pantalla propia. Añade una navegación que el resto de ediciones resuelve en modal (movimientos, plazos, recurrentes), obliga a gestionar vuelta y destino activo para una acción breve y aleja la edición del contexto de la cuenta.

`AccountDetailScreen` ya carga la cuenta y los movimientos; calcula el saldo actual con `calculateAccountBalance` y la fecha de hoy de la app, y lo pasa a `AccountDialog`/`AccountForm`/`useAccountForm`. En el modal de edición el campo se etiqueta «Saldo actual» y se explica que se guarda como saldo de hoy y que los movimientos anteriores dejan de aplicarse; en alta se mantiene «Saldo inicial» con su validación mayor que cero. `initialAccountFormValues` acepta el saldo actual opcional para precargarlo y `validateAccountForm` distingue alta (mayor que cero) de edición (solo obligatorio y válido), para que un saldo negativo no impida guardar.

### Datos, sincronización y migración

Dexie no cambia de versión ni de `SCHEMA_VERSION`: `balanceAnchors` es una propiedad no indexada del objeto `Account` y las filas existentes sin el campo se tratan como sin anclajes. Las copias JSON lo incluyen automáticamente al serializar la entidad; las copias antiguas siguen restaurándose.

Supabase recibe `supabase/migrations/20261215120000_account_balance_anchors.sql` con `alter table public.accounts add column if not exists balance_anchors jsonb;`. El mapeo `toRemoteRow`/`fromRemoteRow` convierte `balanceAnchors` a `balance_anchors` y trata `null`/ausente como lista vacía o `null`. Las filas remotas anteriores y la sincronización de cuentas sin anclaje no cambian.

## Risks / Trade-offs

- **Movimiento atrasado tras actualizar el saldo** → un movimiento con fecha anterior al último anclaje no cambia el saldo actual; si se quiere reflejarlo hay que volver a actualizar el saldo. Es la regla pedida y queda documentada en la ayuda del formulario.
- **Saldo del mes** → «Balance del mes» sigue siendo ingreso menos gasto de los movimientos registrados; el salto del anclaje aparece en la línea de saldo de la gráfica y en el saldo actual, no como ingreso o gasto. Evita distorsionar estadísticas.
- **Zona horaria** → la fecha de negocio del anclaje se toma del reloj de negocio de la app (`appNow()`); el instante técnico `at` solo desempata movimientos del mismo día.
- **Varios anclajes el mismo día** → se ordenan por instante y el último gana; el delta de la gráfica se calcula por separado para cada anclaje y se suma.
- **Ediciones concurrentes** → el saldo actual se recalcula al guardar; si entra un movimiento entre abrir y guardar, el anclaje resultante corresponde al estado del momento de guardar, no al de apertura. Es el comportamiento esperado de una corrección manual.
- **Formularios que envían saldo sin cambiarlo** → al comparar contra el saldo actual calculado en el servidor con `today`, guardar sin tocar el campo no crea anclajes espurios; la web inyecta `appNow()` para no desalinearse en demo/E2E.

## Migration Plan

1. Aplicar la migración SQL en Supabase antes de desplegar la sincronización que envía `balance_anchors`.
2. Desplegar la app: las cuentas existentes no tienen anclajes y siguen calculando como antes; las copias y filas remotas sin el campo se leen como sin anclajes.
3. Rollback: volver a la versión anterior de la app conserva la columna y los datos; los registros con `balance_anchors` se ignorarían pero no se corrompen.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas.
