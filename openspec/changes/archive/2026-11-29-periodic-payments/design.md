# Design

## Context

Ver `proposal.md` para la motivación. El punto de partida condiciona el enfoque:

- `Recurrence` e `InstallmentPlan` ya son entidades distintas en `packages/domain/src/types.ts`, con repositorios Dexie, mapeo de sincronización y cálculos puros (`recurrence.ts`, `installmentProgress`, `nextInstallment`).
- Las pantallas actuales crean y listan ambos tipos dentro de `/cuentas/<id>`; las recurrencias no tienen edición, pausa ni borrado, y el alta exige importe total y número de cuotas.
- La navegación tiene tres destinos (`apps/web/src/components/nav.ts`) y la barra móvil está calculada para dos destinos a cada lado del botón central.
- La sincronización con Supabase mapea columnas explícitas en `packages/data/src/sync/mapping.ts`; cualquier campo nuevo persistido necesita una migración SQL.

## Goals / Non-Goals

**Goals:**

- Un único lugar (`/pagos`) para ver y gestionar ambos tipos de pago, con separación explícita.
- Ciclo de vida completo de las recurrencias sin romper su historial de movimientos.
- Representar planes largos con datos parciales sin migrar los planes existentes.
- Mantener el comportamiento actual del detalle de cuenta y del detalle de plan, añadiendo accesos al panel global.

**Non-Goals:**

- Registrar pagos automáticamente o simular intereses y amortización de hipotecas.
- Cambiar el modelo de cuotas ya existente (`installmentAmounts`, `paidInstallments`) o recalcular planes históricos.
- Edición del importe o del número de cuotas de un plan ya creado; para corregir uno se elimina y se vuelve a crear.
- Cuentas conjuntas, multidivisa o sincronización entre usuarios más allá de persistir el nuevo campo.

## Decisions

### 1. Mantener dos entidades y un panel que las separa

Se reutilizan `Recurrence` e `InstallmentPlan` en lugar de introducir un `PeriodicPayment` genérico. Sus comportamientos difieren: una recurrencia no tiene un final ligado al importe y se pausa o finaliza; un plan reparte un total y avanza al registrar cuotas. Un modelo único obligaría a campos opcionales y a ramas en todos los cálculos existentes sin aportar nada. El panel `/pagos` es la capa de presentación que los reúne en una sola lista agrupada por mes, donde cada cuota aparece en su mes y las recurrencias se proyectan doce meses, con un filtro por tipo, el total de cada mes en su cabecera y un resumen del compromiso mensual; así se lee como el resto de listados de la app en lugar de esconder la mitad de los pagos tras una pestaña. Bajo las altas, el panel incluye el mismo calendario de pagos con los marcadores agregados de los dos tipos, y el importe del resumen se anima con un ticker vertical por dígito al cambiar de filtro: cada cifra sube cuando su valor crece y baja cuando decrece. El filtro reutiliza el selector deslizante del acceso a la cuenta. La tarjeta «Próximas cuotas» del resumen se limita a los cuatro planes con la cuota más cercana y añade «Ver todos los pagos» hacia `/pagos`, para que el dashboard no crezca sin límite al aumentar los pagos.

### 2. Pausa como campo opcional `paused` en `Recurrence`

Se añade `paused?: boolean` (ausente equivale a `false`). Se descarta reutilizar `endDate` porque una pausa es reversible y no implica que la recurrencia haya terminado. Los cálculos de próximos pagos (`upcomingPayments`), proyección mensual (`projectMonthEnd`) y avisos ignoran las recurrencias pausadas; el histórico de movimientos no cambia.

Al reanudar, si `nextDate` ya pasó se avanza con `nextOccurrenceAfter` hasta la primera ocurrencia posterior a hoy. Alternativa considerada: conservar la fecha y dejar el pago como vencido; se descarta porque una pausa de meses generaría una avalancha de avisos y movimientos artificiales.

No se sube `SCHEMA_VERSION` de Dexie: los índices no cambian y los documentos antiguos sin `paused` se leen como activos. En la nube se añade `paused boolean not null default false` con una migración nueva.

### 3. Resolver los datos parciales del plan en el dominio, sin persistir campos derivados

`createInstallmentPlan` aceptará un input ampliado:

```ts
{
  accountId; concept; firstDueDate; frequency;
  totalMinor?; installments?; endDate?; installmentAmountMinor?; paidInstallments?;
}
```

