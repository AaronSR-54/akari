# Design

## Context

- La suite E2E ya usa Playwright, un servidor de producción (`npm run build && npm run start`) y datos de ejemplo mediante `seedDemo` (`/onboarding` → «Ver con datos de ejemplo»).
- El reloj de la app se fija con `NEXT_PUBLIC_AKARI_NOW`; el E2E usa `2026-11-29T12:00:00`.
- No hay analizador de bundle, ni Lighthouse, ni ninguna medición de rendimiento en el repositorio.
- El `next dev` del checkout principal escribe en `.next`; un `next build` simultáneo compite por el mismo directorio. El change anterior ya comprobó que compilar en un `distDir` aislado funciona.
- La app es local-first: IndexedDB es la fuente de verdad y las pantallas se refrescan con `useLiveQuery`. El coste de las consultas importa tanto como el bundle.

## Goals / Non-Goals

**Goals:**

- Una línea base repetible con el mismo comando, en producción y con datos realistas.
- Números por ruta que permitan ordenar `refactor-web-screens` por impacto.
- Detectar si un cambio posterior empeora carga, trabajo en el hilo principal o consultas.
- Cero dependencias nuevas y cero cambios de comportamiento.

**Non-Goals:**

- Optimizar nada en este change.
- Convertir la medición en un gate de CI (ruido y tiempo; se decide después).
- Automatizar React Profiler o el conteo de re-renders en esta primera versión.
- Medir cold start de una instalación nueva, red móvil real o dispositivos de gama baja.

## Decisions

### D1. Medir producción, no desarrollo

El script compila con `next build` y sirve con `next start`. Medir `next dev` daría números irrelevantes (sin minificar, con HMR y comprobaciones extra).

Para no chocar con un `next dev` abierto, el build y el server usan `NEXT_DIST_DIR=.next-perf`. `apps/web/next.config.mjs` pasa a leer esa variable con `.next` por defecto, así que el comportamiento normal no cambia. `.next-perf/` se ignora en Git.

### D2. Métricas y qué significa cada una

| Métrica | Fuente | Por qué importa |
| --- | --- | --- |
| TTFB | `PerformanceNavigationTiming.responseStart` | Coste del servidor y del primer byte. |
| DOMContentLoaded / load | `PerformanceNavigationTiming` | Estructura y recursos iniciales. |
| LCP | `PerformanceObserver('largest-contentful-paint')` | Cuándo aparece el contenido principal. |
| CLS | `PerformanceObserver('layout-shift')` sin `hadRecentInput` | Saltos de layout al cargar. |
| Tareas largas | `PerformanceObserver('longtask')` | Trabajo que bloquea el hilo principal. |
| JS / CSS / total | `PerformanceResourceTiming.transferSize` | Peso real descargado por ruta. |
| IndexedDB | Envoltorio de `IDBFactory.open` y `IDBDatabase.transaction` | Volumen de acceso a datos por pantalla. |

Las tareas largas se reportan como número y duración total; no se intenta atribuir cada una a un componente. La atribución llega con React Profiler en la lectura manual (D7).

### D3. Playwright + Chrome DevTools Protocol, sin dependencias nuevas

`@playwright/test` ya está instalado y expone Chromium con CDP. Se usa `chromium.launch()` desde el script, no el runner de pruebas, para controlar el ciclo de vida del servidor, la siembra y las repeticiones sin el overhead de un spec.

- `page.addInitScript` instala los observadores de LCP, CLS, tareas largas y los contadores de IndexedDB antes de que arranque la app.
- `Emulation.setCPUThrottlingRate({ rate: 4 })` fija una CPU más lenta y comparable. Se puede desactivar con `--no-throttle`.
- Viewport fijo `1440×900` por defecto; `--mobile` usa `390×844`.

Alternativas descartadas: Lighthouse (dependencia pesada y otro Chrome), `@next/bundle-analyzer` (dependencia y analiza el bundle, no la experiencia), React Profiler automático (requiere instrumentar producción).

### D4. Condiciones fijas y mediana de tres pasadas

