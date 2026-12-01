# Design

## Context

`registerDuePayments` recorre las recurrencias y los planes y, mientras la fecha de vencimiento sea menor o igual a hoy, crea un movimiento con esa fecha y avanza el estado (`packages/domain/src/services.ts`). No compara la fecha con el alta de la entidad, así que un plan creado hoy con una primera cuota de hace dos años genera dos años de movimientos. El alta de planes admite `paidInstallments`, pero las recurrencias no tienen un equivalente y, si el campo se deja en 0, el backfill ocurre igual. Ver `proposal.md` para la motivación y el delta de `producto/finanzas-personales` para el comportamiento.

## Goals / Non-Goals

**Goals:**

- Que las ocurrencias anteriores al alta no creen movimientos ni afecten al saldo o al gasto actual.
- Que el progreso del plan y la próxima fecha de la recurrencia queden correctos desde el primer momento.
- Mantener la recuperación de atrasos para ocurrencias posteriores al alta (app cerrada, sincronización tardía).
- No tocar el esquema ni la sincronización.

**Non-Goals:**

- No se elimina el campo «Cuotas ya pagadas» ni se cambia su validación.
- No se reescriben movimientos ya creados por versiones anteriores.
- No se cambia el pago manual desde avisos: si la persona marca un pago, se registra.
- No se añade historial de ocurrencias no materializadas.

## Decisions

### Corte por día de alta, no por hoy

Se usa el día de alta de la entidad (`createdAt` convertido a fecha de negocio local) como límite: las ocurrencias con fecha **estrictamente anterior** se saltan; las del mismo día y posteriores cuentan. Así una entidad creada hoy con una primera cuota de hace dos años no materializa nada anterior a hoy, pero una entidad creada hace meses sí recupera las ocurrencias que vencieron después de su alta, aunque la app estuviera cerrada.

Para que el corte coincida con el reloj que ve la persona, los casos de uso de alta aceptan un `today` opcional y la capa web les pasa `appNow()`. En modo demo o E2E el reloj puede estar fijado por `NEXT_PUBLIC_AKARI_NOW`; sin esta inyección, el `createdAt` real podía ser posterior al día mostrado y marcar como pasadas cuotas del mismo día.

*Alternativa descartada:* comparar con hoy. Perdería la recuperación de atrasos de entidades ya existentes y convertiría cualquier apertura tardía en una pérdida de pagos.

### Dos capas: alta/edición y registro automático

**Alta y edición.** Al crear un plan se calcula cuántas cuotas vencen antes del alta y se usa `max(paidInstallments, cuotas anteriores)`, de modo que el detalle nace con el progreso correcto y la próxima cuota ya es futura. Al crear o editar una recurrencia con `nextDate` anterior al alta, se avanza con `addFrequency` hasta la primera ocurrencia igual o posterior al alta. Así no hay que esperar a la siguiente pasada del registro automático para ver el estado correcto.

**Registro automático.** Aunque una entidad antigua o una edición deje fechas anteriores al alta, `registerDuePayments` vuelve a aplicar el corte antes de crear movimientos: para planes avanza `paidInstallments` sin crear; para recurrencias avanza `nextDate` sin crear. Es la garantía de que nunca se materializa una ocurrencia anterior al alta, venga de donde venga.

### Helpers puros y reutilizables

En `packages/domain/src/recurrence.ts` se añade `firstOccurrenceOnOrAfter(date, frequency, fromKey)` y en la lógica de planes un `countInstallmentsBefore(plan, dateKey)`. Ambos comparan fechas `YYYY-MM-DD` como cadenas y tienen un tope de seguridad para no bloquear la app con datos corruptos. El registro automático y el alta usan los mismos helpers, evitando dos definiciones del corte.

### Pagos manuales sin cambios

`payRecurrence` y `registerInstallment` siguen creando el movimiento cuando la persona lo pide, aunque la fecha sea pasada: es una acción explícita. El corte solo afecta a la materialización automática y al estado inicial de las entidades nuevas.

### Seed de validación

El demo incluye `demo-plan-car`: un plan «Coche» con `createdAt` de hoy, primera cuota de hace dos años y las cuotas anteriores al alta contadas como pagadas. El seed calcula ese número con `countInstallmentsBefore` para que el dato sea correcto en cualquier fecha, y no crea movimientos para esas cuotas. El plan queda en «25 de 60» con la próxima cuota en el futuro, de modo que al cargar la demo se comprueba que el historial solo contiene pagos futuros. Se sube `DEMO_SEED_VERSION` para refrescar demos antiguas y se ajusta el orden esperado de «Próximas cuotas» en el E2E del dashboard.

### Sin cambios de persistencia

No hay campos nuevos: `Recurrence.createdAt` e `InstallmentPlan.createdAt` ya existen y son la referencia. No se toca Dexie, `SCHEMA_VERSION`, Supabase, las copias ni el seed. Las entidades antiguas se corrigen en la siguiente pasada del registro automático, sin migración.

## Risks / Trade-offs

- **Zona horaria del alta** → `createdAt` es un ISO en UTC; el día de alta se deriva en la zona local con `date-fns`, que es la que ve la persona. Si el reloj del dispositivo está mal, el corte puede desplazarse un día.
- **Plan con todas las cuotas anteriores al alta** → queda como pagado al 100 % y deja de aparecer en próximos pagos. Es coherente con un préstamo ya terminado, pero conviene que el texto de ayuda lo explique.
- **Progreso que salta al crear un plan** → el detalle puede mostrar cuotas pagadas que la persona no indicó. Es el comportamiento pedido: ya estaban pagadas antes de usar la app.
- **Entidades antiguas** → los movimientos ya creados no se borran; solo se evita crear nuevos anteriores al alta. Si una entidad antigua tiene cuotas anteriores al alta sin materializar, se saltan en la siguiente pasada.
- **Recurrencias sin historial** → los periodos saltados no aparecen en ningún sitio. Es el límite aceptado: no se inventan movimientos pasados.
- **Edición de la primera cuota** → si se mueve al pasado, el registro automático ajusta el progreso en la siguiente pasada; el detalle puede mostrar un estado intermedio hasta entonces.

## Migration Plan

- Cambio solo de comportamiento; no hay migración de datos ni de esquema.
- Al desplegar, la siguiente ejecución del registro automático salta las ocurrencias anteriores al alta de las entidades existentes sin borrar nada.
- Rollback: volver a la versión anterior; los movimientos ya creados se conservan y las entidades siguen siendo válidas.

## Open Questions

Ninguna que cambie el alcance, el enfoque o el desglose de tareas.
