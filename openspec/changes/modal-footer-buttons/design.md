# Design

## Context

El componente `Modal` de `packages/ui/src/feedback.tsx` agrupa cabecera, cuerpo y pie en un contenedor con `overflow-y-auto`. El pie se pinta con `position: sticky` y `bottom: 0`, pero el `pb-6` del contenedor deja una franja por debajo de los botones en la que se ve pasar el contenido. `BottomSheet` reutiliza el mismo componente con `placement="bottom"`.

Todas las pantallas consumen `Modal` pasando acciones sueltas por la prop `footer`; no hay variantes de pie ni estilos por pantalla. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Convertir el pie en una barra fija al borde inferior visible, translúcida y con desenfoque del contenido que pasa por detrás.
- Eliminar la franja inferior en la que el contenido aparece nítido.
- Mantener las acciones con su tamaño natural y su alineación a la derecha.
- Conservar el comportamiento de `BottomSheet`, el área segura inferior y la API pública.
- Alinear el selector Gasto/Ingreso del formulario de movimiento con el control deslizante del login.

**Non-Goals:**

- Rediseñar botones, cambiar su orden, hacerlos de ancho completo o apilarlos por defecto.
- Añadir bordes o sombras nuevos a la barra.
- Cambiar el comportamiento del selector Gasto/Ingreso: solo cambia su aspecto.

## Decisions

### Barra de acciones `sticky` dentro del área desplazable

El contenedor con scroll pasa a ser un `flex` vertical. Dentro viven el contenido (`data-modal-body`, con `px-6`) y, cuando existe `footer`, una barra `sticky bottom-0 mt-auto z-10` sin padding de cierre después de ella. La barra usa `bg-surface-raised/80 backdrop-blur-md`.

- **Por qué:** al no quedar padding después del pie, desaparece la franja nítida. Al ser `sticky` y translúcida, el contenido pasa por detrás y se ve desenfocado, que es el efecto de cristal solicitado. En el tope del scroll la barra descansa en su posición natural, así que no tapa el final del contenido.
- **Alternativa descartada:** mantener tres regiones separadas (cabecera, cuerpo y pie). Elimina el hueco, pero deja una barra opaca sin nada detrás y no produce el efecto de desenfoque pedido.
- **Alternativa descartada:** barra `sticky` opaca. Tapa el contenido por completo, pero vuelve a cortar el scroll con un borde duro y no aporta la translucidez buscada.

### La barra conserva el ancho natural de las acciones

La barra ocupa todo el ancho con `px-6`, `justify-end`, `gap-2` y `flex-wrap`. No se añade borde ni sombra. Las acciones mantienen su ancho natural y su orden.

- **Por qué:** el aspecto de los botones no cambia; solo cambia el fondo de la barra.

### El área segura inferior se aplica a la barra

En `BottomSheet`, `env(safe-area-inset-bottom)` se suma al padding inferior de la barra, de modo que su fondo llega hasta el borde de la hoja y las acciones quedan por encima del área segura.

### El contenido reserva espacio inferior solo cuando no hay barra

Sin `footer`, el contenido mantiene `pb-6` (y el área segura en hojas inferiores). Con `footer`, la barra aporta el espaciado inferior y el contenido termina en su borde superior al llegar al final del scroll.

### El selector Gasto/Ingreso usa `TabSwitch`

El formulario de movimiento sustituye `SegmentedControl` por `TabSwitch`, el mismo control con pista hundida y pastilla deslizante que el login. Se añade `disabled` a `TabSwitch` para conservar el modo de solo lectura del detalle de movimiento.

- **Por qué:** unifica el lenguaje visual entre el acceso y el alta de movimientos sin cambiar la semántica Gasto/Ingreso.
- **Alternativa descartada:** mantener `SegmentedControl` y retocar solo sus colores. No reproduce la pastilla deslizante del login.

### Atributos de prueba

El contenedor con scroll, el contenido y la barra exponen `data-modal-scroll`, `data-modal-body` y `data-modal-footer` para que las pruebas unitarias y E2E comprueben estructura, geometría y estilos sin depender de clases de utilidad.

## Risks / Trade-offs

- **`backdrop-filter` no disponible en algún navegador** → el fondo `bg-surface-raised/80` mantiene la legibilidad aunque no haya desenfoque.
- **El desenfoque añade coste de pintado** → se limita a la franja del pie y solo existe cuando el modal tiene acciones.
- **La barra tapa contenido mientras se desplaza** → es intencional y está desenfocado; al llegar al final del scroll la barra vuelve a su posición natural y el contenido queda visible.
- **Un pie con muchas acciones puede crecer en altura** → `flex-wrap` evita el desbordamiento y la barra sigue participando en el flujo del scroll.
- **El cambio de componente altera los roles accesibles del selector** → las pruebas pasan de `group`/`button` con `aria-pressed` a `tablist`/`tab` con `aria-selected`, y se mantiene el estado deshabilitado en solo lectura.
