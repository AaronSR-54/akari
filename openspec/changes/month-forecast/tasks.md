# Tasks

## 1. Dominio del planificador

- [x] 1.1 Crear en `packages/domain` el módulo puro del plan mensual: tipos de ocurrencia y estado, cálculo de ocurrencias de recurrencias y cuotas dentro de un mes, totales de gastos, ingresos y neto por divisa, y rango navegable de meses; exportarlo desde el índice del paquete y verificar que `npm run typecheck` compila.
- [x] 1.2 Implementar la detección del movimiento vinculado por `paymentMovementId` con respaldo por entidad y fecha, y la marca de «siguiente ocurrencia accionable» por entidad; verificar con pruebas unitarias que cubren identificador determinista, respaldo por fecha y ausencia de movimiento.
- [x] 1.3 Añadir pruebas del selector para mes actual, mes pasado, mes futuro, recurrencia semanal y anual, cuota con entrada y pago final, recurrencia pausada, plan finalizado o completado, cuenta archivada, varias divisas y mes fuera de rango; verificar con `npm test -- packages/domain`.

## 2. Pantalla del planificador

- [x] 2.1 Crear la ruta `/(app)/planificador` con su título de página y metadatos, y registrar `/planificador` en `routeTitles`; verificar que `/planificador` renderiza la pantalla y que `page-title.test.ts`/`nav.test.ts` siguen pasando.
- [x] 2.2 Implementar la pantalla del planificador con lectura de `?mes`, validación y acotado del mes, navegación anterior/siguiente/actual y URL actualizada con `router.replace`; verificar con pruebas de componente de navegación y deep link.
- [x] 2.3 Componer la cabecera del mes con la previsión de gastos, ingresos y neto por divisa, y la tarjeta destacada del mes siguiente con sus importes; verificar con pruebas de componente los totales, la separación de ingresos y el caso de varias divisas.
- [x] 2.4 Construir el listado mensual de ocurrencias con concepto, cuenta, fecha, importe, tipo y estado pagado/pendiente/vencido, el historial de meses pasados y el estado vacío con enlace a `/pagos`; verificar con pruebas de componente y `jest-axe` sin violaciones.
- [x] 2.5 Añadir la acción «Marcar pagado» solo a la siguiente ocurrencia pendiente, conectada a `payRecurrence` o `registerInstallment`, con estado ocupado, toast de confirmación y recarga por `useLiveQuery`; verificar con pruebas de componente que las ocurrencias posteriores no muestran la acción y que el pago registra el movimiento esperado.
- [x] 2.6 Añadir los accesos al planificador desde la cabecera de `/pagos` y desde el resumen, manteniendo la navegación principal con cuatro destinos y la geometría de la barra móvil; verificar con pruebas de las pantallas y de `nav.test.ts`.

## 3. Movimiento vinculado

- [x] 3.1 Soportar `?movimiento=<id>` en el listado de movimientos para abrir `MovementDetailDialog`, conservando `?cuenta=` y el estado normal si el identificador no existe; verificar con pruebas de componente de deep link, identificador inexistente y combinación con filtro de cuenta.
- [x] 3.2 Enlazar cada ocurrencia pagada del planificador a `/movimientos?movimiento=<id>` y verificar en pruebas que el enlace incluye el identificador del movimiento detectado.

## 4. Documentación y E2E

- [x] 4.1 Documentar en `docs/desarrollo/arquitectura.md` la ruta `/planificador`, la previsión, el historial, el marcado, los límites del historial y el deep link `?movimiento=`; verificar que el documento describe el comportamiento implementado sin contradicciones.
- [x] 4.2 Escribir el escenario E2E del planificador: abrir el mes actual, navegar al mes siguiente, comprobar la previsión, marcar un pago pendiente y abrir el movimiento vinculado; dejar el spec listo sin ejecutar `npm run e2e` hasta que se pida.

## 5. Verificación

- [x] 5.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [x] 5.2 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: mes actual, mes anterior, mes siguiente, estado vacío, marcado de pago y enlace al movimiento; verificar que no hay desbordes ni cambios en la navegación principal.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
