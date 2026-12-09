# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Registro de gasto grupal en la página`
- TO: `### Requirement: Registro de gasto grupal en modal`

## MODIFIED Requirements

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
