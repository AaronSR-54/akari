# Proposal

## Why

La interfaz ha acumulado tres controles segmentados con la misma función —`SlidingTabs`, `SegmentedControl` y `TabSwitch`— y dos selectores de cuenta con distinto disparador y distinto panel —`AccountMenu` y `AccountPicker`—. El resultado es incoherente entre pantallas, multiplica el mantenimiento y provoca fallos concretos: el selector de pagos pierde el fondo en tema oscuro porque su carril usa una superficie que coincide con el lienzo. Además, movimientos y pagos aplican dos anchos de columna y dos paneles de filtro distintos al mismo patrón de pantalla.

## What Changes

- **Un solo selector segmentado**: todas las selecciones de vista y filtro usarán el control del login (`SlidingTabs`), incluido el periodo Semana/Mes/Año del panel de estadísticas, los formularios y los filtros de pagos y calendario. `SegmentedControl` y `TabSwitch` se retiran para no mantener tres variantes equivalentes.
- **Carril legible en ambos temas**: el carril del selector segmentado SHALL distinguirse del fondo también en tema oscuro, donde hoy comparte color con el lienzo; la corrección aplica a todos los selectores unificados y a los controles hundidos que use el panel de filtros.
- **Un solo selector de cuenta**: todas las elecciones de cuenta usarán el selector de tarjetas de la página de cuentas —panel anclado en escritorio y hoja inferior en móvil— con banco, nombre, saldo, divisa y tipo. Sustituye a los desplegables simples en el detalle de cuenta, el filtro de movimientos, los formularios de movimiento, recurrencia y plan de cuotas, y los miembros de grupo.
- **Columnas y panel de filtros alineados**: movimientos adoptará el ancho de columnas de pagos (`DetailColumns`) y pagos adoptará el panel de filtros de movimientos (tarjeta con búsqueda/filtros en escritorio y modal en móvil), conservando saldo, calendario, acciones y estados vacíos.
- **Sin cambios de datos**: no hay entidades, migración de Dexie, SQL ni rutas nuevas. El alcance es de presentación, con pruebas unitarias y E2E actualizadas.

## Capabilities

### New Capabilities

<!-- Ninguna: son cambios de presentación sobre capacidades existentes. -->

### Modified Capabilities

- `producto/componentes`: un único selector segmentado y un único patrón de selector de cuenta, con carril visible en tema claro y oscuro.
- `producto/estadisticas`: el filtro Semana/Mes/Año usa el selector segmentado común.
- `producto/finanzas-personales`: selector de cuenta común en detalle, filtros y formularios; pagos y movimientos comparten columnas y panel de filtros.

## Impact

- `packages/ui`: consolidación de `segmented.tsx`, catálogo de componentes y pruebas de accesibilidad del selector.
- `apps/web`: fusión de `account-menu.tsx` y `account-picker.tsx`; actualización de `payments.tsx`, `movements.tsx`, `stats-panel.tsx`, `account-detail.tsx`, formularios de movimiento/recurrencia/plan y de grupo, e importación CSV.
- `docs/desarrollo/ui-design-system.md`: catálogo, decisión de selector único y checklist.
- `e2e`: filtros de periodo como pestañas, selector de cuenta en formularios y filtros, y panel de pagos.
- Sin cambios en Supabase, Dexie, copias de seguridad, dominio ni rutas.
