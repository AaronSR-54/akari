# Tasks

## 1. Modelo y cálculo en el dominio

- [x] 1.1 Añadir `downPaymentMinor` y `finalPaymentMinor` opcionales a `InstallmentPlan` y verificar que `npm run typecheck` acepta los planes existentes sin cambios.
- [x] 1.2 Extender `resolveInstallmentPlanInput` con entrada y pago final, incluyendo derivación del total, número de cuotas e importe habitual, y validar las combinaciones de datos; cubrir con pruebas en `packages/domain/src/recurrence.test.ts`.
- [x] 1.3 Hacer que `installmentAmounts` respete los extremos, reparta céntimos entre las cuotas intermedias y caiga al reparto equitativo ante datos incoherentes; cubrir con pruebas de reparto, plan de dos cuotas y sumas exactas.
- [x] 1.4 Propagar los extremos en `createInstallmentPlan` y `updateInstallmentPlan` con validación de importes y de cuotas ya pagadas; cubrir con pruebas en `packages/domain/src/services.test.ts`.

## 2. Sincronización y migración remota

- [x] 2.1 Mapear `down_payment_minor` y `final_payment_minor` en `toRemoteRow`/`fromRemoteRow` y actualizar las pruebas de ida y vuelta en `packages/data/src/sync/mapping.test.ts`.
- [x] 2.2 Crear `supabase/migrations/<timestamp>_installment_custom_amounts.sql` con las dos columnas `bigint` anulables y sus comprobaciones de positividad; verificar que el SQL es idempotente y sigue el patrón de las migraciones existentes.

## 3. Formulario y detalle

- [x] 3.1 Poner las pestañas «Equitativo/Personalizado» con ayuda al pasar el ratón, mostrar una nota de ayuda y alinear los campos en parejas: fechas, número de cuotas y cuotas pagadas debajo, importes con el capital encima del total y los intereses a la derecha del total, y la frecuencia al final; actualizar el resumen.
- [x] 3.2 Inicializar y guardar los extremos al crear y editar planes, sin perder el progreso, y cubrir la interacción en `apps/web/src/components/forms/installment-plan-form.test.tsx`.
- [x] 3.3 Mostrar entrada y pago final en el detalle del plan cuando existan y verificar que próxima cuota, progreso y calendario usan los importes reales; añadir la prueba correspondiente en `apps/web/src/components/pages/installment-detail.test.tsx`.

## 4. Integración y verificación

- [x] 4.1 Añadir un E2E en `e2e/payments.spec.ts` que cree un plan con entrada y pago final y compruebe el resumen, el detalle y los importes del calendario.
- [x] 4.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo.

## 5. Capital e intereses

- [x] 5.1 Añadir `principalMinor` al plan, validarlo contra el importe total y exponer `installmentInterest` con los intereses y su porcentaje.
- [x] 5.2 Añadir el campo «Capital financiado», la vista previa de intereses y el resumen al formulario; cubrirlo con pruebas de componente.
- [x] 5.3 Mostrar capital e intereses en el detalle, sincronizarlos con `principal_minor` y añadir la columna a la migración SQL.
- [x] 5.4 Verificar con `typecheck`, `lint`, `test` y `build`.
- [x] 5.5 Rellenar automáticamente importe total, número de cuotas y última fecha al cambiar cuota, cuotas, primera fecha o fecha de fin, sin sobrescribir el campo que se edita; cubrirlo con pruebas de formulario.
- [x] 5.6 Avisar en vivo cuando el capital supera el importe total, indicando cuánto falta por cubrir y bloqueando el guardado.

## 6. Fecha final fuera de cadencia

- [x] 6.1 Añadir `lastDueDate` al plan y hacer que `installmentDueDate` lo use en la última cuota.
- [x] 6.2 Contar la fecha de fin fuera de cadencia como cuota final adicional y guardarla al crear o editar.
- [x] 6.3 Sincronizar `last_due_date`, añadir la columna a la migración y cubrir el rango 29 nov → 10 feb con pruebas.
- [x] 6.4 Verificar con `typecheck`, `lint`, `test` y `build`.
