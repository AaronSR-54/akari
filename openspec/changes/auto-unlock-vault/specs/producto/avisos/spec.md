# Spec Delta

## MODIFIED Requirements

### Requirement: Acción directa sobre un aviso

Toda la fila de un aviso SHALL ser accionable, sin un botón «Pagar» separado. Un aviso de pago SHALL abrir el detalle de su cuota o recurrencia y MUST NOT registrar el pago al pulsarlo; un aviso de cuenta o liquidación SHALL abrir su destino. El panel MUST NOT ofrecer un enlace «Ver todos los pagos».

#### Scenario: Pago de una suscripción

- **WHEN** la persona pulsa un aviso de suscripción pendiente
- **THEN** el panel se cierra y se abre `/recurrentes/<id>` con el detalle de la recurrencia
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Pago de una cuota

- **WHEN** la persona pulsa un aviso de cuota de un plan de plazos
- **THEN** el panel se cierra y se abre `/cuotas/<id>` con el detalle del plan
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Salida a Pagos

- **WHEN** el panel de avisos está abierto con avisos o sin ellos
- **THEN** no muestra ningún enlace «Ver todos los pagos» ni otro acceso redundante a `/pagos`

#### Scenario: Apertura del destino

- **WHEN** la persona pulsa un aviso de actividad conjunta o de liquidación
- **THEN** se cierra el panel y se abre el detalle de la cuenta o el grupo correspondiente

## ADDED Requirements

### Requirement: Limpieza de la bandeja de avisos

La cabecera del panel SHALL mostrar un botón «Limpiar notificaciones» a la izquierda de la ✕, visible solo cuando hay avisos. Al pulsarlo, la bandeja SHALL vaciarse, el panel SHALL quedar en su estado vacío y la campana MUST dejar de contar esos avisos; la limpieza MUST persistir entre sesiones para no reaparecer al reabrir el panel.

#### Scenario: Botón disponible con avisos

- **WHEN** el panel se abre con uno o más avisos
- **THEN** la cabecera muestra el botón «Limpiar notificaciones» junto a la ✕, a su izquierda

#### Scenario: Botón oculto sin avisos

- **WHEN** el panel se abre sin avisos o tras limpiarlos
- **THEN** la cabecera no muestra el botón «Limpiar notificaciones»

#### Scenario: Limpieza de la bandeja

- **WHEN** la persona pulsa «Limpiar notificaciones»
- **THEN** los avisos desaparecen de la lista, el panel muestra el estado vacío y la campana deja de mostrar el indicador

#### Scenario: La limpieza persiste

- **WHEN** la persona cierra y vuelve a abrir el panel después de limpiarlo
- **THEN** los avisos limpiados siguen sin aparecer y la campana sigue sin contarlos

#### Scenario: Aviso nuevo tras limpiar

- **WHEN** aparece un aviso con un identificador distinto de los limpiados, por ejemplo una nueva fecha de pago o una liquidación con otro importe
- **THEN** el aviso se lista de nuevo y la campana vuelve a mostrar el indicador

#### Scenario: La limpieza no borra datos

- **WHEN** la persona limpia los avisos
- **THEN** los pagos, movimientos, grupos y liquidaciones siguen disponibles en sus pantallas y no se modifica ningún dato financiero
