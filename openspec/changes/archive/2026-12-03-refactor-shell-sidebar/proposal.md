# Proposal

## Why

`shell/sidebar.tsx` reunía seis componentes del shell y la geometría de la barra
móvil en 543 líneas. Aunque tenía pruebas, cualquier cambio en una pieza
obligaba a leer todo el archivo.

## What Changes

- `notifications-menu.tsx`, `nav-visuals.tsx`, `sidebar-nav.tsx`,
  `desktop-header.tsx`, `header-nav.tsx`, `mobile-top-bar.tsx` y
  `mobile-nav.tsx`.
- `lib/mobile-nav.ts` con la geometría de la píldora activa.
- `sidebar.tsx` queda como barril de reexportación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/shell/sidebar.tsx` y siete archivos nuevos.
- Prueba de la geometría móvil.
- Sin cambios de markup, clases, enlaces ni comportamiento.
