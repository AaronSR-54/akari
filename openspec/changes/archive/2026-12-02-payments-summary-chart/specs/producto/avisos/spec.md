# Spec Delta

## MODIFIED Requirements

### Requirement: Acción directa sobre un aviso

Toda la fila de un aviso SHALL ser accionable, sin un botón «Pagar» separado. Un aviso de pago SHALL abrir el detalle de su cuota o recurrencia y MUST NOT registrar el pago al pulsarlo; un aviso de cuenta o liquidación SHALL abrir su destino. El panel SHALL ofrecer además un enlace «Ver todos los pagos» que abra `/pagos`.

#### Scenario: Pago de una suscripción

- **WHEN** la persona pulsa un aviso de suscripción pendiente
- **THEN** el panel se cierra y se abre `/recurrentes/<id>` con el detalle de la recurrencia
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Pago de una cuota

- **WHEN** la persona pulsa un aviso de cuota de un plan de plazos
- **THEN** el panel se cierra y se abre `/cuotas/<id>` con el detalle del plan
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Salida a Pagos

- **WHEN** la persona pulsa «Ver todos los pagos» en el panel de avisos
- **THEN** el panel se cierra y se abre `/pagos`

#### Scenario: Apertura del destino

- **WHEN** la persona pulsa un aviso de actividad conjunta o de liquidación
- **THEN** se cierra el panel y se abre el detalle de la cuenta o el grupo correspondiente

### Requirement: Estado vacío y actualización del panel

Cuando no hay avisos, el panel SHALL mostrar un estado vacío comprensible; el listado y el indicador SHALL reflejar los cambios de los datos locales sin recargar la página.

#### Scenario: Bandeja sin avisos

- **WHEN** el panel se abre sin pagos, actividad conjunta ni liquidaciones
- **THEN** muestra un mensaje de que no hay avisos y explica qué actividad aparecerá

#### Scenario: Datos en carga

- **WHEN** el panel se abre antes de que los datos locales estén listos
- **THEN** muestra un mensaje de carga y no un estado vacío prematuro

#### Scenario: Pago registrado desde el panel

- **WHEN** se registra un pago y su próxima fecha queda fuera del plazo
- **THEN** el aviso desaparece del panel y el contador se actualiza sin recargar
