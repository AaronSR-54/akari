# Proposal

## Why

`account-panel.tsx` mezclaba cuatro piezas distintas: la tarjeta de cuenta,
el diálogo de acceso, el formulario completo y utilidades de estado. Además,
`cloud-provider.tsx` guardaba en su interior mensajes de Auth, la intención de
conexión y la clave del perfil, sin pruebas directas.

## What Changes

- `lib/cloud-session.ts`: intención de conexión, mensajes de Auth y de sync,
  clave de perfil y modo de conexión.
- `lib/cloud-status.ts`: etiqueta, tono y texto por estado, y fecha de la última
  sincronización.
- `cloud-auth-form.tsx`, `cloud-auth-dialog.tsx` y `cloud-account-card.tsx`.
- `account-panel.tsx` queda como barril de reexportación para no tocar imports.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/account-panel.tsx`, `cloud-provider.tsx` y cuatro
  archivos nuevos en `components/` y `lib/`.
- Pruebas de `cloud-session` y `cloud-status`.
- Sin cambios de mensajes, estados ni markup.
