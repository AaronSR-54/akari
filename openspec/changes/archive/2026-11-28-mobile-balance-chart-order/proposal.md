# Proposal

## Why

En el resumen, la gráfica del saldo del mes y la tarjeta «Balance del mes» solo quedan juntas en escritorio: en móvil, la tarjeta que se pega a la gráfica es «Últimos movimientos». La evolución del saldo parece entonces salir del panel de movimientos recientes en lugar del balance mensual, aunque ambos muestran los mismos datos. Se alinea el orden móvil con el de escritorio para que la agrupación sea coherente en cualquier ancho.

## What Changes

- Invertir en móvil el orden de los dos paneles intermedios del hero: la tarjeta «Balance del mes» pasa justo debajo de la gráfica (como en escritorio) y «Últimos movimientos» baja a continuación, antes de los accesos rápidos.
- Trasladar la unión visual sin borde superior y con sombra superior sutil de «Últimos movimientos» a la tarjeta «Balance del mes» en móvil; «Últimos movimientos» recupera su borde superior y su tarjeta completa.
- Reducir la altura de la gráfica en móvil: el bloque ya no necesita el mínimo de 160 px que usa hoy, se baja a un mínimo más compacto manteniendo legible el trazo y el detalle al recorrer los días.
- Ajustar los márgenes verticales móviles para que gráfica y balance queden contiguos y haya aire antes de «Últimos movimientos». El orden de escritorio, el cálculo de altura de la gráfica en escritorio y los datos no cambian.
- Mostrar el saludo del resumen también en móvil como `h1` sobre el saldo, alineado a la izquierda, con 40 px de alto y sin hueco respecto al importe; el saludo de la cabecera fija de escritorio no cambia.
- Colocar la etiqueta del importe debajo de la cifra y renombrarla «Saldo actual · fecha», en móvil y en escritorio, alineada a la izquierda.
- Reducir de 16 px a 8 px los huecos entre bloques del hero en escritorio (entre columnas, dentro de la columna izquierda y antes de los accesos rápidos), ajustando el cálculo de altura de la gráfica y las aserciones geométricas.
- En el resumen y el detalle de cuenta, hacer que el primer bloque arranque a ras de la cabecera fija en desktop; en el resumen `<main>` llega hasta el borde inferior del viewport y conserva 32 px de aire inferior, el detalle mantiene su cierre de columnas y el marco deja de recortar el desbordamiento.
- Quitar el recorte `lg:overflow-clip` del marco del shell: `<main>` sigue siendo el contenedor de scroll y el documento no scrollea ni desborda en horizontal.
- Actualizar las aserciones E2E del hero y del shell para el saludo móvil, la etiqueta, los huecos, el padding, el inicio sin hueco y el recorte, y registrar la desviación visual en `docs/desarrollo/desviaciones.md`.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `producto/dashboard-hero`: en viewport estrecho, la gráfica y la tarjeta de balance del mes van unidas en ese orden, y «Últimos movimientos» pasa a ser un panel independiente debajo de ellas; la etiqueta del saldo pasa a «Saldo actual» y debajo del importe, y el saludo se muestra en móvil.
- `producto/shell-web`: el resumen ya no oculta su saludo en móvil; lo muestra como `h1` en el cuerpo, mientras escritorio conserva el `h1` de la cabecera fija. En desktop `<main>` pierde el padding vertical, su primer bloque arranca sin hueco y el contenedor llega hasta el borde inferior; el marco del shell deja de recortar el desbordamiento.

## Impact

- `apps/web/src/components/pages/dashboard.tsx`: clases de orden (`order-*`), márgenes y altura mínima móvil de los bloques `month`, `month-summary` y `recent`, retirada de la clase de unión móvil, reordenación del bloque de saldo (etiqueta «Saldo actual» debajo del importe) y `h1` del saludo en móvil.
- `apps/web/app/globals.css`: se elimina la regla de móvil que suprime el borde superior de «Últimos movimientos».
- `apps/web/src/components/shell/app-shell.tsx`: 32 px de padding inferior solo en el resumen (`lg:pb-8`), `lg:pb-0` en el detalle de cuenta, `lg:pb-0` en el marco, el contenedor flex usa `h-full`, retirada de `overflow-clip` y atributo `data-shell-frame`.
- `e2e/dashboard.spec.ts`, `e2e/shell.spec.ts`, `e2e/helpers.ts` y `e2e/questions-settings.spec.ts`: aserciones de orden, unión, saludo móvil (40 px y sin hueco), etiqueta, huecos del hero, padding, inicio sin hueco y desbordamiento.
- `docs/desarrollo/desviaciones.md`: nota de desviación frente al diseño congelado.
- Sin cambios en dominio, datos, `packages/*`, dependencias ni rutas. No se tocan `docs/diseno/`, `design/` ni `openspec/specs/diseno/`.
