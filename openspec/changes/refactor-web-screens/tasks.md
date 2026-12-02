# Tasks

> **Modo de trabajo:** una tarea por entrega. Al terminar cada tarea se resume qué
> se tocó y qué se verificó, y se detiene la implementación hasta recibir un OK
> explícito para la siguiente.
>
> **Criterio:** todo el código nuevo de este change sigue
> `docs/desarrollo/convenciones-componentes.md` desde el primer commit. Las
> excepciones del guard no crecen: si un componente necesita I/O, nace con su
> hook.

## 1. Fundación de hooks

- [x] 1.1 Crear `apps/web/src/components/hooks/` con `live-query.ts` (único dueño de `dexie-react-hooks`) y los módulos de datos `accounts.ts`, `movements.ts`, `groups.ts`, `recurrences.ts` e `installments.ts`; mover sus hooks desde `hooks.ts`, reexportarlos desde el archivo antiguo (que queda como barrel temporal) y actualizar la lista base de `tests/architecture-layers.test.mjs` y la deuda congelada de `docs/desarrollo/convenciones-componentes.md`.
- [x] 1.2 Mover los hooks derivados (`settings`, `overview`, `notifications`, `quick-answers`, `categories`) a sus módulos dentro de `hooks/`, convertir `hooks.ts` en `hooks/index.ts`, borrar el archivo antiguo y verificar que ningún import de `../hooks` cambia. Ejecutar `typecheck` y `test`.

## 2. Pagos (primera ola por impacto medido)

- [x] 2.1 Crear `apps/web/src/lib/payments.ts` con los tipos y constantes de la pantalla y funciones puras: `buildPaymentEntries`, `buildPaymentSchedule`, `groupPaymentsByMonth`, `monthlyCommitment`, `filterPaymentEntries` y el reparto en pausadas/completadas/finalizadas. Añadir `payments.test.ts` con fixtures de recurrencias y planes.
- [x] 2.2 Crear `hooks/use-sticky-column.ts` y `hooks/use-payments-screen.ts`: estado de filtro y diálogos, `accountName` resuelto con un `Map` memoizado, y todos los derivados con dependencias estables. Cablear `payments.tsx` para que solo quede JSX y props; conservar `data-hero`, `data-payments-aside`, `data-payments-calendar` y `data-month-total`.
- [x] 2.3 Medir `/pagos` antes y después con `npm run perf:baseline` y comparar LCP y tarea larga. Si la tarea sigue en ~226 ms, diferir la lista de meses con `useDeferredValue` o `startTransition`, sin cambiar el contenido final, y volver a medir. Anotar el resultado en `docs/desarrollo/rendimiento-base.md`.

## 3. Formularios

- [x] 3.1 `lib/installment-plan-form.ts`: valores iniciales, derivados (total, cuota, intereses, reparto) y validación; pruebas unitarias.
- [x] 3.2 `hooks/use-installment-plan-form.ts` + cableado de `installment-plan-form.tsx`; el componente conserva inputs, markup y errores.
- [x] 3.3 `lib/group-expense-form.ts`: borrador, reparto (`equal`/`percentage`/`fixed`/`income`) y validación; pruebas unitarias.
- [x] 3.4 `hooks/use-group-expense-form.ts` + cableado de `group-expense-form.tsx`.
- [ ] 3.5 `lib/movement-form.ts` y `hooks/use-movement-form.ts` + cableado de `movement-form.tsx`.
- [ ] 3.6 `lib/recurrence-form.ts` y `hooks/use-recurrence-form.ts` + cableado de `recurrence-form.tsx`.
- [ ] 3.7 `lib/account-form.ts` y `hooks/use-account-form.ts` + cableado de `account-form.tsx`.

## 4. Auth y nube

- [ ] 4.1 `lib/cloud-auth.ts`: validación de email/contraseña, transiciones de modo y mensajes de error; pruebas unitarias.
- [ ] 4.2 `hooks/use-cloud-auth-form.ts` + cableado de `CloudAuthForm`; conservar los `aria-*`, los pasos y el comportamiento de los botones.
- [ ] 4.3 Dividir `cloud-provider.tsx` en hooks de estado, polling y sincronización (`hooks/use-cloud-sync.ts` y los que hagan falta) sin tocar el orden de providers, la hidratación ni el montaje de `CloudAutoSyncHost`.

## 5. Pantallas de detalle y resumen

- [ ] 5.1 Detalle de cuenta: extraer datos derivados y cálculos a `lib/account-detail.ts` + `hooks/use-account-detail.ts`.
- [ ] 5.2 Detalle de movimiento: extraer datos derivados y cálculos a `lib/movement-detail.ts` + `hooks/use-movement-detail.ts`.
- [ ] 5.3 Detalle de cuota: extraer progreso, calendario y cálculos a `lib/installment-detail.ts` + `hooks/use-installment-detail.ts`.
- [ ] 5.4 Detalle de recurrencia: extraer historial y cálculos a `lib/recurrence-detail.ts` + `hooks/use-recurrence-detail.ts`.
- [ ] 5.5 Detalle de grupo: extraer reparto, liquidación y totales a `lib/group-detail.ts` + `hooks/use-group-detail.ts`.
- [ ] 5.6 Resumen: extraer datos derivados del dashboard a `lib/dashboard.ts` + `hooks/use-dashboard.ts`; no trocear JSX salvo que la regla lo exija.

## 6. Cierre

- [ ] 6.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`.
- [ ] 6.2 Repetir `npm run perf:baseline` (escritorio y móvil) y comparar contra la línea base; anotar las diferencias y los puntos que sigan calientes.
- [ ] 6.3 Revisar el diff completo: sin cambios de copy, rutas, estilos ni contratos; actualizar el E2E solo si cambió una pantalla, sin ejecutarlo hasta que se pida.
