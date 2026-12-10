# Spec Delta

## MODIFIED Requirements

### Requirement: Tamaño único del calendario

Los calendarios embebidos en páginas SHALL usar el panel hundido común y la misma densidad compacta, con celdas de día cuadradas y cabecera de 24 px, en Pagos, el planner, el detalle de un movimiento, una recurrencia, un plan de cuotas y el rango de Movimientos. La rejilla SHALL ocupar el ancho disponible de su panel y mantener la proporción de 7 columnas × 6 filas, con celdas cuadradas siempre que el alto disponible lo permita.

#### Scenario: Calendarios de panel

- **WHEN** se comparan el calendario de Pagos con el del planner, el de un movimiento, una recurrencia o un plan de cuotas, y con el rango de Movimientos
- **THEN** las celdas y la cabecera miden lo mismo, cada celda de día es cuadrada y la rejilla conserva la proporción de 7 columnas × 6 filas

#### Scenario: Calendarios de panel sobre fondo hundido

- **WHEN** se abre Pagos, el planner, el detalle de un movimiento, una recurrencia o un plan de cuotas
- **THEN** el calendario se dibuja sobre la superficie hundida común, sin borde ni cabecera propia

#### Scenario: Calendario en una columna ancha

- **WHEN** el calendario se muestra en una columna de escritorio más ancha que la rejilla de referencia
- **THEN** la rejilla ocupa todo el ancho disponible del panel y las celdas siguen siendo cuadradas, sin aplanarse ni dejar márgenes artificiales

#### Scenario: Calendario en pantallas grandes

- **WHEN** la pantalla es grande y el panel ofrece más ancho
- **THEN** el tamaño de celda crece con el panel, la rejilla mantiene la misma proporción y no aparece un tope que la deje flotando
