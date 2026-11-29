# Spec Delta

## MODIFIED Requirements

### Requirement: Grupos y miembros

La aplicación SHALL permitir crear grupos con nombre, divisa y miembros, y SHALL mostrar el rol de cada miembro dentro del grupo o cuenta conjunta.

#### Scenario: Grupo nuevo

- **WHEN** se crea un grupo con al menos dos miembros
- **THEN** el grupo queda disponible para registrar gastos y muestra sus miembros y su divisa

#### Scenario: Alta de grupo en modal

- **WHEN** se pulsa «Crear grupo» desde la lista de grupos o desde su estado vacío
- **THEN** se abre el modal «Nuevo grupo» con nombre, divisa y miembros en el cuerpo y las acciones «Cancelar» y «Crear grupo» en el pie del modal
- **AND** el cuerpo no muestra una tarjeta anidada ni repite las acciones al final del formulario
- **AND** los campos de nombre y divisa comparten una fila en escritorio y los miembros se editan en filas alineadas con su rol y, opcionalmente, con una cuenta de la app o un ingreso manual
- **AND** «Añadir miembro» añade una fila nueva y «Quitar» solo está disponible cuando quedan más de dos filas

#### Scenario: Grupo sin miembros suficientes

- **WHEN** se intenta crear un gasto en un grupo con menos de dos miembros
- **THEN** la acción se bloquea con un mensaje que explica que falta añadir participantes

#### Scenario: Cambio de rol

- **WHEN** una persona administradora cambia el rol de un miembro
- **THEN** el nuevo rol se refleja en el grupo y solo la administración puede modificarlo

### Requirement: Historial y estado del gasto

La aplicación SHALL listar los gastos de un grupo con importe, fecha, pagador, participantes y estado de liquidación, y SHALL permitir filtrarlos.

#### Scenario: Gasto pendiente

- **WHEN** un gasto todavía tiene deudas sin saldar
- **THEN** aparece como pendiente con el importe que falta por liquidar

#### Scenario: Grupo sin gastos

- **WHEN** un grupo no tiene gastos
- **THEN** se muestra un estado vacío con la acción de registrar el primero

#### Scenario: Estado de liquidación en una sola cabecera

- **WHEN** se consulta la lista de gastos de un grupo
- **THEN** cada fila muestra concepto, pagador, fecha, número de participantes, importe y, si procede, el importe y la divisa originales con el tipo aplicado
- **AND** el estado de liquidación se muestra una sola vez en la cabecera del panel y en el resumen, sin repetir el mismo badge en cada gasto

## ADDED Requirements

### Requirement: Detalle de grupo con la deuda como cifra protagonista

El detalle de grupo SHALL abrir con el importe pendiente de liquidar como dato principal, seguido del formulario de gasto, la liquidación, los gastos y los miembros, con la cuenta de cobro en la cabecera y la misma jerarquía de tarjetas y filas que el resto de la app.

#### Scenario: Grupo con deuda pendiente

- **WHEN** se abre un grupo con transferencias pendientes
- **THEN** la cabecera muestra el nombre del grupo y su estado, y debajo el importe pendiente de liquidar como cifra destacada con el número de miembros y la divisa
- **AND** no se muestra un aviso superior que repita la misma cifra

#### Scenario: Grupo saldado

- **WHEN** todas las transferencias están saldadas
- **THEN** la cifra pendiente es cero y la pantalla indica que el grupo está saldado sin ocultar el historial de gastos y de transferencias

#### Scenario: Orden en móvil y escritorio

- **WHEN** se abre el detalle en móvil
- **THEN** el formulario de gasto aparece antes de la liquidación, la liquidación antes que la tarjeta de gastos y los miembros al final
- **AND** en escritorio los gastos y la liquidación comparten la primera fila con la misma altura y los miembros ocupan una fila completa debajo

#### Scenario: Transferencias y miembros

- **WHEN** se revisan las transferencias pendientes y los miembros
- **THEN** cada transferencia muestra avatar del deudor, «deudor paga a acreedor», la cuenta de cobro, el importe y la acción «Marcar saldada»
- **AND** cada miembro muestra avatar, nombre, su rol editable y su cuenta de la app o su ingreso manual, sin una etiqueta que lo identifique como la persona que está mirando la pantalla

#### Scenario: Cuenta de cobro única

- **WHEN** se consulta el detalle de un grupo
- **THEN** la cuenta de cobro se muestra una sola vez en la cabecera como selector y no se repite en un panel inferior

### Requirement: Registro de gasto grupal en la página

El detalle de grupo SHALL incluir un formulario «Registrar gasto» con datos, divisa, cuenta, reparto y resumen, y SHALL guardar los gastos desde él sin salir de la página.

#### Scenario: Registrar un gasto

- **WHEN** se rellena el formulario «Registrar gasto» con importe, concepto, fecha y pagador
- **THEN** el formulario muestra el reparto por participante y el resumen con el total y el destino, y permite repartir por partes iguales, porcentaje, ingresos o cantidad fija
- **AND** al pulsar «Guardar y repartir» el gasto aparece en la lista, el formulario se vacía y sigue en la página
- **AND** el formulario queda antes de la liquidación y de la lista de gastos

#### Scenario: Reparto inválido

- **WHEN** el reparto porcentual o por cantidades fijas no cuadra con el total
- **THEN** el formulario muestra el error del reparto y no guarda el gasto

#### Scenario: Divisa distinta

- **WHEN** se elige una divisa distinta a la del grupo
- **THEN** el formulario pide el tipo de cambio, muestra el total convertido y conserva el importe original en el gasto guardado

### Requirement: Reparto según ingresos mensuales

El grupo SHALL vincular cada miembro a una cuenta de la app para calcular su ingreso mensual automáticamente y SHALL permitir declararlo a mano para los miembros externos.

#### Scenario: Ingreso automático de una cuenta

- **WHEN** un miembro está vinculado a una cuenta de la app
- **THEN** su ingreso mensual se toma de la recurrencia de tipo ingreso de mayor importe de esa cuenta, normalizada a mensual en la divisa del grupo
- **AND** el ingreso no se puede editar a mano mientras la cuenta siga vinculada

#### Scenario: Miembro externo

- **WHEN** un miembro no está vinculado a una cuenta
- **THEN** se puede indicar su ingreso mensual a mano y se usa en los repartos según ingresos

#### Scenario: Vincular y desvincular

- **WHEN** se cambia o se quita la cuenta vinculada de un miembro en el detalle del grupo
- **THEN** el ingreso se recalcula o vuelve al modo manual
- **AND** una misma cuenta no puede quedar vinculada a dos miembros

#### Scenario: Reparto proporcional

- **WHEN** se elige «Según ingresos» en un gasto con importe y participantes con ingreso resuelto
- **THEN** cada participante recibe una parte proporcional a su ingreso mensual y la suma coincide con el total
- **AND** quien no tenga ingreso declarado recibe cero

#### Scenario: Sin ingresos declarados

- **WHEN** ningún participante seleccionado tiene ingreso mensual
- **THEN** el reparto se bloquea con un mensaje que pide indicar el ingreso mensual
