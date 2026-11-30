# Proposal

## Why

Los estados vacíos de la aplicación no comparten ni tamaño ni posición: Movimientos muestra un panel ancho que ocupa la columna de contenido, mientras Pagos, Grupos, Preguntas y el Resumen enseñan tarjetas estrechas de 420 px colocadas en sitios distintos. Esa mezcla hace que pantallas con la misma situación (aún no hay datos) parezcan productos diferentes y que el panel de Movimientos se recorte contra el borde del viewport.

## What Changes

- `StatePage` gana una disposición `panel`: ancho completo, altura mínima alineada con el calendario de la izquierda y contenido centrado, manteniendo la disposición compacta actual para estados dentro de tarjetas.
- Los estados vacíos de nivel de pantalla pasan a `panel`: Movimientos, Pagos, Grupos, Preguntas rápidas, Resumen sin cuentas y las páginas de «no existe» de cuenta, grupo, recurrencia y pago a plazos.
- En las pantallas de dos columnas (Movimientos y Pagos), el panel se estira con la columna izquierda para terminar a la misma altura que el calendario, sin alturas fijas de viewport ni recortes.
- Se conservan compactos los estados que viven dentro de una tarjeta o de un micro-panel: últimos movimientos del Resumen y del detalle de cuenta, liquidación y gastos del grupo, avisos, búsqueda, desglose de categorías y etiquetas de gráficas.
- El estado vacío de «Últimos movimientos» del Resumen se deja intacto, como pide la tarjeta.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/componentes`: se añade un requisito para que los estados vacíos de pantalla usen un panel propio, ancho completo y de altura coherente con la columna de referencia, sin sustituir los estados compactos de tarjetas y micro-paneles.

## Impact

- `packages/ui/src/states.tsx` y `packages/ui/src/states.test.tsx`: nueva disposición de `StatePage` y cobertura.
- `apps/web/src/components/pages/movements.tsx`, `payments.tsx`, `groups.tsx`, `questions.tsx`, `dashboard.tsx`, `account-detail.tsx`, `account-edit.tsx`, `group-detail.tsx`, `recurrence-detail.tsx` e `installment-detail.tsx`: adopción de la disposición.
- `apps/web/src/components/shell/app-shell.tsx`: el error de almacenamiento usa el panel de pantalla.
- E2E: spec de estados vacíos que comprueba ancho completo, alineación con el calendario y ausencia de recorte.
- Documentación: `docs/desarrollo/desviaciones.md` y `mapa-diseno-codigo.md` si la correspondencia visual cambia.
