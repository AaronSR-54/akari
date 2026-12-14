# Tasks

## 1. Gramática compartida

- [x] 1.1 Crear `detail-tabs.tsx` con `SlidingTabs`, altura animada y panel accesible; cubrirlo en `test/apps/web/src/components/detail-tabs.test.tsx`.
- [x] 1.2 Crear `detail-row.tsx` y `metric.tsx` para filas planas y cifras destacadas; usarlos en los tres detalles.
- [x] 1.3 Ajustar `DetailTabs` para dejar aire entre el selector y el contenido y aplicar la columna fija con scroll propio en los tres detalles.
- [x] 1.4 Pasar Editar a la cabecera del calendario y retirarlo de la cabecera del importe en movimiento, recurrencia y plazos.

## 2. Detalle de movimiento

- [x] 2.1 Dejar la cabecera en importe único y la identidad en bloques dentro de Resumen: cuenta con icono, fecha y categoría.
- [x] 2.2 Implementar Resumen con métricas del mes, presupuesto opcional, reparto por categorías y nota.
- [x] 2.3 Implementar Historial con pagos de recurrencia/plan o últimos movimientos de la categoría, y Ese día condicional.
- [x] 2.4 Mover Eliminar a la modal de edición, volver al listado con deshacer y retirar la confirmación en página.
- [x] 2.5 Cubrir la página en `test/apps/web/src/components/pages/movement-detail.test.tsx` y `e2e/movement-detail.spec.ts`.

## 3. Detalle de recurrencia

- [x] 3.1 Sustituir el calendario compacto por `PaymentCalendar` con Calendario/Lista y próximos pagos; retirar «Próximos pagos» de Resumen.
- [x] 3.2 Dejar la cabecera en importe único e integrar la identidad (cuenta con icono, categoría y frecuencia) en Resumen.
- [x] 3.3 Mantener métricas, presupuesto y «En cifras»; Historial y Ese día condicional.
- [x] 3.4 Llevar Pausar/Reanudar y Finalizar a la modal de edición, retirar «Cambiar fecha» del calendario y editar la próxima fecha desde el formulario.
- [x] 3.5 Cubrir la página en `test/apps/web/src/components/pages/recurrence-detail.test.tsx` y `e2e/payments.spec.ts`.

## 4. Detalle de pago a plazos

- [x] 4.1 Adoptar la estructura compartida: importe total, columna fija con calendario y Editar, ancla de próxima cuota o plan finalizado.
- [x] 4.2 Colocar Progreso justo bajo el ancla y retirar «Detalle económico».
- [x] 4.3 Mostrar la identidad como cuenta con icono, frecuencia, primera y última cuota; Historial con la cápsula «Cuota N» a la izquierda de la fecha.
- [x] 4.4 Retirar el modal «Cambiar fecha base» y editar la primera cuota desde la modal del plan; conservar Reactivar en la cabecera cuando el plan está finalizado.
- [x] 4.5 Cubrir la página en `test/apps/web/src/components/pages/installment-detail.test.tsx`.

## 5. Calendario y helpers

- [x] 5.1 Cambiar el slot `actions` de `PaymentCalendar` por `onEdit` con el botón Editar en la cabecera; cubrirlo en `test/apps/web/src/components/payment-calendar.test.tsx`.
- [x] 5.2 Añadir el reparto por categorías y el mes anterior en `lib/movement-detail.ts` con sus pruebas.
- [x] 5.3 Ajustar `lib/recurrence-detail.ts` y `format.ts` para los totales y fechas completas/compactas; cubrirlo con pruebas.

## 6. Documentación y verificación

- [x] 6.1 Actualizar `docs/desarrollo/ui-design-system.md` con `Metric`, la gramática de detalle unificada, la columna fija y la acción Editar en el calendario.
- [x] 6.2 Actualizar E2E de movimiento, pagos, cuentas/movimientos y selector de fecha para la nueva estructura y las fechas completas/compactas.
- [x] 6.3 Ejecutar `npm run typecheck`, `npm run lint`, `npm run build` y el E2E de los detalles; dejar en verde lo que depende del change.

## Workflow follow-up

- Archivar el change y ejecutar `kan-sync done` solo tras una petición explícita.
- Tras confirmar el merge, ejecutar `node scripts/kan-sync.mjs cleanup movement-payment-detail`.
