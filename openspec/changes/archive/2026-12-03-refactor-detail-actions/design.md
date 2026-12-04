# Design

Cada hook agrupa el estado y las acciones de sus diálogos y devuelve también los
setters que el JSX necesita. Los hooks llaman a los casos de uso de `@akari/domain`
y centralizan los textos de `toast`; las pantallas no cambian mensajes ni
navegación.

Los hooks que necesitan datos aún no cargados aceptan el registro como
`null | undefined` (`useMovementDetailActions`, `useRecurrenceDetailActions`) y
sus acciones salen sin efecto si no existe. Así se pueden invocar antes de los
retornos tempranos de carga y error.

La geometría y los cálculos que no dependen de React se mueven a `lib`:

- `buildMovementDetailStats`: saldos anterior/posterior, día y peso del mes.
- `filterMovements`: texto, tipo, fechas, categoría y cuenta, con orden por fecha.

`MemberIncomeField` conserva el input en línea y usa `useMemberIncome` para el
borrador, la validación y el guardado.

## Riesgos

El riesgo es perder el orden de los `toast` o el `finally` que apaga `busy`. Los
hooks copian la lógica literal; las pruebas de página existentes cubren cada
flujo y las nuevas pruebas fijan las utilidades y el ingreso del miembro.
