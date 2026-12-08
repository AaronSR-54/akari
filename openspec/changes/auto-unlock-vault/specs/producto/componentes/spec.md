# Spec Delta

## ADDED Requirements

### Requirement: Tamaño único del calendario

Todos los calendarios de la aplicación SHALL usar el mismo tamaño compacto en cualquier pantalla y vista, con celdas de día de 36 px de alto y cabecera de 24 px, tomando el calendario de Pagos como referencia. La rejilla MUST NOT estirarse para rellenar el alto disponible.

#### Scenario: Calendario en cualquier pantalla

- **WHEN** se compara el calendario de Pagos con el de Movimientos, el detalle de un movimiento, una recurrencia o un plan de cuotas
- **THEN** las celdas y la cabecera miden lo mismo y la rejilla conserva su altura compacta aunque el contenedor sea más alto
