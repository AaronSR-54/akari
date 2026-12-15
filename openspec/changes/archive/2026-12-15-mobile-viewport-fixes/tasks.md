# Tasks

## 1. Pantalla de carga sin scroll en móvil

- [x] 1.1 Convertir la variante `fullscreen` de `LoadingScreen` en una capa fijada al viewport (`fixed inset-0`, `overflow: hidden`, `overscroll-behavior: none`) y envolver la marca para que su animación no genere desbordamiento horizontal.
- [x] 1.2 Bloquear el scroll del documento mientras la pantalla de carga a pantalla completa está visible (reutilizar `data-scroll-locked` o equivalente) y aplicarlo también al gate del espacio local.
- [x] 1.3 Verificar con pruebas unitarias que la variante `fullscreen` bloquea el scroll y no desborda, y actualizar `test/apps/web/src/components/loading-screen.test.tsx`.

## 2. Sin zoom automático al enfocar campos

- [x] 2.1 Añadir un token semántico en `packages/tokens` para el tamaño mínimo de control en táctil (16 px) con su utilidad generada.
- [x] 2.2 Aplicar en `globals.css` el tamaño mínimo de 16 px a `input`, `textarea` y `select` bajo `@media (pointer: coarse)`, sin tocar `maximum-scale` ni `user-scalable`.
- [x] 2.3 Verificar con una prueba E2E móvil que un campo enfocado mantiene `font-size` efectivo >= 16 px y que el viewport conserva la escala configurada.

## 3. Adaptación al teclado virtual

- [x] 3.1 Añadir `interactiveWidget: 'resizes-content'` al `viewport` de `apps/web/app/layout.tsx`.
- [x] 3.2 Crear `apps/web/src/components/viewport-sync.tsx` que escuche `visualViewport` (`resize`/`scroll`) y exporte `--akari-viewport-height`, `--akari-viewport-offset-top` y `--akari-keyboard-inset` en el documento, limpiándolas al cerrar el teclado; montarlo en `layout.tsx`.
- [x] 3.3 Adaptar `[data-shell-scroll]` y el `main` del shell con las variables del viewport visual y `scroll-padding-block` para que el campo enfocado no quede bajo la cabecera ni la barra inferior.
- [x] 3.4 Adaptar `Modal`/`BottomSheet` en `packages/ui/src/feedback.tsx` para limitar su alto al viewport visual y desplazar el campo enfocado a la zona visible cuando el teclado cambia el viewport; usar `dvh` como fallback.
- [x] 3.5 Añadir pruebas unitarias de `ViewportSync` (cambio, apertura y cierre del teclado) y de la adaptación de `Modal`.

## 4. Documentación y verificación

- [x] 4.1 Documentar la decisión en `docs/desarrollo/ui-design-system.md` (pantalla de carga fija, controles táctiles sin zoom, viewport visual/teclado) y actualizar el catálogo de `LoadingScreen` si aplica.
- [x] 4.2 Añadir/actualizar E2E en `e2e/loading.spec.ts` y una prueba móvil de teclado/foco.
- [x] 4.3 Ejecutar `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e:worktree`.
