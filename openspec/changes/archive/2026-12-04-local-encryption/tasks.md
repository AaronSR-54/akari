# Tasks

## 1. Criptografía base y vault

- [x] 1.1 Crear `packages/data/src/crypto/` con utilidades de codificación (base64, base32 de Crockford), PBKDF2-SHA-256, HKDF y AES-GCM, y verificar con pruebas de ida y vuelta y vectores fijos que `npm test -- crypto` pasa.
- [x] 1.2 Definir el formato `vault` v1 y las funciones de crear, desenvolver con contraseña, desenvolver con clave de recuperación y reenvolver contraseña en `packages/data/src/crypto/vault.ts`; verificar con pruebas de contraseña incorrecta, clave incorrecta y sobre manipulado que el error es uniforme y no se devuelve clave.
- [x] 1.3 Añadir la tabla `vault` y subir `SCHEMA_VERSION` a 7 con los índices mínimos de la tabla de diseño; verificar con una prueba que una base v6 con datos migra a v7 sin perder filas ni valores.
- [x] 1.4 Crear `docs/desarrollo/cifrado-local.md` con modelo de amenaza, jerarquía de claves, formatos de vault y fila, y límites del cifrado; verificar que las constantes y formatos documentados coinciden con el código.
- [x] 1.5 Añadir el puente de `crypto.subtle` desde `node:crypto` en `vitest.setup.ts` si jsdom no lo expone; verificar que la suite existente sigue pasando con `npm test`.

## 2. Fila sellada y repositorios

- [x] 2.1 Implementar `sealEntity` y `openEntity` en `packages/data/src/crypto/sealed.ts` con AAD por tabla e id y comprobación de que los campos índice en claro coinciden con los descifrados; verificar con pruebas de ida y vuelta, AAD cruzado y campo índice manipulado.
- [x] 2.2 Adaptar `createRepositories` para sellar al escribir y abrir al leer, incluida la tabla `settings`, sin cambiar la API pública que consumen los hooks; verificar con las pruebas de repositorios existentes más una nueva de datos cifrados en IndexedDB.
- [x] 2.3 Adaptar `backup`, `lifecycle` y `sync/state` para leer y escribir a través del códec en lugar de `db.table(...)` directo; verificar que `hasLocalData`, `clearDatabase`, `resetDatabase` y `discardDemoData` conservan su comportamiento con pruebas.
- [x] 2.4 Sustituir la lectura directa de `db.settings` en `cloud-provider` y en cualquier hook por el repositorio; verificar con la prueba de arranque del proveedor que la app muestra los ajustes descifrados.

## 3. Migración del espacio existente

- [x] 3.1 Implementar `sealDatabase(db, dek)` idempotente que cifra solo filas sin `__enc`, en una transacción, y escribe el vault al final; verificar con pruebas de éxito, reintento tras fallo simulado y recuento de entidades intacto.
- [x] 3.2 Implementar la detección de espacio sin vault con filas en claro y el flujo de migración (crear contraseña, crear clave de recuperación, sellar); verificar con una base v6 sembrada que tras migrar no queda ningún campo sensible legible y el vault existe.
- [x] 3.3 Hacer que `resetDatabase` elimine el vault y la clave de recuperación además de los datos; verificar con una prueba que la siguiente apertura vuelve al estado de creación de contraseña.
- [x] 3.4 Documentar en `docs/desarrollo/cifrado-local.md` y `docs/desarrollo/desviaciones.md` la migración, el rollback y el riesgo de una pestaña antigua abierta durante el despliegue; verificar que los pasos descritos coinciden con el flujo implementado.

## 4. Puerta de desbloqueo y pantallas

- [x] 4.1 Crear `VaultProvider` con estados `setup`, `locked` y `unlocked`, clave en memoria y `BroadcastChannel('akari-vault')`; verificar con pruebas de transición de estados que la clave no se persiste en `localStorage` ni IndexedDB.
- [x] 4.2 Crear la pantalla de creación de contraseña con confirmación, mínimo 8 caracteres y explicación de pérdida irrecuperable; verificar con pruebas de validación y de que no se permite continuar con contraseñas distintas.
- [x] 4.3 Crear la pantalla de clave de recuperación con copia y confirmación obligatoria de que se ha guardado; verificar con una prueba de que la clave se muestra una sola vez y no se puede omitir la confirmación.
- [x] 4.4 Crear la pantalla de desbloqueo con contraseña y clave de recuperación, error uniforme y espera creciente tras intentos fallidos; verificar con pruebas de error, reintento y reinicio de la espera tras desbloquear.
- [x] 4.5 Integrar `VaultGate` en `(app)` y `/onboarding`, con exención de `/entrar` y del modo demo; verificar con pruebas de rutas que sin desbloquear no se renderiza contenido con datos y que la demo sigue abriendo.
- [x] 4.6 Añadir en Ajustes el bloqueo manual, el acceso al cambio de contraseña y el aviso de que la nube sigue en claro; actualizar `docs/desarrollo/ui-design-system.md` si se añade un componente y verificar con pruebas de la pantalla.
- [x] 4.7 Escribir el spec de E2E del flujo crear contraseña, recargar, desbloquear y bloquear; verificar que el archivo sigue las convenciones de `e2e/` (sin ejecutarlo en este change salvo petición).