Una función pura `resolveInstallmentPlanInput(input)` normaliza el plan:

- El número de cuotas sale de `installments` o, si no está, de contar periodos entre `firstDueDate` y `endDate` según la frecuencia (inclusive).
- El total sale de `totalMinor` o de `installmentAmountMinor × installments`.
- Si faltan ambos, el número de cuotas se deriva de `ceil(totalMinor / installmentAmountMinor)`.
- Se exige al menos dos de las tres magnitudes (total, cuotas o fecha de fin, importe de cada cuota); con menos, `ValidationError` con el campo que falta.

El plan persistido sigue siendo el actual (`totalMinor`, `installments`, `paidInstallments`, `firstDueDate`, `frequency`), así que `installmentAmounts`, `installmentProgress` y el detalle no cambian. La fecha de fin y el importe aproximado de cada cuota se muestran calculados con `installmentDueDate` e `installmentAmounts`. Alternativa considerada: guardar `endDate` e `installmentAmountMinor` en el plan; se descarta porque duplica información derivada y obliga a migrar planes existentes y la nube.

Se acepta `paidInstallments` en el alta (0 por defecto, siempre menor que el total) para que una hipoteca ya empezada muestre su progreso real y la próxima cuota correcta. `firstDueDate` puede estar en el pasado; no se crean movimientos retroactivos.

### 4. Reutilizar los formularios con selector de cuenta

`RecurrenceForm` e `InstallmentPlanForm` pasan a aceptar la lista de cuentas y, opcionalmente, una cuenta preseleccionada; si no se fija, muestran un `SelectField` de cuenta. En el detalle de cuenta se sigue pasando esa única cuenta. En `/pagos` se pasan todas las cuentas activas. Los diálogos ganan un modo edición para recurrencias (`recurrence` opcional) que llama a `updateRecurrence`.

Para la creación de planes se añade un selector de «datos conocidos» con cuatro opciones —total y cuotas, total y fecha de fin, cuota y cuotas, cuota y fecha de fin— y un resumen calculado antes de guardar. Es la forma más directa de cumplir el caso de la tarjeta sin pedir campos que la persona no recuerda.

### 5. Ruta `/pagos` y cuarto destino de navegación

Se añade `apps/web/app/(app)/pagos/page.tsx` con `PaymentsScreen`, `PageTitle` y la misma cabecera responsive que Movimientos. La página usa `useAccounts`, `useRecurrences()` y `useInstallments()` sin filtro, y agrupa por tipo. Las filas son enlaces completos, sin botones de acción: una recurrencia navega a `/recurrentes/<id>` y un plan a `/cuotas/<id>`. El detalle de cuenta añade un enlace «Ver todos» en cada panel hacia `/pagos`.

Las acciones de una recurrencia se concentran en `RecurrenceDetailScreen` (`/recurrentes/<id>`): muestra sus datos, enlaza con la cuenta y ofrece editar en modal, pausar o reanudar y finalizar con confirmación. Así el panel queda como índice navegable y no repite acciones por fila; los planes ya tenían su detalle en `/cuotas/<id>`, donde vive el borrado.

La navegación añade un cuarto destino «Pagos» con icono `clock`. La barra móvil ya reparte dos destinos a cada lado del botón central, así que el diseño existente lo admite sin cambios de geometría; se actualizan las pruebas del shell que enumeran los destinos.

### 6. Calendario de pagos compartido y fecha base

Los detalles de recurrencia y de plan comparten el mismo componente `PaymentCalendar`: una sección «Calendario de pagos» con dos vistas (calendario y lista paginada). Los pagos se construyen en el dominio a partir de las entidades existentes: las cuotas del plan con `installmentAmounts`/`installmentDueDate` y, en una recurrencia, sus movimientos ya registrados más las próximas ocurrencias calculadas con la frecuencia (hasta un horizonte acotado). No se persisten ocurrencias nuevas.

