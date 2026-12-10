# Tasks

## 1. Rutas y shell

- [x] 1.1 Añadir `backTargetFor` en `apps/web/src/components/nav.ts` con el mapa de subpáginas a su ruta padre y etiqueta accesible; verificar con pruebas unitarias de movimiento, cuenta, edición de cuenta, grupo, cuota, recurrencia y rutas principales.
- [x] 1.2 Crear `BackLink` en el shell: 44 px, chevron de 24, estado plano, foco y `aria-label`; exportarlo desde `shell/sidebar.tsx`.
- [x] 1.3 Hacer que `MobileTopBar` sustituya el logo por la vuelta en subpáginas, mantenga el logo en las principales y no desvanezca la vuelta al hacer scroll.
- [x] 1.4 Añadir la vuelta delante del título en `DesktopHeader`, con el subtítulo alineado al título y sin duplicar el `h1`.
- [x] 1.5 Pasar la vuelta desde `AppShell` a la barra móvil y a la cabecera de escritorio según `pathname`.

## 2. Pruebas

- [x] 2.1 Cubrir `backTargetFor` y el render de la vuelta en `MobileTopBar` y `DesktopHeader` con pruebas unitarias.
- [x] 2.2 Escribir el escenario E2E de vuelta desde movimiento en móvil, desde cuenta y desde cuota, y comprobar que las páginas principales conservan el logo; dejar el spec listo sin ejecutar `npm run e2e` hasta que se pida.

## 3. Documentación

- [x] 3.1 Documentar la vuelta, sus rutas y su comportamiento responsive en `docs/desarrollo/arquitectura.md`.
- [x] 3.2 Añadir la decisión visual a `docs/desarrollo/ui-design-system.md` y el requisito a `docs/desarrollo/mapa-diseno-codigo.md`.

## 4. Verificación

- [x] 4.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` y corregir cualquier fallo introducido por el cambio.
- [x] 4.2 Revisar el frontal con `npm run preview:worktree` en móvil y escritorio: movimiento, cuenta, edición de cuenta, grupo, cuota y recurrencia; comprobar que la vuelta no tapa contenido, que el título no se desplaza de más y que las páginas principales conservan el logo.

## Workflow follow-up

- Archivar el change y abrir la PR solo cuando la persona lo pida.
- Ejecutar el E2E completo cuando la persona lo pida.
