# Proposal

## Why

El ingreso mensual de un miembro de grupo vinculado a una cuenta se calcula hoy tomando solo la recurrencia de ingreso de mayor importe, sin poder elegir qué ingresos cuentan ni considerar el mes del gasto; además, los miembros externos solo admiten un importe manual. Cuando un grupo dura varios meses, un importe fijo de referencia deja de reflejar los ingresos de cada mes, y las recurrencias no guardan histórico de importe ni de frecuencia para saber qué aplicaba en meses anteriores.

## What Changes

- Cada persona puede ver la lista de ingresos recurrentes de su propia cuenta de Akari en un paso propio, «Selecciona los ingresos», que se abre al crear el grupo y desde «Editar ingresos» en el detalle del grupo, y marcar con casillas cuáles entran automáticamente en la valoración. Solo puede editar sus propios ingresos; los bloques de los demás miembros se muestran en solo lectura. El ingreso de referencia es la suma mensual normalizada de los marcados.
- Los miembros sin cuenta de Akari no tienen casillas: si son la persona del perfil pueden fijar su valor manual en el paso; en otro caso se muestra el valor manual añadido por otra persona del grupo.
- El alta de grupo y «Miembros y roles» no muestran casillas: el alta mantiene el ingreso automático de solo lectura para cuentas vinculadas y el campo manual para miembros externos.
- El ingreso de referencia se resuelve **para el mes de la fecha de cada gasto**, no como un único valor fijo para toda la vida del grupo: cada gasto usa el ingreso vigente en su mes al calcular el reparto «Según ingresos». Un gasto ya guardado conserva sus partes.
- El valor manual sigue siendo un importe fijo invariable para todos los meses en los miembros sin cuenta.
- Las recurrencias guardan un histórico opcional de importe y frecuencia con mes de vigencia; crear una recurrencia registra su primer valor y editarla añade el nuevo valor con vigencia desde el mes del cambio, conservando los meses anteriores. Los datos anteriores se resuelven con el importe actual.
- Los grupos ya guardados sin la nueva configuración conservan el cálculo anterior (recurrencia de ingreso de mayor importe vigente en el mes).
- **Fuera de alcance:** el ingreso del perfil personal, nuevos modos de reparto, conversión entre divisas y la sincronización de grupos entre usuarios.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/gastos-grupales`: el ingreso mensual de un miembro se configura con la lista de ingresos de su cuenta y se resuelve por el mes de la fecha de cada gasto; el histórico de importes de las recurrencias da soporte a esa resolución mensual.

## Impact

- `packages/domain`: `types.ts` (`Member` y `Recurrence`), `group.ts` y `services.ts` (resolución por mes, configuración del miembro y registro del histórico al crear o editar recurrencias); pruebas de dominio.
- `apps/web`: `GroupIncomeStep`, `GroupIncomeDialog` y su hook, «Editar ingresos» en el detalle y paso automático tras crear el grupo, `GroupExpenseDialog`/`useGroupExpenseForm` (vista previa según el mes de la fecha), `use-group-detail-actions` y helpers de `lib`; `GroupForm` y `GroupMembersDialog` no muestran casillas; pruebas de componentes y hooks.
- `packages/data`: `sync/mapping.ts` para `rate_history` y pruebas de mapeo.
- `supabase/migrations/`: archivo SQL nuevo e idempotente que añade `rate_history jsonb not null default '[]'` a `public.recurrences`.
- `e2e/groups.spec.ts` y `docs/desarrollo/ui-design-system.md`.
- Los grupos y miembros no requieren migración de IndexedDB: sus campos nuevos son opcionales dentro del `members` JSONB; la recurrencia recibe su campo con una migración SQL nueva.
