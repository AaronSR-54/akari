# Design

## Context

Hoy `Member` guarda `accountId` y `monthlyIncomeMinor`. `memberIncomeMinor` en `packages/domain/src/group.ts` calcula el ingreso automático tomando la recurrencia de ingreso de mayor importe de la cuenta vinculada, normalizada a mensual y solo en la divisa del grupo, sin poder elegir varias ni considerar el mes del gasto. `updateGroupMemberAccount` borra `monthlyIncomeMinor` al cambiar o quitar la cuenta, y `getGroupSummary` expone el mapa `memberIncomes` que consumen el diálogo de miembros, el formulario de gasto y el resumen.

Un `GroupExpense` ya guarda sus `shares` al crearse, así que los gastos existentes no dependen de recalcular ingresos. `Recurrence` tiene `amountMinor`, `frequency`, `nextDate`, `endDate`, `paused` y `createdAt`, pero no guarda histórico de importes ni de frecuencias: al editarla se pierde el valor anterior. Las recurrencias se sincronizan con Supabase mediante el mapeo explícito de `packages/data/src/sync/mapping.ts` y la tabla `public.recurrences`; añadir un campo requiere un archivo SQL nuevo.

`GroupForm` crea el grupo en el alta y `GroupMembersDialog` gestiona roles, cuentas e ingresos manuales de miembros externos en «Miembros y roles». La vista previa del reparto se calcula en `useGroupExpenseForm` a partir de `memberIncomes`. Los componentes de `packages/ui` disponibles (`Checkbox`, `SlidingTabs`, `TextField`) cumplen los tokens y la guía `docs/desarrollo/ui-design-system.md`.

## Goals / Non-Goals

**Goals:**

- Permitir configurar el ingreso mensual de cada persona como suma de una o varias recurrencias de ingreso de su propia cuenta de Akari o como valor manual para los miembros sin cuenta.
- Resolver ese ingreso **para el mes de la fecha de cada gasto** y recalcular la vista previa al cambiar de mes.
- Guardar un histórico de importe y frecuencia en las recurrencias para que los meses anteriores conserven el valor vigente entonces.
- Mantener el cálculo anterior para grupos y recurrencias ya guardados sin datos nuevos.

**Non-Goals:**

- No se hace media de ingresos por la duración del grupo ni se reparte en función de la antigüedad del grupo.
- No se toca el ingreso del perfil personal ni la pantalla de onboarding.
- No se añaden modos de reparto, conversión de divisas ni recurrencias nuevas.
- No se sincronizan grupos entre usuarios.

## Decisions

### 1. Campos opcionales en `Member` para la configuración del ingreso

Se amplía `Member` con:

- `incomeMode?: 'recurrences' | 'manual'`
- `incomeRecurrenceIds?: string[]`

Semántica:

- Sin `incomeMode` ni `incomeRecurrenceIds` y con `accountId`: comportamiento anterior (mayor recurrencia de ingreso en la divisa del grupo, resuelta para el mes consultado).
- `incomeMode: 'recurrences'`: el ingreso es la suma de las recurrencias cuyo id esté en `incomeRecurrenceIds`, vigentes en el mes consultado. `undefined` mantiene el cálculo anterior; un array vacío significa cero ingresos.
- `incomeMode: 'manual'`: el ingreso es `monthlyIncomeMinor` en todos los meses. Sin `accountId`, el modo es manual implícitamente. El paso de ingresos no ofrece modo manual a los miembros con cuenta: la selección de su cuenta es la vía de esos miembros; el modo manual queda para los miembros sin cuenta y para compatibilidad interna.

Alternativa descartada: deducir el modo por la presencia de `monthlyIncomeMinor`. No permite distinguir «sin selección guardada» de «ninguna recurrencia marcada».

### 2. Histórico de importe y frecuencia en `Recurrence`

Se añade a `Recurrence` un campo opcional:

```ts
type RecurrenceRate = {
  /** Mes `YYYY-MM` desde el que aplican importe y frecuencia. */
  effectiveMonth: string;
  amountMinor: number;
  frequency: Frequency;
};
```

`rateHistory?: RecurrenceRate[]` se guarda ordenado por `effectiveMonth`:

- Al crear una recurrencia se registra una entrada con el mes de su primera ocurrencia (`nextDate` normalizado) y su importe y frecuencia.
- Al editarla, si cambian `amountMinor` o `frequency`, se añade o reemplaza la entrada del mes actual con el nuevo valor; el resto de cambios no tocan el histórico. `updateRecurrence` acepta `today` opcional para pruebas deterministas. Si la recurrencia antigua no tenía histórico, se inicializa con su importe y frecuencia anteriores en el mes de `createdAt` antes de añadir el cambio, para no perderlos.
- Si falta `rateHistory` o está vacío, se interpreta como dato anterior: su importe y frecuencia actuales aplican a cualquier mes (compatible con el cálculo previo).
- Para un mes `M`, una recurrencia aporta si tiene una entrada con `effectiveMonth <= M` (o carece de histórico) y su `endDate` no es anterior al inicio de `M`. La entrada elegida es la última con `effectiveMonth <= M`. No se filtra por `paused`, manteniendo el comportamiento actual.

Alternativa descartada: guardar el histórico fuera de la recurrencia (por grupo o miembro). Obligaría a cruzar cambios de recurrencia con todos los grupos y duplicaría datos; la tasa histórica pertenece a la recurrencia.

### 3. Cálculo puro por mes en `packages/domain/src/group.ts`

