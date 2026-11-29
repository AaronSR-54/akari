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
- El selector de reparto reutiliza el control deslizante del acceso a la cuenta (`SlidingTabs`): carril `surface-sunken`, píldora `surface-default` que se desplaza y etiquetas que envuelven en móvil. En escritorio mantiene el tamaño del login; en el formulario usa la variante compacta.
- Alternativa descartada: mover el formulario a una ruta propia. El resto de altas ya son modales y una ruta rompería el flujo de revisar el grupo.

**3. Detalle en dos columnas con orden móvil explícito.**

- Cabecera: `PageHeaderResponsive` con estado del grupo y acceso a la lista, sin ruta ni línea de metadatos. La cifra pendiente abre el contenido arriba a la izquierda y las acciones quedan a la derecha, como en Resumen y Cuenta; la cuenta de cobro vive solo como dato informativo en cada transferencia.
- Cifra protagonista: `Amount` con el pendiente y la etiqueta «Pendiente de liquidar», más la indicación de revisar y marcar las transferencias. El `Banner` de advertencia desaparece porque duplicaba la cifra; el de «grupo saldado» se mantiene como confirmación.
- Formulario «Registrar gasto» a todo el ancho entre la cifra y la rejilla, con la misma agrupación de campos, el resumen y los cuatro modos de reparto.
- Rejilla de dos columnas: gastos a la izquierda y liquidación a la derecha, cada uno con su encabezado de sección y sus grupos en tarjetas de filas; los miembros ocupan una fila completa debajo y se reparten en bloques de una, dos o tres columnas según el ancho. En móvil el formulario va antes de la liquidación, la liquidación antes que los gastos y los miembros al final.
- Liquidación: las transferencias pendientes van en una tarjeta sin cabecera y el «Historial de transferencias» conserva su recuento, con filas al estilo de Pagos (avatar en círculo, «X paga a Y», cuenta de cobro, importe y «Marcar saldada» o fecha).
- Miembros: bloques con `Avatar`, nombre, `SelectPill` de rol y, debajo, la cuenta de la app o el ingreso manual en la misma columna de control. Se elimina la etiqueta «(tú)», que asumía que el administrador era quien miraba y se retira la tarjeta «Cuenta de cobro» inferior.
- Selectores de cuenta: `AccountPicker` reutiliza el desplegable de `AccountMenu` (`AccountCard` reducida con nombre, tipo y saldo) tanto en «Cuenta de origen» como en la cuenta vinculada de cada miembro. El disparador conserva el campo de 48 px o la pastilla de 32 px y el panel se coloca con `useFloatingPanel`, con hoja inferior en móvil. Alternativa descartada: mover el selector de cuenta a la cabecera o al título; se queda donde cada cuenta se usa.
- Gastos: `Card` con `SectionHeader` y contador. Los gastos se listan en una sola tarjeta, sin separar por fecha, y cada fila sigue el mismo patrón que Pagos: icono en círculo, concepto, pagador y participantes, importe y fecha a la derecha, más el importe original cuando lo hay. Sin badge por fila; el alta vive en el formulario superior.
- Edición del gasto: cada fila es un botón que abre `GroupExpenseDialog` con `GroupExpenseForm` precargado, en una sola columna y con `showActions={false}`; el pie guarda con `updateGroupExpense` y cancela sin cambios. El dominio valida el reparto y la cuenta igual que al crear.
- Alternativa descartada: tabla de movimientos con `MovementRow`. El gasto grupal necesita pagador y participantes, que `MovementRow` no expone.

**4. El ingreso se resuelve por miembro y se reparte en el dominio.**

- `Member` gana `accountId` opcional y conserva `monthlyIncomeMinor` para los externos. Ambos viajan dentro del JSON de miembros que ya se guarda y sincroniza, así que no hay migración local ni cambio de tabla. En Supabase, el modo `income` necesita una migración SQL que amplíe la restricción `split_mode` de `group_expenses`.
- `monthlyIncomeFromRecurrences` toma la recurrencia de tipo ingreso de mayor importe de la cuenta vinculada, normaliza semanal/anual a mensual y solo considera las de la divisa del grupo. `memberIncomeMinor` devuelve el automático si hay cuenta y el manual si no.
- `getGroupSummary` carga las recurrencias y expone `memberIncomes` y `memberAccountNames`; la vista no duplica el cálculo.
- `SplitMode` gana `income` y `splitByIncome` reparte en proporción al ingreso resuelto, con el mismo reparto de resto que el modo porcentual. Si ningún participante tiene ingreso, lanza `ValidationError`; quien no tiene, recibe cero.
- `createGroup` acepta la cuenta de cada miembro y valida que exista y no se repita; `updateGroupMemberAccount` vincula o desvincula y `updateGroupMemberIncome` solo actúa sobre miembros externos.
- Alternativa descartada: derivar el ingreso de los movimientos del mes. La recurrencia principal es estable y ya existe en la app; los ingresos puntuales no deberían alterar el reparto.

## Risks / Trade-offs

- [El detalle sigue siendo largo porque el formulario vuelve a la página] → Se mantiene el orden por prioridad (cifra, formulario, liquidación y gastos), se agrupan los campos en filas y la tarjeta del formulario queda antes de la rejilla, sin competir con la cifra.
- [Cambiar el layout del formulario rompe los E2E existentes] → Actualizar `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts` para el formulario reagrupado, manteniendo las etiquetas accesibles de los campos.
- [Perder el badge por gasto puede leerse como pérdida de información] → El estado vive en la cabecera del panel y en el resumen; los gastos originales siguen completos y el historial de transferencias se mantiene.
- [El ingreso mensual se declara a mano y puede quedar desactualizado] → Se edita en el mismo detalle del grupo y el reparto guarda el modo usado en cada gasto, así que el historial no cambia al actualizar ingresos.
- [Quien no declara ingreso no paga en el modo «Según ingresos»] → El formulario lo avisa antes de guardar y el modo sigue siendo una elección explícita del usuario.

## Migration Plan

Sin migración de datos locales. Se añade `20261128190000_group_expense_income_split.sql` para ampliar la restricción de `split_mode` en Supabase; debe aplicarse antes de desplegar el código que guarde gastos con `income`. El cambio se despliega con la web; no hay rutas nuevas ni formatos persistidos. Rollback: revertir los componentes web y los E2E; los datos de grupos siguen siendo compatibles.
