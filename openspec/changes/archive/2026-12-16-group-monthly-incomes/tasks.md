# Tasks

## 1. Histórico de recurrencias y sincronización

- [x] 1.1 Añadir `RecurrenceRate` y `rateHistory?: RecurrenceRate[]` a `Recurrence` en `packages/domain/src/types.ts`, registrar la primera entrada al crear una recurrencia y añadir/reemplazar la entrada del mes del cambio en `updateRecurrence` cuando cambien importe o frecuencia (inicializando el histórico si la recurrencia es antigua); verificar con pruebas en `test/packages/domain/src/services.test.ts` (alta, edición de importe, edición de solo concepto, recurrencia sin histórico).
- [x] 1.2 Crear `supabase/migrations/20261216120000_recurrence_rate_history.sql` idempotente con `rate_history jsonb not null default '[]'::jsonb` en `public.recurrences` y mapear el campo en `packages/data/src/sync/mapping.ts` en ambos sentidos; verificar con pruebas en `test/packages/data/src/sync/mapping.test.ts`.

## 2. Configuración del miembro y cálculo mensual en dominio

- [x] 2.1 Ampliar `Member` con `incomeMode` e `incomeRecurrenceIds`, actualizar `createGroup`, `addGroupMember`, `updateGroupMemberIncome` y `updateGroupMemberAccount`, y añadir `updateGroupMemberRecurrenceSelection` con validación de cuenta, tipo y pertenencia; verificar con pruebas en `test/packages/domain/src/services.test.ts` (manual con cuenta, selección válida e inválida, cambio y retirada de cuenta).
- [x] 2.2 Implementar en `packages/domain/src/group.ts` la normalización por mes con el histórico vigente, la vigencia por mes de alta/fin, `monthlyIncomeFromRecurrences(..., month, ids?)`, `memberIncomeMinor(..., month)`, la selección efectiva y el mapa de ingresos del grupo por mes; verificar con pruebas en `test/packages/domain/src/group.test.ts` (suma, duplicados, divisa/tipo, cambio de importe entre meses, recurrencia que empieza o termina, modo anterior, manual con cuenta, selección vacía).
- [x] 2.3 Hacer que `getGroupSummary` resuelva `memberIncomes` para el mes actual con el nuevo cálculo y comprobar el resumen con una recurrencia que cambia de importe entre meses; verificar con pruebas en `test/packages/domain/src/services.test.ts`.

## 3. Paso de ingresos y reparto por mes en la web

- [x] 3.1 Añadir en `apps/web/src/lib/group-detail.ts` los helpers de recurrencias de ingreso de una cuenta en la divisa del grupo, importe mensual normalizado, selección efectiva, borradores iniciales y resolución por mes; verificar con pruebas en `test/apps/web/src/lib/group-detail.test.ts`.
- [x] 3.2 Crear el hook `useGroupIncomeForm` y el componente `GroupIncomeStep` con un bloque claro por miembro (avatar, cuenta, total): solo el miembro del perfil tiene controles editables, con filas de `Checkbox` de los ingresos de su cuenta o «Valor manual» si no tiene cuenta; el resto se muestra en solo lectura y el guardado solo actualiza el ingreso propio; verificar con `test/apps/web/src/components/group-income-step.test.tsx` (casillas propias, valor manual propio, otros en solo lectura, validación y guardado).
- [x] 3.3 Abrir `GroupIncomeStep` automáticamente al crear el grupo desde `GroupDialog` y desde «Editar ingresos» en el detalle con `GroupIncomeDialog`; verificar con el test de `GroupDialog` que tras crear se abre el paso «Selecciona los ingresos» y al guardar navega al detalle.
- [x] 3.4 Mantener `GroupForm` y `GroupMembersDialog` sin casillas ni selector: el alta conserva el ingreso automático de solo lectura para cuentas vinculadas y el campo manual para externos, y «Miembros y roles» sigue gestionando roles, cuentas y el ingreso manual externo; verificar con `test/apps/web/src/components/forms/group-form.test.tsx` y `test/apps/web/src/components/group-members-dialog.test.tsx`.
- [x] 3.5 Hacer que `GroupExpenseDialog` y `useGroupExpenseForm` resuelvan los ingresos del mes de la fecha del gasto con las recurrencias y recalculen la vista previa al cambiar de mes; verificar con pruebas de hook/componente en `test/apps/web/src/hooks/forms/use-group-expense-form.test.ts` y las pruebas existentes de `GroupExpenseForm`/`group-detail`.
- [x] 3.6 Documentar en `docs/desarrollo/ui-design-system.md` la decisión y el patrón del paso de ingresos y la referencia por mes en grupos.

## 4. E2E y verificación

- [x] 4.1 Actualizar `e2e/groups.spec.ts` con un flujo que cree una cuenta con varias recurrencias, marque ingresos propios en «Editar ingresos», edite el importe de una recurrencia y registre gastos en dos meses comprobando que cada uno usa el ingreso de su mes, más el caso de valor manual de un miembro sin cuenta; verificar con `npm run e2e:worktree`.
- [x] 4.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en el worktree y corregir lo que falle.

## Workflow follow-up

- Presentar el propose actualizado al usuario y esperar su confirmación antes de ejecutar `/opsx-apply`.
- Tras implementar y revisar, archivar el change, abrir la PR y ejecutar `node scripts/kan-sync.mjs done group-monthly-incomes --pr <url>`.
