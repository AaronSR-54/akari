# Design

## Context

Ver `proposal.md` - Why. El alta de cuenta (`AccountDialog` + `AccountForm`) y el alta de movimiento (`MovementDialog` + `MovementForm`) ya fijan el patrón de modal: `Modal` con `width="wide"`, cuerpo sin tarjeta, formulario con `formId`, `framed={false}` y `showActions={false}`, y acciones en `footer`. El detalle de cuenta fija el patrón de página: cabecera responsive, una cifra protagonista, tarjetas con `SectionHeader` y filas compactas.

Los grupos usan lo contrario: `GroupForm` se monta con una `Card padding="lg"` dentro del `Modal`, con los botones dentro del formulario y `className="max-w-2xl"` en lugar de `width`. `GroupExpenseForm` es un formulario permanente de tres columnas que solo funciona a ancho completo. `GroupDetailScreen` repite el estado en cada gasto y duplica la cifra pendiente en un `Banner`.

No cambian modelo, casos de uso, reparto, liquidación ni sincronización.

## Goals / Non-Goals

**Goals:**

- Un único lenguaje visual para altas y detalle de grupos, tomando como referencia cuentas y movimientos.
- Que la deuda pendiente y la liquidación sean la acción principal del detalle.
- Mantener intactos los cálculos y validaciones existentes; los formularios conservan sus campos y errores.

**Non-Goals:**

- Añadir o quitar miembros después de crear el grupo, editar o borrar gastos, o filtrar el historial. No hay casos de uso para ello y quedan fuera.
- Cambiar el listado de grupos (`groups.tsx`) más allá de sustituir el modal por un diálogo.
- Tocar `packages/domain`, `packages/data`, Supabase o migraciones.

## Decisions

**1. Un diálogo nuevo y el formulario de gasto en la página.**

- `group-dialog.tsx` envuelve `GroupForm` en `Modal width="wide"`, con `footer` de Cancelar/Crear grupo y un `formId` compartido. Sigue el patrón de `AccountDialog`.
- `GroupForm` gana `formId`, `showActions`, `framed` y `onSavingChange` como `AccountForm`, para que el pie del modal muestre el spinner.
- `GroupExpenseForm` se queda en el detalle, dentro de una tarjeta «Registrar gasto» y con `framed={false}`. Conserva `formId` y `showActions` para poder montarse en un modal en el futuro, pero la página mantiene el formulario visible.
- Alternativa descartada: mover el alta de gasto a un modal. Oculta el formulario y el resumen de la página y convierte el detalle en una ficha de solo lectura, que no era el objetivo del rediseño.

**2. El formulario de gasto se reagrupa sin cambiar su lógica.**

- Estado, validaciones, previsualización del reparto y llamada a `addGroupExpense` se conservan tal cual.
- La composición pasa de tres columnas fijas a dos bloques: a la izquierda, los datos en una rejilla de dos columnas (importe, concepto, fecha, pagador, divisa, cuenta y tipo de cambio condicional); a la derecha, el reparto con el resumen (total, parte por persona y destino) y la acción de guardar.
- Sin `Card` internas: el formulario ya vive dentro de la tarjeta «Registrar gasto», igual que `MovementForm` dentro de su modal.
- Los campos de porcentaje/cantidad de cada miembro se quedan como inputs compactos junto a la casilla y la parte calculada.
- Alternativa descartada: mover el formulario a una ruta propia. El resto de altas ya son modales y una ruta rompería el flujo de revisar el grupo.

**3. Detalle en dos columnas con orden móvil explícito.**

