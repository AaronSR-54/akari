# Spec Delta

## MODIFIED Requirements

### Requirement: Avisos de pagos con cobertura de saldo

El panel SHALL listar las cuotas de planes vencidas o que vencen en los 14 días siguientes y las suscripciones de gasto vencidas o con próximo cargo en ese plazo. Las cuotas y los pagos recurrentes vencidos SHALL mostrarse con el fondo rojo y un icono de aviso; los próximos pagos recurrentes, con el fondo azul y un icono de reloj. Ambos SHALL mostrar concepto, importe con divisa, cuenta, fecha, estado y saldo disponible de la cuenta.

#### Scenario: Cuota vencida

- **WHEN** un plan de plazos tiene una cuota pendiente con fecha anterior a hoy
- **THEN** su aviso lleva el fondo en rojo y el icono de aviso, se etiqueta como «Vencida» y muestra el importe, la cuenta, la fecha y el saldo disponible

#### Scenario: Pago recurrente vencido

- **WHEN** una suscripción de gasto tiene la próxima fecha anterior a hoy
- **THEN** su aviso lleva el fondo en rojo y el icono de aviso, se etiqueta como «Vencida» y se titula «Pago vencido»
- **AND** muestra el importe, la cuenta, la fecha y el saldo disponible

#### Scenario: Pago vencido fuera del plazo de aviso

- **WHEN** una recurrencia o cuota lleva vencida más de 14 días
- **THEN** sigue apareciendo como vencida hasta que se registre

#### Scenario: Pago próximo cubierto

- **WHEN** el saldo de la cuenta es igual o mayor que el importe del pago
- **THEN** el aviso muestra el saldo disponible sin añadir el texto «el saldo cubre el pago»

#### Scenario: Pago próximo sin saldo suficiente

- **WHEN** el saldo de la cuenta es menor que el importe del pago
- **THEN** el aviso, con el fondo en rojo, indica cuánto dinero falta para cubrirlo

#### Scenario: Pago fuera del plazo

- **WHEN** el próximo cargo de una suscripción o cuota queda a más de 14 días
- **THEN** no aparece en el panel

#### Scenario: Orden de los pagos

- **WHEN** el panel tiene varios pagos
- **THEN** las cuotas y los pagos recurrentes vencidos aparecen primero y el resto se ordena por fecha ascendente
