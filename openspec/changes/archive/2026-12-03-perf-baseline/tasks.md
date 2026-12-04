# Tasks

> **Modo de trabajo:** tooling de medición; se puede avanzar sin confirmación por
> tarea. La revisión con OK se reserva para el refactor real.

## 1. Aislamiento y comando

- [x] 1.1 `apps/web/next.config.mjs`: añadir `distDir: process.env.NEXT_DIST_DIR || '.next'` para que la medición compile sin competir con `next dev`; el valor por defecto no cambia.
- [x] 1.2 `.gitignore`: añadir `.next-perf/`. `package.json`: añadir `"perf:baseline": "node scripts/perf-baseline.mjs"`.

## 2. Script de medición

- [x] 2.1 `scripts/perf-baseline.mjs`: ciclo de vida del build y del servidor.
  - Compilar con `NEXT_DIST_DIR=.next-perf` y `NEXT_PUBLIC_AKARI_NOW=2026-11-29T12:00:00`.
  - Arrancar `next start` en `PERF_PORT` (3300 por defecto), esperar a que responda y cerrarlo al terminar, también con `SIGINT`.
  - Flags `--no-build` (reutiliza `.next-perf`), `--keep` (no borra la salida), `--port`, `--mobile` y `--no-throttle`.
- [x] 2.2 Siembra y navegación.
  - Sembrar con el flujo de ejemplo (`/onboarding` → «Ver con datos de ejemplo»).
  - Lista fija de rutas: `/`, `/cuentas/demo-acc-day`, `/movimientos`, `/movimientos/demo-mov-dinner`, `/pagos`, `/cuotas/demo-plan-trip`, `/recurrentes/demo-rec-netflix`, `/grupos/demo-grp-flat`, `/preguntas`, `/ajustes`.
  - Viewport `1440×900` (o `390×844` con `--mobile`), CPU 4× con CDP salvo `--no-throttle`, `networkidle` con timeout y espera de asentamiento.
- [x] 2.3 Captura de métricas con `page.addInitScript` y CDP.
  - Observadores de LCP, CLS sin `hadRecentInput` y tareas largas (`duration` y total).
  - `PerformanceNavigationTiming` (TTFB, DOMContentLoaded, load) y suma de `transferSize` por tipo de recurso (JS, CSS, total).
  - Contadores de IndexedDB envolviendo `IDBFactory.open` y `IDBDatabase.transaction`, documentados como aproximados.
- [x] 2.4 Agregación y salida.
  - Tres pasadas por ruta, primera descartada como calentamiento, mediana de las restantes; marcar `runs` cuando haya menos de tres válidas.
  - Escribir `perf/baseline.json` con commit, fecha, viewport, throttling, rutas y pasadas, y `perf/baseline.md` con la tabla legible.

## 3. Línea base y lectura

- [x] 3.1 Ejecutar `npm run perf:baseline` en escritorio y guardar `perf/baseline.json` y `perf/baseline.md`.
- [x] 3.2 Escribir `docs/desarrollo/rendimiento-base.md`: metodología, cómo repetir, tabla resumen, varianza observada, puntos calientes priorizados y guía breve de React Profiler para resumen, pagos y detalle de cuenta.
- [x] 3.3 Decidir con los datos si la pasada móvil entra en la base inicial o se aplaza; si entra, ejecutar `npm run perf:baseline -- --mobile` y anexar la tabla.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y confirmar que el build normal sigue usando `.next`.
- [x] 4.2 Comprobar que `npm run perf:baseline` es repetible (dos ejecuciones seguidas sin `--no-build` y una con `--no-build`) y que no deja procesos ni puertos abiertos.
- [x] 4.3 Revisar que no se toca producto, rutas, copy, estilos ni datos; solo tooling y documentación.

## 5. Integración

- [x] 5.1 Enlazar `docs/desarrollo/rendimiento-base.md` desde `docs/desarrollo/arquitectura.md` y anotar en el resumen que `refactor-web-screens` se ordenará con esta base.
