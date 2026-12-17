# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
