# Spec Delta

## MODIFIED Requirements

### Requirement: Grupos y miembros

La aplicación SHALL permitir crear grupos con nombre, divisa y miembros, y SHALL mostrar el rol de cada miembro dentro del grupo o cuenta conjunta.

#### Scenario: Grupo nuevo

- **WHEN** se crea un grupo con al menos dos miembros
- **THEN** el grupo queda disponible para registrar gastos y muestra sus miembros y su divisa

#### Scenario: Alta de grupo en modal

- **WHEN** se pulsa «Crear grupo» desde la lista de grupos o desde su estado vacío
- **THEN** se abre el modal «Nuevo grupo» con nombre, divisa y miembros en el cuerpo y la acción «Crear grupo» en el pie del modal
- **AND** el modal se cierra con la ✕ de la cabecera, sin un botón «Cancelar» en el pie
- **AND** el cuerpo no muestra una tarjeta anidada ni repite las acciones al final del formulario
- **AND** los campos de nombre y divisa comparten una fila en escritorio y los miembros se editan en filas alineadas con su rol y, opcionalmente, con una cuenta de la app o un ingreso manual
- **AND** «Añadir miembro» añade una fila nueva y «Quitar» solo está disponible cuando quedan más de dos filas

#### Scenario: Grupo sin miembros suficientes

- **WHEN** se intenta crear un gasto en un grupo con menos de dos miembros
- **THEN** la acción se bloquea con un mensaje que explica que falta añadir participantes

#### Scenario: Cambio de rol

- **WHEN** una persona administradora cambia el rol de un miembro
- **THEN** el nuevo rol se refleja en el grupo y solo la administración puede modificarlo
