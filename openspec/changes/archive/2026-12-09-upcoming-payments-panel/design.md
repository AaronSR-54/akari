# Design

## Context

`UpcomingInstallments` (`apps/web/src/components/upcoming-installments.tsx`) es el patrón que comparten el resumen y el detalle de cuenta. Antes del change tenía dos anatomías: los planes apilaban tres pisos con una barra a todo el ancho y las recurrencias solo dos. El panel se pagina de cuatro en cuatro en escritorio y el resto de usos ajusta las filas al alto disponible con `FITTED_ROW_HEIGHT`.

`ProgressInstallments` (`packages/ui/src/data-display.tsx`) es el patrón apilado que siguen usando el detalle de cuota y el detalle de cuenta; el resumen necesita una pieza compacta distinta.

Ver `proposal.md` para el motivo y `specs/producto/finanzas-personales/spec.md` para el contrato de comportamiento.

## Goals / Non-Goals

**Goals:**

- Filas de agenda con una ficha de fecha que da el ritmo a planes y recurrencias.
- Conservar la barra, la etiqueta «x de y», el control de detalle, el orden, los enlaces y el carrusel.
- Cápsula de cadencia en el mismo hueco que el progreso, sin inventar un progreso falso.
- Que la fila entera navegue y el control de progreso siga siendo accionable sin controles anidados.
- Cabecera que no se parte en pantallas estrechas.

**Non-Goals:**

- No cambia el modelo de datos, los cálculos de progreso ni las proyecciones.
- No se implementa la alternativa de destacado + lista; queda documentada abajo.
- No se toca la composición del hero ni el resto del dashboard.
- La vista «Lista» del calendario de pagos del aside mantiene su fila compacta e informativa.

## Decisions

### D1 · Fila de agenda con ficha de fecha

La fila empieza por una ficha de 44 px (`h-11 w-11`, radio `lg`, fondo hundido) con el día en `text-ui-17-strong` y el mes corto en `text-ui-8-strong`, versalitas y `tracking-overline`, ambos centrados como bloque. A la derecha, dos pisos de 24 px con concepto e importe arriba y progreso o cadencia abajo; el importe vive en una columna propia a la derecha, centrado en vertical y en `text-ui-16-bold`. La ficha y la cápsula pasan a `surface-raised` al hacer hover sobre la fila para no fundirse con el fondo hundido.

Se elige la agenda frente a la fila plana porque la fecha es el criterio real de la lista y da un ancla visual común sin depender de la barra. Se descarta la fila plana (variante 2 del comparador): igualaba el ritmo, pero la fecha quedaba enterrada en una línea de metadatos.

La ficha es un `<time dateTime={fecha} aria-label={fecha completa}>` para que el lector de pantalla no anuncie solo «15 dic».

### D2 · `ProgressInline` como patrón nuevo en `packages/ui`

La barra corta y su etiqueta se extraen a `ProgressInline` (nivel patrón) en `packages/ui/src/data-display.tsx`:

- Track `h-1 w-10` con `bg-border-subtle` y relleno redondeado en acento, peligro, positivo o borde según el estado del plan.
- Mantiene `role="progressbar"` con `aria-valuemin`, `aria-valuemax`, `aria-valuenow` y `aria-label` con «etiqueta: x de y».
- El tono se calcula con un helper compartido con `ProgressInstallments` para que no diverjan.

El track usa `border-subtle` y no `surface-sunken` porque la fila se tiñe de hundido en hover y la barra desaparecía. Se descarta añadir `layout="inline"` a `ProgressInstallments`: mezclaría dos estructuras visuales distintas en un componente que hoy funciona bien en los detalles.

### D3 · Cápsula de cadencia con `IconRepeat`

Las recurrencias no tienen fin, así que una barra de progreso mentiría. En el mismo hueco va una cápsula neutra de 24 px con `IconRepeat` (trazo del set, tamaño 16) y `frequencyLabel` («Mensual», «Semanal», «Anual»). El icono es decorativo; el texto informa.

Se descarta una barra de «ciclo transcurrido» (variante 1 del comparador): da una lectura de progreso que no es la del plan y confunde.

### D4 · Enlace superpuesto y control de progreso hermano

El contenido de la fila es texto, no un enlace. La fila es un `div` con un `Link` absoluto que cubre toda la superficie (`inset-0`) y lleva el `aria-label` y el concepto en un `sr-only`; el botón que alterna fracción, cuotas restantes e importe es hermano del enlace, dentro de `ProgressInline`, con `relative z-10`.

Así la fila entera navega, el botón sigue siendo un botón real y no hay interactivos anidados dentro de un `<a>` (HTML inválido y foco ambiguo). Se descartan el botón dentro del enlace y partir la fila en dos zonas clicables.

### D5 · Alto de fila y ajuste al alto

La fila mide `py-2.5` más un contenido de 52 px (dos pisos de 24 con `gap-1`); el total medido es 72 px. `FITTED_ROW_HEIGHT` pasa a 76 (72 de fila más 4 de separación). El carrusel del resumen mantiene cuatro pagos por página.

