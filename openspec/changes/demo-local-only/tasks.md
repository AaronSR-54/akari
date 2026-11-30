# Tasks

## 1. Identificar la demo en la capa de datos

- [x] 1.1 Crear `packages/data/src/demo.ts` con el prefijo reservado y `isDemoEntityId`, exportarlo desde `packages/data/src/index.ts` y verificar el typecheck del paquete.
- [x] 1.2 Hacer que `hasLocalData` ignore las entidades de demo y las categorías de fábrica, con una prueba en `packages/data/src/sync/state.test.ts` que cubra demo sola, catálogo de fábrica y datos propios.
- [x] 1.3 Hacer que `bootstrapLocalState` no marque entidades de demo como pendientes, con una prueba que compruebe que solo se marcan las entidades propias.

## 2. Excluir la demo del motor de sincronización

- [x] 2.1 Ignorar y limpiar marcas de demo en la subida del motor, con una prueba que verifique que no se llama al gateway y que no quedan cambios pendientes.
- [x] 2.2 Ignorar las filas de demo en la descarga del motor y eliminarlas de la cuenta, con una prueba que verifique que no se insertan en local y que el resto de filas sí se descargan.
- [x] 2.3 Añadir una prueba de integración que cargue la demo, descarte el seed y sincronice un espacio vacío sin subir cuentas de ejemplo, conservando y subiendo una cuenta propia creada antes.
- [x] 2.4 Añadir `deleteRows` al gateway, implementarlo en Supabase y en el gateway en memoria, y verificar que la demo remota desaparece en el siguiente ciclo.

## 3. Descartar la demo al vincular una cuenta

- [x] 3.1 Implementar `discardDemoData` en `packages/data/src/lifecycle.ts` para borrar las entidades de demo, sus marcas de sincronización y apagar `demoLoaded`/`demoSeedVersion`, con una prueba que confirme que los datos propios sobreviven.
- [x] 3.2 Llamar a `discardDemoData` desde `CloudProvider` al conectar una cuenta antes de subir o descargar, y verificar con typecheck y lint que el flujo de alta e inicio de sesión compila.
- [x] 3.3 Actualizar `docs/desarrollo/nube-supabase.md` para dejar escrito que la demo es local y se descarta al vincular una cuenta, y verificar que el documento mantiene el enlace desde Ajustes.
- [x] 3.4 Ocultar y bloquear la carga de datos de ejemplo en el onboarding cuando hay una sesión activa, y verificar con typecheck y lint.

## 4. Modo demo de desarrollo

- [x] 4.1 Crear `apps/web/src/lib/demo-mode.ts` con la bandera `NEXT_PUBLIC_AKARI_DEMO_MODE` limitada a `NODE_ENV=development` y el nombre `akari-demo`, y verificar el typecheck.
- [x] 4.2 Abrir `akari-demo` y sembrar la demo antes de marcar la app como lista en `Providers`, y verificar que el arranque en modo demo no pasa por el onboarding vacío.
- [x] 4.3 Desactivar Supabase y exponer `demoMode` en `CloudProvider`, y mostrar el distintivo en Ajustes y en la tarjeta de cuenta; verificar con typecheck y lint.
- [x] 4.4 Añadir `scripts/dev.mjs` y el flag `--no-demo` a `npm run dev` y `npm run dev:worktree`, forzando `NEXT_PUBLIC_AKARI_DEMO_MODE=0` sobre el `.env.local`.
- [x] 4.5 Documentar la variable en `.env.example` y `docs/desarrollo/puesta-en-marcha.md`, incluida la sobrescritura por línea de comandos.
- [x] 4.6 Hacer que `npm run dev:worktree` y `preview:worktree` activen el modo demo por defecto sin `.env.local`, con `--no-demo` como única excepción, y verificar el arranque del worktree.

## 5. Verificación del change

- [x] 5.1 Ejecutar `npm test` y confirmar que las pruebas nuevas y existentes pasan.
- [x] 5.2 Ejecutar `npm run typecheck`, `npm run lint` y `npm run build` y dejar el resultado anotado para la revisión.

## Workflow follow-up

- Revisar el frontal con `npm run preview:worktree`.
- Archivar el change y abrir la PR cuando la persona lo pida.
