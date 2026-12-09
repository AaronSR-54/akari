# Proposal

## Why

En el resumen, la tarjeta «Próximos pagos» mezcla planes de cuotas y recurrencias con anatomías distintas: los planes ocupan tres pisos con una barra a todo el ancho y las recurrencias solo dos. El ritmo vertical se rompe y la barra parece un añadido de una sola fila, no parte de la lista. Además, en móvil la cabecera del panel parte el contador de pagos activos en varias líneas.

## What Changes

- Cada fila es una agenda: una ficha con el día y el mes del próximo pago a la izquierda, el concepto y el importe del pago a la derecha y, debajo, el estado.
- Los planes muestran su barra de progreso corta junto a la etiqueta «x de y» en la segunda línea; el control de detalle (fracción, cuotas restantes, importe) sigue funcionando como hoy.
- Las recurrencias ocupan esa segunda línea con una cápsula de cadencia —icono de repetición y Mensual/Semanal/Anual—, de modo que ninguna fila queda coja.
- La fila entera navega al detalle: el enlace cubre la fila y el botón de progreso queda por encima, sin controles anidados dentro de un enlace.
- El importe del próximo pago va en la primera línea, alineado a la derecha y con cifras tabulares.
- La etiqueta «Atrasado» se mantiene junto al concepto y la barra del plan vencido usa el tono de peligro.
- La ficha de fecha anuncia la fecha completa a los lectores de pantalla.
- La lista de `/pagos` adopta la misma fila: ficha de fecha, concepto con las etiquetas de estado (incluida «Vencido» y «Hoy»), cuenta y periodicidad debajo, y el importe a la derecha, más grande y centrado en vertical.
- La ficha de fecha se extrae a `packages/ui` como `DateTile` para que el resumen y la lista de pagos compartan el mismo componente.
- En móvil, el contador de pagos activos se oculta y la cabecera deja solo el título y «Ver todos los pagos», sin partirse.
- No cambian el orden por atraso y fecha, el carrusel de páginas de cuatro en escritorio, los enlaces a cada detalle, el estado vacío ni los cálculos de progreso.
- Se documenta en el diseño del change una alternativa evaluada y no implementada —destacado + lista— para poder reutilizarla en otras superficies.

## Capabilities

### New Capabilities

<!-- Ninguna. -->

### Modified Capabilities

- `producto/finanzas-personales`: se añade el comportamiento del panel «Próximos pagos» del resumen, que mezcla planes y recurrencias en filas de agenda con ficha de fecha, barra corta para los planes y cápsula de cadencia para las recurrencias.

## Impact

- `apps/web/src/components/upcoming-installments.tsx`: fila de agenda con ficha de fecha, enlace superpuesto y cabecera compacta en móvil.
- `apps/web/src/components/payment-list.tsx`: filas de `/pagos` con la misma ficha, importe centrado y etiquetas de estado.
- `packages/ui/src/data-display.tsx`: `DateTile` y el patrón `ProgressInline` (barra corta + etiqueta).
- `packages/ui/src/dates.ts`: partes de la ficha de fecha (día y mes corto).
- `packages/ui/src/icons.tsx`: nuevo icono de repetición para la cápsula de cadencia.
- `docs/desarrollo/ui-design-system.md`: catálogo de `DateTile`, `ProgressInline` y el icono, y decisiones de diseño.
- `e2e/dashboard.spec.ts`, `e2e/payments.spec.ts` y `e2e/account-detail-panel.spec.ts`: textos, fecha y medidas de las filas en sus superficies.
- `test/packages/ui/src/{dates,data-display}.test.tsx`, `test/apps/web/src/lib/format.test.ts` y `test/apps/web/src/components/upcoming-installments.test.tsx`.
- Sin cambios en datos, sincronización, rutas ni en el resto de pantallas. La vista «Lista» del calendario de pagos mantiene su fila compacta.
