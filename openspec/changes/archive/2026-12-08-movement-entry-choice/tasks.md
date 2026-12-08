# Tasks

## 1. Elección del tipo de alta

- [x] 1.1 Convertir `MovementComposerProvider` en un flujo de tres pasos (`choice`, `individual`, `group`): `openMovement()` abre el modal «Añadir movimiento» con «Movimiento individual» y «Gasto grupal», y cada opción monta su modal; verificar que se conserva la cuenta preseleccionada.
- [x] 1.2 Cambiar el título del alta grupal y montar `GroupExpenseDialog` solo al elegir esa opción; comprobar que el alta individual sigue funcionando sin cuentas y con cuenta preseleccionada.
- [x] 1.3 Mostrar las dos opciones en horizontal también en móvil y añadir a `Modal` la altura de contenido para que la hoja mida lo que ocupa; verificar con la prueba de `feedback.test.tsx`.
- [x] 1.4 Quitar el pie «Cancelar» del modal de elección: se cierra con la X, Escape o un toque fuera, sin una acción redundante.

## 2. Gasto grupal en modal

- [x] 2.1 Generalizar `GroupExpenseDialog` para grupo fijo o selección entre `groups`, con preselección del único grupo, selector dentro del modal y estado sin grupos con acción «Ir a grupos»; verificar alta y edición.
- [x] 2.2 Mantener el pie con «Guardar cambios» al editar y «Guardar y repartir» al crear, deshabilitado mientras no hay formulario; verificar que Escape, clic fuera y Cancelar cierran sin guardar.

## 3. Página del grupo

- [x] 3.1 Quitar el formulario incrustado de `GroupDetailScreen` y añadir la acción «Registrar gasto» en la cabecera y en el estado vacío de gastos, abriendo el modal con el grupo fijo; verificar que la página conserva deuda, liquidación, gastos y miembros.
- [x] 3.2 Conservar la apertura del modal de edición al pulsar una fila de gasto y actualizar el texto del estado vacío.
- [x] 3.3 Resolver la posición personal en lista y detalle con `findMemberByName` y `memberSettlementPosition`: «Te deben», «Debes», «Pendiente entre otros» o «Saldado», con punto de estado y caída a «Pendiente de liquidar» sin coincidencia; anteponer las transferencias propias y leerlas como «Tú pagas a…» o «… te paga».
- [x] 3.4 Sustituir la edición de miembros incrustada por una tarjeta de lectura con etiqueta «Tú» y el modal `GroupMembersDialog` para roles, cuentas e ingresos; recolocar los gastos en la columna ancha y reducir ruido en la cabecera.
- [x] 3.5 Repartir el detalle en las pestañas Resumen/Gastos/Miembros con `SlidingTabs`: el resumen concentra datos, liquidación e historial y los tres últimos gastos; Gastos muestra la lista completa; Miembros queda en lectura con acceso a la gestión.

## 4. Pruebas y documentación

- [x] 4.1 Añadir `movement-composer.test.tsx` para el modal de elección y el montaje de cada flujo; actualizar `group-detail.test.tsx` para comprobar que el gasto se abre en modal.
- [x] 4.2 Adaptar los E2E de movimientos y grupos con helpers de elección individual y apertura del gasto grupal.
- [x] 4.3 Actualizar `docs/desarrollo/arquitectura.md`, `docs/desarrollo/mapa-diseno-codigo.md` y la referencia de UI para reflejar el alta en dos pasos y el gasto grupal en modal.
- [x] 4.4 Actualizar `groups.test.tsx`, `group-detail.test.tsx`, `group.test.ts` y el E2E de grupos para la posición personal, las pestañas del detalle, la gestión de miembros en modal y el alta de gasto ya modal.
- [x] 4.5 Añadir `useGroupsOverview` y `GroupsWidget` al resumen, junto a estadísticas: hasta tres grupos pendientes ordenados por urgencia, posición personal, importe por divisa, acciones «Ver todos» y estados de carga, vacío y todo saldado; cubrir con `groups-widget.test.tsx` y actualizar la composición de `dashboard.test.tsx`.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`; `npm test` deja un fallo conocido y ajeno a este cambio en `calendar.test.tsx`, que también falla en `main` por depender de la fecha actual. El E2E queda para cuando lo pida la persona revisora.
