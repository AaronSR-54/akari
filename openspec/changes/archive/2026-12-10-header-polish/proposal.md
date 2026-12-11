# Proposal

## Why

La cabecera fija de la variante sidebar muestra desde el reposo la superficie translúcida y el desenfoque que solo debería aparecer al desplazar el contenido, y esa superficie se corta en el borde izquierdo del área de contenido en lugar de cubrir todo el ancho del viewport, incluido el hueco de la sidebar. Además, el remate inferior con sombra cruza todo el ancho, también sobre el hueco de la sidebar, donde no hay contenido que separar. En móvil, el logotipo y el grupo de acciones de la derecha no comparten el mismo centro vertical, de modo que la barra superior se percibe desalineada. Ambas cosas rompen la sensación de shell cuidado que ya define el resto de la interfaz.

## What Changes

- La cabecera fija de escritorio de la variante sidebar pasa a ser siempre transparente: sin fondo translúcido, sin desenfoque y sin sombra.
- El contenido se oculta bajo la cabecera con una `mask-image` sobre el contenedor de scroll y se revela con un desvanecido de 16 px justo debajo de su borde inferior; la separación la produce el propio contenido, no una línea ni una sombra.
- El contenido de la variante sidebar arranca 16 px por debajo de la cabecera de escritorio para que nada quede atenuado en reposo; el título mantiene su sangrado alineado con el contenido (colapsada o fijada la sidebar) y la sidebar sigue por encima.
- El hueco de la sidebar deja de recibir una superficie o un remate, porque no pasa contenido que separar.
- El tramo tablet (768–1023 px) usa la variante header del escritorio en lugar de la sidebar: `HeaderNav` con marca, los cuatro destinos, buscador, avisos y avatar. La sidebar y la cabecera fija vuelven a reservarse a `≥ 1024 px`; en tablet el título vive en el contenido, el `main` arranca 24 px bajo la barra y el contenido no aplica la máscara del escritorio.
- Se reutiliza el estado `contentScrolled` que ya calcula `useScrollFade` en `AppShell` para la píldora móvil; las cabeceras de escritorio y tablet no introducen un listener propio de scroll.
- La barra superior móvil alinea verticalmente el logotipo (o la vuelta) y el grupo de acciones de búsqueda, avisos y avatar sobre el mismo centro de la barra de 56 px, manteniendo los objetivos táctiles de 44 px y sin saltos de layout al pasar a la píldora de scroll.
- Se actualizan la referencia de design system y los E2E del shell para fijar ambos comportamientos.

## Capabilities

### New Capabilities

<!-- Ninguna. El cambio ajusta requisitos existentes del shell web. -->

### Modified Capabilities

- `producto/shell-web`: la cabecera fija de la variante sidebar deja de tener superficie, desenfoque y sombra, y el contenido se separa desvaneciéndose bajo ella con una máscara; el tramo tablet pasa a la variante header del escritorio; la cabecera móvil alinea sus extremos en el mismo centro vertical.

## Impact

- `apps/web/src/components/shell/app-shell.tsx`: decide sidebar o header por tramo (`TABLET_MEDIA_QUERY` y `shellMode`) y ajusta la separación del scroll (`md:pt-6`, `lg:pt-18`) y la máscara.
- `apps/web/src/components/shell/header-nav.tsx`: barra superior compartida por el tramo tablet y la variante header de escritorio.
- `packages/ui/src/media.ts`: media query del tramo tablet.
- `apps/web/src/components/shell/desktop-header.tsx`: cabecera siempre transparente, sin superficie ni sombra, solo en `lg`.
- `apps/web/app/globals.css`: desvanecido del contenido con `mask-image` en escritorio.
- `apps/web/src/components/page-header-responsive.tsx` y `packages/ui/src/layout.tsx`: el título del contenido se oculta en `lg` y se mantiene en tablet.
- `apps/web/src/components/shell/mobile-top-bar.tsx`: alineación vertical de marca/vuelta y acciones.
- `test/apps/web/src/components/shell/sidebar.test.tsx` y `test/packages/ui/src/layout.test.tsx`: cabecera sin superficie ni sombra y título oculto en `lg`.
- `e2e/shell.spec.ts`: cobertura de la cabecera transparente, el desvanecido, el tramo tablet, los tamaños y la alineación móvil.
- `e2e/dashboard.spec.ts` y `e2e/account-detail-panel.spec.ts`: geometría de la nueva separación.
- `docs/desarrollo/ui-design-system.md`: decisión y checklist de la cabecera.
- Sin cambios en `packages/domain`, `packages/data`, `packages/tokens` ni Supabase.
