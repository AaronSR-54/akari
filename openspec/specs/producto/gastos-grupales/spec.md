# Producto · Gastos Grupales Specification

## Purpose

Define cómo akari gestiona grupos y gastos compartidos para que varias personas puedan repartir un gasto, saber quién debe pagar a quién y liquidar sin perder el detalle original.

## Requirements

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

### Requirement: Reparto editable de un gasto grupal

La aplicación SHALL permitir repartir un gasto por partes iguales, porcentaje o cantidad fija por participante, y SHALL mostrar la parte de cada persona y el total.

#### Scenario: Reparto porcentual

- **WHEN** se edita el porcentaje de cada participante
- **THEN** la aplicación muestra la cantidad resultante y exige que la suma sea el 100 % antes de guardar

#### Scenario: Reparto por cantidad fija

- **WHEN** se introducen cantidades fijas por persona
- **THEN** la aplicación exige que la suma coincida con el importe total y señala el descuadre mientras exista

#### Scenario: Reparto por partes iguales

- **WHEN** se elige reparto igualitario
- **THEN** cada participante recibe una parte y el resto por redondeo se asigna de forma visible sin alterar el total

### Requirement: Gasto sin cuenta asociada

La aplicación SHALL permitir registrar un gasto grupal sin cuenta de origen y MUST NOT modificar saldos personales hasta que el gasto se liquide.

#### Scenario: Gasto solo del grupo

- **WHEN** se guarda un gasto sin seleccionar cuenta
- **THEN** el gasto aparece en el grupo y ningún saldo personal cambia

#### Scenario: Gasto con cuenta

- **WHEN** se selecciona una cuenta de origen
- **THEN** el gasto queda asociado a esa cuenta y el movimiento se refleja al liquidarse

### Requirement: Liquidación entre participantes

La aplicación SHALL calcular quién paga a quién y SHALL permitir marcar transferencias como pendientes o saldadas, indicando la cuenta de cobro.

#### Scenario: Transferencias pendientes

- **WHEN** se consulta la liquidación de un grupo con deudas
- **THEN** se lista cada transferencia con deudor, acreedor, importe y estado pendiente

#### Scenario: Liquidación completada

- **WHEN** se marca una transferencia como saldada
- **THEN** deja de contar como deuda pendiente y el historial conserva el registro

#### Scenario: Grupo saldado

- **WHEN** todas las transferencias de un grupo están saldadas
- **THEN** la liquidación muestra el grupo como saldado sin ocultar los gastos originales

### Requirement: Cuenta de cobro y conversión de divisas

Cuando el gasto use una divisa distinta a la del grupo, la aplicación SHALL conservar el importe y la divisa originales y SHALL registrar el tipo de cambio aplicado para expresar la deuda en la divisa de cobro.

#### Scenario: Divisa distinta

- **WHEN** se registra un gasto en una divisa diferente a la del grupo
- **THEN** se solicita o se muestra el tipo de cambio aplicado, la deuda se expresa en la divisa de cobro y el detalle conserva el importe original

#### Scenario: Cambio posterior del tipo

- **WHEN** el tipo de cambio del día cambia después de guardar el gasto
- **THEN** la deuda guardada no se recalcula y el detalle sigue mostrando el tipo aplicado en su creación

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

### Requirement: Reparto según ingresos mensuales

El grupo SHALL calcular el ingreso mensual de cada miembro para el mes de la fecha del gasto a partir de las recurrencias de ingreso seleccionadas de su cuenta de Akari o de un valor manual para los miembros sin cuenta.

#### Scenario: Ingreso automático de una cuenta

- **WHEN** un miembro vinculado a una cuenta tiene una o varias recurrencias de ingreso marcadas
- **THEN** su ingreso mensual del mes es la suma de las recurrencias marcadas que estén vigentes ese mes, normalizada a mensual en la divisa del grupo
- **AND** las recurrencias de otra divisa, las de tipo gasto y las que no estaban vigentes en ese mes no cuentan

#### Scenario: Vigencia mensual de un importe

- **WHEN** una recurrencia de ingreso cambia de importe o de frecuencia
- **THEN** el cambio aplica desde el mes del cambio y los meses anteriores conservan el importe y la frecuencia vigentes entonces
- **AND** una recurrencia creada en un mes no cuenta para gastos de meses anteriores

#### Scenario: Miembro externo

- **WHEN** un miembro no tiene cuenta de Akari
- **THEN** su ingreso mensual es el valor manual indicado y se usa en los repartos según ingresos

#### Scenario: Grupos anteriores sin configuración

