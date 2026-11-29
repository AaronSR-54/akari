# Tasks

## 1. Navegación compartida

- [x] 1.1 Añadir el destino «Cuentas» a `navItems` con `section: '/cuentas'` e icono `wallet`, y exponer los ayudantes puros `resolveNavHref(item, accountsHref)` e `isNavItemActive(pathname, item)` en `apps/web/src/components/nav.ts`; verificar con una nueva prueba unitaria en `apps/web/src/components/nav.test.ts` que el enlace se sustituye solo en la sección de cuentas y que el destino está activo en `/cuentas/{id}` y `/cuentas/{id}/editar`.
- [x] 1.2 Resolver en `AppShellInner` (`apps/web/src/components/shell/app-shell.tsx`) el enlace único a partir de `useAccounts()`, tomando la primera cuenta no archivada por `createdAt` y cayendo a `/` cuando no hay ninguna, y pasarlo como prop a las cuatro variantes; verificar con `npm run typecheck` que las props encajan y con la prueba de `AppShell`/`sidebar` que el enlace llega a cada variante.

## 2. Variantes del shell

- [x] 2.1 Adaptar `Sidebar`, `HeaderNav` y `TabletHeader` en `apps/web/src/components/shell/sidebar.tsx` para construir sus destinos con `resolveNavHref` y marcar el activo con `isNavItemActive`; actualizar `apps/web/src/components/shell/sidebar.test.tsx` para esperar cuatro destinos, el enlace `/cuentas/{id}` con cuenta y `/` sin cuentas, y el `aria-current` en `/cuentas/{id}`.
- [x] 2.2 Adaptar `MobileNav` a cuatro destinos con el mismo enlace resuelto y comprobar que el indicador y el agrupado `slice(0, 2)` / `slice(2)` siguen colocando el botón central; cubrirlo en `sidebar.test.tsx` con el href `/cuentas/{id}`, el índice activo 3 y el fallback sin cuentas.
- [x] 2.3 Documentar en `docs/desarrollo/arquitectura.md` el destino «Cuentas» de la navegación principal (enlace a la primera cuenta activa, fallback al resumen y ausencia de ruta de listado); verificar que la sección de rutas y shell del documento describe el comportamiento implementado.

## 3. Integración y verificación

- [x] 3.1 Ampliar `e2e/shell.spec.ts` para comprobar con datos de ejemplo que «Cuentas» abre el detalle de la cuenta activa más antigua, que el destino queda activo en `/cuentas/{id}` y `/cuentas/{id}/editar`, y que sin cuentas lleva al resumen; verificar con `npm run e2e -- shell.spec.ts`.
- [x] 3.2 Verificar la barra móvil con cuatro destinos a 320 px en `e2e/shell.spec.ts`: sin desplazamiento horizontal, botón central visible y etiqueta solo del activo; verificar con `npm run e2e -- shell.spec.ts`.
- [x] 3.3 Ejecutar la verificación completa del repositorio (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`) y corregir cualquier regresión antes de archivar.

## Workflow follow-up

- Archivar el change y abrir la PR contra `main`.
- Mover la tarjeta `yoaby8k2o46p` a `DONE` con la URL de la PR.
