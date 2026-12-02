# Proposal

## Why

Los avisos de pago no llevan al detalle del plan ni de la recurrencia y obligan a pagar en el propio panel. Al mismo tiempo, el resumen esconde «Próximas cuotas» cuando no hay planes, así que `/pagos` queda sin un punto de entrada visible en el dashboard. Además, la gráfica del saldo reescala su eje al mínimo y máximo del mes, por lo que un gasto de 5 € sobre 1.000 € parece una caída de todo el alto en lugar de una variación proporcional.

## What Changes

- Los avisos de pago enlazan a su contexto: las cuotas a `/cuotas/<id>` y las recurrencias a `/recurrentes/<id>`. El panel añade un enlace «Ver todos los pagos» a `/pagos` y deja de registrar pagos en la propia fila.
- Los detalles de plan y de recurrencia incorporan una acción para registrar la cuota o el pago, de modo que la acción directa no se pierde al cambiar la navegación del aviso.
- El resumen renderiza siempre la tarjeta «Próximas cuotas» bajo Cuentas. Sin planes activos muestra un estado vacío explicativo y el enlace a `/pagos`.
- La gráfica del saldo (resumen y detalle de cuenta) escala desde cero cuando el saldo es positivo, manteniendo el punto más alto en el borde superior. Así las variaciones pequeñas se dibujan proporcionalmente al saldo y no ocupan toda la altura.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/avisos`: los avisos de pago abren el detalle correspondiente y el panel ofrece la salida a `/pagos`; el registro manual pasa al detalle.
- `producto/dashboard-hero`: la tarjeta «Próximas cuotas» se renderiza también sin planes activos, con estado vacío y enlace a Pagos; la escala de la gráfica pasa a ser proporcional al saldo.
- `producto/finanzas-personales`: los detalles de recurrencia y plan permiten registrar el pago/cuota desde la propia página.

## Impact

- `packages/domain/src/notifications.ts` y sus pruebas: destinos de los avisos de pago.
- `apps/web/src/components/shell/notifications-panel.tsx`, `app-shell.tsx` y eliminación del hook de pago desde avisos.
- `apps/web/src/components/pages/dashboard.tsx`, `upcoming-installments.tsx`, `installment-detail.tsx` y `recurrence-detail.tsx`.
- `packages/ui/src/month-balance.tsx` y sus pruebas.
- Pruebas de componente y E2E de avisos, resumen, pagos y gráfica.
