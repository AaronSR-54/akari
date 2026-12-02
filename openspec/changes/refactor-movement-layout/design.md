# Design

`useMovementsScroll` reproduce el efecto del saldo compacto:

- Desactiva el modo y limpia el `dataset` fuera de móvil.
- Mide la tarjeta contra la barra superior.
- Busca el último grupo de día visible y expone su fecha.
- Usa `requestAnimationFrame` y limpia listeners, frame y `dataset`.

`useDetailColumnsHeight` reproduce el cálculo de alto de las columnas:

- Mide el scroller (`data-shell-scroll`) y sus paddings.
- Solo actúa en escritorio.
- Recalcula en `resize` y limpia el listener.

La clave de reinicio del detalle de movimiento combina el estado de confirmación
y el id del movimiento, igual que las dependencias anteriores.

## Riesgos

El riesgo es dejar un listener o un `dataset` colgando al desmontar. Los hooks
conservan la limpieza original; las pruebas de página cubren la lista y el
detalle, y la revisión en navegador comprueba el saldo compacto en móvil.
