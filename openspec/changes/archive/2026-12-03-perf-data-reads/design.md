# Design

## Índices existentes

La base ya declara:

- `movements: id, accountId, date, …, recurrenceId, installmentPlanId, [accountId+date]`
- `groupExpenses: id, groupId, date, [groupId+date]`

No hace falta una versión nueva de esquema.

## Listados por cuenta y grupo

```ts
db.movements
  .where('[accountId+date]')
  .between([accountId, Dexie.minKey], [accountId, Dexie.maxKey])
  .reverse()
  .toArray()
```

`reverse()` mantiene el orden descendente por fecha que ya devolvía
`.reverse().sortBy('date')`, pero sin cargar primero y ordenar en memoria.
Igual para `groupExpenses` con `[groupId+date]`.

## Movimientos ligados a recurrencias

```ts
db.movements.where('recurrenceId').above('').toArray()
```

`recurrenceId` es opcional y no se indexa cuando falta, así que `above('')`
devuelve solo los movimientos con recurrencia. El subconjunto se ordena por
fecha descendente en memoria para conservar el orden que tenía `list()`; el
ahorro está en no leer ni materializar el resto de la tabla.

## Agrupación por recurrencia

```ts
groupMovementsByRecurrence(movements): Map<string, Movement[]>
```

Se construye una vez en `usePaymentsScreen` con `useMemo` sobre la lista de
movimientos ligados. Cada llamada a `recurrencePaymentEntries` recibe solo los
movimientos de su recurrencia, así que el filtro interno pasa a ser lineal sobre
un array pequeño y desaparece el producto `R × M`.

## Hook

`useRecurrenceMovements()` vive junto a `useMovements()` en
`components/hooks/movements.ts` y usa el mismo `useLiveQuery`; es la frontera de
I/O autorizada. La pantalla no importa `@akari/data`.

## Riesgos

Cambiar la consulta podría alterar el orden. Se fija con pruebas que comparan
fechas descendentes y con la prueba existente de la pantalla, que comprueba
enlaces y agrupación.
