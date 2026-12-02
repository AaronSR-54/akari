# Design

## Context

Ver `proposal.md` para la motivación. Hoy `InstallmentPlan` guarda `totalMinor`, `installments` y una fecha base; `installmentAmounts` reparte el total en partes iguales y ajusta céntimos en las primeras cuotas. `resolveInstallmentPlanInput` completa los datos que faltan (total, número de cuotas o fecha de fin) y el formulario usa esa misma resolución para el resumen. El detalle, el calendario, los avisos y `registerInstallment` consumen `installmentAmounts`/`nextInstallment`, así que el reparto real debe vivir en el dominio y no duplicarse en la interfaz.

El plan se sincroniza con Supabase (`installment_plans`) mediante `toRemoteRow`/`fromRemoteRow`; añadir propiedades al documento local no exige cambiar IndexedDB, pero las columnas remotas nuevas sí necesitan migración SQL.

## Goals / Non-Goals

**Goals:**

- Representar entrada (primera cuota) y pago final (última cuota) como importes opcionales del plan, incluidos en el total y en el número de cuotas.
- Derivar el importe habitual y el total desde cualquier combinación de los datos que la persona conozca, sin pedir duplicados.
- Mantener un único cálculo de importes por cuota para progreso, calendario, avisos y registro.
- Conservar compatibilidad con planes antiguos sin entrada ni pago final y con backups ya exportados.

**Non-Goals:**

- No se admiten importes distintos en cuotas intermedias: solo los dos extremos.
- No cambia el motor de sincronización, ni el modelo de movimientos, ni la categoría «Plazos».
- No se añade un pago previo separado de las cuotas: la entrada es la primera cuota.
- No se toca el seed de demostración salvo que haga falta para una prueba concreta.

## Decisions

### Dos importes opcionales en el plan

Añadir `downPaymentMinor?: number` y `finalPaymentMinor?: number` a `InstallmentPlan`. Son opcionales para no migrar IndexedDB ni romper planes existentes, backups o filas remotas antiguas. La entrada es la cuota 1 y el pago final la cuota `installments`; ambos forman parte de `totalMinor`. Se descarta guardar un array de importes por cuota: aporta flexibilidad que el producto no pide, complica la validación y multiplica el tamaño de cada fila sincronizada.

### Resolución única de datos

`resolveInstallmentPlanInput` recibe también `downPaymentMinor` y `finalPaymentMinor` y devuelve el total, el número de cuotas, el importe habitual, la fecha de fin y los extremos normalizados. Reglas:

- Los extremos deben ser enteros positivos en unidad menor.
- `installments` incluye los extremos; si se deriva de la fecha de fin, se cuenta desde la primera cuota.
- Si falta el total y hay importe habitual, `total = entrada + habitual × intermedias + pago final`.
- Si falta el número de cuotas y hay total e importe habitual, `installments = extremos + ceil((total − extremos) / habitual)`.
- Si faltan ambos, se mantiene el error actual: hacen falta al menos dos datos.
- Con extremos, debe quedar un importe positivo para las cuotas intermedias; si no hay intermedias (plan de dos cuotas), la suma de extremos debe igualar el total.
- El importe habitual se calcula como `floor((total − extremos) / intermedias)`; `installmentAmounts` reparte el sobrante de céntimos entre las intermedias.

Así cualquier combinación de datos del formulario funciona y el personalizado es una capa encima, no un modo alternativo.

### Distribución y compatibilidad

`installmentAmounts` pasa a rellenar la primera y la última posición con los extremos y a repartir el resto entre las intermedias. Si los datos de un plan son incoherentes (por ejemplo, un backup manipulado con extremos que superan el total), cae al reparto equitativo en lugar de producir importes negativos. `nextInstallment`, `installmentProgress`, `planPaymentEntries`, los avisos y `registerInstallment` no cambian: consumen los importes ya calculados.

### Formulario único con selector de reparto

