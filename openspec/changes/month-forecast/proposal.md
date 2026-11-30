# Proposal

## Why

`/pagos` ya proyecta los próximos doce meses, pero no permite revisar qué se pagó en meses anteriores ni separar la previsión del mes siguiente entre gastos e ingresos. Tampoco hay un lugar donde marcar un pago previsto y comprobar que su movimiento queda vinculado.

## What Changes

- **Nueva ruta `/planificador`**: pantalla independiente de `/pagos`, con navegación por meses (anteriores, actual y siguientes) y estado en la URL mediante `?mes=YYYY-MM` para conservar enlaces directos.
- **Previsión mensual**: para el mes seleccionado se muestran los cobros previstos de recurrencias y planes, con el total de gastos, el total de ingresos y el neto por divisa. Una tarjeta destacada resume la previsión del mes siguiente.
- **Revisión de meses anteriores**: los meses pasados muestran los movimientos ya vinculados a recurrencias y planes. La ocurrencia pendiente más antigua de cada entidad aparece como vencida si su fecha ya pasó.
- **Marcar un pago previsto**: la ocurrencia pendiente más antigua de cada recurrencia o plan se puede marcar como pagada desde el planificador. Se crea el movimiento con la fecha real del marcado y queda vinculado a la recurrencia o al plan; si ese movimiento ya existe, se reutiliza y no se duplica.
- **Movimiento vinculado**: cada pago pagado enlaza al movimiento registrado mediante un deep link nuevo a `/movimientos?movimiento=<id>`.
- **Entradas**: el planificador se abre desde `/pagos` y desde el resumen, sin añadir un quinto destino a la navegación principal ni romper la geometría de la barra móvil.
- **Sin cambios de datos remotos**: no se añaden tablas, columnas ni migraciones SQL; los movimientos generados se sincronizan como cualquier otro.

## Capabilities

### New Capabilities

<!-- Ninguna: la planificación pertenece a las finanzas personales y al shell existentes. -->

### Modified Capabilities

- `producto/finanzas-personales`: se añade el planificador mensual con previsión de gastos e ingresos, historial de meses anteriores, marcado de la siguiente ocurrencia pendiente y vínculo con el movimiento registrado.
- `producto/shell-web`: se registra la ruta `/planificador` con su título y se documenta el deep link a un movimiento concreto dentro de `/movimientos`.

## Impact

- `packages/domain`: selector puro del plan mensual, estados de cada ocurrencia y detección del movimiento vinculado, con pruebas; se reutilizan `payRecurrence` y `registerInstallment` para el marcado.
- `apps/web`: nueva ruta y pantalla del planificador, navegación por meses, tarjeta de previsión, acciones de marcado, enlaces desde `/pagos` y el resumen, y deep link `?movimiento=` en movimientos, con pruebas de componentes.
- `packages/ui`: sin componentes nuevos obligatorios; se componen los existentes.
- `docs/desarrollo/arquitectura.md`: flujo del planificador, estados y límites del historial.
- `e2e`: escenario del planificador con meses, previsión y marcado de un pago.
- Sin cambios de esquema Dexie, migraciones SQL ni sincronización.
