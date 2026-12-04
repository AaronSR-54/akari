# Spec Delta

## ADDED Requirements

### Requirement: Niveles de componentes reutilizables

La librería SHALL organizar sus componentes en niveles (primitivos, compuestos, patrones y plantillas) y SHALL documentar el nivel de cada componente publicado.

#### Scenario: Clasificación al añadir un componente

- **WHEN** se añade un componente a la librería
- **THEN** se clasifica en un nivel y se declara qué consume de niveles inferiores

#### Scenario: Revisión de la librería

- **WHEN** se revisa el catálogo de componentes
- **THEN** no hay componente publicado sin nivel asignado

### Requirement: Composición por niveles

Las pantallas y los patrones SHALL componerse únicamente a partir de componentes de nivel igual o inferior, y MUST NOT reimplementar un componente existente de nivel inferior.

#### Scenario: Necesidad de un control básico

- **WHEN** una pantalla o patrón necesita un control básico
- **THEN** usa el componente publicado del nivel correspondiente

#### Scenario: Detección de duplicación funcional

- **WHEN** se detecta un componente que duplica funcionalidad existente
- **THEN** se consolida en el componente de nivel más bajo aplicable

### Requirement: Catálogo legible por agentes de IA

La librería SHALL mantener su catálogo (componente, nivel, props públicas, estados, cuándo usarlo y cuándo no) en la referencia legible por agentes de IA, y SHALL actualizarlo al añadir, cambiar o retirar un componente.

#### Scenario: Consulta de un componente por un agente

- **WHEN** un agente de IA necesita un componente
- **THEN** encuentra en la referencia su propósito, props y restricciones de uso

#### Scenario: Retiro o renombrado

- **WHEN** un componente se retira o renombra
- **THEN** la referencia se actualiza y señala la migración correspondiente

#### Scenario: Componente sin documentar

- **WHEN** se exporta un componente de `packages/ui` sin entrada en el catálogo
- **THEN** la suite de pruebas falla y el cambio no se puede dar por terminado