- **WHEN** un miembro vinculado a una cuenta no tiene una configuración de ingreso guardada
- **THEN** su ingreso mensual del mes se toma de la recurrencia de tipo ingreso vigente ese mes de mayor importe de esa cuenta, normalizada a mensual en la divisa del grupo

#### Scenario: Ingreso según el mes del gasto

- **WHEN** se registra o edita un gasto y se elige «Según ingresos»
- **THEN** el reparto usa el ingreso mensual de cada participante correspondiente al mes de la fecha del gasto
- **AND** cambiar la fecha a otro mes recalcula la vista previa con el ingreso de ese mes
- **AND** un gasto guardado conserva sus partes y no se recalcula al cambiar los ingresos

#### Scenario: Vincular y desvincular

- **WHEN** se cambia o se quita la cuenta vinculada de un miembro en el detalle del grupo
- **THEN** el ingreso se recalcula con la nueva cuenta o vuelve al modo manual
- **AND** una misma cuenta no puede quedar vinculada a dos miembros

#### Scenario: Reparto proporcional

- **WHEN** se elige «Según ingresos» en un gasto con importe y participantes con ingreso resuelto
- **THEN** cada participante recibe una parte proporcional a su ingreso mensual y la suma coincide con el total
- **AND** quien no tenga ingreso declarado recibe cero

#### Scenario: Sin ingresos declarados

- **WHEN** ningún participante seleccionado tiene ingreso mensual
- **THEN** el reparto se bloquea con un mensaje que pide indicar el ingreso mensual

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
- **AND** el sentido sin deuda muestra «0 €» atenuado, sin guion, y un grupo saldado conserva las dos cajas a 0 € y una línea positiva «Saldado»
- **AND** sin perfil reconocido no se pintan las cajas y manda la línea «Pendiente de liquidar» con el total del grupo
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

### Requirement: Selección de ingresos del grupo

El grupo SHALL ofrecer un paso «Selecciona los ingresos» tras crearse y desde «Editar ingresos» en su detalle, donde cada persona puede marcar una o varias recurrencias de ingreso de su propia cuenta de Akari; los miembros sin cuenta solo admiten un valor manual añadido por otra persona.

#### Scenario: Apertura tras crear el grupo

- **WHEN** se crea un grupo
- **THEN** se abre el paso «Selecciona los ingresos» antes de entrar al detalle
- **AND** al guardar se guarda tu configuración de ingreso y se abre el detalle del grupo

#### Scenario: Apertura desde el detalle

- **WHEN** se pulsa «Editar ingresos» en el detalle del grupo
- **THEN** se abre el mismo paso con la configuración actual de los miembros

#### Scenario: Lista de ingresos de la cuenta

- **WHEN** el paso muestra a la persona del perfil con una cuenta de Akari vinculada
- **THEN** se muestra un bloque por miembro con su nombre, cuenta e ingreso mensual resultante
- **AND** las recurrencias de ingreso de esa cuenta en la divisa del grupo aparecen como filas con casilla, concepto e importe mensual
- **AND** marcar o desmarcar una casilla actualiza esta persona y su ingreso resultante
- **AND** si la cuenta no tiene recurrencias de ingreso se indica que no hay ingresos recurrentes

#### Scenario: Solo se editan los ingresos propios

- **WHEN** el paso muestra a otro miembro del grupo
- **THEN** su ingreso se muestra en solo lectura, sin casillas ni campo editable
- **AND** al guardar solo se actualiza el ingreso de la persona del perfil

#### Scenario: Selección inicial

- **WHEN** la persona del perfil está vinculada a una cuenta y no tiene una selección de recurrencias guardada
- **THEN** se marca la recurrencia de ingreso de mayor importe de esa cuenta en la divisa del grupo
- **AND** el ingreso resultante coincide con el cálculo anterior

#### Scenario: Sin recurrencias marcadas

- **WHEN** se desmarcan todas las recurrencias de ingreso de la persona del perfil
- **THEN** su ingreso mensual resultante es cero y el reparto según ingresos lo trata como no declarado

#### Scenario: Miembro sin cuenta

- **WHEN** un miembro no tiene cuenta de Akari vinculada
- **THEN** su bloque no muestra casillas
- **AND** si es la persona del perfil ofrece el campo «Valor manual»; en otro caso se muestra en solo lectura

#### Scenario: Alta y miembros sin casillas

- **WHEN** se crea un grupo o se abre «Miembros y roles»
- **THEN** no aparecen casillas ni selector de ingresos
- **AND** el alta mantiene el ingreso automático de solo lectura para cuentas vinculadas y el campo manual para miembros externos
