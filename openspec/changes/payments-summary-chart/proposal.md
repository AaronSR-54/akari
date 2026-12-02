# Proposal

## Why

Los avisos de pago no llevan al detalle del plan ni de la recurrencia y obligan a pagar en el propio panel. Al mismo tiempo, el resumen esconde «Próximas cuotas» cuando no hay planes, así que `/pagos` queda sin un punto de entrada visible en el dashboard. Además, la gráfica del saldo reescala su eje al mínimo y máximo del mes, por lo que un gasto de 5 € sobre 1.000 € parece una caída de todo el alto en lugar de una variación proporcional. La suite de pruebas todavía depende del mes real en algunas fechas de ejemplo, y el título del documento puede quedarse en el valor por defecto tras una carga o navegación lenta.

## What Changes

- Los avisos de pago enlazan a su contexto: las cuotas a `/cuotas/<id>` y las recurrencias a `/recurrentes/<id>`. El panel añade un enlace «Ver todos los pagos» a `/pagos` y deja de registrar pagos en la propia fila.
- Los detalles de plan y de recurrencia incorporan una acción para registrar la cuota o el pago, de modo que la acción directa no se pierde al cambiar la navegación del aviso.
- El resumen renderiza siempre la tarjeta «Próximos pagos» bajo Cuentas, combinando planes de plazos y recurrentes de gasto ordenados por próxima fecha. Las recurrentes no llevan barra de progreso; en los planes, el texto del progreso alterna entre fracción, cuotas restantes e importe pagado al pulsarlo. La línea de cuotas restantes e importe pendiente desaparece y solo queda la próxima fecha e importe. Sin pagos activos muestra un estado vacío explicativo y el enlace a `/pagos`.
- La gráfica del saldo (resumen y detalle de cuenta) escala desde cero cuando el saldo es positivo, manteniendo el punto más alto en el borde superior. Así las variaciones pequeñas se dibujan proporcionalmente al saldo y no ocupan toda la altura.
- El título del documento se renderiza como `<title>` de React 19 y no se muta a mano, para que Next no lo devuelva al valor por defecto después de hidratar o navegar.
- Las pruebas de dominio fijan el reloj a una fecha determinista, igual que ya hacen las de campos y pagos, para que la suite pase en cualquier día del año.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/avisos`: los avisos de pago abren el detalle correspondiente y el panel ofrece la salida a `/pagos`; el registro manual pasa al detalle.
- `producto/dashboard-hero`: la tarjeta «Próximas cuotas» se renderiza también sin planes activos, con estado vacío y enlace a Pagos; la escala de la gráfica pasa a ser proporcional al saldo.
- `producto/finanzas-personales`: los detalles de recurrencia y plan permiten registrar el pago/cuota desde la propia página.
- `producto/shell-web`: el título del documento se mantiene estable tras la hidratación y las navegaciones profundas.

## Impact

- `packages/domain/src/notifications.ts` y sus pruebas: destinos de los avisos de pago.
- `apps/web/src/components/shell/notifications-panel.tsx`, `app-shell.tsx` y eliminación del hook de pago desde avisos.
- `apps/web/src/components/pages/dashboard.tsx`, `upcoming-installments.tsx`, `installment-detail.tsx` y `recurrence-detail.tsx`.
- `packages/ui/src/month-balance.tsx` y sus pruebas.
- `apps/web/src/components/page-title.tsx` y sus pruebas.
- `packages/domain/src/services.test.ts` y el resto de pruebas dependientes del calendario.
- Pruebas de componente y E2E de avisos, resumen, pagos, gráfica y título.
