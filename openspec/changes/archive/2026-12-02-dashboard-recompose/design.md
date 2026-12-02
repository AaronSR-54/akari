# Design

## Context

El resumen vive en `apps/web/src/components/pages/dashboard.tsx` y compone el hero con una rejilla de dos columnas: la derecha fija la altura con el widget de balance/movimientos, los accesos y la gráfica, y la izquierda (próximas cuotas) se superpone en absoluto para no estirarla. Las cuentas se renderizan en un carrusel que es panel con tarjeta desde escritorio y solo tarjetas a sangre en móvil. Debajo, el panel de estadísticas reúne las lecturas del gasto. El widget y el carrusel comparten un pequeño hook de índice (`useCarousel`) y el componente de puntos (`CarouselDots`).

En el dominio, `categoryTotals(movements, currency, today)` agrega siempre el mes en curso; `categoryBudgetStatus(budget, movements, today)` arranca el periodo según el periodo propio de cada límite; `buildQuickAnswers` calcula las cuatro respuestas de preguntas rápidas y solo lo consume `useQuickAnswers`, que únicamente usa la pantalla `/preguntas`.

El repo no tiene ninguna librería de carrusel ni patrones de scroll con snap: el único scroll horizontal es el `SegmentedControl` con `overflow-x-auto` y sin snap.

## Goals / Non-Goals

**Goals:**

- Un solo modelo de periodo para las tres vistas de estadísticas y para los límites.
- Reutilizar el desplazamiento nativo del navegador para los carruseles, sin dependencias nuevas.
- Que la altura del widget de balance no cambie entre vistas y que la columna derecha fije la altura del hero, no próximas cuotas.
- Retirar preguntas rápidas sin dejar rutas, hooks ni enlaces huérfanos.

**Non-Goals:**

- Corregir la actualización equitativa de la gráfica: va en `iq7uo43i67r0`.
- Rediseñar el gráfico, el selector de cuentas o la barra de navegación.
- Tocar `producto/shell-web` mientras la PR #49 esté abierta.
- Cambiar el esquema de datos o la sincronización.

## Decisions

### Un tipo de periodo y un rango únicos

Se introduce `StatsPeriod = 'week' | 'month' | 'year'` y una función pura `periodRange(period, today)` que devuelve las claves `yyyy-MM-dd` de inicio y fin (hoy) y la etiqueta visible. Semana empieza el lunes, mes el día 1 y año el 1 de enero, igual que `budgetPeriodStart`, que se reutiliza en lugar de duplicar la regla. La alternativa era pasar fechas sueltas a cada widget; tres widgets con tres convenciones distintas acaban divergiendo.

### `categoryTotals` y `categoryBudgetStatus` reciben el rango

`categoryTotals` pasa a aceptar un rango en lugar de `today`, y `categoryBudgetStatus` pasa a aceptar el periodo elegido además del límite. Sus únicos consumidores son los hooks del dashboard, así que el cambio no rompe otras pantallas. La alternativa era multiplicar funciones (`categoryTotalsForMonth`, `...ForWeek`), que repite la misma suma tres veces.

### El ranking de mayores gastos sale de un selector puro

`topExpenses(movements, currency, range)` devuelve todos los gastos del periodo ordenados por importe, con concepto, categoría, fecha, importe y peso sobre el total. La vista decide cuántas filas caben en el alto disponible, así que el dominio no fija un top arbitrario. Sustituye a la parte equivalente de `buildQuickAnswers`, que se elimina junto con `useQuickAnswers` y la pantalla. La alternativa era dejar el caso de uso de preguntas y consumirlo desde el panel; mantiene vivo un contrato que ya no tiene pantalla.

### Los límites se normalizan con aritmética entera

`normalizeLimitAmount(amountMinor, from, to)` convierte el importe del límite al periodo elegido con factores racionales (mensual ↔ anual ×12, mensual ↔ semanal ×52/12) y redondea al entero de la unidad menor. Se calcula con enteros y una sola división al final para no acumular error de coma flotante. El redondeo puede hacer que la suma de límites normalizados difiera unos céntimos del importe original; se acepta y se documenta, porque el margen que se muestra es el normalizado.

La alternativa era comparar el gasto semanal contra un límite mensual sin convertir; produce márgenes que no significan nada. La otra alternativa, ocultar los límites fuera del mes, deja la vista vacía para casi todo el mundo.

