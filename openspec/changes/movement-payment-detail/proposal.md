# Proposal

## Why

Los tres detalles de pago —movimiento, recurrente y pago a plazos— habían evolucionado por separado: el de plazos seguía con otra jerarquía y los otros dos acumulaban acciones repartidas, bloques de identidad fuera de contexto y pestañas que no siempre tenían contenido. Con el calendario ya presente en Pagos y Recurrentes, conviene una sola gramática de detalle que deje siempre visible el importe y el calendario, y que reserve la columna derecha para el contenido que sí cambia.

## What Changes

- **Gramática común en los tres detalles**: importe en la cabecera, columna izquierda fija con el calendario y la acción Editar en su cabecera, y columna derecha con scroll propio. El ancla en `accent/soft` vive dentro de la tarjeta derecha.
- **Identidad dentro de Resumen**: cuenta, fecha/categoría/frecuencia en bloques hundidos, sin título propio y sin el bloque «Tipo», que ya está en el importe y el contexto.
- **Detalle de movimiento**: ancla saldo antes → movimiento → saldo después; Resumen con métricas del mes, reparto por categorías y nota; Historial con los pagos de la recurrencia o plan, o con los últimos movimientos de la categoría; Ese día solo cuando hay otros movimientos. El borrado vive en Editar y vuelve al listado con deshacer.
- **Detalle de recurrente**: calendario de pagos con Calendario/Lista y próximos pagos; ancla del próximo pago con su CTA; Resumen con identidad, métricas y «En cifras» (coste anual, pagos registrados, pagado este año y media); Historial; Ese día. La fecha se edita desde Editar; Pausar/Reanudar y Finalizar viven en la modal de edición.
- **Detalle de pago a plazos**: importe total como cifra principal; ancla de próxima cuota (o plan finalizado/completado) con registrar cuota; Progreso justo debajo; Resumen con identidad (cuenta, frecuencia, primera y última cuota); Historial de cuotas pagadas con la cápsula «Cuota N» a la izquierda de la fecha. Se retira «Detalle económico». Editar sustituye a «Cambiar fecha» en el calendario y la primera cuota se ajusta en la modal.
- **Selector `DetailTabs`**: Resumen, Historial y Ese día cuando aplica, con altura animada y sin pestañas vacías.
- **Documentación y pruebas**: actualizar la referencia de UI, las pruebas de componente y los E2E de movimiento, recurrencia y plazos.

Sin cambios de modelo, esquema, migraciones, sincronización ni dominio. El detalle de plazos deja de quedar fuera del alcance para compartir la misma estructura.

## Capabilities

### New Capabilities

Ninguna. El comportamiento encaja en capacidades existentes.

### Modified Capabilities

- `producto/finanzas-personales`: cambia la jerarquía y el contenido de los detalles de movimiento, recurrencia y pago a plazos; se unifican la identidad, el historial, el reparto del mes y las acciones de edición.
- `producto/componentes`: se añade la gramática de detalle compartida (importe, columna fija de calendario, acciones en la cabecera del calendario, identidad en bloques y filas planas) y el catálogo de `Metric`, `DetailTabs` y `DetailRow`.

## Impact

- `apps/web/src/components/pages/movement-detail.tsx`
- `apps/web/src/components/pages/recurrence-detail.tsx`
- `apps/web/src/components/pages/installment-detail.tsx`
- `apps/web/src/components/payment-calendar.tsx`
- `apps/web/src/components/movement-dialog.tsx`
- `apps/web/src/components/recurrence-dialog.tsx`
- `apps/web/src/components/detail-tabs.tsx`, `detail-row.tsx`, `metric.tsx`
- `apps/web/src/lib/movement-detail.ts`, `recurrence-detail.ts`, `format.ts`
- `test/apps/web/src/components/pages/*`: movimiento, recurrencia y plazos
- `test/apps/web/src/components/payment-calendar.test.tsx`, `detail-tabs.test.tsx`
- `e2e/movement-detail.spec.ts`, `e2e/payments.spec.ts`, `e2e/accounts-movements.spec.ts`, `e2e/date-picker.spec.ts`
- `docs/desarrollo/ui-design-system.md`
- Sin cambios de esquema, migraciones, dependencias ni API.
