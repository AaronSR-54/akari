# Proposal

## Why

Dos remates visuales del dashboard quedan a medias. En la gráfica «Saldo del mes» la escala vertical arranca en cero, así que con un saldo de cinco cifras cualquier movimiento del mes se ve como una línea casi plana pegada al borde superior: no se lee la variación. Además el área se dibuja en un `viewBox` estirado (`preserveAspectRatio="none"`) con esquinas y base calculadas en unidades arbitrarias, de modo que el redondeo no es uniforme y el relleno baja a una altura fija que no coincide con el borde real del bloque. En móvil, la fila de chips de «Límites de gasto» envuelve a una segunda línea cuando hay varias categorías con límite y empuja el chip «+N», así que el panel crece y deja de ser una sola fila.

## What Changes

- La gráfica de saldo del mes ajusta la escala vertical al rango real de la serie, con aire arriba y abajo, en lugar de anclar el cero: cada tramo de importe ocupa la misma altura (escala lineal), cada día se dibuja a su saldo real y una variación pequeña respecto al total del mes deja de ser una línea plana.
- El trazado de la gráfica (línea, área, marcador del día activo y detalle) se calcula sobre la caja real en píxeles del contenedor, sin estirar el `viewBox`: las esquinas del área usan el radio de token y son circulares en cualquier ancho, la base del área apoya en el borde inferior del bloque y el trazo arranca y cierra en las tangentes de esas esquinas.
- La interacción no cambia: se sigue recorriendo el cierre del mes anterior y cada día transcurrido con puntero, toque y teclado, y el detalle mantiene su contenido y su colocación.
- La fila de chips de límites de gasto nunca envuelve: muestra tantas categorías como quepan en el ancho real de la fila, con las etiquetas truncadas, incluye siempre la enfocada y deja visible el chip «+N» al final cuando sobran límites. Tocar «+N» sigue abriendo la hoja con todos los límites.
- Se actualiza la documentación del design system en lo que afecte a la gráfica y a la fila de chips.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `producto/dashboard-hero`: cambia la escala de la gráfica del saldo del mes (de anclada a cero a ajustada al rango de la serie) y el requisito de trazado (esquinas y base en la caja real del bloque).
- `producto/limites-gasto`: la fila de chips deja de envolver y reduce el número de chips visibles en viewport estrecho manteniendo el chip «+N».

## Impact

- `packages/ui/src/month-balance.tsx`: escala, geometría del SVG y medidas del contenedor.
- `packages/ui/src/budgets.tsx`: `BudgetStateChips` sin envoltura, etiquetas truncables y chip «+N» fijo.
- `packages/ui/src/budgets.tsx`: medición del ancho de la fila y de cada chip para ajustar cuántos se muestran.
- Pruebas: `test/packages/ui/src/month-balance.test.tsx`, `test/packages/ui/src/*budget*`, `test/apps/web/src/lib/stats.test.ts`, `e2e/dashboard.spec.ts` y `e2e/category-budgets.spec.ts`.
- `docs/desarrollo/ui-design-system.md`: decisiones de la gráfica y de los chips.
- Sin cambios en datos, dominio, sincronización ni base remota.
