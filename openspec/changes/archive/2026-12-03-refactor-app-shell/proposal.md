# Proposal

## Why

`AppShellInner` reunía la secuencia de arranque, el atajo de búsqueda, el
desvanecido del contenido y la detección de móvil dentro del componente. Eran
efectos con temporizadores, listeners y observadores que no se probaban.

## What Changes

- `hooks/use-app-shell.ts` con `useIsMobile`, `useBootSequence`,
  `useScrollFade` y `useSearchShortcut`.
- `app-shell.tsx` conserva el JSX, el redirect de sesión y el `onScroll` de la
  raíz, pero delega los efectos.
- Pruebas de móvil, arranque y atajo ⌘K.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `components/shell/app-shell.tsx` y un hook nuevo.
- Sin cambios de comportamiento ni de markup.
