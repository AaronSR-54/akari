# Tasks

## 1. Alta de grupo en modal

- [x] 1.1 Adaptar `GroupForm` para usarse dentro de un diálogo: props `formId`, `showActions`, `framed` y `onSavingChange`, sin `Card` ni botones internos cuando va en el modal; verificar con `npm run typecheck` y la prueba de componente.
- [x] 1.2 Reordenar el formulario: nombre y divisa en una fila en escritorio y miembros en un bloque de filas alineadas con «Añadir miembro» y «Quitar», conservando las etiquetas «Miembro N» y «Rol»; verificar que los campos siguen siendo accesibles por nombre en la prueba.
- [x] 1.3 Crear `group-dialog.tsx` con `Modal width="wide"`, pie Cancelar/Crear grupo y estado de guardado, y sustituir el modal embebido en `groups.tsx`; verificar que crear un grupo navega a su detalle.
- [x] 1.4 Añadir una prueba de componente del alta de grupo que cubra la validación de dos miembros, añadir/quitar filas y el envío correcto; verificar con `npm test`.

## 2. Composición del detalle de grupo

- [x] 2.1 Rehacer la cabecera: título, estado, acceso a la lista y `HeadingMeta` con miembros, divisa y cuenta de cobro; verificar que el nombre y el estado siguen visibles.
- [x] 2.2 Sustituir el banner duplicado por la cifra protagonista del pendiente con `Amount` y el estado del grupo; verificar el caso con deuda y el caso saldado.
- [x] 2.3 Reorganizar la rejilla en gastos (izquierda) y liquidación, miembros y cuenta de cobro (derecha), con la liquidación antes que los gastos en móvil; verificar el orden en 390 px y en escritorio.
- [x] 2.4 Rediseñar liquidación y miembros: avatares, «X paga a Y», cuenta de cobro, importe y «Marcar saldada»; miembros con avatar, nombre y rol, sin «(tú)»; verificar que «Marcar saldada» sigue actualizando el pendiente.
- [x] 2.5 Convertir la cuenta de cobro en un ajuste del grupo con `SectionHeader`, descripción y guardado, y quitar el badge de estado repetido en cada gasto; verificar que el cambio de cuenta persiste.
- [x] 2.6 Añadir una prueba de componente del detalle con hooks simulados que cubra la cifra pendiente, el estado saldado, la ausencia de «(tú)» y la presencia del formulario de gasto; verificar con `npm test`.

## 3. Registro de gasto grupal en la página

- [x] 3.1 Reagrupar `GroupExpenseForm` en datos del gasto, divisa y cuenta, reparto y resumen, con props `formId`, `showActions`, `framed` y `onSavingChange`, sin tarjetas internas; verificar que conserva validaciones y conversión de divisa.
- [x] 3.2 Añadir la tarjeta «Registrar gasto» al detalle, antes de la rejilla, y retirar el modal y los accesos «Añadir gasto»; verificar que al guardar el gasto aparece en la lista, el formulario se vacía y sigue en la página.
- [x] 3.3 Actualizar `e2e/groups.spec.ts` y `e2e/date-picker.spec.ts` al formulario reagrupado en la página y cubrir el reparto porcentual inválido.
- [x] 3.4 Añadir una prueba de componente del formulario de gasto que cubra el error de porcentajes y el total convertido con divisa distinta; verificar con `npm test`.

## 4. Documentación y verificación

- [x] 4.1 Actualizar `docs/desarrollo/mapa-diseno-codigo.md` (M11, M12, W04 y las filas de correspondencia) y `docs/desarrollo/arquitectura.md` si la descripción de `/grupos/[id]` deja de ser exacta; verificar que no quedan referencias al compositor permanente de tres columnas.
- [x] 4.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir lo que falle.
- [x] 4.3 Validar el change con `openspec validate group-visual-coherence --strict` y comprobar que los artefactos están completos.

## Workflow follow-up

- Dejar el frontal de revisión abierto con `npm run preview:worktree` al empezar la implementación.
- No ejecutar `npm run e2e` hasta que la persona revisora lo pida.
- Archivar solo cuando se pida explícitamente; después publicar la rama, abrir la PR y mover las tarjetas con `kan-sync done`.
