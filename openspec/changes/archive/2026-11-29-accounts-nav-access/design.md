# Design

## Context

La navegación vive en `apps/web/src/components/nav.ts` como una lista estática (`navItems`) que consumen las cuatro variantes del shell en `apps/web/src/components/shell/sidebar.tsx`: sidebar de escritorio, header superior alternativo, cabecera de tablet y barra inferior móvil. `AppShellInner` ya tiene acceso a los datos (`useData`, `useNotifications`, `useSettings`) y monta las cuatro variantes a la vez, ocultándolas por CSS según el breakpoint. El shell ya resuelve el título con `routeTitles`. No existe ruta `/cuentas` y el detalle de cuenta es `/cuentas/[id]`; el resumen ya ordena las cuentas activas por `createdAt` y expone el alta cuando no hay ninguna.

## Goals / Non-Goals

**Goals:**

- Un solo origen del enlace de «Cuentas» para las cuatro variantes de navegación, resuelto una sola vez en el shell.
- Reutilizar el orden de cuentas del resumen (activas, `createdAt` ascendente) sin duplicar esa lógica en el dominio.
- Mantener la navegación usable y con el mismo aspecto cuando no hay cuentas activas.
- Cubrir con pruebas unitarias y E2E el enlace dinámico, el fallback y el estado activo.

**Non-Goals:**

- Crear una pantalla o ruta de listado de cuentas.
- Cambiar el modelo de datos, los casos de uso o la sincronización.
- Añadir un selector de cuenta dentro del nav.

## Decisions

### Enlace resuelto en el shell, no en cada componente

`AppShellInner` obtiene las cuentas con `useAccounts()` y calcula un único `accountsHref`: `/cuentas/{id}` de la primera cuenta activa o `/` si no hay ninguna. Ese valor se pasa como prop a las cuatro variantes de navegación.

- Alternativa descartada: una ruta `/cuentas` que redirija en cliente. Obligaría a crear una ruta nueva (lo contrario del encargo), añadiría un salto y un parpadeo, y el enlace del nav no sería directo.
- Alternativa descartada: un hook `useNavItems()` dentro de `nav.ts`. Multiplicaría las suscripciones de `useLiveQuery` por cada variante montada y obligaría a envolver de proveedores las pruebas unitarias de la navegación, que hoy se renderizan aisladas.

### `navItems` describe secciones; el enlace se resuelve aparte

`navItems` gana un cuarto elemento `{ href: '/cuentas', label: 'Cuentas', icon: 'wallet', section: '/cuentas' }`. Una función pura `resolveNavHref(item, accountsHref)` sustituye el `href` de la sección de cuentas por el enlace resuelto y deja el resto intacto; las variantes agrupan por `slice(0, 2)` / `slice(2)` igual que hoy, así que la barra móvil mantiene dos destinos a cada lado del botón central. La geometría actual del indicador ya contempla cuatro posiciones (el fallback de `activeIndex` 3), por lo que no hay que rehacer el cálculo, solo verificar que el cuarto destino se pinta y se mide bien.

### Estado activo por sección, no por coincidencia exacta

`NavItem` gana un `section` opcional. `isNavItemActive(pathname, item)` marca activo el destino cuando `pathname` coincide con `section` o empieza por `section/`; para el resto sigue usando `isActivePath`. Así «Cuentas» queda activo en `/cuentas/{id}` y `/cuentas/{id}/editar`, y la barra móvil encuentra el índice activo con la misma función.

### Fallback sin cuentas activas

Con cero cuentas activas el enlace apunta al resumen, que ya muestra el estado vacío con «Añadir cuenta». Se descarta deshabilitar el destino o abrir el modal de alta desde el nav: un enlace deshabilitado es peor para teclado y lector de pantalla, y abrir un modal desde la navegación rompe el patrón del shell. Mientras las cuentas aún no han cargado (`useAccounts()` devuelve `undefined`), el enlace usa también el resumen; es un intervalo de la carga inicial en el que el shell muestra el esqueleto.

### Icono

Se usa el icono `wallet`, ya presente en `packages/ui` y asociado a cuentas en las tarjetas, para no introducir iconos nuevos ni tocar `tokens`.

## Risks / Trade-offs

- [El destino muestra siempre la misma cuenta aunque la última visitada fuese otra] → Es el comportamiento pedido («la primera cuenta en orden»); el selector de cuentas del detalle sigue permitiendo cambiar, y las etiquetas de cuenta del resumen y la búsqueda llevan a la cuenta concreta.
- [Cuatro destinos en móvil estrechan las etiquetas] → La barra solo muestra la etiqueta del activo y ya existe una prueba de capacidad para un destino adicional a 320 px; se añade E2E con cuatro destinos.
- [La cuenta más antigua puede no ser la de uso diario] → Se prioriza un orden estable y predecible sobre la heurística de uso; cambiar a «última visitada» exigiría estado persistido y queda fuera de alcance.
- [El enlace puede cambiar si se archiva o crea una cuenta] → Es deseable: el nav sigue apuntando a una cuenta activa existente; `useAccounts` se refresca con `useLiveQuery`.

## Migration Plan

Sin migración de datos ni cambios de esquema. El cambio se despliega con el resto del frontal; revertir consiste en retirar el destino añadido y las props de navegación.
