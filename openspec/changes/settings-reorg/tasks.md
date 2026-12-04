# Tasks

## 1. Estructura de la pantalla

- [x] 1.1 Componer `pages/settings.tsx` con `PageHeaderResponsive` sin acción ni subtítulo, `HeadingMeta`, banner de demo condicional y una rejilla de dos columnas en `lg` con orden móvil Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos. Verificar con `npm run typecheck`.
- [x] 1.2 Crear `settings-appearance-card.tsx` con el tema en `SelectPill` y `settings-payments-card.tsx` con el `Switch` de registro automático, manteniendo los nombres accesibles actuales. Verificar con `npm run typecheck` y `npm test -- settings`.
- [x] 1.3 Retirar la fila «Navegación de escritorio» de Ajustes, dejar la barra lateral como shell de escritorio por defecto y añadir la migración de esquema `v7` que normaliza `shellMode` a `sidebar`; conservar la variante de cabecera superior en el shell y actualizar las pruebas de migración. Verificar con `npm test -- migration`.

## 2. Perfil y tarjetas laterales

- [x] 2.1 Crear `settings-identity-card.tsx` con cabecera compacta (avatar, nombre, subtítulo, badge de estado y acción de sesión), acción Editar, y una fila de cuatro `DetailField`: divisa, ingreso, cuenta y sincronización; en modo demo la acción es «Cerrar sesión» y sale del modo. Conservar `data-profile="panel"` y los textos que usan las pruebas. Verificar con `npm test -- settings`.
- [x] 2.2 Sustituir `settings-storage-cards.tsx` por `settings-storage-card.tsx`: estado, uso, persistencia y mensaje en una sola tarjeta; retirar las tarjetas de «Copia de seguridad» y «Límites de esta fase». Verificar con `npm run typecheck`.
- [x] 2.3 Crear `settings-privacy-card.tsx` con el aviso de copia sin cifrar, la ausencia de contraseña local y el enlace a desviaciones. Verificar con `npm run typecheck` y `npm test -- settings`.

## 3. Cuenta, datos y zona de riesgo

- [x] 3.1 Componer estado, sincronización, conexión y cierre de sesión en la caja de identidad con `useCloud` y `cloudStatusInfo`; retirar esas filas del panel antiguo y mantener `CloudAccountCard` para el alta de onboarding. Verificar con `npm test -- settings`.
- [x] 3.2 Crear `settings-data-section.tsx` con una tarjeta de filas al estilo del listado de movimientos para copia (exportar/importar), datos de ejemplo, modo demo y borrado local; mantener las guardas de cuenta conectada, la confirmación de demo/borrado y el input «Archivo de copia de seguridad». Verificar con `npm test -- settings`.
- [x] 3.3 Retirar `settings-data-panel.tsx` y las referencias al panel antiguo, y comprobar que no quedan acciones duplicadas (exportar, cerrar sesión, sincronización). Verificar con `grep` de los textos y `npm run typecheck`.

## 4. Pruebas de la reorganización

- [x] 4.1 Actualizar `test/apps/web/src/components/pages/settings.test.tsx` para la nueva estructura, el tema en `SelectPill` y la ubicación de exportar, demo y borrado; verificar con `npm test -- settings`.
- [x] 4.2 Actualizar `e2e/questions-settings.spec.ts` para el tema como selector y las acciones en su nueva ubicación, y `e2e/shell.spec.ts` para fijar la variante de escritorio directamente en IndexedDB, sin ejecutarlo. Verificar con `npm run lint` y revisión del diff.

## 5. Modo demo desde la interfaz

- [x] 5.1 Convertir `lib/demo-mode.ts` en resolución en tiempo de ejecución (`resolveDemoMode`, `writeDemoModePreference`, disponibilidad y bloqueo por `--no-demo`), y pasar `demoMode` de `Providers` a `CloudProvider`; verificar con `npm run typecheck`.
- [x] 5.2 Crear `hooks/screens/use-demo-mode.ts` con la escritura de la preferencia y la recarga, y añadir el control «Activar modo demo»/«Salir del modo demo» en `settings-data-section.tsx` y la salida en el aviso de Ajustes y en `cloud-account-card.tsx`; verificar con las pruebas de página y de la tarjeta.
- [x] 5.3 Actualizar las pruebas de `cloud-provider` y de la página de Ajustes para el nuevo prop, la activación y la salida del modo demo; verificar con `npm test -- settings cloud-provider cloud-account-card demo-mode`.

## 6. Verificación final

- [x] 6.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y dejar constancia del resultado.
- [x] 6.2 Dejar el frontal abierto en `npm run preview:worktree` y comprobar que `/ajustes` carga (HTTP 200); el repaso visual final de escritorio y móvil queda para la persona.

## Workflow follow-up

- Ejecutar `npm run e2e` o `npm run e2e:worktree` solo cuando la persona lo pida.
- Archivar el change y abrir la PR solo cuando la persona lo pida explícitamente.
