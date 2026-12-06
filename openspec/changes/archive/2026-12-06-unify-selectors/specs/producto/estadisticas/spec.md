# Spec Delta

## MODIFIED Requirements

### Requirement: Filtro de periodo del panel

El panel de estadísticas SHALL ofrecer un filtro segmentado con las opciones Semana, Mes y Año, arrancar en Mes y aplicar el periodo elegido a las tres vistas. El filtro SHALL usar el selector segmentado común de la aplicación, con el carril y la píldora activa visibles en tema claro y oscuro. El periodo SHALL ser natural y cerrado a hoy: la semana empieza el lunes, el mes el día 1 y el año el 1 de enero. Los movimientos con fecha futura MUST NOT entrar en ninguna vista.

#### Scenario: Periodo por defecto

- **WHEN** la persona abre el resumen con datos
- **THEN** el panel muestra «Mes» seleccionado
- **AND** las tres vistas calculan el mes natural en curso hasta hoy

#### Scenario: Cambio de periodo

- **WHEN** la persona elige «Semana»
- **THEN** las tres vistas pasan a calcular de lunes a hoy
- **AND** la selección se conserva al cambiar de vista mientras la pantalla siga abierta

#### Scenario: Año natural

- **WHEN** la persona elige «Año»
- **THEN** las tres vistas calculan del 1 de enero a hoy
- **AND** los movimientos futuros quedan fuera aunque pertenezcan al año

#### Scenario: Mismo selector que el resto de la app

- **WHEN** la persona compara el filtro de periodo con los demás selectores segmentados de la app
- **THEN** comparten el mismo aspecto, la misma píldora activa y el mismo comportamiento de teclado y foco
