# Design

## Context

Ver `proposal.md` - Why. La pantalla actual (`pages/settings.tsx`) compone un banner de cifrado permanente, la tarjeta de perfil, la tarjeta de nube y una rejilla de dos columnas con un panel único de filas y tres tarjetas de almacenamiento. Las acciones de nube y de copia están repartidas entre esos bloques.

El modo demo actual es una constante de entorno (`NEXT_PUBLIC_AKARI_DEMO_MODE=1`) evaluada al cargar el módulo. `providers.tsx` la usa para elegir la base `akari-demo` al montar, y `cloud-provider.tsx` la usa para desactivar la nube y la compuerta de sesión. No hay forma de activarlo ni de salir desde la interfaz.

Restricciones que condicionan el diseño:

- `apps/web/src/components` es presentacional; el estado y el I/O viven en hooks. La reorganización no debe mover lógica nueva a componentes.
- Las primitivas existentes (`Card`, `SectionHeader`, `SettingRow`, `SegmentedControl`, `Switch`, `Badge`, `DetailField`, `Avatar`, `Banner`, `Button`, `Inline`) ya cubren las formas necesarias; no hace falta tocar `packages/ui`, lo que además evita solaparse con `ui-audit-design-system`.
- `producto/shell-web` exige que `/ajustes` use «Ajustes» como `h1`, que la cabecera no muestre subtítulo y que el cuerpo describa el perfil y los datos del dispositivo. Se mantiene `PageHeaderResponsive` sin `description` y `HeadingMeta` en el cuerpo.
- `desarrollo/modo-demo` limita el modo demo al desarrollo, lo aísla en `akari-demo` y exige que `--no-demo` pueda forzar el apagado.
- Los contratos de pruebas se conservan: `data-profile="panel"`, el encabezado «Perfil», «Cuenta local», el texto «día 25», los nombres accesibles «Tema», «Exportar copia» y «Archivo de copia de seguridad».

## Goals / Non-Goals

**Goals:**

- Que cada sección sea localizable de un vistazo y que cada acción aparezca una sola vez.
- Mantener intactos los flujos de perfil, tema, pagos, nube, copia, demo y borrado; el shell de escritorio fija la barra lateral y la cabecera superior deja de ser configurable.
- Reutilizar las primitivas y el lenguaje visual del resto de pantallas (tarjetas, secciones, badges y selectores).
- Permitir entrar y salir del modo demo desde Ajustes, con una salida visible en la caja de identidad y en el aviso de demo.
- Dejar la pantalla lista para crecer por secciones sin volver a una lista única.

**Non-Goals:**

- Cambiar reglas de negocio, persistencia, sincronización o textos legales.
- Introducir navegación lateral de secciones o anclas.
- Modificar `packages/ui` ni los tokens.
- Ofrecer el modo demo en producción o en los E2E; sigue siendo una herramienta de desarrollo.

## Decisions

### Tarjetas por sección en lugar de una lista única

Cada sección es una `Card` con `SectionHeader` y, dentro, filas `SettingRow` o campos de detalle. Frente a una única tarjeta con `divide-y`, permite ordenar por importancia, reutilizar la tarjeta de nube existente y aislar la zona destructiva. En «Datos y copia» las filas siguen el formato del listado de movimientos: icono circular, título, descripción y acción a la derecha, dentro de una `Card padding="none"` con separadores y hover.

### Una sola fuente por control

- Cuenta y sincronización: la caja de identidad compone el estado y las acciones con `useCloud` y `cloudStatusInfo` (pendientes, último sync, sincronizar, iniciar y cerrar sesión), en lugar de incrustar una tarjeta ajena. `CloudAccountCard` sigue cubriendo el alta en onboarding. Se eliminan las filas equivalentes de «Sincronización», «Sesión» y «Ubicación de los datos» del panel antiguo.
- Datos y copia: exportar, importar, demo y borrar viven solo aquí. Se retira el botón «Exportar copia» de la cabecera para no duplicarlo.
- El estado de almacenamiento se muestra una sola vez, en su tarjeta.

### Caja de identidad compacta

Perfil y cuenta comparten una sola `Card` a todo el ancho con una cabecera compacta: `SectionHeader` «Perfil» con Editar, y debajo una fila con avatar, nombre, subtítulo, badge de estado y la acción de sesión. Los datos se resuelven en cuatro campos —divisa, ingreso, cuenta y sincronización— y la nota de estado y «Sincronizar ahora» cierran la tarjeta. No hay franjas apiladas ni una tarjeta dentro de otra.

La caja usa `useCloud` y `cloudStatusInfo` para el estado y las acciones. En modo demo el badge es «Modo demo», la cuenta es «Base de ejemplo», la sincronización es «Nube desactivada» y la acción de sesión es «Cerrar sesión», que sale del modo demo y recarga con la base normal; así el patrón de sesión se mantiene aunque la nube esté apagada. `CloudAccountCard` sigue siendo la pieza de alta de onboarding.

