# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle de grupo con la deuda como cifra protagonista

El detalle de grupo SHALL abrir con el importe pendiente de liquidar como dato principal, alineado arriba a la izquierda como en Resumen y Cuenta, seguido de la acción «Registrar gasto» en la cabecera, la liquidación, los gastos y los miembros, con la misma jerarquía de tarjetas y filas que el resto de la app.

#### Scenario: Grupo con deuda pendiente

- **WHEN** se abre un grupo con transferencias pendientes
- **THEN** la cabecera muestra el nombre del grupo, su estado, la acción «Registrar gasto» y el acceso a la lista, sin ruta ni línea de miembros, divisa y cuenta de cobro
- **AND** debajo, el importe pendiente de liquidar abre el contenido como cifra destacada alineada a la izquierda, con las acciones a la derecha
- **AND** no se muestra un aviso superior que repita la misma cifra

#### Scenario: Grupo saldado

- **WHEN** todas las transferencias están saldadas
- **THEN** la cifra pendiente es cero y la pantalla indica que el grupo está saldado sin ocultar el historial de gastos y de transferencias

#### Scenario: Orden en móvil y escritorio

- **WHEN** se abre el detalle en móvil
- **THEN** la acción «Registrar gasto» está en la cabecera, la liquidación aparece antes que la tarjeta de gastos y los miembros al final
- **AND** en escritorio los gastos y la liquidación comparten la primera fila, cada uno con sus grupos, y los miembros ocupan una fila completa debajo

#### Scenario: Transferencias y miembros

- **WHEN** se revisan las transferencias pendientes y los miembros
- **THEN** cada transferencia muestra avatar del deudor, «deudor paga a acreedor», la cuenta de cobro, el importe y la acción «Marcar saldada»
- **AND** cada miembro muestra avatar, nombre, su rol editable y su cuenta de la app o su ingreso manual, sin una etiqueta que lo identifique como la persona que está mirando la pantalla

#### Scenario: Cuenta de cobro informativa

- **WHEN** se consulta el detalle de un grupo
- **THEN** cada transferencia muestra la cuenta de cobro configurada y la cabecera no repite la cuenta ni ofrece un selector propio

#### Scenario: Selector de cuenta con saldos

- **WHEN** se abre «Cuenta de origen» en el formulario de gasto o la cuenta de un miembro en «Miembros y roles»
- **THEN** se despliega la misma lista de cuentas que el cambio de cuenta, con nombre, tipo y saldo, más la opción de dejarla sin cuenta o en manual
- **AND** el disparador conserva su sitio y su tamaño, y al elegir una cuenta el cambio se guarda

#### Scenario: Filas agrupadas como el resto de la app

- **WHEN** se consultan «Gastos del grupo» y «Liquidación»
- **THEN** los gastos se listan en una sola tarjeta, sin separar por fecha, las transferencias pendientes van en su tarjeta sin cabecera y el historial conserva su recuento
- **AND** cada fila muestra un icono o avatar en círculo, el concepto o «X paga a Y», el detalle de participantes o la cuenta, el importe a la derecha y la fecha, el estado o la acción debajo

### Requirement: Registro de gasto grupal en modal

El detalle de grupo SHALL ofrecer la acción «Registrar gasto» que abra un modal con datos, divisa, cuenta, reparto y resumen, y SHALL guardar los gastos desde él sin salir de la página. El mismo modal SHALL poder abrirse desde el alta general de la app, con un selector de grupo cuando haya más de uno.

#### Scenario: Abrir el alta desde el detalle del grupo

- **WHEN** se pulsa «Registrar gasto» en la cabecera del grupo o en el estado vacío de gastos
- **THEN** se abre un modal «Nuevo gasto grupal» con el formulario completo y el grupo ya fijado
- **AND** la página del grupo no muestra el formulario incrustado

#### Scenario: Registrar un gasto

- **WHEN** se rellena el modal con importe, concepto, fecha y pagador
- **THEN** muestra el reparto por participante y el resumen con el total y el destino, y permite repartir por partes iguales, porcentaje, ingresos o cantidad fija
- **AND** al pulsar «Guardar y repartir» el gasto aparece en la lista, el modal se cierra y la persona sigue en la página
- **AND** cancelar, `Escape` o un toque fuera cierran el modal sin crear nada

#### Scenario: Alta desde el modal general

- **WHEN** se elige «Gasto grupal» al añadir un movimiento desde cualquier pantalla
- **THEN** se abre el mismo modal con un selector de grupo
- **AND** si solo hay un grupo queda preseleccionado, si hay varios se elige en el propio modal y si no hay ninguno se ofrece ir a crear uno

#### Scenario: Abrir y editar un gasto existente

- **WHEN** se pulsa una fila de «Gastos del grupo»
- **THEN** se abre un modal con el gasto precargado y se pueden cambiar concepto, importe, fecha, pagador, cuenta, participantes y reparto
- **AND** al guardar se actualiza el gasto, se recalcula la liquidación y se cierra el modal
- **AND** al cancelar no se modifica nada

#### Scenario: Reparto inválido

- **WHEN** el reparto porcentual o por cantidades fijas no cuadra con el total
- **THEN** el formulario muestra el error del reparto y no guarda el gasto

#### Scenario: Divisa distinta

- **WHEN** se elige una divisa distinta a la del grupo
- **THEN** el formulario pide el tipo de cambio, muestra el total convertido y conserva el importe original en el gasto guardado
