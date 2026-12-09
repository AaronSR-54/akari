# Spec Delta

## MODIFIED Requirements

### Requirement: Registro de movimientos

La aplicación SHALL permitir registrar gastos e ingresos con importe, fecha, cuenta, concepto y repetición opcional, SHALL actualizar el saldo de la cuenta afectada y SHALL abrir el alta en un modal desde cualquier acceso de la app —listado, resumen, barra móvil o detalle de cuenta— sin cambiar de URL. Al abrir el alta SHALL ofrecer elegir entre un movimiento individual y un gasto grupal: la primera opción abre el formulario de movimiento y la segunda el formulario de gasto compartido. En cuentas conjuntas SHALL registrar además el miembro autor del movimiento.

#### Scenario: Elección del tipo de alta

- **WHEN** se pulsa cualquier acceso de alta de movimiento
- **THEN** se abre un modal con las opciones «Movimiento individual» y «Gasto grupal» sobre la pantalla actual, sin navegar ni cambiar la URL
- **AND** «Movimiento individual» abre el formulario de movimiento y «Gasto grupal» abre el formulario de gasto compartido en su propio modal

#### Scenario: Movimiento único

- **WHEN** se guarda un gasto o ingreso marcado como único
- **THEN** aparece en la cuenta y en el listado de movimientos y modifica su saldo una sola vez

#### Scenario: Movimiento periódico

- **WHEN** se marca un movimiento como periódico
- **THEN** se solicita una frecuencia y el movimiento queda identificado como suscripción o ingreso recurrente

#### Scenario: Validación del importe

- **WHEN** el importe está vacío, no es numérico o no corresponde al tipo de movimiento
- **THEN** se muestra un error en texto y no se guarda el movimiento

#### Scenario: Alta en modal

- **WHEN** se elige «Movimiento individual» desde el modal de elección
- **THEN** se abre el formulario de movimiento en un modal sobre la pantalla actual y, al guardar, el nuevo movimiento aparece en la lista sin cambiar de URL
- **AND** cancelar cierra el formulario sin crear nada

#### Scenario: Cerrar la elección sin elegir

- **WHEN** se abre el modal de elección y no se elige ninguna opción
- **THEN** se cierra con la X, con Escape o con un toque fuera sin abrir ningún formulario
- **AND** el modal no muestra un pie con «Cancelar»

#### Scenario: Alta desde cualquier acceso

- **WHEN** se pulsa un acceso de alta de movimiento en el resumen, la barra móvil o el detalle de una cuenta
- **THEN** se abre el mismo modal de elección sobre la pantalla actual, sin navegar ni cambiar la URL
- **AND** al elegir la opción individual y guardar, el movimiento aparece en las listas y saldos de la pantalla de origen

#### Scenario: Cuenta preseleccionada

- **WHEN** el alta se abre desde el detalle de una cuenta o desde un aviso de pago recurrente
- **THEN** la opción «Movimiento individual» abre el formulario con la cuenta correspondiente ya seleccionada
- **AND** la persona puede cambiarla antes de guardar

#### Scenario: Ruta de alta retirada

- **WHEN** se abre `/movimientos/nuevo` directamente
- **THEN** la aplicación muestra la página de no encontrado
- **AND** ningún enlace de la interfaz apunta a esa ruta

#### Scenario: Autor en cuenta conjunta

- **WHEN** se registra un movimiento en una cuenta con miembros
- **THEN** se solicita el miembro autor, se guarda en el movimiento y los avisos pueden atribuirle la actividad

#### Scenario: Cuenta sin miembros

- **WHEN** se registra un movimiento en una cuenta personal o de depósito
- **THEN** no se solicita miembro y el movimiento no queda atribuido a nadie

#### Scenario: Autor ajeno a la cuenta

- **WHEN** se intenta guardar un movimiento con un miembro que no pertenece a la cuenta
- **THEN** la operación se rechaza con un error de validación y no se guarda el movimiento
