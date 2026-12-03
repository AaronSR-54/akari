# Design

Cada componente conserva su archivo:

- `NotificationsMenu` gestiona el botón de avisos y su contador.
- `HeaderBlur` y `NavLogo` se comparten desde `nav-visuals`.
- `Sidebar` mantiene su hover, foco y `pinned`.
- `DesktopHeader`, `HeaderNav` y `MobileTopBar` reciben los mismos props.
- `MobileNav` usa `mobileNavGeometry(activeIndex, addActive)` para la píldora.

La geometría pura devuelve las mismas cadenas CSS: columna, lado derecho,
izquierda, ancho, visibilidad e indicador. `mobileNavGeometry` no cambia la
posición del botón central ni de los destinos.

## Riesgos

El riesgo es que el foco del sidebar o el z-index de los paneles cambie al
mover los componentes. Se copian literales; las 18 pruebas existentes del shell
cubren cabecera, navegación, ajustes, tamaños y barra móvil.
