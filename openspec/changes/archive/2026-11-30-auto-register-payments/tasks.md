# Tasks

## 1. Dominio: registro automático

- [x] 1.1 Añadir `Settings.autoRegisterPayments` y el helper `autoRegisterPaymentsEnabled` (ausente = activo) en `packages/domain/src/types.ts`, y comprobar con una prueba unitaria que `undefined` y `true` activan y `false` desactiva.
- [x] 1.2 Extraer `paymentMovementId` para recurrencias y cuotas y usarlo en `payRecurrence` y `registerInstallment`, verificando que las pruebas existentes de ambos casos siguen pasando.
- [x] 1.3 Implementar `registerDuePayments(repositories, { today })` con recuperación de atrasos, tope de 500 ocurrencias, exclusión de pausadas/finalizadas/completadas/cuentas archivadas y una sola transacción, y exportarlo desde `packages/domain/src/index.ts`.
- [x] 1.4 Añadir pruebas de `registerDuePayments` para ocurrencia de hoy, atrasos múltiples, ingreso recurrente, fecha futura, pausada, plan finalizado/completado, cuenta archivada, finalización por `endDate`, y segunda ejecución sin duplicados; verificar con `npm test`.
- [x] 1.5 Incluir las recurrencias vencidas en `upcomingPayments` y en los avisos, con título «Pago vencido» y estilo de aviso, y cubrirlo con pruebas de dominio y del panel.

## 2. Datos de ejemplo

- [x] 2.1 Ajustar `demoInstallments` en `packages/data/src/seed.ts` (Portátil, Móvil y Sofá) para que ninguna cuota esté vencida en la fecha del E2E, y verificar cargando la demo que el panel «Próximas cuotas» no cambia solo al abrir.

## 3. Web: disparador y ajuste

- [x] 3.1 Crear `apps/web/src/components/shell/use-auto-register-payments.ts` con disparo al estar listo, al volver a la pestaña, al pasar la nube a `idle` y al cambiar el día, con guarda de concurrencia y errores silenciosos.
- [x] 3.2 Montar el hook en `AppShellInner` y verificar con una prueba de hook que llama a `registerDuePayments` con el ajuste activo y no lo hace con `false`, y que reacciona a `visibilitychange`.
- [x] 3.3 Añadir el interruptor «Registro automático de pagos» en `apps/web/src/components/pages/settings.tsx` con descripción del modo manual y comprobar que persiste tras recargar.
- [x] 3.4 Adaptar el texto de ayuda del alta de recurrencias según el ajuste (automático o desde el aviso) y verificar el cambio en el formulario.

## 4. Documentación

- [x] 4.1 Actualizar `docs/desarrollo/arquitectura.md` con el flujo de registro automático, los disparadores, el ajuste local y la relación con los avisos.

## 5. Integración y E2E

- [x] 5.1 Actualizar `e2e/payments.spec.ts`, `e2e/dashboard.spec.ts` y `e2e/shell.spec.ts` al nuevo estado de la demo y añadir una prueba de que un pago vencido aparece como movimiento sin tocar los avisos.
- [x] 5.2 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir lo que falle.

## Workflow follow-up

- Ejecutar `npm run e2e` cuando la persona lo pida.
- Archivar el change y abrir la PR cuando la persona lo pida.
