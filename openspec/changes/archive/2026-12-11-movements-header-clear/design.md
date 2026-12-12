# Design

## Context

En móvil, el shell aplica `content-fade-mask` al elemento `<main data-shell-scroll>`: un degradado que desvanece los primeros 56 px y los últimos 200 px del contenido. Las pantallas de Movimientos y Pagos montan dentro de ese `main` una capa `fixed` (`[data-balance-compact]` / `[data-payments-compact]`) cuando su cabecera original sale por arriba. Los hooks `useMovementsScroll` y `usePaymentsScroll` marcan `html[data-compact-balance='true']` o `html[data-compact-payments='true']` en ese estado.

La máscara de un ancestro también afecta a sus descendientes `fixed`, así que ambas cabeceras compactas se atenúan por arriba. Además, la píldora de acciones de la cabecera (`[data-mobile-actions]`, `z-30`, `safe-top-start`, 56 px de alto) queda por encima de las capas (`z-20`) y tapa su contenido.

Pagos ya tenía un carril semanal en su cabecera compacta, pero ningún acceso a filtros. Se unifica el patrón: ambas cabeceras reservan el alto de la píldora y ofrecen «Filtros»; en Pagos el botón abre una hoja con el buscador y el filtro de tipo.

## Goals / Non-Goals

**Goals:**

- Que las cabeceras compactas de Movimientos y Pagos se vean opacas y sin el desvanecido superior mientras están visibles.
- Que su contenido (fecha, importe, cuenta, buscador o carril) empiece por debajo de la píldora de acciones, sin solaparse.
- Mantener el resto del comportamiento: capas fijas a todo el ancho, sin esquinas superiores, redondez inferior, saldo histórico en Movimientos, carril semanal en Pagos y vuelta al estado inicial al subir.
- Unificar la estructura de ambas cabeceras: etiqueta, importe con «Filtros» alineado a la derecha, selector de cuenta y carril semanal; el buscador vive en la hoja de filtros.
- Cubrir el resultado con pruebas E2E móviles y unitarias.

**Non-Goals:**

- Cambiar la máscara del resto de pantallas móviles o del escritorio.
- Mover las capas a un portal, cambiar su jerarquía DOM o rediseñar la cabecera.
- Buscar por importe, cuenta o categoría en Pagos: el buscador se limita al concepto.
- Tocar datos, rutas, navegación o sincronización.

## Decisions

### Desactivar la máscara del contenedor con la cabecera compacta visible

Se añade una regla CSS para los estados que ya exponen los hooks:

```css
html[data-compact-balance='true'] [data-shell-scroll],
html[data-compact-payments='true'] [data-shell-scroll] {
  mask-image: none;
  -webkit-mask-image: none;
}
```

Así las capas dejan de heredar el desvanecido y conservan su superficie. Se descarta moverlas a un portal: resolvería la máscara, pero cambia el DOM, exige montaje cliente y complica el relevo con el scroll. También se descarta un degradado superior sin transparencia: la regla `.content-fade-mask-end` vuelve a aplicar el desvanecido superior al final del scroll y habría que duplicar excepciones.

Trade-off: mientras una cabecera compacta está visible se pierde también el desvanecido inferior. La capa cubre la parte superior y la barra flotante cubre la inferior; el efecto no es visible en la práctica y la regla es mucho más simple y predecible.

### Reservar el alto de la cabecera dentro de las capas

Las capas siguen fijas en `top: 0` para que su fondo cubra la barra de estado y la zona de la píldora. El contenido interior recibe un `padding-top` calculado con tokens:

```ts
paddingTop: 'calc(env(safe-area-inset-top, 0px) + var(--size-header) + var(--space-1))'
```

`--size-header` es el alto de la cabecera (56 px) y `--space-1` deja 4 px de aire bajo la píldora. No se usan píxeles literales. Se prefiere el padding al desplazamiento de la capa porque mantiene el fondo continuo bajo la barra de estado y evita una franja transparente entre el sistema y la capa.

### Cabecera compacta: importe, carril y filtros

Las dos cabeceras compactas comparten la etiqueta, el importe con «Filtros» alineado verticalmente a su derecha y el carril semanal sincronizado con la fecha visible. Movimientos añade su selector de cuenta entre el importe y el carril; Pagos no lo muestra para dejar el foco en el mes y el carril y no añadir un filtro que la pantalla no necesita.

En Pagos el carril conserva sus puntos de estado y el salto al primer pago del día. En Movimientos el carril solo marca la semana del día visible y no añade puntos, porque la lista no tiene estados de pago. El buscador por concepto vive en la hoja «Filtros» de ambas pantallas, junto al resto de filtros. En Pagos esa hoja incluye el `SlidingTabs` de tipo (Todo / Recurrentes / A plazos) y «Limpiar filtros» cuando la búsqueda o el tipo están activos; en Movimientos incluye el buscador, el calendario de periodo, tipo, categoría y «Limpiar filtros». La búsqueda de Pagos se aplica al listado y al compromiso mensual mediante `filterPaymentEntries(entries, filter, query)`; el calendario y los marcadores del carril siguen mostrando el calendario del tipo elegido. Se descarta mantener el botón de filtros junto al mes: el importe y los filtros forman una sola fila de lectura en las dos pantallas.

### Pruebas de regresión

Se amplían las pruebas móviles existentes:

- `e2e/accounts-movements.spec.ts`: máscara `none`, contenido bajo la píldora y restauración al subir.
- `e2e/payments.spec.ts`: máscara `none`, contenido bajo la píldora, botón «Filtros» visible, hoja con buscador y filtrado por concepto con limpieza.
- `test/.../payments.test.ts`: `filterPaymentEntries` combina tipo y búsqueda.

## Risks / Trade-offs

- [Las cabeceras crecen y reducen el alto útil del listado] → La estructura completa ocupa unas cinco filas; se valida en 390 × 844 y 320 × 720 para que el buscador y el primer contenido sigan visibles.
- [El carril de Movimientos no tiene puntos ni salto] → Se mantiene como referencia de la semana visible; los puntos y el salto son propios de los estados de pago de Pagos.
- [El `padding-top` depende de `env(safe-area-inset-top)`] → Tiene fallback `0px`; en web de escritorio las capas no se montan porque los hooks solo compactan en móvil.
- [La pérdida del desvanecido inferior con la capa visible] → La barra flotante y el padding inferior cubren esa zona; se documenta como decisión.
- [El buscador de Pagos solo mira el concepto] → Es el mismo criterio que el buscador de Movimientos; se ampliará si el producto lo pide.
- [Regresión en otras pantallas] → Las reglas se activan solo con los estados que establecen Movimientos y Pagos en móvil.

## Migration Plan

No hay migración de datos ni de rutas. El cambio es visual y se despliega con la web; al subir arriba se recupera el estado y la máscara anteriores.
