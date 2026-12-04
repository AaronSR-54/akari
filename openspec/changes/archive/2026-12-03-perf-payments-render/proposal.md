# Proposal

## Why

La medición base deja `/pagos` como el punto caliente: LCP de 456–462 ms y una
tarea larga de 226–265 ms, el doble que el resto de rutas. El change
`refactor-web-screens` sacó la lógica a módulos puros, pero dejó dos costes
algorítmicos intactos:

- `groupPaymentsByMonth` y `paymentDayBadges` copian el array acumulado en cada
  entrada (`[...(map.get(key) ?? []), entry]`), lo que convierte la agrupación
  en cuadrática respecto al número de pagos del mismo mes.
- `PaymentRow` no está memorizada y `payments.tsx` repite cuatro veces el mismo
  bloque de sección; abrir o cerrar un diálogo vuelve a renderizar todas las
  filas.

Además `buildPaymentSchedule` recalcula la etiqueta de frecuencia y el nombre de
cuenta dentro del bucle de cada ocurrencia, cuando dependen solo de la
recurrencia o del plan.

## What Changes

- Agrupar por mes y por día con un `push` sobre el array existente en lugar de
  copiarlo en cada entrada.
- Extraer `PaymentSection` y `PaymentRow` a
  `apps/web/src/components/payment-list.tsx`, memorizar la fila y reutilizar la
  sección en los cuatro bloques de la pantalla.
- Calcular una vez por recurrencia la etiqueta de frecuencia y el nombre de
  cuenta en `buildPaymentSchedule`.
- Añadir pruebas de equivalencia (mismo orden y mismos totales) y de la
  estructura de la lista.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. No cambia el contenido, las rutas ni los `data-*`; `.openspec.yaml`
declara `skip_specs: true`.

## Impact

- `apps/web/src/lib/payments.ts`, `apps/web/src/components/payment-calendar.tsx`,
  `apps/web/src/components/pages/payments.tsx`, nuevo
  `apps/web/src/components/payment-list.tsx`.
- Pruebas en `test/apps/web/src/lib/payments.test.ts` y
  `test/apps/web/src/components/pages/payments.test.tsx`.
- Sin dependencias nuevas. Fuera de alcance: lecturas de IndexedDB, que van en
  `perf-data-reads`.
