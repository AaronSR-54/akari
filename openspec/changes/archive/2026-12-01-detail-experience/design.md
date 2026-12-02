# Design

## Context

El detalle de movimiento actual vive en `MovementDetailDialog` (`apps/web/src/components/movement-detail-dialog.tsx`) y reutiliza `MovementForm` en modo lectura; la edición abre `MovementEditDialog`. El listado de movimientos, el resumen y el detalle de cuenta comparten la modal a través de `detailId` en estado local y la pierden al recargar o al compartir la URL.

Las pantallas de Pagos, recurrencia y cuota ya usan un esquema propio de dos columnas, duplicado entre ellas; el detalle de recurrencia y el de cuota muestran sus datos con `InfoRow` y bordes. `formatShortDate` y `formatLongDate` conviven en `apps/web/src/lib/format.ts` y no hay una regla única de presentación.

## Goals / Non-Goals

**Goals:**

- Un patrón único de detalle navegable, enlazable y recargable, sin perder el contexto de la lista.
- Un bloque de dato y un esquema de columnas reutilizables por cualquier detalle.
- Un formato de fecha completo único para textos, con abreviaturas solo donde el espacio lo exige.

**Non-Goals:**

- No se convierte el alta de movimientos en página: la modal de alta se mantiene.
- No se añaden rutas de edición separadas: la edición ocurre dentro de `/movimientos/<id>`.
- No se toca el modelo de datos ni la sincronización.
- No se rediseñan las listas ni el resumen más allá de enlazar al detalle.

## Decisions

### Alto de la pantalla

Las columnas del detalle de movimiento miden el alto disponible de `[data-shell-scroll]` como en el panel de movimientos: en escritorio la fila ocupa ese alto, la tarjeta del calendario se estira para igualar la altura del detalle y su rejilla reparte las filas, y la tarjeta de detalle hace scroll interno si su contenido no cabe. En móvil apilan su altura natural.

### Ruta de página y estado

`/movimientos/[id]` es una ruta hija de `(app)` que resuelve el movimiento con `useMovement`, igual que `recurrencias/[id]` y `cuotas/[id]`. Si el id no existe o el movimiento se elimina, la pantalla muestra `StatePage` de tipo no encontrado con enlace a `/movimientos`, en lugar de cerrar una modal.

Alternativa descartada: mantener la modal y darle una URL con search params; obliga a gestionar el foco y el scroll del overlay y no permite compartir el enlace como una página.

### Edición en la página

Al pulsar «Editar» se abre `MovementDialog` en modo edición sobre la página, con el mismo formulario del alta y las acciones de guardar y cancelar. Al guardar, la consulta reactiva refresca el detalle; cancelar no cambia nada. Eliminar pide confirmación en un panel de la página y ofrece deshacer con el mismo toast que hoy. El detalle de movimiento no usa modal de lectura.

Alternativa descartada: una ruta `/movimientos/[id]/editar`; duplica la pantalla y separa la edición del contexto del detalle sin aportar nada al flujo actual.

### Saldo después del movimiento

Se añade a `packages/domain/src/accounts.ts` un cálculo puro del saldo de la cuenta tras un movimiento: suma el saldo inicial y los movimientos de la cuenta ordenados por fecha y, a igual fecha, por `createdAt` e `id`, hasta incluir el movimiento consultado. Es el mismo orden que ya usa `currentMonthMovements` para el saldo diario, así que la cifra coincide con el resumen y el detalle de cuenta.

Alternativa descartada: calcularlo en la vista con los movimientos ya cargados; rompe la regla de que los cálculos viven en `domain` y no garantiza el mismo orden que el saldo diario.

### Esquema de detalle compartido

`DetailColumns` (en `packages/ui/src/layout.tsx`) fija la rejilla `35 % / 65 %` en escritorio para las pantallas de calendario + detalle: Pagos, recurrencia, cuota y la nueva página de movimiento. Recibe la columna lateral por `aside`, una referencia opcional y clases para ambos lados, de modo que cada pantalla conserva su comportamiento sticky y su scroll.

`DetailField` es el bloque de dato: fondo hundido (`bg-surface-sunken`), etiqueta `text-ui-10` y valor `text-ui-12-strong`, ambos truncados. La rejilla usa dos columnas en móvil y como máximo tres en escritorio (`md:grid-cols-3`).

Alternativa descartada: bloques oscuros invertidos; rompen la continuidad con el resto de tarjetas y con el bloque de próximo pago.

La página de movimiento reutiliza el calendario de la cuenta en la columna lateral, con el día del movimiento seleccionado; los marcadores con el neto de cada día solo aparecen cuando el movimiento viene de una recurrencia o de un plan, y un movimiento suelto conserva únicamente su fecha. La columna derecha separa «Detalle» (cuenta, fecha, tipo, categoría, alta, autor y saldos antes y después) de «Contexto» (gasto y peso de la categoría en el mes, presupuesto, próximo cobro o cuota del vínculo y parte del gasto grupal), y añade «Ese día» con los movimientos de la misma fecha y su neto. Los saldos se calculan en `domain` con dos funciones simétricas para no duplicar el orden cronológico.

### Fechas completas

`formatLongDate` pasa a `d 'de' MMMM 'de' yyyy` y se usa en todo texto de fecha (detalles, filas, metadatos y formularios). `formatShortDate`, `formatDayMonth` y `formatWeekdayDate` se reservan para calendario, ejes y etiquetas compactas. El valor accesible de celdas y ejes sigue usando la fecha completa.

Alternativa descartada: dejar `formatLongDate` en `d MMM yyyy`; no cumple el formato pedido y mantiene la ambigüedad entre pantallas.

### Navegación lateral centrada

La lista `NavList` se envuelve en un contenedor flexible que la centra verticalmente entre el logotipo y el acceso al perfil; cada destino conserva su alineación y su ancho completo. La cabecera superior alternativa se queda como está: el usuario se refería a la sidebar.

## Risks / Trade-offs

- [Enlaces antiguos o marcadores a la modal dejan de funcionar] → No existían URLs de detalle; los accesos se actualizan y la ruta nueva es la única fuente.
- [El saldo tras el movimiento depende del orden de creación] → Se replica el orden ya usado por el saldo diario y se cubre con pruebas de movimientos del mismo día.
- [Bloques oscuros con importes largos] → Truncado con `min-w-0` y valor accesible completo en el enlace o el texto.
- [Cambiar `formatLongDate` afecta a muchas pantallas] → Se revisan las llamadas una a una y se dejan abreviaturas solo en calendario y ejes.
- [La rejilla auto-fit puede dejar una última fila descompensada] → Es aceptable en detalles; se revisan las longitudes reales de cada pantalla.

## Migration Plan

1. Añadir el cálculo de saldo y sus pruebas en `domain`.
2. Crear `DetailField`, ajustar `DetailColumns` y migrar los tres detalles existentes.
3. Crear la ruta y la pantalla de detalle de movimiento; actualizar los tres accesos y retirar `MovementDetailDialog`.
4. Unificar fechas y centrar la navegación lateral.
5. Ejecutar `typecheck`, `lint`, `test` y `build`; actualizar E2E y documentación.

Rollback: la retirada de la modal y la ruta nueva van en el mismo commit, así que revertir el commit devuelve el flujo anterior sin migraciones de datos.

## Open Questions

Ninguna.