Debajo, dos columnas: Apariencia y Pagos a la izquierda, Almacenamiento y Privacidad a la derecha, y «Datos y copia» a todo el ancho. En móvil el orden de lectura es Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos, usando el orden del DOM y colocación explícita en la rejilla `lg`. Se descarta duplicar marcado por breakpoint.

### Tema con selector compacto y navegación fija

El tema vuelve a `SelectPill`, el control que la app ya usaba en Ajustes: mantiene el nombre accesible «Tema», el valor guardado y el patrón de combobox, y evita una fila de botones que pesa más de lo necesario en una tarjeta secundaria. Se descarta `SegmentedControl` para el tema porque ocupa más y no aporta jerarquía.

La navegación de escritorio deja de ser configurable: desaparece la fila «Navegación de escritorio». El escritorio usa la barra lateral y la cabecera superior se conserva como variante interna del shell para la navegación responsive y las pruebas. Una migración de esquema (`v7`) devuelve `shellMode` a `sidebar` en las instalaciones que lo tuvieran en `header`, para que nadie quede atrapado en una variante sin control.

### Privacidad como tarjeta, no como banner

El aviso de copia sin cifrar y de ausencia de cifrado de extremo a extremo se mueve a una tarjeta compacta con enlace a desviaciones. El banner de modo demo se conserva porque es contextual y solo aparece con la demo cargada. Se evita un banner permanente que compita con las secciones.

### Zona de riesgo separada

«Borrar base local» se separa del resto con una fila teñida con el fondo destructivo (`status-danger-soft`), icono y textos en tono destructivo, manteniendo el botón, la guarda de cuenta conectada y la confirmación actual. Los datos de ejemplo y el modo demo quedan en sus propias filas, no en la zona de riesgo.

### Modo demo resuelto en tiempo de ejecución

`lib/demo-mode.ts` pasa de exportar una constante a resolver el modo al arrancar:

1. En producción o con `NEXT_PUBLIC_AKARI_DEMO_MODE=0` (lo que fija `--no-demo`), el modo demo está apagado y el control no aparece.
2. En desarrollo, la elección guardada en `localStorage` (`akari-demo-mode`: `1`/`0`) manda sobre el valor por defecto del entorno.
3. Sin elección guardada, el valor por defecto es el de `NEXT_PUBLIC_AKARI_DEMO_MODE=1` (worktrees y preview) o apagado.

`Providers` resuelve el modo antes de abrir la base y pasa `demoMode` a `CloudProvider`, que deja de leer la constante. Cambiar la elección escribe en `localStorage` y recarga la página: la base se elige al montar, así que no se puede cambiar en caliente sin reabrir el espacio. Se descarta un contexto reactivo con dos bases abiertas a la vez porque complica el ciclo de vida de IndexedDB y la sincronización sin aportar nada a un ajuste de desarrollo.

### Salida del modo demo

La acción «Salir del modo demo» vive en el aviso de demo de Ajustes y como fila de la sección «Datos y copia»; la caja de identidad muestra «Cerrar sesión» con el mismo efecto. Todas escriben `0` en la preferencia y recargan. No borra `akari-demo` ni `akari`: solo cambia la base activa. Si al volver no hay sesión de nube ni temporal, la compuerta existente lleva a `/entrar`.

## Risks / Trade-offs

- **Hidratación con distinto valor servidor/cliente** → El valor se resuelve en el inicializador de estado; el shell no pinta contenido dependiente de la demo hasta que los datos están listos, así que el HTML inicial coincide. Se comprueba que no aparezcan avisos de hidratación en el preview.
- **`localStorage` no disponible** (modo privado) → Lectura y escritura envueltas en `try/catch`; si falla, se usa el valor del entorno y el control sigue funcionando en memoria hasta recargar.
- **La elección guardada pisa el valor del entorno** → Es intencionado; `--no-demo` se trata como bloqueo duro y gana siempre. La interfaz no permite activar el modo en ese caso.
- **Tema de vuelta a `SelectPill`** → Se actualizan la prueba de página y el E2E; el nombre accesible «Tema» se mantiene para que el cambio sea localizado.
- **Navegación fijada al lateral** → La variante `header` sigue en el código y en las pruebas del shell, pero no se expone; una migración `v7` normaliza `shellMode` para no dejar a nadie atrapado en `header`.
- **Pérdida de un texto informativo al eliminar filas** → La información de contraseña, cifrado y ubicación se conserva en Privacidad y en la tarjeta de nube; se revisa que no desaparezca ninguna advertencia.
- **Rejilla con alturas desiguales** → Cada tarjeta es autocontenida y el orden móvil depende del DOM, no de la altura.
- **Solapamiento con `ui-audit-design-system`** → No se toca `packages/ui`; los cambios se limitan a `apps/web/src/components`, `lib` y sus pruebas.

## Migration Plan

No hay migración de datos ni de esquema. Las bases `akari` y `akari-demo` se conservan. El único estado nuevo es la clave `akari-demo-mode` en `localStorage`; si no existe, se usa el entorno. Revertir consiste en restaurar los componentes y volver a la constante de entorno.

## Open Questions

Ninguna que cambie el enfoque o el desglose de tareas.
