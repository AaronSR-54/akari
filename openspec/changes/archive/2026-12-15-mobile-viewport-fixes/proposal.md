# Proposal

## Why

En móvil (PWA instalada o navegador) el comportamiento del viewport se rompe en tres puntos concretos:

- La pantalla de carga a pantalla completa puede desplazarse vertical y horizontalmente: la capa no queda bloqueada al viewport, el `min-height: 100vh` del cuerpo suma altura y la marca animada puede desbordar el ancho.
- Al enfocar campos de texto, iOS hace zoom automático porque los controles usan tamaños de fuente inferiores a 16 px (`text-ui-14`, `text-ui-11`, etc.), y el zoom deja la interfaz descuadrada.
- Al abrir el teclado virtual, ni el área de contenido ni las hojas inferiores se adaptan al viewport visual: el campo enfocado puede quedar tapado por el teclado o fuera de la zona visible.

## What Changes

- La pantalla de carga a pantalla completa queda fijada al viewport (`fixed`, `inset: 0`), con `overflow: hidden` y sin rebote, tanto en el arranque del shell como en el gate del espacio local. Mientras está visible se bloquea el scroll del cuerpo y se evita el desbordamiento horizontal de la marca animada.
- En dispositivos táctiles los controles de formulario (`input`, `textarea`, `select`) se pintan con al menos 16 px de tamaño efectivo para que el navegador no aplique zoom al enfocar, sin usar `maximum-scale=1` ni deshabilitar el zoom del usuario.
- El layout escucha el viewport visual (`visualViewport`): cuando aparece el teclado, el área de contenido y las hojas/diálogos fijos se redimensionan o desplazan para mantener visible el campo enfocado; el `viewport` declara `interactive-widget=resizes-content` donde se soporta y se aplica un fallback para iOS. Al cerrarse el teclado se restaura la disposición.
- Los contenedores con scroll reservan `scroll-padding-block` para que el foco no quede bajo las barras fijas (cabecera y barra inferior) al desplazarse.
- No cambia la API pública de los componentes ni los datos, dominio o sincronización.

## Capabilities

### Modified Capabilities

- `producto/shell-web`: la pantalla de carga a pantalla completa no permite scroll ni desbordamiento en móvil, y el shell adapta el contenido y las capas fijas al viewport visual cuando aparece el teclado o se enfoca un campo.
- `producto/componentes`: los campos de formulario no provocan zoom automático en móvil y los overlays modales se mantienen utilizables con el teclado virtual abierto.

## Impact

- `apps/web/app/globals.css`: bloqueo de la pantalla de carga, tipografía mínima de controles en táctil, `scroll-padding`, variables del viewport visual y ajustes de overlays.
- `apps/web/app/layout.tsx`: `interactive-widget=resizes-content` en el viewport.
- `apps/web/src/components/loading-screen.tsx`, `apps/web/src/components/shell/app-shell.tsx`, `apps/web/src/components/vault-gate.tsx`: capa de carga fijada al viewport y bloqueo de scroll.
- `apps/web/src/components/viewport-sync.tsx` (nuevo): sincroniza el viewport visual con variables CSS.
- `packages/ui/src/fields.tsx`, `packages/ui/src/feedback.tsx`: controles sin zoom automático y `Modal`/`BottomSheet` adaptados al teclado.
- `test/` y `e2e/`: pruebas de la pantalla de carga sin scroll, del tamaño de fuente en táctil y de la adaptación al viewport visual.
- `docs/desarrollo/ui-design-system.md`: decisión y catálogo actualizados.