## 5. Bloqueo y cambio de contraseña

- [x] 5.1 Implementar el bloqueo por inactividad con temporizador configurable (15 minutos por defecto) y reinicio en actividad; verificar con pruebas de temporizadores falsos que bloquea al vencer y no antes.
- [x] 5.2 Implementar el bloqueo manual y la propagación a otras pestañas; verificar con una prueba de `BroadcastChannel` que la segunda pestaña pasa a bloqueada sin perder datos.
- [x] 5.3 Implementar el cambio de contraseña comprobando la actual y reenvolviendo la DEK sin recifrar filas; verificar con pruebas de éxito, contraseña actual incorrecta y apertura posterior con la nueva.
- [x] 5.4 Implementar el desbloqueo con clave de recuperación y la creación de una contraseña nueva después; verificar con pruebas de clave válida, clave inválida y que la clave antigua deja de servir tras el cambio.

## 6. Copias cifradas

- [x] 6.1 Implementar la exportación cifrada que pide la contraseña, deriva una clave con salt nuevo y produce el sobre `akari-backup-v1`; verificar con pruebas de ida y vuelta, contraseña incorrecta y ausencia de texto plano sensible en el archivo.
- [x] 6.2 Adaptar la importación para detectar el sobre cifrado, pedir la contraseña y validar antes de sustituir; verificar con pruebas de copia cifrada válida, contraseña incorrecta y copia corrupta sin cambios en los datos.
- [x] 6.3 Mantener la importación del JSON legado solo tras confirmación explícita; verificar con una prueba de que sin confirmación no se modifica nada y con confirmación el resultado queda cifrado.
- [x] 6.4 Actualizar la UI y los textos de Ajustes (exportar, importar, aviso de copia cifrada y contraseña de la copia antigua); verificar con pruebas de componente y con `docs/desarrollo/puesta-en-marcha.md` actualizado.

## 7. Sincronización

- [x] 7.1 Adaptar el motor de sincronización para abrir la entidad antes de `toRemoteRow` y sellarla antes de escribir la fila remota en local; verificar con pruebas de push y pull que los datos remotos siguen en claro y los locales quedan cifrados.
- [x] 7.2 Revisar `bootstrapLocalState`, `clearSyncedData`, `getSyncOwner` y el descarte de demo con el nuevo formato; verificar con pruebas de vinculación y borrado que no quedan sobres huérfanos ni datos legibles.
- [x] 7.3 Actualizar `docs/desarrollo/nube-supabase.md` para explicar que la nube recibe filas descifradas, que la sincronización solo ocurre con el espacio desbloqueado y que no hay cifrado de extremo a extremo; verificar que el texto coincide con el motor.

## 8. Integración y verificación

- [x] 8.1 Ejecutar `npm run typecheck` y `npm run lint` y corregir los errores.
- [x] 8.2 Ejecutar `npm test` completo y comprobar que las pruebas nuevas y las existentes pasan.
- [x] 8.3 Ejecutar `npm run build` y comprobar que el build de producción termina.
- [x] 8.4 Probar manualmente con una base v6 real: crear contraseña, verificar que IndexedDB no muestra importes, recargar, desbloquear, exportar e importar; registrar el tiempo de descifrado del resumen y actualizar los riesgos del diseño si empeora la percepción.
- [x] 8.5 Verificar que los textos no prometen cifrado de extremo a extremo ni protección frente al administrador de Supabase en Ajustes, onboarding y documentación.

## Workflow follow-up

- Ejecutar `npm run e2e` cuando la persona lo pida y corregir lo que falle.
- Archivar el change y abrir la PR solo cuando se pida explícitamente.
- Resolver el conflicto de `docs/desarrollo/cifrado-local.md` con `security-hardening` mergeando en serie.