- `monthlyIncomeOfRecurrence(recurrence, month)` normaliza a mensual la entrada vigente en ese mes (semanal × 52/12, anual ÷ 12, mensual tal cual) y redondea a unidad menor.
- `monthlyIncomeFromRecurrences(recurrences, accountId, currency, month, recurrenceIds?)` filtra por cuenta, tipo ingreso, divisa y vigencia en `month`. Sin ids devuelve el máximo actual (compatibilidad); con ids suma las seleccionadas (array vacío = 0).
- `memberIncomeMinor(member, recurrences, currency, month)` decide entre suma por recurrencias y manual según `incomeMode`.
- Un helper de selección efectiva (si no hay ids guardados, el de la recurrencia de mayor importe) y otro que resuelve el mapa de ingresos del grupo para un mes alimentan la UI sin duplicar la regla de compatibilidad.

### 4. Casos de uso de configuración del miembro

- `updateGroupMemberIncome(repositories, groupId, memberId, monthlyIncomeMinor)` es la vía manual: deja de rechazar miembros con cuenta, guarda `incomeMode: 'manual'` cuando hay cuenta y conserva `incomeRecurrenceIds` para no perder la selección al volver. Sin cuenta mantiene el comportamiento actual.
- Nuevo `updateGroupMemberRecurrenceSelection(repositories, groupId, memberId, recurrenceIds)` exige `accountId`, valida que cada id exista, sea de ingreso y pertenezca a la cuenta, y guarda `incomeMode: 'recurrences'` con la lista deduplicada y ordenada (array vacío permitido).
- `createGroup` y `addGroupMember` aceptan `incomeMode` e `incomeRecurrenceIds` opcionales con la misma validación.
- `updateGroupMemberAccount` sigue limpiando `monthlyIncomeMinor`; además borra `incomeMode` e `incomeRecurrenceIds` para que la nueva cuenta arranque desde la selección inicial y quitar la cuenta vuelva al modo manual.

### 5. Uso del mes del gasto en la UI y los datos

- `getGroupSummary` resuelve `memberIncomes` para el mes actual (`YYYY-MM` de la fecha de negocio) para la lectura informativa del grupo y del diálogo de miembros.
- `GroupExpenseDialog` / `useGroupExpenseForm` reciben las recurrencias (hook `useRecurrences`) y resuelven los ingresos del mes de `values.date` en cada vista previa; al cambiar la fecha a otro mes, el reparto «Según ingresos» se recalcula con el ingreso de ese mes. Los gastos guardados no se recalculan: conservan sus `shares`.
- Se crea un paso propio, `GroupIncomeStep`, en `apps/web/src/components` con un bloque por miembro: avatar, nombre, cuenta y total de ingreso mensual a la derecha. Solo el miembro que corresponde al perfil local (`resolveCurrentMember`) tiene controles editables: si tiene cuenta vinculada, filas de `Checkbox` con concepto e importe mensual resaltadas al marcar; si no tiene cuenta, un campo «Valor manual». El resto de miembros se muestra en solo lectura, sin casillas ni campos, y al guardar solo se actualiza el ingreso propio. Se abre automáticamente al crear el grupo desde `GroupDialog` y desde «Editar ingresos» en el detalle mediante `GroupIncomeDialog`.
- El alta de grupo y «Miembros y roles» no muestran el selector: el alta mantiene el ingreso automático de solo lectura para cuentas vinculadas y el campo manual para miembros externos; «Miembros y roles» conserva su comportamiento previo sin casillas y permite añadir el valor manual de un miembro sin cuenta.
- El editor usa solo tokens y componentes de `packages/ui`; se documenta en `docs/desarrollo/ui-design-system.md`.

### 6. Sincronización del histórico

Se añade `supabase/migrations/20261216120000_recurrence_rate_history.sql`, idempotente, con `alter table public.recurrences add column if not exists rate_history jsonb not null default '[]'::jsonb;`. `packages/data/src/sync/mapping.ts` escribe `rate_history` desde `rateHistory` (por defecto `[]`) y lo lee de vuelta saneado como `rateHistory`. Un array vacío se interpreta como dato anterior sin histórico, de modo que clientes antiguos siguen funcionando.

## Risks / Trade-offs

- [Cambio de importe a mitad de mes] → Aplica al mes completo del cambio; no se prorratea por días. Se documenta y se puede afinar en otro change.
- [Recurrencias antiguas sin histórico] → Usan su importe actual para cualquier mes hasta que se editan; al editarlas se conserva el importe anterior desde el mes de creación.
- [Histórico y sincronización] → El campo nuevo viaja en un JSONB con migración SQL; los clientes antiguos ignoran la columna y los nuevos tratan `[]` como legado.
- [Selección y gastos ya guardados] → Los gastos existentes conservan `shares`; cambiar selección o ingresos solo afecta a la vista previa de gastos nuevos o editados.
- [Dos lugares editan el ingreso] → El cálculo vive en dominio y el paso solo guarda el ingreso propio; los miembros sin cuenta mantienen su valor manual en el alta o en «Miembros y roles» con el mismo caso de uso.

## Migration Plan

- Aplicar el archivo SQL nuevo en Supabase después de los existentes; es idempotente y no borra datos.
- No hay migración de IndexedDB: `Member`, `Recurrence.rateHistory` y las entradas del histórico son campos opcionales sobre estructuras existentes.
- Revertir el change deja el campo `rate_history` ignorado y los campos opcionales de `Member` sin usar.

## Open Questions

Ninguna bloqueante.
