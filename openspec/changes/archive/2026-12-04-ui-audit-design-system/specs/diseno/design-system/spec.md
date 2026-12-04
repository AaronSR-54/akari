# Spec Delta

## ADDED Requirements

### Requirement: Jerarquía de componentes del design system

El design system SHALL definir niveles de componentes (primitivos, compuestos, patrones y plantillas) con reglas de composición, y SHALL prohibir que un nivel superior reimplemente piezas de un nivel inferior.

#### Scenario: Clasificación de un componente nuevo

- **WHEN** se añade un componente al design system
- **THEN** se asigna a uno de los niveles definidos y se documenta qué consume

#### Scenario: Reutilización de primitivos

- **WHEN** un componente compuesto necesita un control básico
- **THEN** reutiliza el primitivo publicado y no lo redibuja

### Requirement: Registro de decisiones de diseño y funcionalidad

El design system SHALL mantener un registro de las decisiones vigentes (temas, tipografía, espaciado, movimiento, iconografía, overlays, scroll, importes, estados y accesibilidad) con su justificación, y SHALL marcar como obsoletas las que se reemplacen sin borrar el historial.

#### Scenario: Actualización de una decisión

- **WHEN** se cambia una decisión vigente
- **THEN** el registro se actualiza con fecha y motivo, conservando la entrada anterior

#### Scenario: Consulta de una decisión

- **WHEN** una persona consulta una decisión
- **THEN** encuentra la justificación y la implementación que la sostiene

### Requirement: Referencia única legible por agentes de IA

El design system SHALL mantener un archivo consolidado legible por agentes de IA que reúna tokens, catálogo de componentes, jerarquía, decisiones y reglas de uso, y SHALL exigir que toda nueva UI se contraste con él antes de implementarse.

#### Scenario: Consulta previa a implementar UI

- **WHEN** un agente de IA va a implementar o modificar UI
- **THEN** puede leer el archivo y obtener los tokens, componentes y reglas aplicables

#### Scenario: Sincronización con cambios

- **WHEN** cambia un token, componente o decisión vigente
- **THEN** el archivo se actualiza en el mismo cambio que introduce el cambio
