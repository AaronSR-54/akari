# desarrollo/modo-demo Specification

## Purpose
Permitir revisar la aplicación con datos de ejemplo desde un entorno de desarrollo aislado, sin mezclar el seed con los datos reales ni con la cuenta de Supabase.

## Requirements

### Requirement: Modo demo aislado

Con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en desarrollo, la aplicación SHALL usar la base local `akari-demo` y SHALL cargar el seed de ejemplo antes de mostrar la app. MUST NOT escribir en la base `akari` ni sincronizar con Supabase.

#### Scenario: Arranque en modo demo

- **WHEN** el servidor de desarrollo arranca con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` y la base `akari-demo` está vacía
- **THEN** la app abre con las cuentas, movimientos y grupos de ejemplo ya cargados
- **AND** no se crea ni se modifica la base `akari`

#### Scenario: Sesión y nube

- **WHEN** el modo demo está activo y existen credenciales de Supabase
- **THEN** la app no inicia sesión, no descarga datos remotos y no sube cambios
- **AND** la tarjeta de cuenta muestra que la nube está desactivada por el modo demo

#### Scenario: Demo persistente

- **WHEN** se recarga la app en modo demo después de editar los datos de ejemplo
- **THEN** se conserva el estado de `akari-demo` y no se vuelve a sembrar mientras `demoLoaded` siga activo

### Requirement: Sobrescritura por línea de comandos

Los comandos de desarrollo SHALL aceptar `--no-demo` para forzar el modo demo a apagado aunque `apps/web/.env.local` lo tenga activado, sin dejar de reenviar el resto de argumentos al servidor.

#### Scenario: Forzar apagado

- **WHEN** se ejecuta `npm run dev -- --no-demo` con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en el `.env.local`
- **THEN** la app arranca contra la base `akari` y con la nube disponible según su configuración
- **AND** el resto de argumentos se pasa a `next dev`

#### Scenario: Worktree

- **WHEN** se ejecuta `npm run dev:worktree -- --no-demo`
- **THEN** el puerto asignado se conserva y el modo demo queda desactivado

### Requirement: Modo demo por defecto en worktrees

`npm run dev:worktree` y `npm run preview:worktree` SHALL activar el modo demo por defecto, sin depender de `apps/web/.env.local`, salvo que se pase `--no-demo`. El checkout principal SHALL mantener el modo demo como opt-in mediante esa variable.

#### Scenario: Worktree sin .env.local

- **WHEN** se ejecuta `npm run dev:worktree` en un worktree sin `NEXT_PUBLIC_AKARI_DEMO_MODE` en `.env.local`
- **THEN** la app arranca con `akari-demo` y el seed de ejemplo

#### Scenario: Worktree con --no-demo

- **WHEN** se ejecuta `npm run dev:worktree -- --no-demo`
- **THEN** la app arranca con la base `akari`, aunque el entorno tenga la variable activada

#### Scenario: Checkout principal

- **WHEN** se ejecuta `npm run dev` en el checkout principal sin la variable en `apps/web/.env.local`
- **THEN** la app usa la base `akari` y no activa el modo demo

### Requirement: Modo demo solo en desarrollo

El modo demo MUST estar desactivado en `next build`, `next start` y en las pruebas E2E, aunque la variable de entorno esté definida.

#### Scenario: Build de producción

- **WHEN** se compila la app con `NEXT_PUBLIC_AKARI_DEMO_MODE=1`
- **THEN** el resultado no activa el modo demo al arrancar en producción

#### Scenario: Pruebas E2E

- **WHEN** se ejecutan los E2E con la variable activada en el `.env.local`
- **THEN** las pruebas usan la base `akari` y el flujo normal, no el modo demo

### Requirement: Identificación del modo demo

La aplicación SHALL mostrar un distintivo visible en Ajustes y en la tarjeta de cuenta cuando el modo demo esté activo.

#### Scenario: Ajustes en modo demo

- **WHEN** se abre Ajustes con el modo demo activo
- **THEN** se muestra un aviso «Modo demo» que explica que la nube está desactivada y los datos son locales

#### Scenario: Tarjeta de cuenta

- **WHEN** se consulta la tarjeta de cuenta en modo demo
- **THEN** el estado indica «Modo demo» en lugar de «Sin configurar»

### Requirement: Exención de la compuerta de acceso

Con el modo demo activo, la aplicación SHALL abrir las rutas de la app sin exigir usuario de nube ni sesión temporal local, y MUST NOT redirigir a `/entrar` por falta de usuario.

#### Scenario: Arranque en modo demo

- **WHEN** la app arranca con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en desarrollo
- **THEN** abre directamente en la app con los datos de ejemplo
- **AND** no muestra `/entrar` ni crea una sesión temporal

#### Scenario: Navegación en modo demo

- **WHEN** la persona navega a otra ruta de la app en modo demo
- **THEN** la compuerta no la redirige a `/entrar`
- **AND** la nube sigue desactivada como ya define el modo demo

### Requirement: Selección del modo demo desde Ajustes

En desarrollo, Ajustes SHALL ofrecer un control para activar o desactivar el modo demo, mostrar su estado y explicar que usa una base local aparte y desactiva la nube. Al cambiarlo, la aplicación SHALL guardar la elección en el navegador y recargarse para abrir la base correspondiente. La elección SHALL imponerse al valor por defecto del entorno salvo que el comando de desarrollo fuerce el modo demo a apagado.

#### Scenario: Activar el modo demo

- **WHEN** la persona pulsa «Activar modo demo» en Ajustes durante el desarrollo
- **THEN** la elección se guarda en el navegador y la app se recarga contra la base `akari-demo`
- **AND** la base normal `akari` no se modifica y la nube queda desactivada

#### Scenario: Desactivar el modo demo

- **WHEN** la persona pulsa «Salir del modo demo» en Ajustes
- **THEN** la elección se guarda y la app se recarga contra la base normal `akari`
- **AND** los datos reales y la base de ejemplo se conservan

#### Scenario: Persistencia de la elección

- **WHEN** la persona recarga la app o la vuelve a abrir después de elegir el modo demo
- **THEN** se mantiene la última elección guardada en ese navegador
- **AND** la elección prevalece sobre el valor por defecto del entorno

#### Scenario: Comando con --no-demo

- **WHEN** el servidor de desarrollo arranca con `--no-demo`
- **THEN** el modo demo queda apagado y el control de Ajustes no permite activarlo
- **AND** la app abre la base normal aunque el navegador tuviera guardada la elección de demo

#### Scenario: Fuera de desarrollo

- **WHEN** la app se ejecuta en `next build` o `next start`
- **THEN** Ajustes no muestra el control de modo demo
- **AND** la app usa la base normal

### Requirement: Salida visible del modo demo

Con el modo demo activo, Ajustes SHALL mostrar una acción «Salir del modo demo» en el aviso de demo, y la caja de identidad SHALL mostrar ese mismo estado con una acción «Cerrar sesión» equivalente. La salida MUST desactivar el modo y recargar la app con la base normal sin borrar la base de ejemplo ni los datos reales.

#### Scenario: Aviso de Ajustes

- **WHEN** se abre Ajustes con el modo demo activo
- **THEN** el aviso «Modo demo» incluye la acción «Salir del modo demo»
- **AND** al pulsarla se vuelve a la base normal

#### Scenario: Caja de identidad

- **WHEN** se consulta la caja de identidad con el modo demo activo
- **THEN** indica «Modo demo» y ofrece la acción «Cerrar sesión»
- **AND** esa acción desactiva el modo demo y recarga con la base normal

#### Scenario: Vuelta a la base normal sin sesión

- **WHEN** la persona sale del modo demo y no tiene cuenta en la nube ni sesión temporal
- **THEN** los datos reales siguen guardados y la compuerta de acceso la lleva a `/entrar`
- **AND** la base `akari-demo` se conserva para la próxima vez que active el modo demo
