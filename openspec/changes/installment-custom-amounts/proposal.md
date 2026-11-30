# Proposal

## Why

Los pagos a plazos reales no siempre reparten el importe en cuotas iguales: hay compras con una entrada inicial distinta y préstamos cuya última cuota es mayor o menor. Hoy el plan solo admite reparto equitativo, así que el progreso, el pendiente y el calendario no cuadran con lo que se paga de verdad.

## What Changes

- Añadir al plan de cuotas dos importes opcionales: **entrada** (primera cuota) y **pago final** (última cuota), ambos dentro del importe total y del número de cuotas.
- Calcular las cuotas intermedias repartiendo lo que queda entre la entrada, el pago final y el total, sin perder céntimos.
- Añadir al formulario un selector de reparto **Equitativo / Personalizado** y mostrar a la vez todos los datos: importe total, entrada, pago final, importe de cada cuota, número de cuotas y fechas.
- Sustituir el selector «¿Qué datos recuerdas?» por una nota de ayuda que explique que, con al menos dos de los campos, el resto se calcula automáticamente, y añadir una explicación emergente en las pestañas de reparto.
- Mostrar los importes reales de cada cuota en el detalle, el calendario y la próxima cuota, y conservarlos al editar el plan.
- Sincronizar los dos importes nuevos con Supabase mediante columnas opcionales y una migración SQL.
- Añadir un **capital financiado** opcional (lo que costaría sin intereses) y mostrar los **intereses** como diferencia con el importe total, con su porcentaje sobre el capital.
- Rellenar automáticamente el resto de campos al cambiar la cuota, el número de cuotas o la fecha de la última cuota.
- Permitir que la última cuota caiga en una fecha explícita fuera de la cadencia, contándola como cuota final adicional.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/finanzas-personales`: el alta de un plan de plazos admite entrada, pago final y capital financiado; el detalle, el progreso y el calendario reflejan importes por cuota no equitativos y los intereses calculados.

## Impact

- `packages/domain`: `InstallmentPlan`, `resolveInstallmentPlanInput`, `installmentAmounts`, `installmentInterest`, `nextInstallment`, servicios de alta y edición y sus pruebas.
- `packages/data`: mapeo de sincronización de planes y migración de la tabla remota `installment_plans`.
- `apps/web`: formulario de plan de plazos, modal, detalle, resumen de importes e intereses y pruebas de componente y E2E.
- `supabase/migrations`: columnas `down_payment_minor`, `final_payment_minor` y `principal_minor`.
- Sin cambios de esquema local en IndexedDB: son propiedades opcionales del documento existente.
