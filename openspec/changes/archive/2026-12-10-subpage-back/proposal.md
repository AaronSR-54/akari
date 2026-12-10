# Proposal

## Why

Las pantallas de detalle —movimiento, cuenta, grupo, cuota y recurrencia— no tienen una vuelta propia. En escritorio se resuelve con la sidebar, pero en móvil la única salida es la navegación inferior, el gesto del navegador o el botón atrás del sistema. Tras abrir un detalle desde un aviso, el buscador o un enlace directo, no hay una acción visible y coherente para volver a la sección de la que cuelga la pantalla. Tampoco la hay al recargar o abrir un enlace profundo, donde el historial no sirve.

## What Changes

- **Una vuelta plana en el shell**: las subpáginas muestran un botón volver de 44 px con el chevron de la app, sin fondo ni borde en reposo. En móvil ocupa el hueco de la marca en la barra superior y sustituye al logo; en escritorio con navegación lateral va delante del título de `DesktopHeader`.
- **Sin altura extra y siempre visible en móvil**: la acción vive dentro de la barra existente y se mantiene visible al hacer scroll, también cuando el logo se desvanece.
- **Destino por ruta padre conocida**: `/movimientos/[id]` vuelve a `/movimientos`, `/cuentas/[id]` al resumen, `/cuentas/[id]/editar` a la cuenta, `/grupos/[id]` a `/grupos` y `/cuotas/[id]` y `/recurrentes/[id]` a `/pagos`. La vuelta es un enlace, no `router.back()`, para que un enlace directo o una recarga no saquen de la app.
- **Solo en subpáginas**: las páginas principales conservan el logo y no muestran vuelta. `/pagos/planificacion` tampoco la muestra porque su selector de vistas ya indica el contexto.
- **Accesible**: objetivo táctil de 44 px, foco visible y etiqueta «Volver a {sección}»; el `h1` de la página no cambia.
- **Sin cambios de datos**: no hay entidades, columnas, migraciones, Supabase ni copias nuevas.

## Capabilities

### New Capabilities

<!-- Ninguna: la vuelta pertenece al shell de la aplicación. -->

### Modified Capabilities

- `producto/shell-web`: las subpáginas muestran una vuelta plana en la barra superior móvil o delante del título de la cabecera de escritorio, con destino a su ruta padre y sin añadir altura.

## Impact

- `apps/web`: `backTargetFor` en `nav.ts`, `BackLink` en el shell, y los puntos de montaje `MobileTopBar`, `DesktopHeader` y `AppShell`.
- Pruebas unitarias de rutas y del shell; escenario E2E de vuelta en móvil y escritorio.
- `docs/desarrollo/arquitectura.md`, `docs/desarrollo/ui-design-system.md` y `docs/desarrollo/mapa-diseno-codigo.md`.
- Sin cambios en `packages/domain`, `packages/data`, `packages/tokens`, Supabase, Dexie ni el seed.
