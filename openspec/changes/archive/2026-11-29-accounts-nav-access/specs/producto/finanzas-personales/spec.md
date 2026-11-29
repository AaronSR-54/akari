# Spec Delta

## ADDED Requirements

### Requirement: Cabecera y movimientos del detalle de cuenta

La cabecera del detalle de cuenta SHALL mostrar el distintivo del banco de la cuenta a la izquierda de su nombre, tanto en escritorio como en móvil. El panel «Últimos movimientos» del detalle SHALL listar sus filas sin el distintivo del banco.

#### Scenario: Logo junto al nombre

- **WHEN** se abre el detalle de una cuenta con banco asignado
- **THEN** el nombre de la cuenta aparece precedido por el distintivo de su banco en la cabecera, en escritorio y en móvil

#### Scenario: Cuenta sin banco

- **WHEN** se abre el detalle de una cuenta sin banco asignado
- **THEN** la cabecera muestra el distintivo genérico junto al nombre

#### Scenario: Últimos movimientos sin distintivo

- **WHEN** se consulta el panel «Últimos movimientos» del detalle de cuenta
- **THEN** cada fila muestra concepto, categoría e importe sin el distintivo del banco
