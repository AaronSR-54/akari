# Tasks

## 1. Dominio del registro automático

- [x] 1.1 Añadir helpers puros para calcular la primera ocurrencia igual o posterior a una fecha y para contar cuotas vencidas antes de una fecha, con topes de seguridad; verificar con pruebas unitarias de fechas iguales, anteriores y posteriores, frecuencias semanal, mensual y anual, y listas vacías.
- [x] 1.2 Hacer que `registerDuePayments` salte las ocurrencias anteriores al alta: en recurrencias avanza `nextDate` sin crear movimiento y en planes avanza `paidInstallments` sin crear movimiento; verificar con pruebas de plan creado hoy con primera cuota de hace dos años, recurrencia creada hoy con próxima fecha pasada, ocurrencia del mismo día del alta y entidad creada antes de los atrasos (la recuperación sigue funcionando).
- [x] 1.3 Revisar los topes de ocurrencias y la interacción con `endDate`, planes finalizados o completados y cuentas archivadas; verificar que no se crean duplicados ni bucles y que las pruebas existentes de exclusiones siguen pasando.

## 2. Alta y edición de entidades

- [x] 2.1 Ajustar `createInstallmentPlan` para que las cuotas anteriores al alta cuenten como pagadas aunque no se indiquen, respetando un `paidInstallments` mayor y la validación de cuotas fuera de rango; verificar con pruebas de plan nuevo con primera cuota pasada, plan nuevo normal y plan con cuotas pagadas explícitas.
- [x] 2.2 Ajustar el alta de recurrencias, incluida la repetición de un movimiento, y la edición para que una próxima fecha anterior al alta avance a la primera ocurrencia igual o posterior al alta; verificar con pruebas de alta, edición y recurrencia con fecha de fin anterior.
- [x] 2.3 Actualizar el texto de ayuda de «Cuotas ya pagadas» y del alta de recurrencias para explicar que las cuotas anteriores al alta no generan movimientos; verificar con las pruebas de los formularios y que los textos siguen siendo accesibles.
- [x] 2.4 Pasar el reloj de la app (`appNow()`) a las altas de planes, recurrencias y repeticiones para que el corte use el mismo día que muestra la interfaz en demo y E2E; verificar con las pruebas de los formularios y los E2E de plan con entrada y pago final y de recurrencia vencida.

## 3. Documentación y E2E

- [x] 3.1 Documentar en `docs/desarrollo/arquitectura.md` el corte por día de alta, el avance sin movimientos y la recuperación de atrasos posteriores al alta; verificar que el documento coincide con el comportamiento implementado.
- [x] 3.2 Escribir el escenario E2E de plan creado hoy con cuotas de hace dos años, recurrencia con próxima fecha pasada y comprobación de que el historial solo contiene las ocurrencias desde el alta; dejar el spec listo sin ejecutar `npm run e2e` hasta que se pida.
- [x] 3.3 Añadir al seed demo el plan «Coche» dado de alta hoy con las cuotas anteriores contadas como pagadas y sin movimientos, subir `DEMO_SEED_VERSION` y actualizar el orden esperado de «Próximas cuotas» en el E2E del dashboard; verificar con `packages/data/src/seed.test.ts`.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo introducido por el cambio hasta que los cuatro comandos terminen correctamente.
- [ ] 4.2 Revisar el frontal con `npm run preview:worktree` en escritorio y móvil: alta de plan con fecha pasada, progreso inicial, próxima cuota, alta de recurrencia con fecha pasada y ausencia de movimientos anteriores; verificar que no hay desbordes ni regresiones visuales.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
