# Design

## Context

Ver `proposal.md` - Why. La pantalla actual (`pages/settings.tsx`) compone un banner de cifrado permanente, la tarjeta de perfil, la tarjeta de nube y una rejilla de dos columnas con un panel único de filas y tres tarjetas de almacenamiento. Las acciones de nube y de copia están repartidas entre esos bloques.

Restricciones que condicionan el diseño:

- `apps/web/src/components` es presentacional; el estado y el I/O viven en hooks. La reorganización no debe mover lógica nueva a componentes.
- Las primitivas existentes (`Card`, `SectionHeader`, `SettingRow`, `SegmentedControl`, `Switch`, `Badge`, `DetailField`, `Avatar`, `Banner`, `Button`, `Inline`) ya cubren las formas necesarias; no hace falta tocar `packages/ui`, lo que además evita solaparse con `ui-audit-design-system`.
- `producto/shell-web` exige que `/ajustes` use «Ajustes» como `h1`, que la cabecera no muestre subtítulo y que el cuerpo describa el perfil y los datos del dispositivo. Se mantiene `PageHeaderResponsive` sin `description` y `HeadingMeta` en el cuerpo.
- Los contratos de pruebas se conservan: `data-profile="panel"`, el encabezado «Perfil», «Cuenta local», el texto «día 25», los nombres accesibles «Tema», «Navegación de escritorio», «Exportar copia» y «Archivo de copia de seguridad».

## Goals / Non-Goals

**Goals:**

- Que cada sección sea localizable de un vistazo y que cada acción aparezca una sola vez.
- Mantener intactos los flujos de perfil, tema, shell, pagos, nube, copia, demo y borrado.
- Reutilizar las primitivas y el lenguaje visual del resto de pantallas (tarjetas, secciones, badges y controles segmentados).
- Dejar la pantalla lista para crecer por secciones sin volver a una lista única.

**Non-Goals:**

- Añadir ajustes, preferencias o acciones nuevas.
- Cambiar reglas de negocio, persistencia, sincronización o textos legales.
- Introducir navegación lateral de secciones o anclas.
- Modificar `packages/ui` ni los tokens.

## Decisions

### Tarjetas por sección en lugar de una lista única

Cada sección es una `Card` con `SectionHeader` y, dentro, filas `SettingRow` o campos de detalle. Frente a una única tarjeta con `divide-y`, permite ordenar por importancia, reutilizar la tarjeta de nube existente y aislar la zona destructiva.

### Una sola fuente por control

- Cuenta y sincronización: se reutiliza `CloudAccountCard` tal cual (estado, pendientes, último sync, sincronizar, cerrar sesión y conectar). Se eliminan las filas equivalentes de «Sincronización», «Sesión» y «Ubicación de los datos» del panel antiguo.
- Datos y copia: exportar, importar, demo y borrar viven solo aquí. Se retira el botón «Exportar copia» de la cabecera para no duplicarlo.
- El estado de almacenamiento se muestra una sola vez, en su tarjeta.

### Rejilla de dos columnas con orden móvil explícito

En escritorio: columna principal (Perfil, Apariencia, Pagos y Datos y copia) y columna lateral (Cuenta, Almacenamiento y Privacidad). En móvil el orden de lectura es Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos, usando el orden del DOM y colocación explícita en la rejilla `lg`. Se descarta duplicar marcado por breakpoint.

### Controles segmentados para apariencia

Tema y navegación pasan de `SelectPill` a `SegmentedControl`, que es el control que la app ya usa para elecciones exclusivas visibles (por ejemplo, el periodo de estadísticas). Mantiene los mismos nombres accesibles y el mismo guardado; cambia el rol de combobox a grupo de botones, por lo que se actualizan la prueba de página y el E2E. Alternativa descartada: conservar `SelectPill`; es más compacto, pero esconde las opciones y no encaja con la nueva jerarquía.

### Privacidad como tarjeta, no como banner

El aviso de copia sin cifrar y de ausencia de cifrado de extremo a extremo se mueve a una tarjeta compacta con enlace a desviaciones. El banner de modo demo se conserva porque es contextual y solo aparece con la demo cargada. Se evita un banner permanente que compita con las secciones.

### Zona de riesgo separada

«Borrar base local» se separa del resto de acciones con un contenedor teñido con `status-danger-soft` y `SettingRow danger`, manteniendo el botón, la guarda de cuenta conectada y la confirmación actual. Los datos de ejemplo quedan en su propio grupo, no en la zona de riesgo.

## Risks / Trade-offs

- **Cambio de control de tema/navegación** → Se actualizan la prueba de página y el E2E; los nombres accesibles se mantienen para que el cambio sea localizado.
- **Pérdida de un texto informativo al eliminar filas** → La información de contraseña, cifrado y ubicación se conserva en Privacidad y en la tarjeta de nube; se revisa que no desaparezca ninguna advertencia.
- **Rejilla con alturas desiguales** → Se usa `items-start` y tarjetas autocontenidas; el orden móvil no depende de la altura.
- **Solapamiento con `ui-audit-design-system`** → No se toca `packages/ui`; los cambios se limitan a `apps/web/src/components` y sus pruebas.

## Migration Plan

No hay migración de datos ni de esquema. El cambio es de presentación y se despliega con la web. Revertir consiste en restaurar los componentes de la pantalla; no afecta a IndexedDB ni a Supabase.

## Open Questions

Ninguna que cambie el enfoque o el desglose de tareas.
