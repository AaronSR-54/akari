# Spec Delta

## MODIFIED Requirements

### Requirement: Detalle de movimiento

La aplicación SHALL abrir el detalle de un movimiento en una página propia en `/movimientos/<id>` con su concepto, tipo, importe con signo, divisa, fecha, categoría, cuenta, nota, saldo de la cuenta después del movimiento y el calendario del mes de la cuenta con el día del movimiento seleccionado. La página SHALL permitir eliminarlo desde la propia pantalla y editarlo en la modal del formulario de movimiento, sin volver a la modal de detalle.

#### Scenario: Acceso desde una lista

- **WHEN** se selecciona un movimiento en el listado de movimientos, en los últimos movimientos del resumen o en los de una cuenta
- **THEN** se navega a `/movimientos/<id>` y el listado conserva su estado al volver

#### Scenario: Datos completos

- **WHEN** se consulta el detalle de un movimiento
- **THEN** se ven concepto, tipo (gasto o ingreso), importe con signo y divisa, fecha completa, categoría, cuenta asociada, saldo de la cuenta antes y después del movimiento y nota cuando exista

#### Scenario: Calendario del movimiento

- **WHEN** se consulta el detalle de un movimiento
- **THEN** la columna lateral muestra el calendario del mes con el día del movimiento seleccionado; solo los movimientos vinculados a una recurrencia o a un plan marcan además los días con movimientos de la cuenta

#### Scenario: Saldo tras el movimiento

- **WHEN** se consulta un movimiento de una cuenta con otros movimientos del mismo día
- **THEN** el saldo mostrado incluye los movimientos anteriores por fecha y, a igual fecha, por orden de creación, y el propio movimiento

#### Scenario: Contexto del día

- **WHEN** la cuenta tiene más movimientos en la misma fecha
- **THEN** el detalle los lista con su importe y muestra el neto del día

#### Scenario: Contexto del mes

- **WHEN** el movimiento es un gasto
- **THEN** el detalle muestra el gasto de su categoría en ese mes, su porcentaje sobre el gasto total del mes y, si existe y es el mes en curso, el presupuesto de la categoría con lo que queda

#### Scenario: Vínculos del movimiento

- **WHEN** el movimiento está enlazado a una recurrencia, a un plan de plazos o a un gasto grupal
- **THEN** el detalle lo indica, permite ir al elemento enlazado y añade su contexto: próximo cobro y frecuencia en la recurrencia, cuota y pendiente en el plan, y pagador y parte propia en el gasto grupal

#### Scenario: Edición desde el detalle

- **WHEN** se pulsa «Editar» en la página del detalle
- **THEN** se abre la modal de edición del movimiento sobre la página y, al guardar, el detalle muestra los datos actualizados, el saldo de la cuenta se recalcula y se confirma la acción

#### Scenario: Cerrar la edición sin guardar

- **WHEN** se cierra la modal de edición con «Cancelar», con `Escape` o con un toque fuera
- **THEN** el movimiento conserva sus datos anteriores y la página sigue en la vista de detalle

#### Scenario: Eliminación desde el detalle

- **WHEN** se pulsa «Eliminar» en el detalle y se confirma en la propia página
- **THEN** el movimiento desaparece de las listas, el saldo se recalcula, se ofrece deshacer y se vuelve al listado

#### Scenario: Movimiento desaparecido

- **WHEN** el movimiento deja de existir mientras su detalle está abierto
- **THEN** la página muestra un estado de movimiento no encontrado con enlace al listado, sin dejar una pantalla bloqueada

## REMOVED Requirements

### Requirement: Edición de movimiento en modal

**Reason**: El detalle y la edición dejan de ser modales; la edición ocurre en la página del detalle y la modal queda solo para el alta de movimientos.

**Migration**: La edición conserva el mismo formulario del alta dentro de `/movimientos/<id>`; los accesos que abrían la modal de edición navegan al detalle del movimiento y activan la edición desde la propia página.