### D6 · Cabecera compacta en móvil

El contador de pagos activos se oculta por debajo de `sm` (`hidden sm:inline`); el título y «Ver todos los pagos» se quedan en una línea. Se descarta abreviar el contador a «4/6»: exige texto nuevo y se entiende peor.

### D7 · La lista de `/pagos` comparte la ficha

`DateTile` se mueve a `packages/ui` para que el resumen y la lista de pagos usen la misma ficha. En `/pagos` desaparece el círculo de icono de estado: el estado vive en etiquetas junto al concepto («Hoy», «Vencido», «Pausada», «Completado», «Finalizado»). La segunda línea reutiliza las piezas del resumen — `ProgressInline` con «x de y» en los planes y la cápsula de cadencia con `IconRepeat` en las recurrencias de gasto—; las recurrencias de ingreso sustituyen esa cápsula por una «Ingreso» en `status-positive-soft`/`status-positive-text` con `IconIncome`, sin repetir la etiqueta junto al concepto. La segunda línea añade la categoría de la recurrencia (punto de color + nombre) y la separa de la cuenta con una regla vertical. Los planes de cuotas no tienen categoría propia en el modelo y muestran la barra y la cuenta. El importe va a la derecha en `text-ui-16-bold`, centrado en vertical por el flex de la fila, y la ficha se aclara a `surface-raised` en hover.

Se descarta mantener el icono de estado y añadir la fecha al texto: duplicaba la fecha y rompía la gramática de agenda. La vista «Lista» del calendario del aside no cambia: es una fila compacta informativa, no navegable.

### D8 · Borde por estado en los días del calendario

Los días con marcador mantienen el fondo suave de su estado y añaden un borde de 1 px en el tono fuerte: `status-positive` para pagado, `status-danger` para vencido y `accent-default` para pendiente. En claro, el ámbar y el rosa suaves se confundían con la superficie hundida del calendario; el borde separa el día del lienzo y hace evidente el tipo de fecha.

Se descarta subir el relleno al tono fuerte: con muchos días marcados el calendario se vuelve pesado y pierde la lectura del mes. El borde convive con el anillo del día seleccionado y de hoy.

## Alternativas guardadas

Se evaluaron cinco lecturas del panel; este change implementa la agenda (variante 3) y guarda una alternativa para otras superficies. El comparador con las cinco, en claro y oscuro, está en `.opsx/prototypes/aka-102/index.html` (ignorado por Git, fuera de la PR).

### A4 · Destacado + lista

```
┌──────────────────────────────────────────────────┐
│ MAÑANA · Nevera                        62,50 €   │
│ A plazos · 2 de 6                                │
│ ▬▬▬▬▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭  Quedan 4 cuotas          │
└──────────────────────────────────────────────────┘
20 nov   Seguro hogar  [Atrasado]          210,00 €
15 dic   ▬ MacBook Air                      79,17 €
18 dic   ↻ Netflix                          13,99 €
```

En vez de igualar todas las filas, el pago más próximo ocupa un bloque grande donde la barra respira y el resto se compacta en una línea. Encaja cuando el panel crezca (más de cuatro o cinco pagos), cuando interese empujar el pago más urgente o en la cabecera de un mes de `/pagos`. Para retomarla: bloque destacado con `bg-surface-sunken`, importe en `text-ui-20-bold` y la barra a ancho completo; las filas compactas reutilizan la cápsula y `ProgressInline`.

### Variante 2 (descartada)

La fila plana con importe arriba y barra corta a la derecha igualaba el ritmo, pero la fecha quedaba en una línea de metadatos y el panel se leía como una lista genérica. Se conserva en el comparador como referencia.

## Risks / Trade-offs

- **La ficha resta ancho al concepto en móvil** → concepto con `truncate`, importe `shrink-0` y comprobación a 360 px; la ficha mide 44 px y el contenido conserva el resto.
- **El enlace superpuesto tapa el texto** → el texto no es interactivo y el enlace es transparente; el botón de progreso queda por encima con `z-10` y el foco del enlace dibuja el anillo sobre la fila.
- **La etiqueta larga del modo importe («553,00 € de 950,00 €») estrecha la fila** → `whitespace-nowrap` en `ProgressInline` y prueba con el ciclo completo.
- **Filas más bajas cambian cuántas caben en el detalle de cuenta** → `FITTED_ROW_HEIGHT` a 76 y comprobación del ajuste en `account-detail-panel`.
- **`ProgressInline` duplica el cálculo de tono de `ProgressInstallments`** → helper compartido y pruebas.
- **Las pruebas E2E esperaban el contenido dentro del enlace** → actualizadas para leer la fila contenedora y la ficha de fecha.

## Migration Plan

Solo UI: no hay migración de datos ni cambios de esquema. Para revertir, restaurar `upcoming-installments.tsx`, retirar `ProgressInline`, `IconRepeat` y `formatDateTile`, y devolver catálogo y pruebas a su estado anterior.

## Open Questions

Ninguna.
