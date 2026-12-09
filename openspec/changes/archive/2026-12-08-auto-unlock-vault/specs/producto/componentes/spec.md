# Spec Delta

## ADDED Requirements

### Requirement: Tamaño único del calendario

Los calendarios de la aplicación SHALL usar el tamaño compacto de Pagos, con celdas de día de 40 px de alto y cabecera de 24 px, en Pagos, el detalle de un movimiento, una recurrencia y un plan de cuotas. El calendario de rango de Movimientos SHALL usar una variante `comfortable` algo más alta, con celdas de 44 px y cabecera de 28 px. La rejilla MUST NOT estirarse para rellenar el alto disponible.

#### Scenario: Calendario de Pagos y de detalle

- **WHEN** se compara el calendario de Pagos con el del detalle de un movimiento, una recurrencia o un plan de cuotas
- **THEN** las celdas y la cabecera miden lo mismo y la rejilla conserva su altura compacta aunque el contenedor sea más alto

#### Scenario: Calendario de rango de Movimientos

- **WHEN** se abre el filtro de periodo en Movimientos
- **THEN** el calendario usa filas algo más altas que el compacto y mantiene el fondo hundido del panel de filtros

#### Scenario: Calendarios de panel sobre fondo hundido

- **WHEN** se abre Pagos, el detalle de un movimiento, una recurrencia o un plan de cuotas
- **THEN** el calendario se dibuja sobre una superficie hundida redondeada con padding interior, como el calendario de rango de Movimientos

### Requirement: Cambio de vista con altura animada

El panel de pagos SHALL animar el cambio entre las vistas de calendario y lista ajustando la altura del contenedor con una transición breve y MUST desactivarla cuando la persona prefiere movimiento reducido.

#### Scenario: Cambio entre calendario y lista

- **WHEN** la persona alterna entre «Calendario» y «Lista» en el detalle de una recurrencia o de un plan de cuotas
- **THEN** la altura del panel y de la columna de detalle cambia de forma continua en lugar de saltar
