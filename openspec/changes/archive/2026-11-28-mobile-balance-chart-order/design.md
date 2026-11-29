# Design

## Context

Ver `proposal.md` para la motivación. `OverviewBody` (`apps/web/src/components/pages/dashboard.tsx`) renderiza un `section` flex column en móvil y flex row en desktop. Dos envoltorios con `contents lg:flex lg:flex-1 lg:flex-col` se disuelven en móvil, de modo que los cinco bloques del hero participan en un único flex column y su posición visual la fijan las clases `order-*`: saldo (`order-1`), gráfica (`order-2`, `mt-6 min-h-40`), últimos movimientos (`order-3`, sin margen, con `hero-recent-union`), balance (`order-4`, `mt-5`, `hero-card-shadow border-t-0`) y accesos rápidos (`order-5`, `mt-5`). El orden del DOM es saldo, últimos movimientos, gráfica, balance, accesos, y se conserva para lectores de pantalla.

El `useLayoutEffect` con `ResizeObserver` solo fija una altura inline a la gráfica cuando `matchMedia('(min-width: 1024px)')` es verdadero; en móvil limpia el estilo y el alto sale de `min-h-40` (160 px) más el `flex-1` interno de `MonthBalance`, cuyo grupo interactivo tiene `min-h-32` (128 px). En desktop la unión gráfica→balance ya existe: la tarjeta de balance no dibuja borde superior y proyecta una sombra superior. En móvil esa unión la tiene hoy «Últimos movimientos» gracias a `.hero-recent-union` (`globals.css`, con variante oscura), que le quita el borde superior y añade la sombra.

Las aserciones geométricas del hero viven en `e2e/dashboard.spec.ts`: las de desktop exigen columnas equilibradas y las de móvil exigen que «Últimos movimientos» esté contiguo a la gráfica y por encima del balance.

## Goals / Non-Goals

**Goals:**

- Que en móvil la gráfica y «Balance del mes» formen el mismo bloque visual que en desktop.
- Que «Últimos movimientos» sea un panel propio, con borde y separación, situado debajo del balance.
- Reducir el alto de la gráfica en móvil sin perder el recorrido por día ni la legibilidad del detalle.
- Mantener el orden del DOM, el comportamiento de los datos y la geometría de desktop.

**Non-Goals:**

- Cambiar el orden de escritorio, el cálculo de altura con `ResizeObserver` ni el mínimo de 160 px en desktop.
- Modificar la serie, los cálculos del mes, los tokens ni el comportamiento del tooltip.
- Reordenar el DOM del hero ni alterar el orden que percibe un lector de pantalla.
- Tocar `docs/diseno/`, `design/` ni `openspec/specs/diseno/`: el diseño es referencia histórica y la desviación se documenta en `docs/desarrollo/desviaciones.md`.

## Decisions

1. **Reordenar solo con `order-*` en móvil.** Se intercambian las utilidades de los bloques `month-summary` (`order-4` → `order-3`) y `recent` (`order-3` → `order-4`); saldo, gráfica y accesos conservan su orden, y todos mantienen `lg:order-none`. Alternativa descartada: reordenar el JSX para que el DOM siga el orden visual — rompería el orden que hoy tienen los lectores de pantalla y obligaría a rehacer los envoltorios `contents`.

2. **Mover la unión al balance y borrar la regla antigua.** La tarjeta de balance ya tiene `border-t-0` y `hero-card-shadow`, válidos en tema claro y oscuro; basta con dejarla contigua a la gráfica en móvil. Se retira `hero-recent-union` del panel de últimos movimientos y se eliminan sus dos reglas en `globals.css`. Alternativa descartada: reutilizar la clase en la tarjeta de balance — duplicaría estilos que ya existen y dejaría una regla muerta.

3. **Ajustar los márgenes móviles.** La gráfica conserva su `mt-6` de separación respecto al saldo; la tarjeta de balance pasa de `mt-5` a sin margen en móvil para tocar la gráfica; «Últimos movimientos» gana `mt-5` en móvil para dejar aire tras el balance. En desktop todo sigue con `lg:mt-0` / `lg:mt-4` según corresponda, de modo que las aserciones de 16 px entre paneles no cambian.

4. **Altura compacta como mínimo, no como altura fija.** Se baja el `min-h-40` del bloque de la gráfica a `min-h-28` (112 px) y el `min-h-32` del grupo interactivo de `MonthBalance` a `min-h-24` (96 px). El valor es un mínimo orientativo que se ajustará con revisión visual durante la implementación; la spec solo exige que sea menor que el mínimo de escritorio y que el detalle siga siendo legible. Se mantiene `lg:min-h-0` y la altura inline que calcula el `ResizeObserver`, así que desktop no se ve afectado. `MonthBalance` solo se consume en el dashboard, por lo que el cambio del componente no tiene otros impactos conocidos. Alternativa descartada: una altura fija en móvil — recortaría el tooltip en días con muchos movimientos.

5. **Saludo móvil y etiqueta del saldo en ambos anchos.** `DashboardScreen` renderiza el saludo como `h1` `md:hidden` junto a `PageTitle`, así que aparece en móvil tanto con datos como en el estado vacío; en escritorio se mantiene el `h1` de la cabecera fija. El saludo móvil mide 40 px de alto (`h-10 items-center`) y, con datos, lleva `-mb-5.5` para anular el `gap` del `Stack` y quedar pegado al importe; sin movimientos conserva el aire antes de «Primeros pasos». En `OverviewBody` el bloque de saldo pasa a `items-start text-left` en todos los breakpoints, muestra primero los importes y debajo la etiqueta «Saldo actual · fecha». Se conserva la fecha larga en la etiqueta para no perder el contexto que antes daba el subtítulo. Alternativa descartada: mover el saludo de escritorio al contenido, porque el usuario indicó que la cabecera fija está bien.

