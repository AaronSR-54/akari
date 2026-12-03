# Design

`useCategorySettings` recibe `onClose` y devuelve estado, selección, uso y
acciones. Conserva los mismos mensajes de `toast`, el mismo reset al cerrar y la
misma validación del nombre. `categoryUsage` compara nombres sin mayúsculas ni
espacios.

`lib/payment-calendar.ts` mantiene los tipos públicos y reproduce:

- `paymentDayBadges`: importes, tono por estado y detalle del día.
- `paymentCalendarInitialDate`: pago del mes más cercano o siguiente pendiente.
- `paymentCalendarUpcoming`: solo pendientes desde hoy.
- `paymentCalendarPage`: página segura y recorte.

El componente reexporta `PaymentCalendarEntry`, `PaymentCalendarStatus` y
`paymentDayBadges` para no romper imports ni pruebas existentes.

## Riesgos

El riesgo es cambiar la fecha seleccionada inicial o el tono de un día. Las
pruebas nuevas fijan ambos y las existentes del calendario siguen cubriendo la
navegación, la lista y los marcadores.
