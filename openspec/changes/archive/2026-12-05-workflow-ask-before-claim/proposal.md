# Proposal

## Why

En la sesión de hoy, ante «inicia alguna de las tareas en to do», el agente eligió una tarjeta por su cuenta y lanzó el `claim`. El flujo ya pedía un `claim` explícito, pero dejaba abierta la interpretación de «alguna» o «la que sea» como permiso para escoger. La decisión de qué trabajo se empieza debe ser siempre de la persona.

## What Changes

- `AGENTS.md` y `.opencode/commands/kan-queue.md` exigen que, tras revisar la cola, el agente pregunte siempre qué tarjeta o tarjetas reclamar y no ejecute `claim` sin una elección explícita.
- Se aclara que «alguna», «la que sea», «tú decides» o similares no son una elección válida: el agente vuelve a mostrar las tarjetas libres y pide que concrete.
- `docs/desarrollo/flujo-colaborativo.md` y `docs/desarrollo/kanban.md` recogen la misma regla para que la documentación no se contradiga.
- Sin cambios en el código de la aplicación ni en el comportamiento del producto.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna: es un cambio de proceso y documentación del repositorio, no de comportamiento del producto.

## Impact

- `AGENTS.md`, `.opencode/commands/kan-queue.md`, `docs/desarrollo/flujo-colaborativo.md` y `docs/desarrollo/kanban.md`.
- No afecta a `apps/` ni `packages/`; no requiere E2E ni migraciones.
