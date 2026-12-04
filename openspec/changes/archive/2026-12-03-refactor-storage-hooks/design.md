# Design

## Reparto

- **Hook**: estado, efectos y llamadas a `@akari/data`. Es la frontera de I/O
  autorizada (`components/hooks/`).
- **Lib**: constantes, formateo y descarga de archivos. Nada de React.
- **Pantalla**: JSX, `toast`, navegación y guards de sesión.

## `useSettingsStorage`

Devuelve `storage`, `busy`, `setBusy`, `exportBackupJson`, `importBackupFile`,
`loadDemo`, `reset` y `refresh`. No conoce `toast` ni el router: los mensajes y
la navegación se quedan en la pantalla, que conserva los mismos títulos y
descripciones.

`exportBackupJson` devuelve el JSON y la pantalla lo descarga con
`downloadTextFile`; así el hook no toca el DOM y la descarga queda aislada.

## `useHasLocalData` y `useDemoDataLoader`

Son adaptadores finos sobre `hasLocalData` y `loadDemoDatabase`. Reciben la base
del contexto de datos y devuelven una función estable; no añaden estado.

## Guard

La lista base del guard es bidireccional. Al retirar los tres imports directos,
las entradas de `login`, `onboarding` y `settings` sobran y el test falla si se
quedan. Se eliminan junto con su párrafo en la documentación.

## Riesgos

El riesgo es que un `catch` cambie de mensaje o que se pierda el `finally` que
limpia el input de importación. Se conservan ambos y se cubren con las pruebas
de página existentes de Ajustes.