- Datos de ejemplo (`seedDemo`) y reloj fijo `2026-11-29T12:00:00` para que las fechas y los totales no cambien.
- Una sola sesión de navegador, `networkidle` con timeout y una espera corta de asentamiento.
- Tres pasadas por ruta; se descarta la primera como calentamiento y se reporta la mediana de las dos restantes. Si solo hay una pasada válida, se reporta esa y se marca `runs < 3`.
- Caché caliente: se mide la visita repetida, que es el caso mayoritario de una app local-first. El cold start se deja como línea futura.

Los números solo se comparan entre ejecuciones de la misma máquina y condiciones; la documentación lo deja explícito.

### D5. Contrato de salida

- `perf/baseline.json`: datos crudos, versionados, con commit, fecha, viewport, throttling, rutas y pasadas.
- `perf/baseline.md`: tabla legible generada desde el JSON.
- `docs/desarrollo/rendimiento-base.md`: metodología, cómo repetir, lectura de los resultados y puntos calientes priorizados. Esta parte es manual y se actualiza cuando cambian las conclusiones.

El script genera JSON y Markdown; el documento de análisis se escribe a mano para que no se confunda la salida automática con una conclusión.

### D6. No es un gate de CI en la primera versión

La medición tarda minutos y depende de la máquina. Se ejecuta a mano con `npm run perf:baseline`. Si con el tiempo se estabiliza, se puede añadir una comparación contra una base versionada en un change posterior.

### D7. React Profiler como complemento manual

La primera versión no instrumenta React. `docs/desarrollo/rendimiento-base.md` incluye una guía breve para grabar con React DevTools las tres pantallas más pesadas (resumen, pagos y detalle de cuenta) y anotar qué componentes se re-renderizan y por qué. Esas observaciones se cruzan con los números automáticos antes de decidir qué extraer primero.

### D8. Los contadores de IndexedDB son aproximados

Envolver `IDBFactory.open` y `IDBDatabase.transaction` cuenta aperturas y transacciones, no consultas individuales ni índices. Sirve para detectar pantallas que abren decenas de transacciones donde deberían abrir una; no sustituye a revisar el código de los repositorios.

## Risks / Trade-offs

- **Ruido entre ejecuciones** → mediana, condiciones fijas, calentamiento descartado y documentación de la varianza. No se comparan máquinas distintas.
- **El build tarda** → `--no-build` reutiliza `.next-perf` para repetir la medición sin recompilar.
- **`networkidle` puede colgarse** si queda una petición abierta (por ejemplo, la nube) → el modo demo desactiva la nube; además se usa timeout y se cae a `load`.
- **Los contadores de IndexedDB no ven consultas internas de Dexie** → se documenta como aproximación y se complementa con la revisión de repositorios.
- **Confusión entre métricas de laboratorio y experiencia real** → el documento separa «lo medido» de «lo interpretado» y no promete mejoras.
- **Competir con el servidor de desarrollo** → `NEXT_DIST_DIR` aislado y puerto propio (`PERF_PORT`, por defecto 3300).
- **Convertir la base en una excusa para optimizar sin criterio** → el change no toca producto; las correcciones se priorizan después con los números delante.

## Migration Plan

1. Añadir `distDir` por entorno, `.next-perf/` al `.gitignore` y el script `perf:baseline` a `package.json`.
2. Implementar el script: build y servidor, siembra, rutas, métricas, JSON y Markdown.
3. Ejecutar la línea base y escribir `docs/desarrollo/rendimiento-base.md` con la lectura y los puntos calientes.
4. Verificar typecheck, lint, test y build; el build normal sigue usando `.next`.
5. Usar la tabla para ordenar las olas de `refactor-web-screens`.

Rollback: revertir el commit. No hay migración de datos ni cambio de comportamiento.

## Open Questions

- ¿La línea base debe incluir una pasada móvil (`--mobile`) en la primera ejecución o se añade cuando el refactor toque el shell? Se implementa el flag y se decide al ejecutar.
- ¿Merece la pena medir cold start con un contexto nuevo y siembra por ruta? Se aplaza: duplica el tiempo y la primera versión prioriza la visita repetida.
