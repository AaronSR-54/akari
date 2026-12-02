# Tasks

## 1. Avisos de pago navegables

- [x] 1.1 Asignar `href` a los avisos de cuota y recurrencia (`/cuotas/<id>`, `/recurrentes/<id>`) y ajustar sus acciones a apertura; cubrir con pruebas de `buildNotifications` que el destino es correcto y que el pago no se ejecuta al construir el aviso.
- [x] 1.2 Convertir las filas de pago del panel en enlaces, añadir el pie «Ver todos los pagos» a `/pagos`, retirar el pago desde la fila y eliminar el hook `useNotificationPayments`; actualizar `notifications-panel.test.tsx` y `app-shell.tsx`.
- [x] 1.3 Añadir «Registrar cuota» junto al importe del detalle de plan y «Registrar pago» en el de recurrencia, con una confirmación previa que muestra importe y fecha y permite elegir «Hoy» (por defecto) o la fecha programada; no mostrarlos en planes finalizados ni recurrencias pausadas. Cubrir con pruebas de componente que no se registra nada hasta confirmar, que se usa la fecha elegida y que después se invoca el caso de uso.

## 2. Tarjeta de Pagos siempre en el resumen

- [x] 2.1 Renderizar siempre `UpcomingInstallments` bajo Cuentas, con estado vacío y el enlace «Ver todos los pagos»; actualizar `dashboard.test.tsx` para cubrir el caso sin planes activos.
- [x] 2.2 Añadir al E2E del resumen la comprobación de la tarjeta con estado vacío y su enlace a `/pagos`.

## 3. Escala proporcional de la gráfica

- [x] 3.1 Calcular el rango de `MonthBalance` con el cero incluido cuando el saldo es positivo, manteniendo el máximo en el borde superior; cubrir con pruebas de que una bajada pequeña no llega al borde inferior y de que el máximo sigue tocando arriba.
- [x] 3.2 Añadir al E2E del resumen un caso con saldo alto y gasto pequeño que compruebe que la línea no cae hasta el fondo.

## 4. Título de página estable

- [x] 4.1 Sustituir la mutación de `document.title` por un `<title>` de React 19 en `PageTitle`, con un `MutationObserver` de respaldo; cubrir con pruebas de componente que queda por delante del título por defecto y que se recupera si Next lo sobrescribe.
- [ ] 4.2 Dejar el E2E de deep links con la doble comprobación del título de la cuenta; se ejecutará cuando la persona lo pida.

## 5. Pruebas independientes del mes

- [x] 5.1 Fijar el reloj en `services.test.ts` con `vi.setSystemTime` y restaurarlo después de cada prueba; verificar que la suite completa pasa en el día actual.
- [x] 5.2 Revisar las pruebas de campos, pagos, calendario y E2E que ya fijan su fecha y confirmar que no queda ninguna dependencia del mes real.

## 6. Verificación e integración

- [x] 6.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` en el worktree y corregir cualquier fallo.
- [x] 6.2 Revisar el diff completo, confirmar que no se tocan `docs/diseno/`, `design/` ni `openspec/specs/diseno/*`, y dejar el frontal de revisión listo.

## Workflow follow-up

- El archivado y la PR se harán solo cuando la persona lo pida explícitamente.
- El E2E se ejecutará cuando la persona lo pida; mientras tanto se deja actualizado y listo.
