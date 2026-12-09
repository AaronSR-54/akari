# Tasks

## 1. Vault de datos

- [x] 1.1 Implementar `createDeviceVault`, `unwrapVaultWithDevice` y `migrateVaultToDevice` en `packages/data/src/crypto/vault.ts`, con `version: 2`, clave de dispositivo no exportable y aceptación de v1; verificar con pruebas de criptografía.
- [x] 1.2 Retirar `createVault`, `rewrapPasscode`, `updateAutoLock` y `DEFAULT_AUTO_LOCK_MINUTES` de la API pública, conservando el desbloqueo v1 con contraseña y clave de recuperación para migrar; verificar que el paquete compila y sus pruebas pasan.

## 2. Proveedor y compuerta

- [x] 2.1 Reescribir `VaultProvider` para crear y desbloquear automáticamente, descartar vaults v1 sin pantalla y eliminar auto-lock, bloqueo manual, cambio de contraseña y `BroadcastChannel`; verificar con pruebas del proveedor.
- [x] 2.2 Reducir `vault-context` y `vault-gate` a los estados `loading`/`disabled`/`unlocked`/`error`, sin ninguna pantalla de clave; verificar con pruebas de la compuerta.
- [x] 2.3 Eliminar todas las pantallas de clave y el código de migración, y actualizar los textos de onboarding; verificar que no quedan referencias a esas pantallas.

## 3. Ajustes y copias

- [x] 3.1 Quitar de Ajustes el bloqueo manual, el cambio de contraseña y sus diálogos, y mostrar solo el estado del cifrado; verificar con pruebas de Ajustes.
- [x] 3.2 Renombrar el passcode de copias a «contraseña de la copia» en diálogos y textos, sin cambiar el cifrado del archivo; verificar con pruebas de exportación/importación.

## 4. E2E y documentación

- [x] 4.1 Simplificar `createVaultIfNeeded`/`unlockVault` en `e2e/helpers.ts` y reescribir `e2e/vault.spec.ts` para comprobar que no aparece ninguna contraseña local tras recargar.
- [x] 4.2 Actualizar `docs/desarrollo/cifrado-local.md`, `arquitectura.md`, `nube-supabase.md`, `puesta-en-marcha.md` y `mapa-diseno-codigo.md` para describir el desbloqueo automático.

- [x] 4.3 Unificar el tamaño del logo de carga en el arranque y dentro del contenido, y añadir la prueba que impide volver a separar las escalas; verificar con la prueba del sistema de diseño.

## 5. Verificación

- [x] 5.1 Ejecutar `npm run typecheck` y `npm run lint` sin errores.
- [x] 5.2 Ejecutar `npm test` con todas las pruebas en verde.
- [x] 5.3 Ejecutar `npm run build` correctamente.
- [x] 5.4 Ejecutar `npm run e2e:worktree` cuando la persona lo pida y confirmar que no aparece ninguna pantalla de clave.

## 6. Correcciones absorbidas

- [x] 6.1 Panel de avisos: botón «Limpiar notificaciones», sin «Ver todos los pagos» y disco de icono con `bg-surface-sunken`; probado en dominio, componente y E2E.
- [x] 6.2 Separación única cabecera-contenido y subtítulo del hero de Pagos; probado en componente y E2E.
- [x] 6.3 Carruseles de escritorio con gesto horizontal de trackpad y rueda vertical libre; probado en el hook, el helper y E2E.
- [x] 6.4 Unificar el calendario al tamaño compacto de Pagos (celda `h-9`, cabecera `h-6`, sin `dense`/`fill`) y llevar la proporción de columnas `7fr`/`13fr` a Movimientos y al detalle de cuenta; cubierto con pruebas del calendario y del sistema de diseño.
- [x] 6.5 Agrupar en Pagos el selector de tipo, las acciones de alta y el calendario en un mismo panel, como los filtros de Movimientos; cubierto con prueba de componente.
- [x] 6.6 Dar al calendario de Pagos el fondo hundido de Movimientos y añadir la variante `comfortable` para el rango de Movimientos; cubierto con pruebas del calendario y de Pagos.
- [x] 6.7 Extender el fondo hundido con padding a los calendarios del detalle de movimiento, recurrencia y plan de cuotas; cubierto con pruebas de ambos componentes.
- [x] 6.8 Animar el cambio de altura entre calendario y lista en el detalle de pagos con `useAnimatedHeight` y `duration-slow`, respetando `prefers-reduced-motion`; cubierto con prueba del componente.

## 7. Reorganización de Ajustes

- [x] 7.1 Componer Ajustes en tarjetas por sección —Perfil y cuenta, Apariencia, Pagos, Almacenamiento, Datos y copia y Privacidad— con rejilla adaptable y orden móvil; sustituir el panel único y las tarjetas de almacenamiento antiguas.
- [x] 7.2 Reunir perfil y cuenta en una sola caja de identidad, mover el tema a `SelectPill`, separar Apariencia y Pagos y retirar el control de navegación de escritorio.
- [x] 7.3 Mantener la copia cifrada con su propia contraseña en la sección de datos y actualizar los textos de privacidad al cifrado automático con clave de dispositivo.
- [x] 7.4 Resolver el modo demo en tiempo de ejecución, persistir la elección, añadir su control en Ajustes y la salida visible en el aviso y en la caja de identidad.
- [x] 7.5 Ampliar la migración v7 para normalizar `shellMode` a `sidebar` sin perder las filas existentes; cubierto con la prueba de migración.

## 8. Balance del resumen y entorno de los worktrees

- [x] 8.1 Subir a tres los movimientos recientes del widget de balance y actualizar su prueba.
- [x] 8.2 Rediseñar la vista de balance para alternar saldo estimado, cambio previsto, media diaria y variación con un control «Cambiar», conservando el saldo actual como pie; cubierto con prueba del widget.
- [x] 8.3 Enlazar `apps/web/.env.local` desde el checkout principal al crear o arrancar un worktree para que Supabase quede configurado por defecto; documentado en `.env.example` y en las guías de puesta en marcha y nube.
- [x] 8.4 Subir a cuatro los pagos por página de «Próximos pagos» en escritorio y paginar todos los activos sin tope; cubierto con pruebas del componente.
- [x] 8.5 Cerrar la vista de balance con el resumen de ingresos, gastos y neto del mes para repartir el alto de la tarjeta y eliminar el hueco vacío; cubierto con pruebas del widget.
- [x] 8.6 Limitar el gesto horizontal del trackpad a una página por gesto aunque el impulso siga llegando; cubierto con prueba del carrusel.

## Workflow follow-up

- Archivar el change cuando la persona lo pida explícitamente.
- Abrir la PR con `node scripts/kan-sync.mjs pr-body auto-unlock-vault` como borrador y mover la tarjeta a DONE tras publicarla.