La modal muestra pestañas «Equitativo / Personalizado» en la parte superior, como el acceso a la cuenta; cada pestaña muestra un tooltip propio de la app al pasar el ratón, con un pequeño retardo para no saltar al cambiar de pestaña. Debajo hay una nota discreta («Introduce los datos que recuerdes; con al menos dos de los campos podemos calcular todo de forma automática»). Los campos se agrupan en parejas alineadas: primera cuota y fecha de la última cuota, número de cuotas y cuotas ya pagadas, entrada y pago final, capital financiado e importe de cada cuota, importe total con los intereses calculados a su derecha, y la frecuencia al final. El bloque de intereses replica la estructura de un campo (etiqueta, caja de altura fija y ayuda) para encajar con los importes. El formulario se retroalimenta: al cambiar la cuota, el número de cuotas, la primera fecha o la fecha de la última cuota se rellenan el importe total, el número de cuotas y la última fecha con el resultado del cálculo. Si hay primera y última fecha manda el rango de fechas y se calcula el número de cuotas; si se edita el número de cuotas, se desplaza la última fecha. Al cambiar el capital solo se recalculan los intereses. El campo que se está editando no se sobrescribe. Se elimina el selector «¿Qué datos recuerdas?»: el formulario envía todos los campos no vacíos y `resolveInstallmentPlanInput` decide qué derivar. Al editar un plan con extremos, el formulario arranca en personalizado con sus importes. El resumen muestra entrada, cuota habitual, pago final, última fecha y total, omitiendo los extremos vacíos.

Se descarta mantener el selector de datos recordados: obliga a decidir antes de escribir y esconde campos que la persona sí conoce. También se descarta un formulario sin resumen: el banner explica la regla, pero el resumen confirma el resultado antes de guardar.

### Fecha final fuera de cadencia

El plan guarda `lastDueDate` cuando la fecha de fin no cae en la cadencia de la frecuencia. `installmentDueDate` devuelve esa fecha para la última cuota y la cadencia normal para el resto. `installmentCountForEndDate` cuenta los vencimientos regulares hasta la fecha de fin; si la fecha no coincide con el último vencimiento, añade una cuota final extra. Si se indica un número de cuotas y una fecha de fin que no encajan, manda el número de cuotas y se ignora la fecha final. Así el rango 29 nov → 10 feb en mensual son 29 nov, 29 dic, 29 ene y 10 feb.

### Capital e intereses

El plan guarda `principalMinor` opcional: el capital financiado sin intereses. El importe total sigue siendo lo que se paga (suma de cuotas), así que los intereses son la diferencia `totalMinor − principalMinor` y su porcentaje se calcula sobre el capital. El formulario muestra una vista previa en vivo junto al campo y el detalle añade las filas «Capital» e «Intereses». Si el capital supera el importe total, la vista previa se marca en rojo e indica cuánto falta por cubrir; no se muestran intereses negativos. No se calcula TAE ni se inventa capital: si la persona no lo indica, no hay intereses. Se descarta derivar el capital desde el total y la cuota porque el total ya es la suma de lo que se paga y el cálculo sería circular.

### Sincronización con columnas opcionales

`toRemoteRow` envía `down_payment_minor`, `final_payment_minor` y `principal_minor` (o `null`) y `fromRemoteRow` los reconstruye solo cuando están presentes. La migración SQL añade tres columnas `bigint` anulables con comprobación de positividad a `public.installment_plans`. Los planes antiguos quedan con `null` y se comportan como equitativos y sin intereses.

## Risks / Trade-offs

- **Cambiar el total o los extremos de un plan con cuotas pagadas altera la suma de lo pagado** → es el comportamiento actual al editar el total; el número de cuotas pagadas se conserva y el cambio queda explícito en el resumen del formulario.
- **Redondeos al derivar el total desde el importe habitual** → el total resuelto manda y se muestra en el resumen; las cuotas siempre suman ese total.
- **Clientes antiguos que empujan filas sin las columnas nuevas** → las columnas son anulables y el mapeo tolera su ausencia; no se requiere backfill.
- **Datos importados incoherentes** → `installmentAmounts` valida sus invariantes y cae al reparto equitativo para no generar importes negativos.

## Migration Plan

1. Desplegar código y migración SQL juntos; la migración es aditiva y anulable.
2. No hay backfill: los planes existentes sin extremos siguen mostrando el reparto equitativo.
3. Rollback: el código anterior ignora las columnas nuevas; se pueden dejar o eliminar sin pérdida de datos de planes.
