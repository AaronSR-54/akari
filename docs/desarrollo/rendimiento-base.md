# Rendimiento base

Línea base de rendimiento de Akari, medida antes del refactor estructural con
`npm run perf:baseline`. Sirve para ordenar `refactor-web-screens` por impacto
real y para detectar regresiones después.

## Vigencia

La línea base se midió antes de que se mergearan `bank-csv-import`,
`dashboard-recompose`, `simplify-nav`, `payments-scroll-fix` y
`remove-tablet-mode`. Desde entonces el resumen incorpora el panel de
estadísticas y la ruta `/preguntas` ya no existe, así que la fila histórica de
esa ruta se conserva solo como referencia y el script ya no la visita. Para
comparar contra el estado actual hay que volver a ejecutar `npm run
perf:baseline` con la máquina quieta.

## Cómo repetir

```bash
npm run perf:baseline
npm run perf:baseline -- --keep
npm run perf:baseline -- --no-build --keep
npm run perf:baseline -- --mobile
```

| Flag | Efecto |
| --- | --- |
| `--no-build` | Reutiliza `.next-perf` sin recompilar. |
| `--keep` | Conserva `.next-perf` al terminar. |
| `--port <n>` | Puerto del servidor de medición (por defecto 3300). |
| `--mobile` | Viewport `390×844` en vez de `1440×900`. |
| `--no-throttle` | Desactiva la CPU 4× (no recomendado para comparar). |
| `--cloud` | Compila con la nube configurada. Por defecto se mide la instalación local con Supabase desactivado. |

El script compila en `.next-perf`, arranca `next start`, siembra los datos de
ejemplo (`/onboarding` → «Ver con datos de ejemplo») y mide con Playwright.

## Qué se mide

| Métrica | Fuente | Lectura |
| --- | --- | --- |
| TTFB | `PerformanceNavigationTiming.responseStart` | Primer byte del servidor. |
| DCL / Load | `PerformanceNavigationTiming` | Estructura y recursos iniciales. |
| LCP | `PerformanceObserver('largest-contentful-paint')` | Aparición del contenido principal. |
| CLS | `PerformanceObserver('layout-shift')` sin `hadRecentInput` | Saltos de layout. |
| Tareas largas | `PerformanceObserver('longtask')` | Conteo y duración total por encima de 50 ms. |
| JS / CSS / Total | `PerformanceResourceTiming.encodedBodySize` | Peso real, independiente de la caché. |
| IndexedDB | Envoltorio de `IDBFactory.open` y `IDBDatabase.transaction` | Aperturas y transacciones (aproximado). |

## Condiciones y límites

- Build de producción, datos de ejemplo y reloj fijo (`2026-11-29T12:00:00`).
- Una sesión de navegador, caché caliente y tres pasadas por ruta: la primera se
  descarta como calentamiento y se reporta la mediana de las dos restantes.
