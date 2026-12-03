# Proposal

## Why

Las pantallas de detalle repetían el mismo patrón: estado de modales, `toast`,
navegación y llamadas a casos de uso dentro del componente. Movimientos, pagos a
plazos, grupos y recurrencias superaban las 400 líneas y varias acciones solo se
probaban de forma indirecta.

## What Changes

- `use-installment-detail-actions`: registrar cuota, cambiar fecha base,
  finalizar, reactivar y eliminar.
- `use-movement-detail-actions`: edición y borrado con deshacer.
- `use-group-detail-actions`: rol, cuenta del miembro, liquidación e ingreso
  mensual; con `MemberIncomeField` como componente.
- `use-recurrence-detail-actions`: pago, pausa, fecha, finalización y borrado.
- `buildMovementDetailStats` y `filterMovements` como utilidades puras con
  pruebas.
- Las pantallas conservan el JSX y delegan en los hooks.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `pages/installment-detail.tsx`, `movement-detail.tsx`, `group-detail.tsx`,
  `recurrence-detail.tsx`, `movements.tsx` y cinco archivos nuevos.
- Pruebas nuevas de las utilidades y del hook de grupo.
