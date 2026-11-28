# Proposal

## Why

Las cuentas y los movimientos ya se rediseñaron con un lenguaje común de modales con pie de acciones, tarjetas de detalle y filas compactas, pero los grupos se quedaron atrás: el alta mete una tarjeta dentro del modal y esconde los botones en el cuerpo, y el detalle alterna un formulario de gasto permanente de tres columnas con paneles de jerarquía distinta, badges repetidos y cifras duplicadas. El resultado es una pantalla que no se parece al resto de la app y que compite por la atención con la acción principal: saber cuánto queda por liquidar.

## What Changes

- **Modal de alta de grupo coherente.** «Nuevo grupo» usa el modal ancho estándar con las acciones en el pie (Cancelar / Crear grupo), sin tarjeta anidada ni botones dentro del formulario. Nombre y divisa comparten una fila en escritorio y los miembros se editan en un bloque compacto de filas alineadas, con «Añadir miembro» como acción secundaria del bloque.
- **Detalle de grupo con una cifra protagonista.** El importe pendiente de liquidar pasa a ser el dato destacado de la pantalla, con su estado y la cuenta de cobro en la cabecera. El aviso superior deja de duplicar la cifra y solo aparece cuando aporta contexto (grupo saldado).
- **Liquidación y miembros con el patrón de filas de la app.** Las transferencias pendientes encabezan el detalle en móvil y usan avatar, deudor → acreedor, importe y acción «Marcar saldada». El historial queda como lista secundaria. Los miembros muestran avatar, nombre y rol editable, sin la etiqueta ambigua «(tú)».
- **Registro de gasto reagrupado en la página.** El formulario de gasto se mantiene en el detalle, dentro de una tarjeta «Registrar gasto», pero se reagrupa en datos del gasto, reparto y resumen con la misma jerarquía de campos que el resto de la app. La lista de gastos gana jerarquía (concepto, pagador, fecha, participantes e importe) y pierde el badge de estado repetido en cada fila.
- **Cuenta de cobro en la cabecera.** La cuenta de cobro deja de repetirse en un panel inferior: se muestra y se cambia desde la cabecera del grupo, junto a los miembros y la divisa.
- **Reparto según ingresos.** Cada miembro puede vincularse a una cuenta de la app; su ingreso mensual se toma automáticamente de la recurrencia de ingreso principal de esa cuenta, normalizada a mensual. Los miembros externos declaran el ingreso a mano. El formulario de gasto añade el modo «Según ingresos», que reparte en proporción a esos ingresos y guarda el modo usado.
- **Sin cambios de cálculo de liquidación.** Se conservan el reparto igualitario, porcentual y fijo, la liquidación mínima y la sincronización; el modelo solo gana un ingreso mensual opcional por miembro y un modo de reparto.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/gastos-grupales`: el alta de grupo se hace en un modal con acciones en el pie, el detalle reorganiza la cifra pendiente, el formulario de gasto, la liquidación, los miembros y la cabecera, y el reparto gana el modo «Según ingresos» con un ingreso mensual por miembro.

## Impact

- `apps/web/src/components/pages/groups.tsx`: usa un diálogo de alta en lugar de un modal con formulario embebido.
- `apps/web/src/components/pages/group-detail.tsx`: rediseño de la composición y del formulario de gasto en la página.
- `apps/web/src/components/forms/group-form.tsx`: formulario sin tarjeta anidada, accionable desde el pie del modal.
- `apps/web/src/components/forms/group-expense-form.tsx`: reagrupación de campos, resumen y modo «Según ingresos» dentro de la tarjeta «Registrar gasto».
- Nuevo componente web: diálogo de alta de grupo.
- `packages/domain`: `SplitMode` gana `income`, `Member` gana `accountId` y `monthlyIncomeMinor`, nuevos `splitByIncome`, `monthlyIncomeFromRecurrences` y `memberIncomeMinor`, y los casos de uso `updateGroupMemberAccount` y `updateGroupMemberIncome`, con validaciones y pruebas. `getGroupSummary` resuelve el ingreso de cada miembro.
- `packages/data`: el seed de ejemplo declara ingresos para el grupo de demostración. Los miembros viajan como JSON, así que la sincronización no cambia. La restricción `split_mode` de Supabase se amplía con una migración nueva.
- `packages/ui`: se reutilizan `Modal`, `Card`, `SectionHeader`, `Avatar`, `Badge`, `Amount`, `StatePage` y los campos existentes; sin componentes nuevos obligatorios.
- `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts`: se ajustan al formulario reagrupado y al reparto por ingresos.
- Pruebas de dominio, de componente del alta de grupo y del detalle.
- `docs/desarrollo/arquitectura.md` y `docs/desarrollo/mapa-diseno-codigo.md`: composición y nuevo modo de reparto.
