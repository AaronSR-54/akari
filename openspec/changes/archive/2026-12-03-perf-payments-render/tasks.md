# Tasks

> **Modo de trabajo:** cada tarea conserva el resultado visible y se cierra con
> `typecheck` y `test`. La medición final se hace al terminar el change.

## 1. Proyección lineal

- [x] 1.1 Cambiar `groupPaymentsByMonth` a `push` sobre el grupo existente y añadir una prueba con 60 entradas en el mismo mes que compare orden y totales contra el resultado esperado.
- [x] 1.2 Cambiar `paymentDayBadges` para reutilizar el acumulador del día (`items.push`, `currencies.set`) sin clonar mapas ni arrays; probar la precedencia de tonos y los totales multidivisa.
- [x] 1.3 En `buildPaymentSchedule`, resolver una vez por recurrencia y por plan el nombre de cuenta y la etiqueta de frecuencia; añadir prueba de que `meta` no cambia.

## 2. Lista de pagos

- [x] 2.1 Crear `apps/web/src/components/payment-list.tsx` con `PaymentRow` memorizada, `PaymentMonthSection` y `PaymentStatusSection`, conservando `aria-label`, `data-recurrence`, `data-installment-plan`, `data-month-total` y el markup de cabecera.
- [x] 2.2 Cablear `pages/payments.tsx` para usar las secciones y eliminar las cuatro copias; comprobar que la prueba de pantalla sigue pasando sin cambios de aserciones.

## 3. Cierre

- [x] 3.1 Ejecutar `typecheck`, `lint`, `test` y `build`.
- [x] 3.2 Medir `/pagos` con `npm run perf:baseline -- --no-build` y anotar LCP y tarea larga en `docs/desarrollo/rendimiento-base.md`, indicando la varianza observada.
