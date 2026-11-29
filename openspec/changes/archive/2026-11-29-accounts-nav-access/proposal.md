# Proposal

## Why

Hoy las cuentas solo se alcanzan desde el bloque del resumen, el buscador o un enlace directo: la navegación principal no ofrece un destino propio y quien trabaja a diario con una cuenta concreta tiene que pasar primero por el resumen. Un acceso directo en el nav reduce ese recorrido sin añadir una pantalla nueva que duplique el listado que ya muestra el resumen.

## What Changes

- Añadir el destino «Cuentas» a la navegación principal compartida (sidebar de escritorio, header superior alternativo, cabecera de tablet y barra inferior móvil).
- El destino abre el detalle de la primera cuenta activa en el mismo orden que usa el resumen (la más antigua por `createdAt`), es decir, `/cuentas/{id}`.
- Marcar «Cuentas» como destino activo en el detalle y la edición de cualquier cuenta (`/cuentas/...`).
- Sin cuentas activas, el destino lleva al resumen (`/`), donde ya existe el estado vacío con el alta de cuenta; no se crea ninguna ruta ni pantalla nueva.
- Ajustar la barra inferior móvil para repartir cuatro destinos manteniendo el botón central de alta de movimiento y el indicador de destino activo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `producto/shell-web`: la navegación principal pasa de tres destinos (Resumen, Movimientos, Grupos) a cuatro, con «Cuentas» como acceso directo al detalle de la primera cuenta activa y con el marcado de destino activo para toda la sección de cuentas; se documenta también el reparto de cuatro destinos en la barra móvil.

## Impact

- `apps/web/src/components/nav.ts`: nuevo destino y resolución del enlace dinámico a la primera cuenta.
- `apps/web/src/components/shell/sidebar.tsx`: los cuatro componentes de navegación consumen el enlace resuelto y marcan la sección activa; geometría de la barra inferior móvil con cuatro destinos.
- `apps/web/src/components/shell/app-shell.tsx`: resuelve el enlace con las cuentas activas y lo pasa a las variantes de navegación.
- Pruebas unitarias de la navegación (`apps/web/src/components/shell/sidebar.test.tsx`) y E2E del shell (`e2e/shell.spec.ts`) para el nuevo destino, el fallback sin cuentas y el destino activo.
- Documentación de rutas y shell en `docs/desarrollo/arquitectura.md`.
- Sin cambios en `packages/domain`, `packages/data`, `packages/ui`, base de datos remota ni migraciones.
