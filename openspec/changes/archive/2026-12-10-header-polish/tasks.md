# Tasks

## 1. Superficie de la cabecera de escritorio

- [x] 1.1 Dejar de pasar `contentScrolled` a `DesktopHeader` (la cabecera de escritorio es siempre transparente) y comprobar que sigue renderizando título, buscador y avisos sin depender del scroll (`test/apps/web/src/components/shell/sidebar.test.tsx`).
- [x] 1.2 Convertir el `<header>` de escritorio en una capa `fixed inset-x-0` con el contenido sangrado con `ml-content-offset`/`ml-content-offset-expanded` y `px-8`, manteniendo el título a 140 px y `titleCenter` centrado sobre el área de contenido; igualar la separación superior del `main` de la variante sidebar (`lg:pt-18`) para que el contenido arranque 16 px por debajo de la cabecera.
- [x] 1.3 Retirar la superficie y la sombra de la cabecera y añadir al bloque de escritorio de `.content-fade-mask` una máscara transparente hasta el borde inferior de la cabecera y opaca 16 px más abajo; casos unitarios que comprueben que la cabecera no monta superficie ni sombra.
- [x] 1.4 Añadir cobertura E2E en `e2e/shell.spec.ts` de la cabecera transparente en reposo y con scroll, la máscara con el desvanecido de 16 px, la separación de 88 px en la variante sidebar, la posición estable del título con la sidebar fijada y la vuelta al inicio sin salto.
- [x] 1.5 Documentar en `docs/desarrollo/ui-design-system.md` la cabecera transparente, el desvanecido del contenido y la ausencia de sombra, y comprobar que la sección del catálogo sigue reflejando el shell.

## 2. Alineación vertical de la cabecera móvil

- [x] 2.1 Añadir a `NavLogo` un modo de origen de escala opcional con `bottom-left` por defecto, `left` para móvil y `HeaderNav`, de modo que el glifo comparta el centro vertical con la barra; comprobar que la sidebar conserva el valor por defecto y que su marca queda anclada a la izquierda.
- [x] 2.2 Reestructurar el grupo de acciones de `MobileTopBar` en un contenedor `fixed inset-y-0 right-5 flex items-center` con la píldora compacta dentro, manteniendo objetivos táctiles de 44 px, la campana y el enlace a `/ajustes`; verificar con pruebas unitarias que la estructura y las etiquetas accesibles no cambian.
- [x] 2.3 Añadir cobertura E2E en `e2e/shell.spec.ts` que compare los centros verticales del logo o la vuelta y del grupo de acciones con el centro de la barra a 390 px y 320 px, y que compruebe que la píldora al hacer scroll no mueve las acciones ni provoca desbordamiento horizontal.
- [x] 2.4 Documentar en `docs/desarrollo/ui-design-system.md` la alineación vertical de la cabecera móvil y la nueva variante de origen del logo.

## 3. Integración y verificación del shell

- [x] 3.1 Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run build`, y corregir cualquier regresión de tipos, estilos o pruebas.
- [x] 3.2 Ejecutar `npm run e2e:worktree` (o `npm run e2e` en el checkout correspondiente) y confirmar que pasan las suites del shell, del dashboard y de accesibilidad afectadas.
- [x] 3.3 Revisar visualmente con `npm run preview:worktree` la cabecera de escritorio con la sidebar colapsada y fijada, y la cabecera móvil a 390 px y 320 px, en tema claro y oscuro.

## 4. Tramo tablet

- [x] 4.1 Retirar `TabletHeader` y usar `HeaderNav` entre 768 y 1023 px: `isTablet` con `TABLET_MEDIA_QUERY`, `headerShell = isTablet || shellMode === 'header'` y sidebar y `DesktopHeader` reservados a `lg`.
- [x] 4.2 Mover el ocultado del título del contenido a `lg` (`hideTitleAtLg`) y dejar el `main` 24 px bajo la barra (`md:pt-6`) sin la máscara de escritorio.
- [x] 4.3 Cubrir con E2E el tramo tablet (`[data-header-nav]` visible con marca, destinos, buscador, avisos y avatar; sidebar y cabecera fija ocultas; título en el contenido; contenido a 24 px; sin máscara), los tamaños de 44/40 px y acotar la medición móvil a `[data-mobile-top-bar]`.
- [x] 4.4 Documentar el tramo tablet en `docs/desarrollo/arquitectura.md` y `docs/desarrollo/ui-design-system.md` (UI-047).

## Workflow follow-up

- Archivar el change con `openspec archive` después de la revisión.
- Publicar la rama `header-polish` y abrir la PR con `gh pr create --base main`.
- Ejecutar `node scripts/kan-sync.mjs done header-polish --pr <url>` y conservar el worktree hasta que una persona confirme el merge.
