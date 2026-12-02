# Design

## Context

Ver `proposal.md` para el motivo. El estado actual relevante:

- `payRecurrence` y `registerInstallment` existen en `packages/domain/src/services.ts` y solo se invocan desde el aviso de pago (`use-notification-payments.ts`). Ambos escriben el movimiento y avanzan la entidad en una transacción.
- Las recurrencias guardan `nextDate`; los planes guardan `paidInstallments`. `nextInstallment` deriva la fecha e importe de la siguiente cuota.
- `AppShell` ya reacciona a `ready`, a los cambios locales y a la sincronización de nube; `CloudProvider` expone el estado de sync.
- Los ajustes viven en IndexedDB y **no se sincronizan** con Supabase; el seed de demo usa fechas relativas a `appNow()` y el E2E fija `2026-11-29`.

## Goals / Non-Goals

**Goals:**

- Un único caso de uso idempotente que materialice todas las ocurrencias vencidas, con la fecha real de cada una.
- Que el flujo funcione igual con datos locales, demo y nube, sin backend ni migración remota.
- Mantener el registro manual como modo alternativo y como pago anticipado.

**Non-Goals:**

- Recurrencias compartidas entre usuarios o pagos ejecutados en un banco.
- Cambiar el modelo de avisos, el calendario de pagos o el diseño de las pantallas de detalle.
- Añadir cifrado, columnas nuevas en Supabase o una migración de Dexie.
- Sincronizar el ajuste entre dispositivos.

## Decisions

### Un caso de uso de dominio, no lógica en el hook

`registerDuePayments(repositories, { today })` carga cuentas, recurrencias y planes, y devuelve los movimientos creados. El hook web solo decide **cuándo** llamarlo; la regla de negocio (qué está vencido, cómo avanza una recurrencia, cuánto vale cada cuota) vive en `packages/domain`.

Alternativa descartada: calcular las fechas en el hook y llamar a `payRecurrence`/`registerInstallment` en bucle. No cubre bien los atrasos múltiples ni la recuperación de una recurrencia que ya terminó.

### IDs deterministas compartidos

El identificador del movimiento se deriva de la ocurrencia:

- Recurrencia: `mov_recurrence_<recurrenceId>_<fechaDeVencimiento>`.
- Cuota: `mov_installment_<planId>_<númeroDeCuota>`.

`payRecurrence` y `registerInstallment` pasan a usar el mismo helper. Así, si el proceso automático y el aviso manual coinciden, escriben la misma clave y el resultado sigue siendo un único movimiento. También evita duplicados entre pestañas o dispositivos que sincronizan la misma ocurrencia.

Alternativa descartada: IDs aleatorios con una marca de «ya registrado» aparte. Añade estado y no resuelve la convergencia entre dispositivos.

### Recuperación de atrasos con tope

El bucle avanza desde `nextDate`/`paidInstallments` mientras la fecha sea `<= today`, con un tope de 500 ocurrencias por recurrencia y ejecución. Si se supera, el resto se completa en la siguiente comprobación. Los planes están acotados por su número de cuotas.

### Exclusión de entidades inactivas

No se registran pagos de recurrencias pausadas, planes con `finishedAt` o completados, cuentas archivadas ni cuentas inexistentes. Reanudar una recurrencia usa el comportamiento actual de `setRecurrencePaused`, que salta a la próxima ocurrencia futura; reactivar un plan o desarchivar una cuenta sí permite recuperar lo vencido en la siguiente ejecución, porque la entidad vuelve a estar activa.

### El ajuste es local y está activo por defecto

`Settings.autoRegisterPayments?: boolean`. `undefined` significa activo, de modo que las instalaciones existentes no necesitan migración ni datos nuevos. El interruptor se guarda con `settings.update` y no viaja a Supabase, como el resto de preferencias de interfaz. Al activarlo, el hook vuelve a ejecutarse y recupera lo pendiente.

Alternativa descartada: un indicador por recurrencia o plan. Requiere columnas nuevas, migración remota y más superficie de formularios para un comportamiento que la mayoría quiere global.

### Cuándo se ejecuta

Un hook `useAutoRegisterPayments` montado en `AppShell` dispara el caso de uso:

1. cuando `ready` y los ajustes están disponibles;
2. al volver a la pestaña (`visibilitychange`);
3. cuando el estado de nube pasa a `idle` (incluye lo descargado por sync);
4. al cambiar el día con la app abierta.

Un `ref` impide ejecuciones solapadas. Los errores se silencian y se reintentan en el siguiente disparo: no bloquean la interfaz ni muestran toasts por una tarea de fondo.

### Los avisos conservan su contrato y ganan las recurrencias vencidas

Los avisos de pago siguen mostrando los pagos próximos y, si se pulsan antes de la fecha, registran el pago anticipado. Cuando el proceso automático ya registró la ocurrencia, el aviso desaparece por `useLiveQuery`. Además, `upcomingPayments` incluye las recurrencias con fecha pasada para que el modo manual pueda registrarlas; esas filas usan el título «Pago vencido» y el mismo estilo de aviso que las cuotas vencidas. No se añaden rutas ni acciones nuevas al panel.

### Demo coherente con el registro automático

El seed fija cuotas pagadas y primeras fechas para que ninguna cuota esté vencida respecto a `appNow()`:

- Portátil: primera cuota un mes atrás y 2 pagadas, con la próxima a un mes.
- Móvil: primera cuota siete meses atrás y 8 pagadas.
- Sofá: 2 cuotas pagadas para que la siguiente no caiga hoy.

Así la demo no se modifica sola al abrirse y los E2E siguen siendo reproducibles. Los planes completados y los futuros no cambian.

## Risks / Trade-offs

- **Recuperar meses de golpe al activar el ajuste** → es el comportamiento esperado para que el historial sea fiel; el tope por ejecución evita bloquear la interfaz.
- **Borrar un movimiento automático no lo recrea** → la ocurrencia ya avanzó; se comporta como borrar un movimiento manual y se puede corregir editando la entidad.
- **El ajuste no se sincroniza** → cada dispositivo puede tener un modo distinto; los movimientos generados sí se sincronizan y los IDs deterministas evitan duplicados.
- **Una app abierta justo a medianoche puede registrar al cambiar el día** → el temporizador y el siguiente foco lo resuelven; la fecha del movimiento siempre es la de vencimiento.
- **Cuentas archivadas dejan pagos sin registrar** → al desarchivar se recuperan; se prefiere no tocar cuentas que la persona ocultó.
- **Cambios en el seed afectan a expectativas E2E** → se actualizan junto con el change y se ejecutan al final, cuando se pida.

## Migration Plan

No hay migración de datos ni de esquema. El campo es opcional y su ausencia se interpreta como activo. Para desplegar: publicar el cambio; para revertir, desactivar el ajuste o revertir el código, sin dejar datos huérfanos.
