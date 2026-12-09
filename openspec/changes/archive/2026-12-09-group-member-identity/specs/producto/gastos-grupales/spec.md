# Spec Delta

## MODIFIED Requirements

### Requirement: Grupos y miembros

La aplicación SHALL permitir crear grupos con nombre, divisa y miembros, y SHALL mostrar el rol de cada miembro dentro del grupo o cuenta conjunta.

#### Scenario: Grupo nuevo

- **WHEN** se crea un grupo con al menos dos miembros
- **THEN** el grupo queda disponible para registrar gastos y muestra sus miembros y su divisa
- **AND** la persona que lo crea queda marcada como «Tú» dentro del grupo

#### Scenario: Alta de grupo en modal

- **WHEN** se pulsa «Crear grupo» desde la lista de grupos o desde su estado vacío
- **THEN** se abre el modal «Nuevo grupo» con nombre, divisa y miembros en el cuerpo y la acción «Crear grupo» en el pie del modal
- **AND** el modal se cierra con la ✕ de la cabecera, sin un botón «Cancelar» en el pie
- **AND** el cuerpo no muestra una tarjeta anidada ni repite las acciones al final del formulario
- **AND** los campos de nombre y divisa comparten una fila en escritorio y los miembros se editan en filas alineadas con su rol y, opcionalmente, con una cuenta de la app o un ingreso manual
- **AND** la primera fila llega con el nombre del perfil y la etiqueta «Tú», no se puede quitar y su nombre es de solo lectura
- **AND** los nombres de los miembros añadidos desde contactos guardados también son de solo lectura; solo se pueden escribir a mano los nombres de miembros manuales
- **AND** «Añadir miembro» añade una fila nueva y «Quitar» solo está disponible cuando quedan más de dos filas y la fila no es la tuya

#### Scenario: Grupo sin miembros suficientes

- **WHEN** se intenta crear un gasto en un grupo con menos de dos miembros
- **THEN** la acción se bloquea con un mensaje que explica que falta añadir participantes

#### Scenario: Cambio de rol

- **WHEN** una persona administradora cambia el rol de un miembro
- **THEN** el nuevo rol se refleja en el grupo y solo la administración puede modificarlo

## ADDED Requirements

### Requirement: Identidad del perfil en el grupo

El grupo SHALL guardar qué miembro corresponde al perfil local y SHALL usar ese vínculo para calcular la posición personal en el detalle, la lista, el resumen y los avisos, por delante de cualquier coincidencia por nombre.

#### Scenario: Posición con vínculo explícito

- **WHEN** un grupo tiene marcado el miembro que corresponde al perfil local
- **THEN** el detalle, la lista, el widget del resumen y los avisos usan la posición de ese miembro aunque su nombre no coincida con el del perfil
- **AND** las transferencias que le afectan se leen como «Tú pagas a…» o «… te paga» y la pestaña «Miembros» lo etiqueta como «Tú»

#### Scenario: Grupos anteriores sin vínculo

- **WHEN** un grupo no tiene marcado ningún miembro y su nombre coincide con el del perfil
- **THEN** la aplicación sigue reconociendo a esa persona como la del perfil

#### Scenario: Perfil no reconocido

- **WHEN** un grupo no tiene vínculo explícito y ningún miembro coincide con el nombre del perfil
- **THEN** el detalle muestra «Pendiente de liquidar» con el total del grupo y el widget lo presenta como «Entre otros»

### Requirement: Miembros desde contactos guardados

La aplicación SHALL permitir añadir personas de la libreta de contactos como miembros de un grupo, tanto al crearlo como desde la gestión de miembros, copiando su nombre y sin compartir datos con la otra persona.

#### Scenario: Añadir contactos al crear el grupo

- **WHEN** el perfil tiene contactos guardados y se abre el alta de un grupo
- **THEN** se ofrece añadirlos como miembros y cada uno crea una fila con su nombre
- **AND** los contactos que ya son miembros no se proponen de nuevo

#### Scenario: Añadir contactos desde la gestión de miembros

- **WHEN** se abre «Miembros y roles» de un grupo existente
- **THEN** se pueden añadir personas de la libreta de contactos que todavía no pertenezcan al grupo
- **AND** el miembro nuevo queda en el grupo como editor y el grupo se actualiza en el acto

#### Scenario: Contacto pendiente

- **WHEN** el contacto solo se guardó con un código y un nombre conocido
- **THEN** se puede añadir como miembro con ese nombre
- **AND** la app no crea invitaciones, no comparte el grupo y no sincroniza nada con la otra persona

#### Scenario: Nombre de contacto bloqueado

- **WHEN** un miembro se añadió desde la libreta de contactos
- **THEN** su nombre se muestra en modo lectura y se cambia desde el contacto, no desde el grupo
- **AND** solo los miembros escritos a mano se pueden renombrar en el alta

### Requirement: Lista y detalle con la posición personal

La aplicación SHALL presentar la lista de grupos como un balance global por divisa seguido de una tarjeta por grupo con las direcciones «Debes» y «Te deben», y SHALL repetir esa misma lectura en la cabecera del detalle, sin sumar importes de divisas distintas.

#### Scenario: Lista con grupos pendientes

- **WHEN** se abre la pestaña de Grupos y hay grupos con liquidaciones
- **THEN** la parte superior resume en dos cajas los totales de «Debes» y «Te deben» por divisa
- **AND** cada grupo aparece como una tarjeta blanca sobre un bloque hundido con avatares, número de miembros, las dos direcciones y la contraparte
- **AND** los grupos se ordenan primero por lo que la persona debe pagar, después por lo que le deben, luego los que no le afectan y al final los saldados
- **AND** el sentido sin deuda muestra «—» y un grupo saldado muestra una fila «Saldado» en lugar de dos cajas vacías
- **AND** cada tarjeta enlaza al detalle del grupo
- **AND** la lista conserva las acciones «Contactos» y «Crear grupo»

#### Scenario: Detalle con la misma posición

- **WHEN** se abre el detalle de un grupo
- **THEN** la columna lateral muestra una tarjeta clara con el importe neto, avatares, número de miembros, divisa, la contraparte y las dos cajas de «Debes» y «Te deben»
- **AND** «Registrar gasto» vive dentro de esa tarjeta y debajo una tarjeta de actividad muestra el total gastado, el número de gastos y la media por gasto, con los accesos «Gestionar miembros» y «Añadir miembro»
- **AND** el contenido a la derecha abre con dos pestañas, Resumen y Gastos, y el resumen presenta la liquidación, el historial y los últimos gastos en cajas blancas con filas planas separadas por finas líneas, sin paneles ni tarjetas anidadas
- **AND** la pestaña Gastos usa el mismo patrón de caja blanca con filas planas

#### Scenario: Accesos de miembros en el rail

- **WHEN** se pulsa «Añadir miembro» en la tarjeta de actividad
- **THEN** se abre un diálogo con el QR y el código propios y la libreta de contactos guardados
- **AND** elegir un contacto lo añade al grupo y deja de aparecer en la lista
- **AND** si no quedan contactos nuevos, el diálogo explica cómo compartir el QR o guardar uno desde «Contactos»
- **AND** «Gestionar miembros» abre «Miembros y roles» para cambiar roles, cuentas e ingresos
