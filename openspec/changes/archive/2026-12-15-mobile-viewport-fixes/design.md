# Design

## Contexto técnico

- Next.js App Router con `viewport` en `apps/web/app/layout.tsx` (`width=device-width`, `initialScale: 1`, `viewportFit: cover`).
- La pantalla de carga existe en dos sitios: el splash del shell (`fixed inset-0 z-[100]`) y `VaultGate` (en flujo, sin capa fija).
- `packages/ui` no puede importar `apps/web`; la adaptación del teclado en `Modal` vive dentro de `packages/ui` y lee `window.visualViewport` directamente.
- Tokens de tipografía en `packages/tokens/src/tokens.ts`; no se introducen valores literales en componentes.

## Decisiones

### Pantalla de carga fija al viewport

- `LoadingScreen` con `fullscreen` se renderiza como capa fija (`position: fixed; inset: 0`) con `overflow: hidden`, `overscroll-behavior: none` y `touch-action: none`, independientemente de si quien la monta ya la envuelve.
- La marca animada vive dentro de un contenedor con `overflow: hidden` y `max-width: 100%`, de modo que el `translateX` del escenario no genera scroll horizontal.
- Mientras la pantalla de carga a pantalla completa está visible se marca el documento con `data-scroll-locked` (mecanismo ya existente) y se fija `overflow: hidden` en `html`/`body` para evitar el scroll vertical.

### Sin zoom al enfocar

- La causa en iOS es un control con `font-size` menor de 16 px. Se fuerza un tamaño mínimo de 16 px para `input`, `textarea` y `select` solo en punteros gruesos (`@media (pointer: coarse)`), preservando el tamaño visual del diseño en escritorio.
- No se toca `maximum-scale` ni `user-scalable` para no romper la accesibilidad. Los campos mantienen su tamaño de fuente de escritorio.
- Se añade un token semántico (`text-control-touch` o equivalente) en `packages/tokens` para evitar el valor literal en CSS/componentes.

### Teclado virtual

- `viewport` añade `interactiveWidget: 'resizes-content'` (soportado en Chromium Android); en iOS el viewport de layout no cambia y se usa `window.visualViewport`.
- Un componente cliente `ViewportSync` (en `apps/web`) escucha `visualViewport` (`resize` y `scroll`) y escribe en el `<html>`:
  - `--akari-viewport-height`: altura visible real,
  - `--akari-viewport-offset-top`: desplazamiento del viewport visual,
  - `--akari-keyboard-inset`: alto ocupado por el teclado.
- El contenedor de scroll del shell (`[data-shell-scroll]`) y los overlays usan esas variables:
  - las hojas inferiores se anclan al borde inferior del viewport visual y limitan su alto a `--akari-viewport-height` (con `dvh` como fallback);
  - el `main` del shell reduce su altura visible cuando el teclado está abierto.
- Al enfocar un campo, el navegador hace scroll al foco; se añade `scroll-padding-block` en el contenedor con scroll para que el campo no quede bajo la cabecera fija ni la barra inferior. `Modal` además hace `scrollIntoView({ block: 'nearest' })` del campo enfocado cuando el teclado cambia el viewport.
- Al cerrarse el teclado (`visualViewport.height` vuelve al valor inicial) se limpian las variables y se restaura la disposición.

## Alternativas descartadas

- `maximum-scale=1` o `user-scalable=no`: rompe el zoom de accesibilidad; descartado.
- Escalar el layout con `transform`: introduce artefactos y no arregla el foco; descartado.
- Solo CSS `100dvh`: no cubre iOS, donde el teclado no reduce el layout viewport; se mantiene como fallback y se combina con `visualViewport`.

## Pruebas

- Unitarias: `ViewportSync` escribe las variables al cambiar `visualViewport`; `LoadingScreen` fullscreen bloquea el scroll; el hook de `Modal` ajusta su alto.
- E2E móvil: la pantalla de carga no genera scroll (`scrollHeight <= clientHeight`, `scrollWidth <= clientWidth`); un `input` enfocado en móvil tiene `font-size` efectivo >= 16 px; simular `visualViewport` reducido mantiene visible el campo enfocado dentro de la hoja.
