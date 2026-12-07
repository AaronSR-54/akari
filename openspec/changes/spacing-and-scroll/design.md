# Design

## Context

Ver `proposal.md` — Why. El padding superior del área de contenido vive en un único `className` de `<main>` en `apps/web/src/components/shell/app-shell.tsx`, condicionado por `flushContent` (Resumen, detalle de cuenta y Pagos). Los heroes de Resumen y Pagos son distintos: el de Resumen pone el subtítulo bajo el importe; el de Pagos lo pone encima. Todos los carruseles del escritorio comparten `useCarousel` y el helper `wheelDelta`, que hoy leen `deltaY`.

## Goals / Non-Goals

**Goals:**

- Una sola regla de separación cabecera/contenido, derivada del Resumen.
- Subtítulo de Pagos bajo el importe, con la misma jerarquía que Resumen.
- Gesto horizontal de trackpad para paginar y rueda vertical libre para la página.

**Non-Goals:**

- No cambia la altura de la cabecera, el padding inferior, el scroll móvil ni el rebote elástico.
- No se toca el arrastre con ratón, el teclado, los puntos de paginación ni el snap.
- No se modifican datos, sincronización ni migraciones.

## Decisions

### Padding superior único

Se elimina `flushContent` de la condición del padding superior y se aplican siempre los valores del Resumen: `md:pt-14` con sidebar y `md:pt-0` con cabecera superior. El padding inferior conserva su condición actual (Resumen con 32 px, resto de contenido a sangre sin padding inferior). El padding móvil (`pt-20`) ya era común y no cambia.

Alternativa descartada: igualar todas las páginas a `md:pt-20`/`md:pt-6`. El Resumen es la referencia pedida y su hero debe seguir pegado a la cabecera; subir el resto de páginas mantendría la divergencia en sentido contrario.

### Subtítulo del hero de Pagos

El bloque de «Compromiso mensual · mes» se mueve debajo del importe y adopta la misma estructura que «Saldo actual · fecha» del Resumen: `text-ui-13-strong text-text-primary`, etiqueta en negrita y mes en cursiva normal. El importe queda primero, igual que en el resto de heroes.

### Rueda horizontal del trackpad

`wheelDelta` pasa a normalizar `deltaX` con la misma escala de `deltaMode`. En `useCarousel`, el listener nativo atiende el gesto solo cuando `|deltaX| > |deltaY|`; en ese caso acumula, aplica umbral y enfriamiento y llama a `goTo`, con `preventDefault` únicamente cuando hay página a la que saltar. La rueda vertical no se previene ni se acumula, así que la página se desplaza con normalidad. Se mantienen la liberación en los extremos, el arrastre y las flechas.

Alternativa descartada: aceptar ambos ejes. La tarjeta pide explícitamente que el scroll vertical del trackpad vuelva a mover la página; aceptar `deltaY` seguiría secuestrándolo.

## Risks / Trade-offs

- **Ratones sin rueda horizontal pierden el gesto de paginación** → siguen disponibles el arrastre, los puntos y las flechas del teclado, documentados en la UI.
- **Trackpads que emiten `deltaX` y `deltaY` a la vez** → solo se captura cuando el eje horizontal domina, evitando robos de gesto diagonales.
- **Páginas que ajustaban su contenido al hueco extra** → el padding inferior y los layouts internos no cambian; se revisan Resumen, Movimientos, Pagos, Grupos, Ajustes y detalle de cuenta en escritorio.

## Migration Plan

Sin migración. Revertir el cambio restore el padding y el gesto anteriores sin tocar datos.

## Open Questions

Ninguna.