### Carruseles con scroll nativo y snap, no con una librería

Cuentas, próximas cuotas en móvil, balance/movimientos y estadísticas usan `overflow-x-auto` + `scroll-snap-type: x mandatory`, hijos `snap-start` y `scrollbar-width: none`. El contenedor es enfocable y lleva nombre accesible, así que las flechas del teclado y el lector de pantalla funcionan sin JS. La alternativa era Embla o Swiper: añaden dependencia, JS de arrastre y un modelo propio de foco para un comportamiento que la plataforma ya resuelve.

En escritorio, `useCarousel` añade una capa fina sobre ese scroll nativo: la rueda vertical pasa de página y se libera en los extremos, el ratón arrastra siguiendo el puntero y al soltar anima hasta la página más cercana, y las flechas avanzan con el carrusel enfocado. El snap nativo se apaga durante el arrastre y la animación y se restaura al llegar; reactivarlo antes provoca un segundo salto que se percibe como un tirón. Los saltos programados usan una animación rAF con curva suave, fijan el índice destino desde el primer frame y aplican como mucho un desplazamiento por frame, para que el contenido siga al puntero sin micro-saltos.

El widget de balance/movimientos también es un carrusel de dos vistas con puntos de paginación, no un selector segmentado: así comparte el mismo lenguaje que el resto de carruseles y no introduce un control extra en la superficie. Abre con «Últimos movimientos» y deja «Balance del mes» en la segunda vista. El panel de estadísticas usa el mismo patrón de puntos, sin flechas, para no añadir controles que compitan con el filtro de periodo. La fila superior del panel combina la cabecera de la vista activa («Gasto por categoría», «Límites de gasto» o «Mayores gastos») con el filtro Semana/Mes/Año: la cabecera rota con el índice del carrusel y el filtro permanece fijo. Las vistas ocultan su título duplicado. El carrusel deja 16 px bajo la fila del filtro en todos los anchos. «Configurar» abre la leyenda del desglose dentro del mismo bloque que el anillo, alineado a la derecha: el anillo y la acción empiezan arriba y la acción no añade una fila que alargue el panel; la vista de límites deja la franja de tramos iguales y la lista de filas: el resumen global se queda en una etiqueta con su acción, la cifra grande del margen o exceso y una línea con el límite sumado y el porcentaje en cursiva; el card de la categoría enfocada reúne su punto de color, su nombre, su acción de editar, la cifra grande de su margen o exceso y una línea con su límite y su porcentaje en cursiva, con su barra al pie y ocupando el alto restante de la vista; el resto se reparte en chips con el punto de color de cada categoría, el color de estado en el texto y el tinte reservado al chip activo; resumen, card y chips se apilan en una columna y los chips caben en una fila en escritorio; se ven cinco chips más el enfocado y el resto se consulta en una hoja, así que la vista no crece con el número de límites. La vista de mayores gastos es un ranking sin resumen ni separadores: cada fila lleva puesto, concepto y nombre de categoría, fecha, importe y porcentaje del total, y una barra medida contra el primer gasto; el concepto y el importe del primer puesto van en 20 px; el resto queda en 12 px de concepto y 13 px de importe. La vista pinta solo filas completas, tantas como quepan en el alto que le dejan las otras vistas y con un mínimo de tres; si hay menos filas que hueco, se reparten en el alto disponible sin cambiar su tamaño, y pulsar una fila abre el detalle del movimiento. La leyenda del anillo se queda con el nombre y, desde tablet, el porcentaje, en cuerpo algo mayor; en móvil solo muestra el nombre. El importe y el porcentaje de cada categoría pasan al detalle central al pasar el puntero o enfocar un segmento, junto a los movimientos y la media. En móvil el anillo y la leyenda comparten fila desde 360 px: el anillo mide 160 px entre 360 y 389 px y 192 px desde 390 px, y la leyenda se queda solo con el nombre para dejarle ancho. Por debajo de 360 px se apila con un anillo de 192 px y la leyenda a ancho completo. «Configurar» sigue arriba de la columna y el porcentaje de cada categoría se consulta en el detalle central.

### Altura del hero y de la gráfica

