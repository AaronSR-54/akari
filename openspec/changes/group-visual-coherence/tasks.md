# Tasks

## 1. Alta de grupo en modal

- [x] 1.1 Adaptar `GroupForm` para usarse dentro de un diálogo: props `formId`, `showActions`, `framed` y `onSavingChange`, sin `Card` ni botones internos cuando va en el modal; verificar con `npm run typecheck` y la prueba de componente.
- [x] 1.2 Reordenar el formulario: nombre y divisa en una fila en escritorio y miembros en un bloque de filas alineadas con nombre, ingreso mensual, rol, «Añadir miembro» y «Quitar», conservando las etiquetas «Miembro N» y «Rol»; verificar que los campos siguen siendo accesibles por nombre en la prueba.
- [x] 1.3 Crear `group-dialog.tsx` con `Modal width="wide"`, pie Cancelar/Crear grupo y estado de guardado, y sustituir el modal embebido en `groups.tsx`; verificar que crear un grupo navega a su detalle.
- [x] 1.4 Añadir una prueba de componente del alta de grupo que cubra la validación de dos miembros, añadir/quitar filas, el ingreso mensual y el envío correcto; verificar con `npm test`.

## 2. Composición del detalle de grupo

- [x] 2.1 Rehacer la cabecera: título, estado y acceso a la lista, sin ruta ni línea de miembros, divisa y cuenta de cobro; verificar que el nombre y el estado siguen visibles.
- [x] 2.2 Sustituir el banner duplicado por la cifra protagonista del pendiente con `Amount` arriba a la izquierda y las acciones a la derecha; verificar el caso con deuda y el caso saldado.
- [x] 2.3 Reorganizar la rejilla en gastos y liquidación en la primera fila, cada uno con sus grupos, y miembros a todo el ancho debajo, con el formulario y la liquidación antes que los gastos en móvil; verificar el orden en 390 px y en escritorio.
- [x] 2.4 Rediseñar liquidación y miembros: avatares, «X paga a Y», cuenta de cobro, importe y «Marcar saldada»; miembros con avatar, nombre, rol e ingreso mensual, sin «(tú)»; verificar que «Marcar saldada» sigue actualizando el pendiente.
- [x] 2.9 Aplicar a «Gastos del grupo» y «Liquidación» el patrón de filas de Pagos: una sola tarjeta de gastos sin separar por fecha, pendientes sin cabecera e historial con recuento, contenedor redondeado con separadores, icono o avatar en círculo, datos a la izquierda e importe, fecha o acción a la derecha; conservar participantes, importe original, cuenta de cobro e historial.
- [x] 2.5 Retirar el selector de cuenta de cobro y el badge de estado repetido en cada gasto; verificar que la cuenta sigue apareciendo en cada transferencia y que el historial se mantiene.
- [x] 2.6 Añadir una prueba de componente del detalle con hooks simulados que cubra la cifra pendiente, el estado saldado, la ausencia de «(tú)», la ausencia de ruta y de la fila de miembros, y la presencia del formulario de gasto; verificar con `npm test`.
- [x] 2.7 Crear `AccountPicker` con el desplegable de cuentas de `AccountMenu` y usarlo en «Cuenta de origen» y en la cuenta vinculada de cada miembro, manteniendo el disparador en su sitio; verificar en escritorio y móvil y cubrir la apertura con saldo en la prueba del detalle.
- [x] 2.8 Igualar la altura de todos los campos de «Datos del gasto» (48 px) y alinear los controles de «Miembros y roles» en una columna de ancho fijo; verificar en 390, 820, 1024 y 1440 px.

## 3. Registro de gasto grupal en la página

- [x] 3.1 Reagrupar `GroupExpenseForm` en datos del gasto, divisa y cuenta, reparto y resumen, con props `formId`, `showActions`, `framed` y `onSavingChange`, sin tarjetas internas; verificar que conserva validaciones y conversión de divisa.
- [x] 3.2 Añadir la tarjeta «Registrar gasto» al detalle, antes de la rejilla, y retirar el modal y los accesos «Añadir gasto»; verificar que al guardar el gasto aparece en la lista, el formulario se vacía y sigue en la página.
- [x] 3.3 Actualizar `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts` al formulario reagrupado en la página y cubrir el reparto porcentual inválido.
- [x] 3.4 Añadir una prueba de componente del formulario de gasto que cubra el error de porcentajes y el total convertido con divisa distinta; verificar con `npm test`.
- [x] 3.5 Extraer el selector deslizante de `CloudAuthForm` a `SlidingTabs` y usarlo en el reparto, actualizando pruebas de componente y E2E a los roles `tablist`/`tab`.
- [x] 3.6 Añadir `updateGroupExpense` al dominio y un modal de edición del gasto desde cada fila de «Gastos del grupo», con el formulario precargado en una columna; cubrir la actualización y la apertura con pruebas.

## 4. Reparto según ingresos

- [x] 4.1 Añadir `accountId` y `monthlyIncomeMinor` a `Member`, el modo `income` a `SplitMode`, `splitByIncome`, `monthlyIncomeFromRecurrences` y `memberIncomeMinor`, y los casos de uso `updateGroupMemberAccount` y `updateGroupMemberIncome`; cubrir proporción, resto, ingreso automático, miembros externos, duplicados y validación con pruebas de dominio.
- [x] 4.2 Resolver `memberIncomes` y `memberAccountNames` en `getGroupSummary` a partir de las recurrencias de las cuentas vinculadas.
- [x] 4.3 Vincular cada miembro a una cuenta en el alta de grupo (con ingreso automático de solo lectura) o declarar el ingreso a mano si es externo, y permitir cambiar la vinculación o el ingreso manual en el detalle.
- [x] 4.4 Añadir «Según ingresos» al selector de reparto, calcular la previsualización con los ingresos resueltos, mostrar el aviso con una entrada suave (respetando `prefers-reduced-motion`) y guardar el gasto con `splitMode: 'income'`.
- [x] 4.5 Vincular a Marta con su cuenta en el seed de demostración y añadir el caso E2E de reparto por ingresos (54 € → 19,80/12,60/21,60) en `e2e/groups.spec.ts`.
- [x] 4.6 Añadir la migración `20261128190000_group_expense_income_split.sql` para admitir `income` en `split_mode` y documentarla en `supabase/README.md`.
- [x] 4.7 Añadir pruebas de componente del alta de grupo, del formulario de gasto y del detalle para la vinculación, el ingreso automático y el modo «Según ingresos»; verificar con `npm test`.

## 5. Documentación y verificación

- [x] 5.1 Actualizar `docs/desarrollo/mapa-diseno-codigo.md` (M11, M12, W04 y las filas de correspondencia) y `docs/desarrollo/arquitectura.md` con la nueva composición y el reparto por ingresos; verificar que no quedan referencias al compositor permanente de tres columnas.
- [x] 5.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir lo que falle.
- [x] 5.3 Validar el change con `openspec validate group-visual-coherence --strict` y comprobar que los artefactos están completos.

## Workflow follow-up

- Dejar el frontal de revisión abierto con `npm run preview:worktree` al empezar la implementación.
- No ejecutar `npm run e2e` hasta que la persona revisora lo pida.
- Archivar solo cuando se pida explícitamente; después publicar la rama, abrir la PR y mover las tarjetas con `kan-sync done`.
