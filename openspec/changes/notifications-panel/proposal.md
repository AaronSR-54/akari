# Proposal

## Why

El panel de avisos cierra su lista con un enlace «Ver todos los pagos» que compite con las filas accionables y no resuelve la necesidad real de la persona: dejar la bandeja despejada. Además, los iconos de cada aviso usan el fondo de superficie por defecto, que en el panel elevado y semitransparente se ve como un disco opaco y rompe la integración visual con la tarjeta.

## What Changes

- **Fuera el enlace de salida**: el panel deja de mostrar «Ver todos los pagos» en el pie.
- **Botón «Limpiar» en la cabecera**: junto al botón de cerrar, a su izquierda, el panel SHALL ofrecer un botón «Limpiar notificaciones» que retira de la bandeja los avisos actuales y MUST persistir la limpieza para que no reaparezcan al reabrir el panel.
- **Avisos descartados**: se guardan como identificadores descartados en los ajustes locales; un aviso descartado deja de listarse y de contar en la campana hasta que cambie su identificador (nueva ocurrencia, importe distinto u otra actividad).
- **Iconos con disco visible**: el disco del icono de cada aviso usa el fondo hundido (`surface/sunken`), el mismo patrón que otros discos de icono de la app, para que se vea sobre las filas claras y oscuras.
- **Sin cambios de esquema**: no hay columnas nuevas en Supabase ni migración de Dexie; los identificadores descartados viajan en el objeto de ajustes local.

## Capabilities

### New Capabilities

<!-- Ninguna: el comportamiento pertenece a los avisos ya existentes. -->

### Modified Capabilities

- `producto/avisos`: se retira el enlace «Ver todos los pagos», se añade la limpieza de la bandeja con persistencia y se ajusta el fondo de los iconos de cada aviso.

## Impact

- `packages/domain`: `buildNotifications` acepta los identificadores descartados y los excluye del resultado.
- `packages/data`: sin cambios de tablas ni migraciones; los ajustes locales guardan la nueva lista.
- `apps/web`: `useNotifications` lee los descartados, un nuevo hook de limpieza los persiste y el panel de avisos cambia la cabecera y el fondo del icono.
- `docs/desarrollo/ui-design-system.md`: se anota la decisión de limpieza de avisos y el uso del fondo elevado en los iconos.
- Pruebas de dominio, componente y E2E del panel de avisos.
