# Tasks

## 1. Regla de selección de tarjetas

- [x] 1.1 Actualizar la sección «Revisar la cola» de `AGENTS.md` con la regla de preguntar siempre qué tarjetas reclamar y el rechazo explícito de «alguna»/«la que sea»; verificar leyendo la sección y comprobando que el flujo canónico también la menciona.
- [x] 1.2 Actualizar `.opencode/commands/kan-queue.md` para que el atajo pida una elección concreta; verificar que sus pasos no permiten elegir tarjeta por cuenta propia.

## 2. Documentación de apoyo

- [x] 2.1 Actualizar `docs/desarrollo/flujo-colaborativo.md` (disparadores, cola y sección «Reclamar una tarea»); verificar que no queda ninguna instrucción que permita al agente elegir.
- [x] 2.2 Actualizar `docs/desarrollo/kanban.md` para que `claimable` no se presente como permiso para elegir; verificar la lectura del apartado de la cola.

## 3. Verificación

- [x] 3.1 Ejecutar `openspec validate workflow-ask-before-claim --strict` y confirmar que el change es válido con `skip_specs`.
- [x] 3.2 Ejecutar `node scripts/kan-sync.mjs queue --json` y confirmar que la consulta sigue funcionando y no escribe en el tablero.

## Workflow follow-up

- Archivar, publicar la rama y abrir la PR; después `node scripts/kan-sync.mjs done workflow-ask-before-claim --pr <url>`.
