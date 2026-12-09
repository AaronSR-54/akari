# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle de grupo con la deuda como cifra protagonista

El detalle de grupo SHALL abrir con la posición pendiente de la persona como dato principal, alineado arriba a la izquierda como en Resumen y Cuenta, seguido de la acción «Registrar gasto» y de las pestañas **Resumen**, **Gastos** y **Miembros**, con la misma jerarquía de tarjetas y filas que el resto de la app.

#### Scenario: Grupo con deuda pendiente

- **WHEN** se abre un grupo con transferencias pendientes
- **THEN** la cabecera muestra el nombre del grupo y la acción «Registrar gasto», sin ruta, línea de miembros, divisa, cuenta de cobro ni un botón redundante a la lista de grupos
- **AND** debajo, la posición de la persona abre el contenido como cifra destacada alineada a la izquierda, con la etiqueta «Te deben», «Debes» o «Pendiente entre otros» y un punto de estado, y la acción a la derecha
- **AND** si el perfil no coincide con ningún miembro, se muestra «Pendiente de liquidar» con el total del grupo

#### Scenario: Grupo saldado

- **WHEN** todas las transferencias están saldadas
- **THEN** la cifra pendiente es cero, la etiqueta es «Saldado» y la pantalla conserva el historial de gastos y de transferencias

#### Scenario: Pestañas del detalle

- **WHEN** se abre el detalle del grupo
- **THEN** la posición y la acción «Registrar gasto» quedan visibles por encima de las pestañas «Resumen», «Gastos» y «Miembros»
- **AND** «Resumen» es la pestaña inicial y concentra los datos del grupo, la liquidación con su historial y los tres últimos gastos
- **AND** «Gastos» muestra la lista completa y «Miembros» la lista de lectura con la acción «Gestionar»

#### Scenario: Orden en móvil y escritorio

- **WHEN** se abre el detalle en móvil
- **THEN** la acción «Registrar gasto» está en la cabecera, las pestañas quedan debajo y, en «Resumen», la liquidación aparece antes que los últimos gastos
- **AND** en escritorio el resumen coloca la liquidación en la columna ancha y los últimos gastos en la estrecha

#### Scenario: Transferencias y miembros

- **WHEN** se revisan las transferencias pendientes y los miembros
- **THEN** las transferencias que afectan a la persona aparecen primero y se leen como «Tú pagas a…» o «… te paga», y cada una muestra avatar del deudor, la cuenta de cobro, el importe y la acción «Marcar saldada»
- **AND** la pestaña «Miembros» muestra a cada persona con avatar, nombre, rol y cuenta de la app en modo lectura, con una etiqueta «Tú» cuando coincide con el perfil
- **AND** el botón «Gestionar» abre `GroupMembersDialog` para cambiar roles, cuentas e ingresos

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
