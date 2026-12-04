# Proposal

## Why

`pages/onboarding.tsx` era la pantalla más grande del proyecto (589 líneas) y no
tenía prueba de página. Mezclaba la máquina de estados del asistente, dos
redirecciones, la medición de alturas, los `toast`, la carga de ejemplos y el
JSX de los cinco pasos.

## What Changes

- `lib/onboarding.ts`: pasos, metadatos, símbolos de divisa y lectura del día de
  ingreso, con pruebas.
- `hooks/use-onboarding.ts`: estado, inicialización desde ajustes, redirecciones,
  guardado por paso, salto de ingreso, demo y cierre.
- `hooks/use-onboarding-layout.ts`: alturas animadas de contenido y lateral.
- `onboarding-stepper.tsx` y un componente por paso
  (`name`, `currency`, `income`, `banks`, `cloud`).
- `pages/onboarding.tsx` queda como composición del asistente.
- Prueba de página del recorrido completo y del camino de ejemplo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`.

## Impact

- `apps/web/src/components/pages/onboarding.tsx`, siete archivos nuevos en
  `components/`, dos hooks y una utilidad.
- Sin cambios de textos, orden de pasos, clases, `aria-*` ni comportamiento.
