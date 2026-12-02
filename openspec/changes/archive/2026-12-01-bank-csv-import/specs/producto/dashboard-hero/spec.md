# Spec Delta

## ADDED Requirements

### Requirement: Acceso a la importación desde el resumen

El resumen SHALL ofrecer una acción «Importar» cuando exista al menos una cuenta: en la cabecera en escritorio y tablet, y en los accesos rápidos en todos los anchos. SHALL abrir el mismo flujo de importación que el listado de movimientos. La acción MUST NOT alterar la composición ni las métricas del hero, y MUST ocultarse o deshabilitarse mientras no haya una cuenta destino.

#### Scenario: Importar desde el resumen

- **WHEN** hay cuentas y se elige «Importar» en las acciones del resumen de escritorio o tablet, o en los accesos rápidos en móvil
- **THEN** se abre el flujo de importación con la elección de cuenta y, al confirmar, el resumen refleja los movimientos y saldos actualizados

#### Scenario: Cabecera móvil sin importar

- **WHEN** se abre el resumen en móvil
- **THEN** la cabecera solo muestra el saludo del perfil, sin botón de importar
- **AND** «Importar» sigue disponible en los accesos rápidos

#### Scenario: Resumen sin cuentas

- **WHEN** no hay ninguna cuenta activa
- **THEN** el resumen no ofrece la acción de importar porque no existe una cuenta destino

#### Scenario: Composición intacta

- **WHEN** se añade la acción de importar
- **THEN** el saldo, la gráfica, el balance del mes, los últimos movimientos y los accesos rápidos conservan su posición y su tamaño

### Requirement: Ritmo del hero en escritorio

En escritorio, el hero SHALL usar el mismo hueco de 16 px que el resto de paneles del resumen: 16 px entre las dos columnas, 16 px entre el saldo y «Últimos movimientos» y 16 px antes de los accesos rápidos. SHALL mantener la gráfica y la tarjeta de balance unidas y las dos columnas terminando a la misma altura.

#### Scenario: Huecos alineados con los demás paneles

- **WHEN** se abre el resumen en desktop
- **THEN** el hueco entre las dos columnas del hero es de 16 px
- **AND** el hueco entre el saldo y «Últimos movimientos» y antes de los accesos rápidos es de 16 px
- **AND** la gráfica recalcula su altura con el nuevo hueco y ambas columnas siguen terminando a la misma altura

## REMOVED Requirements

### Requirement: Espaciado compacto del hero en escritorio

**Reason**: El hero deja de usar un ritmo compacto de 8 px y pasa a separar sus bloques con 16 px, el mismo hueco que el resto de paneles del resumen.

**Migration**: No hay datos que migrar. Cambian solo los huecos del hero en escritorio; la gráfica y la tarjeta de balance siguen unidas.