6. **Huecos del hero en desktop de 16 px a 8 px.** Se reducen `lg:gap-x-4` entre columnas, `lg:gap-4` dentro de la columna izquierda y `lg:mt-4` antes de los accesos rápidos. La constante `sideGap` del `useLayoutEffect` pasa de 16 a 8 para que la gráfica siga igualando los fondos de las columnas, y las aserciones E2E de separación se ajustan al nuevo valor. En móvil los márgenes recién ajustados no cambian.

7. **Contenido a sangre en el resumen y el detalle de cuenta.** Con la cabecera fija del shell, `<main>` conserva el `lg:pt-[56px]` del caso `flushContent` para que el primer bloque del resumen y del detalle arranque a ras del borde inferior de la cabecera; el resto de páginas mantiene `lg:pt-[80px]` y sus 24 px de aire. El resumen añade `lg:pb-8` para dejar 32 px de aire inferior, mientras el detalle de cuenta conserva `lg:pb-0` porque su cálculo de columnas cierra el scroll exactamente en el borde. Alternativa descartada: aplicar el aire inferior a todo el caso flush — descuadraría 32 px el final del detalle de cuenta.

8. **Sin hueco sobre el primer bloque en desktop.** La cabecera de contenido (`PageHeaderResponsive`) sigue montada para actualizar el `h1` de la cabecera fija, pero su envoltorio pasa a `lg:hidden` cuando el shell está en modo sidebar, que es cuando su título ya no se ve. Así deja de ser un flex item vacío del `Stack` y desaparece el hueco de 22 px sobre el hero; en modo header sigue visible porque ahí sí es el título de la pantalla. Alternativa descartada: compensar con un margen negativo en el hero — acoplaría la página al `gap` del `Stack`.

9. **Marco sin recorte.** Se retira `lg:overflow-clip` del marco exterior y se le añade `data-shell-frame`. `<main>` mantiene `lg:overflow-y-auto`, así que el scroll sigue siendo interno, el documento no se desplaza y no aparece desbordamiento horizontal; el cambio solo deja de recortar lo que se pinta fuera del marco, como las sombras. Alternativa descartada: quitar también el scroll interno — obligaría a rehacer la altura del shell, la cabecera fija y las pruebas de scrollbar y overscroll.

10. **`<main>` de borde a borde en desktop.** El marco pierde el padding inferior (`lg:pb-0`) y el contenedor flex usa `h-full` en lugar de `calc(100vh-2rem)`, de modo que ocupa el alto disponible y `<main>` termina exactamente en el borde inferior del viewport. El resumen conserva 32 px de padding inferior para separar el último bloque, mientras el detalle de cuenta mantiene `lg:pb-0` para que sus columnas sigan cerrando alineadas. La sidebar sigue flotando con sus 16 px de margen porque es `fixed` y conserva su propia altura. Alternativa descartada: compensar con `calc(100vh-1rem)` — funciona, pero `h-full` expresa mejor que el contenedor rellena el marco.

## Risks / Trade-offs

- [El orden visual ya no coincide con el orden del DOM en móvil] → es la situación actual del hero; se documenta y se verifican las aserciones de posición con los marcadores `data-hero` existentes.
- [La tarjeta de balance con `z-10` puede tapar el detalle de la gráfica en móvil] → el detalle lleva `z-30`; se añade una comprobación E2E en móvil de que el detalle sigue visible por encima de la tarjeta.
- [Una gráfica más baja puede comprimir el detalle de los días] → se conserva un mínimo de 96 px en el grupo interactivo y se comprueba con puntero y teclado; el valor se afina con revisión visual.
- [Borrar `.hero-recent-union` puede cambiar el tema oscuro] → la tarjeta de balance ya usa `hero-card-shadow`, que tiene variante oscura; se revisa el borde de «Últimos movimientos» en ambos temas.
- [Las aserciones de geométrica son estrictas] → se actualizan las de móvil y la separación mínima de desktop; el resto de aserciones de desktop se ejecutan sin cambios para detectar regresiones.
- [El saludo móvil añade un segundo `h1` al DOM] → el de `PageHeaderResponsive` queda oculto con `md:hidden`; solo uno está visible y los tests de accesibilidad se ejecutan de nuevo.
- [Cambiar «Saldo total» por «Saldo actual» rompe aserciones de texto] → se actualizan las aserciones del dashboard y del shell, manteniendo la fecha en la misma línea.
- [8 px pueden dejar el hero apiñado o desalinear columnas] → se recalcula `sideGap` y se comprueba en E2E que las columnas siguen terminando a la misma altura, con revisión visual en el frontal.
- [Sin padding vertical el contenido puede quedar pegado a la cabecera en desktop] → la cabecera es fija y el contenido conserva su propio flujo; se revisa visualmente y se mantiene el aire de 24 px en móvil y tablet.
- [El saludo de 40 px y sin hueco puede solaparse con el importe] → se mide en E2E que el `h1` mide 40 px y que la distancia al importe es 0, y se revisa en el frontal.
- [Quitar el recorte del marco puede mostrar sombras o desbordamiento] → se comprueba en E2E que el marco queda en `overflow: visible`, que el documento no scrollea y que no hay desbordamiento horizontal.

## Migration Plan

Sin migración de datos ni despliegue especial. Se implementa en el worktree del change, se ejecutan `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y `npm run e2e`, se archiva el change y se abre la PR. La reversión consiste en restaurar las clases `order-*` y de margen, la altura mínima y la regla `.hero-recent-union` de `globals.css`.
