# Tasks

## 1. Modelo de navegación

- [x] 1.1 Dejar `navItems` con cuatro destinos en este orden: Resumen, Movimientos, Grupos y Pagos; retirar «Cuentas» y su `section`. Verificar que `navItems` exporta exactamente esos cuatro rótulos.
- [x] 1.2 Añadir a `NavItem` una lista de secciones heredadas y hacer que `isNavItemActive` la consulte además de `href`; Resumen declara `/cuentas`. Verificar con una prueba que `/cuentas/{id}` y `/cuentas/{id}/editar` marcan Resumen y `/ajustes` no marca ninguno.
- [x] 1.3 Retirar `resolveNavHref` y `resolveAccountsHref` de `nav.ts`, junto con sus tipos y pruebas. Verificar que `npm run typecheck` solo señala los usos pendientes del shell, que se corrigen en el grupo 2.
- [x] 1.4 Reescribir `apps/web/src/components/nav.test.ts`: cuatro destinos, sección heredada de Resumen, rutas de cuenta, rutas sin destino y ausencia de las dos funciones retiradas. Verificar con `npm test -- nav.test.ts`.

## 2. Shell

- [x] 2.1 Retirar de `app-shell.tsx` el cálculo de `accountsHref` y su propagación a las cuatro variantes. Verificar que `npm run typecheck` no deja referencias a `accountsHref` en el archivo.
- [x] 2.2 Quitar la prop `accountsHref` de `NavList`, `HeaderNav`, `TabletHeader` y `MobileNav`, y hacer que las cuatro consuman `navItems` directamente. Verificar que ninguna de las cuatro variantes renderiza un destino «Cuentas».
- [x] 2.3 Recalcular la geometría del indicador de `MobileNav` para el reparto 2 + 2: ambos grupos usan tercios y solo cambia el desplazamiento inicial del grupo derecho, manteniendo huecos iguales y activo al doble. Verificar que al activar Pagos la píldora cae sobre el cuarto hueco sin tapar el botón central ni desbordar a 320 px.
- [x] 2.4 Actualizar `apps/web/src/components/shell/sidebar.test.tsx`: listas de cuatro destinos, ausencia de «Cuentas» en las cuatro variantes, Resumen activo en `/cuentas/{id}` y en la edición, y posiciones del indicador con el reparto 2 + 2. Verificar con `npm test -- sidebar.test.tsx`.

## 3. Documentación

- [x] 3.1 Actualizar `docs/desarrollo/arquitectura.md`: el párrafo del alta de cuenta y rutas (línea 99) deja de describir el destino «Cuentas» y explica que las cuentas se abren desde el panel del resumen, el buscador y los enlaces contextuales; la lista de destinos (línea 126) queda en Resumen, Movimientos, Grupos y Pagos. Verificar que ninguna mención a «Cuentas» en ese documento lo describe como destino de la navegación.

## 4. E2E

- [x] 4.1 Sustituir en `e2e/shell.spec.ts` las dos pruebas del destino «Cuentas» por una que compruebe que ninguna variante muestra ese destino y que `/cuentas/{id}` y `/cuentas/{id}/editar` marcan Resumen como activo. Verificar con `npm run e2e:worktree -- shell.spec.ts`.
- [x] 4.2 Actualizar la prueba de la barra móvil a 320 px: cuatro destinos en dos columnas alrededor del botón central, etiqueta solo del activo, sin desbordamiento horizontal y con la píldora sobre el destino correcto. Verificar con `npm run e2e:worktree -- shell.spec.ts`.
- [x] 4.3 Revisar que las pruebas del dashboard, accesibilidad y detalle de cuenta siguen pasando sin tocar el panel de Cuentas, que no cambia. Verificar con `npm run e2e:worktree`.

## 5. Verificación

- [x] 5.1 Ejecutar `npm run typecheck` y `npm run lint` sin errores ni avisos nuevos.
- [x] 5.2 Ejecutar `npm test` con la suite completa: 605 pasan y los 4 fallos preexistentes por fecha quedan en la tarjeta `5plzzuslosii`.
- [x] 5.3 Ejecutar `npm run build` y comprobar que la aplicación compila.
- [x] 5.4 Ejecutar `openspec validate simplify-nav --strict` y comprobar que el change es válido.

## Workflow follow-up

- Ejecutar `npm run preview:worktree:stop` antes de archivar.
- Archivar el change, commitear solo su alcance, publicar la rama y abrir la PR contra `main`.
- Mover la tarjeta a `DONE` con `node scripts/kan-sync.mjs done simplify-nav --pr <url>`.
- Esperar a la confirmación de merge para ejecutar `node scripts/kan-sync.mjs cleanup simplify-nav`.