La vista de calendario reutiliza el widget `Calendar` con marcadores por día (`dayBadges`): el día entero cambia de fondo según el estado —verde para los pagados, acento para los pendientes y aviso para los vencidos— y muestra el importe dentro con su divisa, sin céntimos nulos y con aire respecto a los bordes y a los días vecinos. Al pasar el ratón sobre un día con pagos se despliega un resumen pequeño, no interactivo, con cada cobro y su importe; la etiqueta accesible del día mantiene el total exacto. La lista se limita a los pagos pendientes desde hoy y se pagina en bloques de cinco: lo ya pasado se consulta en el calendario, que conserva los pagos realizados y los vencidos, y así la lista no repite el historial ni fuerza scroll. Muestra cada pago como una tarjeta blanca separada, como la lista de movimientos (icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha) y el pie indica el bloque y el rango visible. El calendario es la vista por defecto porque el objetivo del panel es leer cuándo se paga, no solo qué se paga.

«Cambiar fecha» edita la fecha base —`nextDate` en la recurrencia y `firstDueDate` en el plan— y recalcula el calendario. Se elige esa opción frente a excepciones por pago porque no cambia el modelo ni la sincronización y cubre el caso real de mover el día de cobro de una serie. Para el plan se añade un caso de uso específico que valida la fecha y conserva progreso y movimientos. Las dos páginas de detalle comparten la misma composición: importe grande alineado bajo la cabecera como en el resumen y el detalle de cuenta, acciones a la derecha, calendario compacto a la izquierda y tarjeta de datos/progreso a la derecha, con las dos tarjetas a la misma altura. El calendario usa la variante `dense` y el ancho de la tarjeta se ajusta para que el detalle no necesite scroll en escritorio. La tarjeta de progreso no repite el nombre del plan ni el número de cuota en cada bloque: la barra, los importes y la fecha de la próxima cuota son suficientes. El registro manual de cuotas desaparece del detalle: se gestiona desde los avisos. El detalle del plan concentra sus acciones en un único «Editar» que abre la modal: allí se editan concepto, cuenta, importe total, cuotas, primera cuota y frecuencia, y al final viven «Finalizar plan» (`finishedAt`, lo excluye de próximos pagos y avisos sin borrar datos y permite reactivarlo) y «Eliminar plan», que exige escribir «eliminar». Se elige una modal única frente a botones sueltos en la cabecera para no mezclar acciones destructivas con la lectura del detalle.

### 7. Borrado con historial

Finalizar una recurrencia o eliminar un plan borra la fila de su repositorio y conserva los movimientos, que ya guardan `recurrenceId` o `installmentPlanId` (la referencia queda huérfana pero el movimiento se muestra igual). Para los planes se añade además una finalización lógica con `finishedAt`: no borra nada, pero los saca de próximos pagos y avisos y los deja consultables; se eligió un campo opcional sobre `archivedAt` para expresar «finalizado» y mantener la posibilidad de reactivar. El borrado definitivo queda reservado a una confirmación escrita.

## Risks / Trade-offs

- [La fecha de fin no coincide exactamente con la frecuencia] → el número de cuotas se calcula por periodos completos desde la primera fecha; el resumen previo a guardar muestra la última fecha resultante para que la persona la valide.
- [Reparto de céntimos distinto de una cuota fija] → cuando el total no es divisible, `installmentAmounts` reparte el resto en las primeras cuotas; la suma siempre coincide con el total y el caso de cuota fija × cuotas es exacto.
- [Campo `paused` sin migración aplicada en la nube] → `toRemoteRow` enviaría una columna inexistente; se documenta el orden de despliegue y el mapeo de lectura tolera la ausencia del campo. La sincronización no se activa hasta aplicar la migración.
- [Cuarto destino en móvil y tablet] → la geometría de la barra móvil y el ancho de la navegación de tablet se cubren con las pruebas de shell existentes y con el E2E de `/pagos`.
- [Planes largos con cuotas ya pagadas] → si la primera fecha es muy antigua, la próxima cuota puede aparecer vencida; es el comportamiento correcto cuando el pago está atrasado. La persona puede ajustar la primera fecha para reflejar el estado real.

## Migration Plan

1. Nueva migración `supabase/migrations/20261128100500_recurrence_paused.sql` con `alter table public.recurrences add column if not exists paused boolean not null default false`. No borra datos y es idempotente.
2. Aplicar la migración antes de desplegar la app con sincronización; el mapeo de lectura trata la ausencia del campo como `false`.
3. Los datos locales no necesitan migración: `paused` es opcional y los planes conservan su forma actual.
4. Rollback: la app anterior ignora la columna nueva; los planes creados con datos derivados siguen siendo planes normales.

## Open Questions

Ninguna pendiente que cambie el alcance o los requisitos.
