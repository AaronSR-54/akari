# Design

## Agrupación lineal

`groupPaymentsByMonth` mantiene el mismo resultado y el mismo orden, pero deja
de copiar el array en cada iteración:

```ts
const group = map.get(key);
if (group) group.push(entry);
else map.set(key, [entry]);
```

`paymentDayBadges` hace lo mismo con `items` y `currencies`: reutiliza el objeto
del día en vez de clonarlo. Los totales por divisa se siguen calculando con
`Map` y los estados mantienen la precedencia `danger > accent > positive`.

## Lista de pagos

`payment-list.tsx` exporta:

- `PaymentRow` (memorizada con `memo`): mismo markup, mismo `aria-label`, mismos
  `data-recurrence` / `data-installment-plan`.
- `PaymentMonthSection`: cabecera con etiqueta, número de pagos y totales, más
  la tarjeta con las filas. Conserva `data-month-total`.
- `PaymentStatusSection`: título simple y la misma tarjeta.

La pantalla pasa a mapear `monthGroups` a `PaymentMonthSection` y los tres
grupos de estado a `PaymentStatusSection`. No se añade ningún wrapper nuevo al
DOM de las secciones de estado.

## Memoización

`PaymentRow` recibe `entry`, `today` y `categoryColor`, todos estables entre
renders del mismo estado (los arrays vienen de `useMemo` del hook). Memorizarla
evita re-renderizar cientos de filas al abrir un diálogo o cambiar de pestaña
sin cambiar los datos. `PaymentMonthSection` también se memoriza porque su
entrada es un objeto de `monthGroups` estable.

## Etiquetas por recurrencia

En `buildPaymentSchedule` se calcula una vez por recurrencia:

```ts
const accountName = accountName(recurrence.accountId);
const frequency = frequencyLabel(recurrence.frequency);
const meta = `${frequency} · ${accountName}`;
```

y se reutiliza en cada ocurrencia. Igual para los planes: el nombre de cuenta se
resuelve una vez por plan.

## Verificación

Las pruebas existentes de `payments.test.ts` y `payments.test.tsx` ya comparan
orden, totales y enlaces. Se añaden casos con muchas entradas en el mismo mes
para dejar constancia de que la agrupación no cambia el resultado.
