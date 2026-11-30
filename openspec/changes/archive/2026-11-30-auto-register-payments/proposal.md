# Proposal

## Why

Hoy un pago periódico o una cuota solo entra en la cuenta cuando la persona abre los avisos y pulsa el pago. Si no lo hace, el saldo y el historial se quedan atrás y el panel de pagos muestra cuotas vencidas que en realidad ya se cobraron o pagaron. El registro manual convierte una tarea repetitiva y predecible en una decisión que hay que recordar cada mes.

## What Changes

- **Registro automático activo por defecto**: al abrir la app, al volver a la pestaña, después de una sincronización y al cambiar el día, los pagos recurrentes y las cuotas cuya fecha ya llegó se convierten en movimientos con **su fecha real de vencimiento**, no con la fecha en la que se abre la app.
- **Recuperación de atrasos**: si la app no se abrió durante varios periodos, se registran de una vez todas las ocurrencias pendientes, en orden, y el progreso de las cuotas avanza en consecuencia.
- **Sin duplicados**: cada ocurrencia usa un identificador determinista, de modo que reintentos, varias pestañas o varios dispositivos convergen en el mismo movimiento.
- **Ajuste «Registro automático de pagos»** en Ajustes, activado por defecto. Al desactivarlo se conserva el flujo actual: el aviso de pago permite registrar la ocurrencia a mano. Con el registro automático activo ese aviso también sigue disponible como pago anticipado.
- **Límites explícitos**: no se registran recurrencias pausadas, planes finalizados, planes completados ni pagos de cuentas archivadas.
- **Demo y pruebas coherentes**: los datos de ejemplo dejan de depender de cuotas vencidas y el E2E se ajusta al nuevo estado de partida.

## Capabilities

### New Capabilities

<!-- Ninguna: el comportamiento vive en las finanzas personales. -->

### Modified Capabilities

- `producto/finanzas-personales`: el registro de suscripciones, ingresos periódicos y cuotas deja de ser manual por defecto y pasa a ser automático con recuperación de atrasos, ajuste para desactivarlo y exclusión de pausadas, finalizadas y cuentas archivadas.
- `producto/avisos`: los avisos de pago incluyen las recurrencias vencidas, no solo las próximas, para que el registro manual siga disponible con el registro automático desactivado.

## Impact

- `packages/domain`: `Settings.autoRegisterPayments`, helper de lectura del ajuste, identificadores deterministas de pago, caso de uso `registerDuePayments` y avisos de recurrencias vencidas, con sus pruebas.
- `packages/data`: ajuste del seed de planes para que no haya cuotas vencidas al cargar la demo; sin cambios de esquema Dexie ni migración SQL.
- `apps/web`: hook de registro automático montado en el shell, interruptor en Ajustes, texto de ayuda del alta de recurrencias y pruebas del hook.
- `docs/desarrollo/arquitectura.md`: flujo de registro automático y ajuste.
- `e2e`: expectativas de la demo y cobertura del registro automático.
- Sin cambios en Supabase: el ajuste es local y los movimientos generados se sincronizan como cualquier otro.
