# Spec Delta

## ADDED Requirements

### Requirement: Saldo del listado sin importes

La tarjeta de saldo del listado de movimientos SHALL mostrar `0,00 €` en la divisa principal del perfil, sin el guion largo, cuando ya se han cargado los datos y no hay cuentas incluidas en el total o la cuenta filtrada no existe.

#### Scenario: Listado sin cuentas incluidas

- **WHEN** se abre el listado de movimientos con los datos cargados y ninguna cuenta activa aporta al total
- **THEN** la tarjeta muestra `0,00 €` en la divisa principal en lugar de `—`

#### Scenario: Cuenta filtrada inexistente

- **WHEN** el filtro de cuenta apunta a una cuenta que ya no existe
- **THEN** la tarjeta muestra `0,00 €` en la divisa principal en lugar de quedar vacía

#### Scenario: Carga en curso

- **WHEN** las cuentas o los movimientos todavía no han llegado de IndexedDB
- **THEN** la tarjeta puede mostrar el guion mientras dura la carga, sin presentar un cero prematuro

### Requirement: Compromiso mensual sin pagos

La cabecera «Compromiso mensual» de Pagos SHALL mostrar `0,00 €` en la divisa principal del perfil cuando no haya pagos programados, en lugar del guion largo.

#### Scenario: Sin pagos programados

- **WHEN** se abre Pagos sin recurrencias ni planes de cuotas
- **THEN** el compromiso mensual muestra `0,00 €` en la divisa principal
- **AND** el estado vacío de la derecha sigue invitando a añadir un pago
