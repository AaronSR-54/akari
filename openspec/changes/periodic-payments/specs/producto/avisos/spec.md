# Spec Delta

## ADDED Requirements

### Requirement: Recurrencias pausadas fuera de los avisos

El panel de avisos MUST NOT listar pagos de recurrencias pausadas ni contarlas en la campana, y SHALL volver a incluirlas cuando se reanuden.

#### Scenario: Pago pausado

- **WHEN** una recurrencia está pausada y su próxima fecha cae dentro del plazo de avisos
- **THEN** el panel de avisos no muestra ese pago
- **AND** la campana no cuenta esa recurrencia entre los avisos pendientes

#### Scenario: Reanudación

- **WHEN** la persona reanuda una recurrencia con una próxima fecha dentro del plazo de avisos
- **THEN** el pago vuelve a aparecer en el panel de avisos con su importe, cuenta y fecha
