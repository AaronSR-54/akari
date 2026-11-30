# Spec Delta

## ADDED Requirements

### Requirement: Desenfoque de página completa en los avisos

El fondo difuminado del panel de avisos SHALL cubrir todo el viewport, incluida la zona de la cabecera, y MUST NOT quedar recortado por el desenfoque propio de la cabecera o de la barra móvil.

#### Scenario: Avisos con la variante sidebar

- **WHEN** se abre el panel de avisos con la cabecera superior difuminada
- **THEN** el desenfoque cubre toda la página, no solo la franja de la cabecera

#### Scenario: Avisos en móvil tras hacer scroll

- **WHEN** se abre el panel de avisos en móvil con la barra superior ya difuminada
- **THEN** el panel se ancla al borde inferior del viewport y el desenfoque cubre toda la pantalla
