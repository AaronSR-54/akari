# Spec Delta

## ADDED Requirements

### Requirement: Cabecera y movimientos del detalle de cuenta

La cabecera del detalle de cuenta SHALL mostrar el distintivo del banco a la izquierda del nombre, en escritorio y en móvil, y el logo y el nombre SHALL abrir el selector de cuentas al pulsarlos. El nombre SHALL mostrarse completo, sin truncar. El panel «Últimos movimientos» del detalle SHALL listar sus filas sin el distintivo del banco.

#### Scenario: Logo junto al nombre

- **WHEN** se abre el detalle de una cuenta con banco asignado
- **THEN** el nombre de la cuenta aparece precedido por el distintivo de su banco en la cabecera, en escritorio y en móvil

#### Scenario: Cuenta sin banco

- **WHEN** se abre el detalle de una cuenta sin banco asignado
- **THEN** la cabecera muestra el distintivo genérico junto al nombre

#### Scenario: Toda la cabecera abre el selector

- **WHEN** la persona pulsa el logo, el nombre o el chevron de la cuenta
- **THEN** se abre el selector de cuentas: desplegable en escritorio y hoja inferior en móvil

#### Scenario: Nombre completo

- **WHEN** el nombre de la cuenta es largo
- **THEN** la cabecera y las tarjetas del selector lo muestran completo, ocupando varias líneas si hace falta en lugar de recortarlo

#### Scenario: Hover sobre el nombre

- **WHEN** el puntero pasa sobre el logo o el nombre de la cuenta
- **THEN** la zona pulsable muestra un fondo de hover y el cursor de puntero

#### Scenario: Últimos movimientos sin distintivo

- **WHEN** se consulta el panel «Últimos movimientos» del detalle de cuenta
- **THEN** cada fila muestra concepto, categoría e importe sin el distintivo del banco