En escritorio el hero es una rejilla de dos columnas. La derecha agrupa en una columna flexible la gráfica arriba (capa de fondo, `flex-1` y sin altura fija), el widget de balance/movimientos delante y los accesos rápidos debajo. El widget se solapa 8 px sobre la gráfica con `z-10`, de modo que la gráfica queda encima en el layout pero por detrás en profundidad. La izquierda (próximas cuotas) se alinea arriba en su celda y pide el alto de tres filas de cuota, así que el hero crece hasta el mayor entre esa altura y el contenido mínimo de la derecha; la gráfica absorbe el sobrante. Cada página del carrusel muestra tres planes y el resto se recorre con puntos. En móvil los accesos rápidos van dentro del grupo de la gráfica y el widget, pero conservan el mismo aire de bloque (22 px) que separa accesos y cuentas.

### Ajuste por altura en otros paneles

`UpcomingInstallments` mantiene `useFitCount(containerRef, rowHeight)` para los paneles que no son el resumen: un `ResizeObserver` sobre el contenedor y una división por una altura de fila constante. Se mide el contenedor, nunca las filas renderizadas, para no provocar bucles de medición. En el resumen de escritorio no se mide: la página es siempre de tres cuotas y el alto sale de esas tres filas. La vista de movimientos no mide: muestra siempre dos filas. La alternativa era `max-height` + `overflow: hidden`, que recorta filas a medias.

### Cuentas a sangre en móvil y paginadas en escritorio

En móvil la sección de cuentas no dibuja tarjeta: solo el encabezado accesible y las tarjetas de cuenta. El carrusel usa márgenes negativos iguales al padding del contenido (`-mx-5 px-5`, `-mx-6 px-6` en tablet) para sangrar hasta el borde sin tocar el shell, y `scroll-px-5`/`scroll-px-6` para que el snap alinee cada tarjeta con el relleno del contenido en lugar del borde; una base responsive `85%` en móvil y `calc(50%‑…)` en tablet, siempre con `snap-start` y sin puntos de paginación, dejando asomar la siguiente cuando sobran. Desde escritorio la sección recupera la superficie de tarjeta y agrupa las cuentas en páginas de tres —cuatro en pantallas muy anchas— con `snap-start`, puntos y los mismos gestos de rueda, arrastre y teclado que próximas cuotas. El padding se aplica al contenido de cada página para que el recorte ocurra en el borde de la tarjeta.

### El hueco reservado es una celda vacía

En escritorio, la mitad inferior derecha queda como una celda de la rejilla sin contenido: no se renderiza tarjeta, marcador ni `aria-hidden` artificial, porque el hueco no existe en el DOM. La alternativa era reservar altura con un `min-height` fijo, que se desalinea en cuanto cambia el panel de estadísticas.

## Risks / Trade-offs

- **Bucles de medición** → Se mide el contenedor y se usa una altura de fila constante; el ajuste se recalcula solo cuando cambia el tamaño del contenedor.
- **Redondeo de límites normalizados** → Se documenta que la suma puede diferir unos céntimos; las pruebas fijan los casos con aritmética entera.
- **Scroll con snap y foco** → El contenedor lleva `tabIndex` y nombre accesible, y las pruebas E2E comprueban que no hay desbordamiento de página a 320 px.
- **Referencias huérfanas a `/preguntas`** → Se retiran la ruta, el título, el hook, la píldora y las pruebas; se busca en todo el repo antes de cerrar.
- **Pruebas dependientes de la fecha** → Las nuevas pruebas de periodo fijan `NEXT_PUBLIC_AKARI_NOW` y derivan los datos de esa fecha; los fallos preexistentes quedan en la tarjeta `5plzzuslosii`.
- **Conflicto con la PR #49** → Este change no toca `producto/shell-web`; el ejemplo de «Preguntas rápidas» de esa spec se corregirá tras el merge.

## Migration Plan

No hay migración de datos ni cambios de esquema. La retirada de `/preguntas` es directa: no existen enlaces externos y los internos se eliminan en el mismo cambio. Si hiciera falta revertir, basta con revertir el commit; no hay bandera de funcionalidad.

## Open Questions

Ninguna que cambie las specs, el enfoque o el desglose de tareas. El número exacto de filas visibles en cada widget se ajusta al implementar y lo cubren las pruebas de altura.
