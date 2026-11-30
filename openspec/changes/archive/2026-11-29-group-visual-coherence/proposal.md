# Proposal

## Why

Las cuentas y los movimientos ya se rediseñaron con un lenguaje común de modales con pie de acciones, tarjetas de detalle y filas compactas, pero los grupos se quedaron atrás: el alta mete una tarjeta dentro del modal y esconde los botones en el cuerpo, y el detalle alterna un formulario de gasto permanente de tres columnas con paneles de jerarquía distinta, badges repetidos y cifras duplicadas. El resultado es una pantalla que no se parece al resto de la app y que compite por la atención con la acción principal: saber cuánto queda por liquidar.

## What Changes

- **Modal de alta de grupo coherente.** «Nuevo grupo» usa el modal ancho estándar con las acciones en el pie (Cancelar / Crear grupo), sin tarjeta anidada ni botones dentro del formulario. Nombre y divisa comparten una fila en escritorio y los miembros se editan en un bloque compacto de filas alineadas, con «Añadir miembro» como acción secundaria del bloque.
- **Detalle de grupo con una cifra protagonista.** El importe pendiente de liquidar pasa a ser el dato destacado de la pantalla, con su estado y alineado arriba a la izquierda como en Resumen y Cuenta. El aviso superior deja de duplicar la cifra y solo aparece cuando aporta contexto (grupo saldado). Se retiran la ruta y la línea de miembros, divisa y cuenta de cobro de la cabecera.
- **Liquidación y miembros con el patrón de filas de la app.** Las transferencias pendientes encabezan el detalle en móvil y usan avatar, deudor → acreedor, importe y acción «Marcar saldada». El historial queda como lista secundaria. Los miembros muestran avatar, nombre y rol editable, sin la etiqueta ambigua «(tú)».
- **Registro de gasto reagrupado en la página.** El formulario de gasto se mantiene en el detalle, dentro de una tarjeta «Registrar gasto», pero se reagrupa en datos del gasto, reparto y resumen con la misma jerarquía de campos que el resto de la app. La lista de gastos gana jerarquía (concepto, pagador, fecha, participantes e importe) y pierde el badge de estado repetido en cada fila.
- **Cabecera limpia.** El detalle abre con el título, el estado y el acceso a la lista, y la cifra pendiente queda arriba a la izquierda con las acciones a la derecha, como Resumen y Cuenta. La cuenta de cobro se mantiene como información en cada transferencia, sin selector propio en la cabecera.
- **Selectores de cuenta con saldos.** «Cuenta de origen» en el formulario de gasto y la cuenta vinculada de cada miembro abren el mismo desplegable que el cambio de cuenta del detalle de cuenta: tarjetas con nombre, tipo y saldo. El disparador conserva su sitio y su tamaño compacto; solo cambia el contenido del desplegable.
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
- Nuevo componente web: diálogo de alta de grupo y selector de cuenta con saldos.
- `packages/domain`: `SplitMode` gana `income`, `Member` gana `accountId` y `monthlyIncomeMinor`, nuevos `splitByIncome`, `monthlyIncomeFromRecurrences` y `memberIncomeMinor`, y los casos de uso `updateGroupMemberAccount` y `updateGroupMemberIncome`, con validaciones y pruebas. `getGroupSummary` resuelve el ingreso de cada miembro.
- `packages/data`: el seed de ejemplo declara ingresos para el grupo de demostración. Los miembros viajan como JSON, así que la sincronización no cambia. La restricción `split_mode` de Supabase se amplía con una migración nueva.
- `packages/ui`: se reutilizan `Modal`, `Card`, `SectionHeader`, `Avatar`, `Badge`, `Amount`, `StatePage` y los campos existentes; se exponen `FieldShell` y `useFloatingPanel` para el selector de cuenta con saldos.
- `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts`: se ajustan al formulario reagrupado y al reparto por ingresos.
- Pruebas de dominio, de componente del alta de grupo y del detalle.
- `docs/desarrollo/arquitectura.md` y `docs/desarrollo/mapa-diseno-codigo.md`: composición y nuevo modo de reparto.