- Cabecera: `PageHeaderResponsive` con estado del grupo y acceso a la lista, más una línea con miembros, divisa y un `SelectPill` para la cuenta de cobro. El selector sube aquí para no repetir la cuenta en un panel inferior.
- Cifra protagonista: `Amount` con el pendiente y una línea de contexto, más la indicación de revisar y marcar las transferencias. El `Banner` de advertencia desaparece porque duplicaba la cifra; el de «grupo saldado» se mantiene como confirmación.
- Formulario «Registrar gasto» a todo el ancho entre la cifra y la rejilla, con la misma agrupación de campos, el resumen y los cuatro modos de reparto.
- Rejilla `lg:grid-cols-[1.05fr_1fr]` con dos columnas: izquierda, gastos; derecha, liquidación y miembros. En móvil el formulario va antes de la liquidación, la liquidación antes de los gastos y los miembros al final; en escritorio las columnas conservan su sitio.
- Liquidación: `Avatar` con iniciales del deudor, línea «X paga a Y», cuenta de cobro, importe y «Marcar saldada». El historial queda debajo como lista secundaria con `Inline`.
- Miembros: filas con `Avatar`, nombre, `SelectPill` de rol e ingreso mensual editable en una línea secundaria. Se elimina la etiqueta «(tú)», que asumía que el administrador era quien miraba y se retira la tarjeta «Cuenta de cobro» inferior.
- Gastos: `Card` con `SectionHeader` y contador. Cada fila muestra concepto, pagador, fecha, participantes, importe y, si procede, el importe original con el tipo aplicado. Sin badge por fila; el alta vive en el formulario superior.
- Alternativa descartada: tabla de movimientos con `MovementRow`. El gasto grupal necesita pagador y participantes, que `MovementRow` no expone.

**4. El reparto según ingresos vive en el dominio.**

- `Member` gana `monthlyIncomeMinor` opcional. Viaja dentro del JSON de miembros que ya se guarda y sincroniza, así que no hay migración local ni cambio de tabla. En Supabase, el modo `income` necesita una migración SQL que amplíe la restricción `split_mode` de `group_expenses`.
- `SplitMode` gana `income` y `splitByIncome` reparte en proporción al ingreso declarado, con el mismo reparto de resto que el modo porcentual. Si ningún participante declara ingreso, lanza `ValidationError`; quien no declara ingreso recibe cero.
- `createGroup` acepta el ingreso y `updateGroupMemberIncome` lo guarda o lo borra desde el detalle. `buildGroupExpenseFromForm` recibe los ingresos para reutilizar el cálculo.
- El formulario de gasto usa `splitByIncome` en la previsualización y guarda el modo `income` en el gasto, de modo que el historial conserva cómo se repartió.
- Alternativa descartada: derivar el ingreso de los movimientos de cada persona. Los miembros del grupo son locales y no están vinculados a cuentas ni a usuarios; un campo declarado es explícito y editable.

## Risks / Trade-offs

- [El detalle sigue siendo largo porque el formulario vuelve a la página] → Se mantiene el orden por prioridad (cifra, formulario, liquidación y gastos), se agrupan los campos en filas y la tarjeta del formulario queda antes de la rejilla, sin competir con la cifra.
- [Cambiar el layout del formulario rompe los E2E existentes] → Actualizar `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts` para el formulario reagrupado, manteniendo las etiquetas accesibles de los campos.
- [Perder el badge por gasto puede leerse como pérdida de información] → El estado vive en la cabecera del panel y en el resumen; los gastos originales siguen completos y el historial de transferencias se mantiene.
- [El ingreso mensual se declara a mano y puede quedar desactualizado] → Se edita en el mismo detalle del grupo y el reparto guarda el modo usado en cada gasto, así que el historial no cambia al actualizar ingresos.
- [Quien no declara ingreso no paga en el modo «Según ingresos»] → El formulario lo avisa antes de guardar y el modo sigue siendo una elección explícita del usuario.

## Migration Plan

Sin migración de datos locales. Se añade `20261128190000_group_expense_income_split.sql` para ampliar la restricción de `split_mode` en Supabase; debe aplicarse antes de desplegar el código que guarde gastos con `income`. El cambio se despliega con la web; no hay rutas nuevas ni formatos persistidos. Rollback: revertir los componentes web y los E2E; los datos de grupos siguen siendo compatibles.
