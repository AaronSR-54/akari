# Design

## Contexto

El detalle de cuenta (`/cuentas/[id]`) se rediseñó como panel a pantalla completa bajo la cabecera. Su bloque de saldo quedó así:

- `flex flex-col gap-1`, con el importe (`text-ui-52-bold`) primero y «Saldo actual · fecha» debajo.
- `lg:pt-3 lg:pb-3` para reservar 12 px arriba y abajo, con `lg:-mt-3` cancelando el hueco con la cabecera.
- El `main` del shell aplica `lg:pt-[56px]` en esa ruta (`flushContent`), de modo que el contenido arranca justo bajo la cabecera fija de 72 px.

En escritorio el bloque mide 107 px (63 del importe + 4 del hueco + 16 de la etiqueta + 24 de relleno) y su borde superior queda a 72 px del viewport.

El resumen, en cambio, mantenía la etiqueta encima del importe, un `gap` de 6 px y el `main` con `lg:pt-[80px]`; además el saludo se renderizaba como cabecera de altura cero en `lg`, pero seguía aportando el hueco del `Stack`. El bloque medía 85 px y empezaba a 118 px.

## Decisiones

- **Misma composición que el detalle.** Importe primero y etiqueta debajo, con `gap-1`. El importe conserva la talla 52 px para una divisa y 28 px cuando hay varias, y la etiqueta mantiene «Saldo total · fecha» en negrita e itálica.
- **Misma altura en escritorio.** Se aplican `lg:pt-3 lg:pb-3` sin márgenes negativos: el bloque mide 107 px y la gráfica de la columna derecha absorbe el crecimiento con su cálculo de altura actual.
- **Mismo posición.** `/` entra en `flushContent` del shell, igual que el detalle de cuenta, y el saludo se marca `lg:hidden` para que no sea un elemento de altura cero que añada un hueco de 22 px. Sin márgenes negativos ni números mágicos: el saldo arranca a 72 px como el del detalle.
- **Gráfica sin recortes.** La gráfica del resumen añade `lg:pt-2.5`, el mismo margen superior que la del detalle de cuenta, para que el punto más alto y su marcador queden por debajo de la cabecera fija en lugar de cortarse contra ella.
- **Tablet y móvil sin cambios de geometría.** El `flushContent` y el relleno del saldo son clases `lg`; en el resto de anchos se mantiene el arranque normal del `main`, el saludo visible en tablet y el bloque centrado con su altura natural.

## Riesgos

- El `main` del resumen pierde el padding inferior de escritorio (`lg:pb-0`) al compartir el tratamiento a sangre. Es el mismo comportamiento que ya tiene el detalle de cuenta y el scroll de la raíz sigue gestionando el final del contenido.
- El bloque crece 22 px en escritorio y la gráfica crece con él. El mínimo y el máximo de la gráfica no cambian y el panel de últimos movimientos conserva su tamaño natural.
