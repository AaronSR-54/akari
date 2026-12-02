# Spec Delta

## ADDED Requirements

### Requirement: Desenfoque de página completa en los avisos

El fondo difuminado del panel de avisos SHALL cubrir todo el viewport, incluida la cabecera. El contenido de la cabecera SHALL quedar desenfocado junto con el resto de la página, salvo el botón de avisos y el propio panel, que SHALL seguir nítidos y operables.

#### Scenario: Avisos con la variante sidebar

- **WHEN** se abre el panel de avisos con la cabecera superior difuminada
- **THEN** el desenfoque cubre toda la página, incluidos el título, el buscador y el resto de la cabecera
- **AND** el botón de avisos y el panel quedan nítidos y por encima del desenfoque

#### Scenario: Avisos en móvil tras hacer scroll

- **WHEN** se abre el panel de avisos en móvil con la barra superior ya difuminada
- **THEN** el panel se ancla al borde inferior del viewport y el desenfoque cubre toda la pantalla
- **AND** el logo, el buscador y el acceso a ajustes quedan desenfocados, mientras la campana y el panel siguen nítidos
