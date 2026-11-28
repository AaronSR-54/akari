# Proposal

## Why

Las cuentas y los movimientos ya se rediseñaron con un lenguaje común de modales con pie de acciones, tarjetas de detalle y filas compactas, pero los grupos se quedaron atrás: el alta mete una tarjeta dentro del modal y esconde los botones en el cuerpo, y el detalle alterna un formulario de gasto permanente de tres columnas con paneles de jerarquía distinta, badges repetidos y cifras duplicadas. El resultado es una pantalla que no se parece al resto de la app y que compite por la atención con la acción principal: saber cuánto queda por liquidar.

## What Changes

- **Modal de alta de grupo coherente.** «Nuevo grupo» usa el modal ancho estándar con las acciones en el pie (Cancelar / Crear grupo), sin tarjeta anidada ni botones dentro del formulario. Nombre y divisa comparten una fila en escritorio y los miembros se editan en un bloque compacto de filas alineadas, con «Añadir miembro» como acción secundaria del bloque.
- **Detalle de grupo con una cifra protagonista.** El importe pendiente de liquidar pasa a ser el dato destacado de la pantalla, con su estado y la cuenta de cobro como subtítulo. El aviso superior deja de duplicar la cifra y solo aparece cuando aporta contexto (grupo saldado).
- **Liquidación y miembros con el patrón de filas de la app.** Las transferencias pendientes encabezan el detalle en móvil y usan avatar, deudor → acreedor, importe y acción «Marcar saldada». El historial queda como lista secundaria. Los miembros muestran avatar, nombre y rol editable, sin la etiqueta ambigua «(tú)».
- **Registro de gasto reagrupado en la página.** El formulario de gasto se mantiene en el detalle, dentro de una tarjeta «Registrar gasto», pero se reagrupa en datos del gasto, reparto y resumen con la misma jerarquía de campos que el resto de la app. La lista de gastos gana jerarquía (concepto, pagador, fecha, participantes e importe) y pierde el badge de estado repetido en cada fila.
- **Cuenta de cobro como ajuste del grupo.** La selección de cuenta se alinea con las filas de ajustes del resto de la app, con su descripción y estado de guardado.
- **Sin cambios de datos ni de cálculo.** Se conservan modelo, casos de uso, reparto, liquidación mínima, sincronización y las acciones disponibles en la página; el change es visual y de composición.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/gastos-grupales`: el alta de grupo se hace en un modal con acciones en el pie y el detalle de grupo reorganiza la cifra pendiente, el formulario de gasto, la liquidación, los miembros, la cuenta de cobro y el historial con la jerarquía visual del resto de la app.

## Impact

- `apps/web/src/components/pages/groups.tsx`: usa un diálogo de alta en lugar de un modal con formulario embebido.
- `apps/web/src/components/pages/group-detail.tsx`: rediseño de la composición y del formulario de gasto en la página.
- `apps/web/src/components/forms/group-form.tsx`: formulario sin tarjeta anidada, accionable desde el pie del modal.
- `apps/web/src/components/forms/group-expense-form.tsx`: reagrupación de campos y resumen dentro de la tarjeta «Registrar gasto».
- Nuevo componente web: diálogo de alta de grupo.
- `packages/ui`: se reutilizan `Modal`, `Card`, `SectionHeader`, `Avatar`, `Badge`, `Amount`, `StatePage` y los campos existentes; sin componentes nuevos obligatorios.
- `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts`: se ajustan al formulario reagrupado en la página.
- Pruebas de componente del alta de grupo y del detalle.
- `docs/desarrollo/arquitectura.md` y `docs/desarrollo/desviaciones.md`: nota de composición si procede.
- Sin cambios en `packages/domain`, `packages/data`, Supabase ni migraciones.
