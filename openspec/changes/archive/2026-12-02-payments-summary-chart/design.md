# Design

## Context

Ver `proposal.md` — Why. Los avisos se construyen en `packages/domain/src/notifications.ts` y el panel decide entre enlace o pago según `href`; los avisos de pago llegan con `href: null`. La tarjeta del resumen se monta solo si `overview.installments.length > 0` en `dashboard.tsx`, aunque `UpcomingInstallments` ya admite `emptyMessage`. La gráfica compartida por resumen y detalle de cuenta vive en `packages/ui/src/month-balance.tsx` y normaliza siempre entre el mínimo y el máximo de la serie.

## Goals / Non-Goals

**Goals:**

- Dar a cada aviso de pago un destino navegable y una salida común a `/pagos` sin perder la capacidad de registrar el pago.
- Mantener visible la tarjeta «Próximas cuotas» en el resumen aunque no haya planes.
- Hacer que la altura de la gráfica sea proporcional al saldo cuando este es positivo.

**Non-Goals:**

- Cambiar el modelo de datos, la sincronización o los casos de uso de pago.
- Rediseñar el panel de avisos, la tarjeta de cuotas o la gráfica.
- Añadir una nueva ruta de detalle de cuota individual: el destino es el detalle del plan.

## Decisions

- **El aviso de pago navega, no paga.** `buildNotifications` asigna `href` a `/cuotas/<planId>` o `/recurrentes/<recurrenceId>` y la acción pasa a `open-installment` / `open-recurrence`. El panel renderiza siempre un `Link`; se elimina el hook `useNotificationPayments` y el estado `busyId`. Alternativa considerada: mantener el pago en la fila y añadir un enlace secundario; se descarta porque obliga a meter dos controles interactivos en una fila y deja un chevron que no navega.
- **El registro manual vive en el detalle.** El bloque «Próxima cuota» / «Próximo pago» de cada detalle añade un botón junto al importe que abre una confirmación con el importe y la fecha antes de llamar a `registerInstallment` o `payRecurrence`. La confirmación ofrece «Hoy» (por defecto) o la fecha programada, de modo que el pago anticipado afecta al saldo actual y el pago imputado al vencimiento conserva su periodo. `registerInstallment` acepta una fecha opcional y mantiene la de vencimiento como valor por defecto. Se coloca en la tarjeta y no en la cabecera para conservar la regla de «una sola acción» de la cabecera del plan. Las entidades pausadas o finalizadas no muestran la acción.
- **El panel de avisos añade un pie «Ver todos los pagos».** Es un `Link` a `/pagos` que cierra el panel con el mismo `onClose` que ya usan los avisos de cuenta y grupo. Así el aviso de pago lleva a su detalle y el panel conserva una salida global a Pagos.
- **La tarjeta de próximos pagos se renderiza siempre y combina planes y recurrentes.** Se elimina la bifurcación de `dashboard.tsx`, se pasa `emptyMessage` y las recurrentes activas de `overview.recurrences` a `UpcomingInstallments`, que ordena ambos tipos por vencimiento y fecha y aplica el límite de cuatro. `overview.recurrences` filtra cuentas activas, gastos y pausadas. Alternativa considerada: un enlace suelto a Pagos; se descarta porque el bug pide que Pagos «aparezca en el resumen» y la tarjeta es el punto de entrada existente.
- **El progreso del plan tiene tres lecturas y una sola línea de próxima cuota.** `ProgressInstallments` acepta un `value` propio y un `foot` anulable; el componente de resumen le pasa un botón que cicla fracción, cuotas restantes e importe pagado del total, y oculta el pie de cuotas pendientes. El botón vive fuera del enlace de la fila, superpuesto sobre el texto invisible que reserva su espacio, para no anidar controles interactivos. Alternativa considerada: hacer toda la fila un botón; se descarta porque perdería la navegación al detalle.
- **Escala de la gráfica anclada a cero cuando el saldo es positivo.** El rango visible se calcula con `lower = min(rawMin, 0)` y `upper = max(rawMax, 0)`, un relleno del 2 % del rango y `max = rawMax` para que el punto más alto siga tocando el borde superior. Alternativa considerada: mantener min/max y limitar el rango mínimo; se descarta porque sigue inventando una escala sin relación con el saldo. Con saldos totalmente negativos se conserva el comportamiento relativo actual, ya que no hay cero positivo al que anclar la altura.
- **El título se renderiza como `<title>` con observer de respaldo.** React 19 lo eleva al head dentro del commit y lo coloca antes del título del layout; además se conserva un `MutationObserver` que reaplica el título si Next lo sobrescribe después del commit. Alternativa considerada: solo el `MutationObserver`; se descarta porque la carrera con la hidratación y los commits de metadatos ya provocaba fallos intermitentes. Alternativa considerada: solo `<title>`; se descarta como única defensa porque un metadato posterior podría insertarse por delante.
- **Las pruebas fijan el reloj de la app.** `services.test.ts` usa `vi.setSystemTime` con la misma fecha que las pruebas de campos y pagos. Alternativa considerada: mover cada fecha de ejemplo al futuro; se descarta porque seguiría dependiendo del día de ejecución y obligaría a retocar decenas de aserciones. El reloj fijo solo afecta a `Date`, no a los temporizadores ni a las promesas.

## Risks / Trade-offs

- **Variaciones muy pequeñas quedan casi planas** → es el comportamiento proporcional pedido; el detalle por día sigue mostrando el importe exacto al pasar el puntero o con el teclado.
- **Un pago manual puede competir con el registro automático** → los casos de uso ya avanzan la fecha y el progreso y evitan duplicados; las pruebas de `services` y E2E cubren el registro manual y automático.
- **Cambia una interacción usada en E2E** → se actualizan las pruebas de avisos para comprobar la navegación y el registro desde el detalle, y se añade cobertura del estado vacío de la tarjeta y de la escala de la gráfica.
- **El `<title>` de React convive con el metadato del layout** → React lo inserta antes del título por defecto y el navegador usa el primero; una prueba de componente comprueba el orden. El registro automático y el manual no cambian.
- **Fijar el reloj podría ocultar dependencias reales** → la fecha fijada es la misma que ya usan las pruebas de UI y E2E; los casos que necesiten otro día pueden fijarlo en su propia prueba.

## Migration Plan

No hay migración de datos ni cambios de esquema. El cambio es compatible con los datos locales existentes.