- Viewport `1440×900` y CPU limitada a 4×; `--mobile` mide `390×844`.
- Por defecto la build se hace con `NEXT_PUBLIC_SUPABASE_URL` y
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` vacíos para representar una instalación
  local-first. Usa `--cloud` si quieres medir el peso de una instalación con
  nube configurada.
- Es una medición de laboratorio. Solo se compara entre ejecuciones de la misma
  máquina, mismas flags y condiciones parecidas.
- Los contadores de IndexedDB son aproximados: no ven consultas individuales ni
  el detalle interno de Dexie.
- No sustituye a React Profiler ni a una prueba en un dispositivo real.

## Resultados

Los datos crudos están en [`perf/baseline-desktop.json`](../../perf/baseline-desktop.json)
y la tabla generada en [`perf/baseline-desktop.md`](../../perf/baseline-desktop.md).
La pasada móvil, si se ejecuta, escribe `perf/baseline-mobile.{json,md}`.

## Resultados

Ejecución del 2 de diciembre de 2026 sobre `darwin-arm64`, Node `v26.4.0`,
commit `4561514`, datos de ejemplo y CPU 4×.

### Resumen

| Ruta | LCP escritorio | LCP móvil | Tareas largas (esc. / móvil) | JS | Total | IndexedDB (open/tx) |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | 250 ms | 226 ms | 0 / 0 | 353.0 kB | 435.0 kB | 1/50 |
| `/cuentas/demo-acc-day` | 262 ms | 324 ms | 0,5 (26 ms) / 0 | 354.3 kB | 435.1 kB | 1/44 |
| `/movimientos` | 234 ms | 262 ms | 0 / 0 | 347.9 kB | 424.5 kB | 1/38 |
| `/movimientos/demo-mov-dinner` | 244 ms | 210 ms | 0 / 0 | 353.9 kB | 431.8 kB | 1/43 |
| `/pagos` | **456 ms** | **462 ms** | **1 (226 ms) / 2 (265 ms)** | 347.9 kB | 432.8 kB | 1/39 |
| `/cuotas/demo-plan-trip` | 238 ms | 236 ms | 0 / 0 | 351.5 kB | 430.1 kB | 1/36 |
| `/recurrentes/demo-rec-netflix` | 228 ms | 290 ms | 0 / 0 | 352.5 kB | 430.3 kB | 1/37 |
| `/grupos/demo-grp-flat` | 260 ms | 324 ms | 0 / 0 | 357.0 kB | 434.8 kB | 1/43 |
| `/preguntas` | 200 ms | 220 ms | 0 / 0 | 353.0 kB | 429.5 kB | 1/36 |
| `/ajustes` | 212 ms | 198 ms | 0 / 0 | 347.9 kB | 424.5 kB | 1/34 |

Datos completos: [escritorio](../../perf/baseline-desktop.md) y
[móvil](../../perf/baseline-mobile.md).

### Lectura

1. **`/pagos` es el punto caliente claro.** Duplica el LCP del resto
   (456–462 ms frente a 200–324 ms) y concentra la única tarea larga relevante
   (226–265 ms). La causa probable está en el cálculo síncrono que construye las
   entradas y los grupos de mes para 12 meses de recurrencias y planes (hasta
   400 ocurrencias) dentro del render. Es la primera candidata de
   `refactor-web-screens`: extraer el cálculo a una función pura y un hook,
   memoizarlo por cuentas y filtro, y medir de nuevo.
2. **El bundle compartido manda.** Todas las rutas pesan casi lo mismo:
   348–357 kB de JavaScript y 60 kB de CSS; la diferencia entre pantallas es de
   unos 9 kB. El refactor por pantalla no va a reducir el bundle: eso exige
   división de código (calendario, gráficas, formularios) y se mide aparte.
3. **IndexedDB abre muchas transacciones.** Entre 34 y 50 por carga, con una
   sola apertura: el resumen (50) y las pantallas de detalle de cuenta,
   movimiento y grupo (43–44) son las más cargadas. Es una señal para revisar si
   los repositorios agrupan lecturas o hacen una transacción por consulta. Es
   una optimización de la capa de datos, no del componente; se decide con el
   código delante y se mide como change aparte.
4. **El resto de pantallas está sano.** LCP de 200–260 ms en escritorio,
   CLS 0 y ninguna tarea larga. Esa es la línea que el refactor no debe
   empeorar. El TTFB (2–24 ms) es local y no representa el hosting real.
5. **Las diferencias entre escritorio y móvil son de layout y datos, no de
   bundle.** El detalle de cuenta y el de grupo suben a ~324 ms en móvil, pero
   siguen sin tareas largas.

### Prioridad propuesta

1. `payments.tsx`: extraer y memoizar la proyección; volver a medir con el mismo
   comando.
2. Capa de datos: confirmar y reducir el número de transacciones de IndexedDB
   (change aparte, no dentro del refactor de componentes).
3. Bundle: evaluar división de código de las piezas pesadas después de que
   entren las PRs pendientes (la importación CSV/Excel añadirá peso).
4. El resto de `refactor-web-screens` es mantenibilidad: no se justifica por
   rendimiento con estos números.

### Varianza

Una segunda ejecución con `--no-build` dio un LCP entre 20 y 50 ms menor en la
mayoría de rutas y 16 ms mayor en `/pagos`. Las transacciones de IndexedDB fueron
idénticas y la tarea larga de `/pagos` se mantuvo (226 ms frente a 221 ms). Por
eso las conclusiones se apoyan en la diferencia entre rutas y en la repetición,
no en un único número.

### Después de la ola de Pagos (2026-12-02)

En `refactor-web-screens` se extrajo la lógica de `payments.tsx` a funciones
puras y a `usePaymentsScreen`. La medición no muestra mejora de LCP: `/pagos`
pasó de 456 ms a 468 ms y la tarea larga de 226 ms a 235 ms, dentro de la
varianza observada. También se probó a diferir la lista de 12 meses con
`startTransition`: LCP de 476–534 ms y tarea larga de 205–252 ms, sin ganancia
consistente.

Conclusión: el coste está en construir y pintar la lista de 12 meses y el
calendario, no en el cálculo ni en las dependencias de los memos. La extracción
se mantiene por mantenibilidad; la mejora de rendimiento necesita un change
propio (virtualizar o paginar la lista, o perfilar el render con React Profiler)
y mediciones más estables.

### Después del refactor de pantallas (2026-12-02)

La repetición final no es concluyente. `/pagos` osciló entre 548 y 564 ms
(línea base: 456 ms) y su tarea larga entre 243 y 278 ms (base: 226 ms), mientras
el resto de rutas también varió hasta ±100 ms entre pasadas. La máquina tenía el
servidor de desarrollo y varias compilaciones en marcha, así que la varianza es
mayor que la diferencia que se quería medir.

Lo que sí se mantiene: `/pagos` sigue siendo el punto caliente y el coste está
en construir y pintar la lista de 12 meses y el calendario. El refactor de
pantallas no mejora el rendimiento por sí solo; para medirlo de verdad hace
falta una sesión con la máquina quieta y, probablemente, perfilar el render
antes de optimizar.

### Después de la poda lineal de pagos (2026-12-02)

`perf-payments-render` quita dos copias cuadráticas en la agrupación
(`groupPaymentsByMonth` y `paymentDayBadges`), resuelve una vez por recurrencia
y por plan las etiquetas de la proyección y memoriza las filas de la lista. La
medición sigue sin ser concluyente: `/pagos` dio 474 ms de LCP y 220 ms de tarea
larga en la primera pasada, y 566 ms y 240 ms en la segunda (base: 456/226). La
varianza entre pasadas (±90 ms) es mayor que el efecto que se quería medir y la
máquina seguía compartida con el servidor de desarrollo.

Lo que sí es determinista: la agrupación pasa de copiar el array en cada entrada
a hacer `push`, la proyección deja de recalcular etiquetas dentro del bucle y
abrir un diálogo ya no vuelve a renderizar todas las filas. Para demostrar una
mejora de LCP hace falta medir con la máquina quieta y perfilar antes de seguir
optimizando.

### Lecturas de datos (2026-12-02)

`perf-data-reads` no cambia el esquema: usa índices que ya existían.

- `/pagos` deja de leer la tabla completa de movimientos. `listRecurrenceLinked`
  consulta el índice `recurrenceId` y devuelve solo los movimientos con
  recurrencia; el hook los agrupa una vez y cada recurrencia recibe su lista, así
  que desaparece el producto `recurrencias × movimientos`.
- `movements.listByAccount` y `groupExpenses.listByGroup` usan los índices
  compuestos `[accountId+date]` y `[groupId+date]` con el mismo orden descendente
  que antes, sin cargar y ordenar en memoria.

Queda fuera de alcance unificar las seis suscripciones `useLiveQuery` de
`/pagos` en una sola consulta: eso cambia la arquitectura de datos y merece su
propio change con medición dedicada.

### Límites

Una sola máquina, caché caliente, CPU 4× y datos de ejemplo. Los números sirven
para comparar ejecuciones en las mismas condiciones, no como absolutos de
producción.

### SDK de nube diferido (2026-12-03)

`@supabase/supabase-js` se importaba de forma estática desde `lib/supabase`, así
que viajaba en el bundle inicial de todas las rutas aunque la nube estuviera
desactivada. Ahora `getSupabaseClient()` hace un `import()` dinámico y
`CloudProvider` espera a que el chunk esté listo antes de comprobar la sesión,
para no expulsar a una cuenta válida durante la carga.

Medición con Supabase desactivado, CPU 4×, tres pasadas y la misma máquina:

| Métrica | Antes | Después |
| --- | --- | --- |
| JavaScript inicial | 371,0 kB | 307,2 kB |
| Total inicial | 453,1 kB | 389,1 kB |

Son **63,8 kB menos de JavaScript (−17 %)** en todas las rutas. El LCP de
`/pagos` osciló entre 448 y 584 ms después del cambio (504 ms en la tanda
anterior), dentro del ruido de una máquina compartida; la prueba principal es el
peso y el trabajo de parseo que se evita en instalaciones locales.

También se probó `content-visibility: auto` en las secciones de pagos: empeoró
`/pagos` (552 ms de LCP y 415 ms de tareas largas), así que se descartó. La
lista de pagos sigue renderizando 226 filas y unos 4.450 nodos de golpe;
virtualizarla o paginarla es un change aparte, con decisión de producto.

### Montaje por secciones en Pagos (2026-12-03)

La lista proyecta 12 meses y montaba de golpe 226 filas y unos 4.450 nodos.
Ahora `useNearViewport` pinta siempre los dos primeros meses y monta el resto
cuando se acercan al viewport; una vez montados no se desmontan, para no perder
scroll ni estado. Las cabeceras y los totales de todos los meses siguen
visibles desde el primer render, y los grupos de pausadas, completados y
finalizados no se difieren.

| Métrica en la primera carga de `/pagos` | Antes | Después |
| --- | --- | --- |
| Filas montadas | 226 | 37 |
| Nodos del documento | 4.450 | 1.300 |

La tarea larga de `/pagos` bajó de 317–355 ms a 267 ms en la pasada posterior,
pero la máquina seguía compartida; el dato estable es el DOM inicial. Al hacer
scroll se montan las secciones que entran, así que el DOM puede volver a crecer
hasta el total solo cuando la persona recorre la lista. Sin
`IntersectionObserver` (tests o navegadores antiguos) se monta todo, de modo
que el comportamiento visible no cambia.

## React Profiler manual

Para cruzar los números con lo que ocurre dentro de React:

1. Abre la app en modo desarrollo y activa **React Developer Tools → Profiler**.
2. Graba una interacción representativa en resumen, pagos y detalle de cuenta
   (abrir la pantalla, cambiar de periodo, abrir y cerrar un modal).
3. Anota qué componentes se re-renderizan, cuántas veces y por qué (props,
   estado o contexto). Prioriza los que se re-renderizan sin cambiar sus props.
4. Contrástalo con las tareas largas y el LCP de `perf/baseline.md`: si una
   pantalla es lenta pero no tiene re-renders caros, el coste está en datos o
   bundle; si tiene muchos re-renders, el coste está en la composición.

Las conclusiones manuales se anotan aquí, no en la tabla generada.

## Cómo comparar después de un cambio

1. Ejecuta la base en la rama antes del cambio (`npm run perf:baseline -- --keep`).
2. Haz el cambio.
3. Ejecuta de nuevo con las mismas flags (`npm run perf:baseline -- --no-build`
   solo si el build es el mismo; si cambió el código, sin `--no-build`).
4. Compara medianas, no pasadas sueltas. Una diferencia pequeña y aislada puede
   ser ruido; preocúpate si se repite en varias ejecuciones o en varias rutas.
