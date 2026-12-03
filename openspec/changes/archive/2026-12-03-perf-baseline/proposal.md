# Proposal

## Why

El refactor estructural no mejora el rendimiento por sí solo y hoy no hay forma de demostrar si lo empeora. Akari no tiene una medición base: no se conoce el peso real del bundle por ruta, el tiempo de carga de las pantallas principales, la cantidad de trabajo largo en el hilo principal ni cuántas transacciones de IndexedDB dispara cada pantalla. Sin esos números, «esto mejora el rendimiento» es una opinión y no se puede priorizar el refactor por impacto.

Este change produce esa línea base antes de `refactor-web-screens`, para que las olas se ordenen por coste real medido.

## What Changes

- Nuevo script `scripts/perf-baseline.mjs` que compila la app en un `distDir` aislado, arranca el servidor de producción, siembra los datos de ejemplo y mide con Playwright (ya instalado) una lista fija de rutas.
- Nuevo comando `npm run perf:baseline`.
- Métricas por ruta: TTFB, DOMContentLoaded, load, LCP, CLS, tareas largas, bytes de JavaScript, CSS y total, y contadores de IndexedDB (aperturas y transacciones).
- Salida en `perf/baseline.json` (datos) y `perf/baseline.md` (tabla), más `docs/desarrollo/rendimiento-base.md` con metodología, lectura e identificación de puntos calientes.
- `apps/web/next.config.mjs` acepta `NEXT_DIST_DIR` con valor por defecto `.next`, para que la medición no compita con `next dev` por el mismo directorio.
- `.next-perf/` se añade a `.gitignore`.
- **Sin cambios de comportamiento**: no se toca producto, rutas, copy, estilos ni datos. Tampoco se optimiza nada todavía.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Es tooling de medición y documentación; `.openspec.yaml` declara `skip_specs: true`.

## Impact

- **Scripts**: `scripts/perf-baseline.mjs` (nuevo) y el script `perf:baseline` de `package.json`.
- **Configuración**: `apps/web/next.config.mjs` (solo `distDir` por entorno) y `.gitignore`.
- **Documentación**: `docs/desarrollo/rendimiento-base.md` (nuevo) y `perf/baseline.{json,md}`.
- **Dependencias**: ninguna; Playwright ya está en `devDependencies`.
- **Fuera de alcance**: corregir los puntos calientes, automatizar React Profiler y añadir un gate de rendimiento a CI. Eso se decide con los datos delante.
