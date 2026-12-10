# Design

## Context

Ver `proposal.md` para la motivación. Hoy `Calendar` pinta una rejilla de 7 columnas con celdas de altura fija (`h-10`, 40 px) y anchura fluida (`w-full`): la rejilla ocupa el 100 % del contenedor pero se aplana. `DetailColumns` da a la columna lateral el 35 % del ancho (`7fr`), de modo que en escritorio la rejilla puede superar los 450 px y las celdas quedan de unos 65 × 40 px. En pantallas grandes el efecto crece con la ventana.

La rejilla se usa en Pagos, planner, Movimientos (rango), detalle de movimiento, recurrencia y plan de cuotas; el planeador móvil usa la tira semanal, no la rejilla. El requisito vigente en `openspec/specs/producto/componentes/spec.md` («Tamaño único del calendario») fija 40 px de celda y prohíbe estirar en alto; este change lo sustituye por una regla de proporción.

## Goals / Non-Goals

**Goals:**

- Que la rejilla ocupe siempre el ancho de su panel, sin topes ni márgenes artificiales.
- Que cada celda de día sea cuadrada, de modo que la rejilla mantenga la proporción 7 × 6.
- Que en pantallas grandes el calendario crezca con la columna en lugar de quedarse flotando.
- Dejar una sola regla implementada en `Calendar`, compartida por todas las páginas.

**Non-Goals:**

- Rediseñar el contenido de la celda (número, badge, tooltip) o los marcadores de pago.
- Cambiar la tira semanal del planner en móvil ni la disposición de las columnas (`DetailColumns`).
- Añadir zoom, selector de densidad o preferencia de tamaño por usuario.
- Tocar la navegación de meses, el rango de fechas o la accesibilidad del calendario.

## Decisions

### Celdas cuadradas con rejilla a ancho completo

La celda de día pasa de `h-10` fijo a `aspect-square w-full`; la rejilla no lleva ancho máximo ni centrado artificial. Al ser cuadrada, la altura de cada fila la deriva el ancho de la columna, la proporción 7 × 6 se mantiene y el calendario llena su panel sea cual sea el tamaño.

Alternativas descartadas:

- **Tope de ancho y rejilla centrada** (320/384 px): a 1080p la tarjeta mide ~563 px y el calendario quedaba pequeño y flotando con ~73 px de aire a cada lado. La regla pedida es que la rejilla mande.
- **Fijar la altura de la rejilla con `aspect-ratio` en el contenedor**: exige filas `1fr` y rompe la celda como objetivo táctil en móviles estrechos.
- **Escalar con `vw`**: desacopla el tamaño del espacio real disponible dentro de la tarjeta.

### El ancho lo decide el contenedor, no la página

El cambio vive dentro de `Calendar` para que cualquier uso (Pagos, planner, Movimientos, detalles y selectores de fecha en modales) respete la misma regla sin repetir clases en cada página. `CalendarPanel` mantiene el fondo hundido y el padding; no cambia de tamaño.

En los selectores de fecha el contenedor ya mide ~320 px, así que el resultado sigue siendo compacto; en las columnas de escritorio la rejilla crece hasta el ancho de la tarjeta.

### Ajuste de pruebas existentes

- `test/packages/ui/src/calendar.test.tsx` deja de comprobar el ancho máximo y comprueba la celda cuadrada y la cabecera de 24 px.
- `e2e/payments.spec.ts` comprueba que la rejilla ocupa el ancho interior del panel y que la celda es cuadrada, tanto a 900 como a 1920 px.

## Risks / Trade-offs

- [Celdas grandes en escritorios muy anchos] → Es el comportamiento pedido: la rejilla se adapta a su panel. El ancho lo acota la columna de `DetailColumns` (35 %), no la ventana completa.
- [Calendario más alto al crecer] → Con celdas cuadradas la rejilla crece en alto con el ancho. Mitigación: el ancho del panel es acotado en todas las páginas y las tarjetas tienen scroll si el contenido no cabe.
- [Objetivo táctil en móviles muy estrechos] → En 320 px la celda baja de 40 px. Se mantiene el comportamiento anterior y se revisa en la prueba visual de Pagos y Movimientos.
- [Efecto en selectores de fecha] → El calendario de los popovers y hojas ya vive en contenedores de ~320 px; el cambio no lo reduce. Se comprueba en `date-picker.spec.ts`.

## Migration Plan

Cambio solo visual y de pruebas: no hay datos, esquema ni migraciones. Se despliega con el resto del change; la reversión es volver a la altura fija anterior.

## Open Questions

Ninguna bloqueante. La densidad final de la celda la decide el ancho real de cada panel; si alguna pantalla necesita un contenedor más estrecho, se ajusta la columna, no el componente.
