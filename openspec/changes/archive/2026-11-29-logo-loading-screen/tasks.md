# Tasks

## 1. Pantalla de carga y logo animado

- [x] 1.1 Crear `apps/web/src/components/loading-screen.tsx` con el escenario `akar` + `ı` + punto, `role="status"`, `aria-label="Cargando contenido"` y el escenario decorativo con `aria-hidden`; exponer las variantes `fullscreen`, `leaving` y `className`.
- [x] 1.2 Añadir en `apps/web/app/globals.css` la geometría de la marca, la coreografía de caída, impacto, rebote, crecimiento de la palabra, anillo de impacto, aterrizaje y el bote constante de la pelota, con unidades `em` y variables locales de tamaño.
- [x] 1.3 Añadir la variante `prefers-reduced-motion: reduce`: logo expandido estático, sin recorte, sin anillo y sin botes; conservar el anuncio de estado.
- [x] 1.4 Añadir `apps/web/src/components/loading-screen.test.tsx` y verificar con `npm test` que el nombre accesible, el texto `akarı`, el `aria-hidden` del escenario y las clases de variante son correctos.

## 2. Arranque a pantalla completa

- [x] 2.1 Integrar el splash en `app-shell.tsx`: capa `fixed` por encima del shell, shell `inert` y `aria-hidden` mientras está visible, y contenido montado debajo.
- [x] 2.2 Implementar la espera mínima de 810 ms, el fundido de salida de 160 ms y la cancelación de la salida si el arranque vuelve a quedar pendiente; verificar que un error de almacenamiento retira el splash y muestra el estado de error.
- [x] 2.3 Verificar en el frontal que el splash no enseña la barra lateral con el modo o el nombre por defecto y que, al desaparecer, el contenido ya está pintado.

## 3. Sustituir los esqueletos de página

- [x] 3.1 Crear `apps/web/src/components/page-loader.tsx` con la variante integrada y sustituir los diez usos de `PageSkeleton` en `app-shell`, `dashboard`, `questions`, `groups`, `group-detail`, `movements`, `account-detail`, `account-edit`, `installment-detail` y `settings`.
- [x] 3.2 Eliminar `page-skeleton.tsx`, confirmar que `Skeleton` de `@akari/ui` sigue disponible y que no quedan referencias al envoltorio retirado.
- [x] 3.3 Verificar en el frontal que una carga de contenido muestra el logo en el área de contenido sin tapar la navegación, que las cargas instantáneas no lo hacen parpadear y que las páginas de detalle no pierden su altura mínima.

## 4. Specs, documentación y verificación

- [x] 4.1 Actualizar `openspec/specs/producto/shell-web/spec.md` con la pantalla de carga de marca: secuencia, splash de arranque, carga de contenido, navegación cliente sin splash y movimiento reducido.
- [x] 4.2 Anotar en `docs/desarrollo/desviaciones.md` la sustitución de los esqueletos por la pantalla de carga, actualizar el mapa en `docs/desarrollo/mapa-diseno-codigo.md` y confirmar con `git status` que no se tocan `docs/diseno/`, `design/` ni `openspec/specs/diseno/`.
- [x] 4.3 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y verificar que todos pasan sin errores.
- [x] 4.4 Ejecutar la suite E2E completa y verificar que pasa; si alguna prueba dependía de la forma del esqueleto, actualizarla. Resultado: `E2E_PORT=3101 npx playwright test --workers=4` → 298 passed, 29 skipped. La espera del splash en `seedDemo` elimina el flanco de `hover` sobre la sidebar.

## Workflow follow-up

- Detener el frontal con `npm run preview:worktree:stop`, archivar el change en la rama `logo-loading-screen` y abrir la PR contra `main` siguiendo `AGENTS.md`.
- Mover la tarjeta `tiiqxq6abj1k` a `DONE` con `node scripts/kan-sync.mjs done logo-loading-screen --pr <url>`.
- No hacer merge ni limpiar el worktree hasta que una persona confirme el merge de la PR.
