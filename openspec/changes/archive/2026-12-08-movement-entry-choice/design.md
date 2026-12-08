# Design

## Context

- `MovementComposerProvider` monta `MovementDialog` y expone `useMovementComposer()` a todos los accesos de alta de la app.
- `MovementDialog` reutiliza `MovementForm` y ya contempla cuenta preseleccionada, creación de cuenta si no hay ninguna y cierre sin navegar.
- `GroupExpenseForm` vive hoy incrustado en `GroupDetailScreen`; `GroupExpenseDialog` ya existe para editar un gasto desde su fila.
- `GroupExpenseForm` necesita un `Group` y los ingresos mensuales de sus miembros; `getGroupSummary` los resuelve con una consulta viva.
- `Modal` ya gestiona foco, Escape, clic fuera, bloqueo de scroll y variante ancha.

## Goals / Non-Goals

**Goals:**

- Un único punto de entrada que pregunte si el alta es individual o grupal, sin ruta nueva.
- Que el gasto grupal se pueda registrar desde cualquier pantalla, no solo desde la página del grupo.
- Que la página del grupo deje de contener el formulario largo y conserve su información.
- Reutilizar los formularios y modales existentes sin duplicar validación ni casos de uso.

**Non-Goals:**

- Cambiar el modelo de grupos, el reparto o la liquidación.
- Añadir ingresos a los grupos: el gasto grupal sigue siendo un gasto.
- Convertir el alta de grupo en parte del modal de gasto.
- Tocar el diseño congelado ni la base de datos.

## Decisions

### El modal de elección vive en `MovementComposerProvider`

El proveedor pasa a tener tres estados: `choice`, `individual` y `group`. `openMovement()` abre siempre `choice`; elegir una opción cambia el estado y desmonta el modal anterior.

**Por qué:** todos los accesos ya comparten el proveedor. Así el paso de elección aparece en listado, resumen, barra móvil y detalle de cuenta sin tocar cada llamada, y la cuenta preseleccionada se conserva para la opción individual.

### El modal de elección es compacto y horizontal

Las dos opciones van en dos columnas también en móvil, y el modal usa `height="content"` para medir lo que ocupa su contenido en lugar de la hoja fija al 90 % del viewport.

**Por qué:** es una decisión binaria y breve; dos tarjetas lado a lado se comparan mejor y una hoja casi vacía se siente rota. El modal no lleva pie de «Cancelar»: las dos tarjetas son la única acción y se cierra con la X, Escape o un toque fuera.

### `GroupExpenseDialog` se generaliza para alta y edición

Acepta un grupo fijo (`group`) o una lista para elegir (`groups`). Con un solo grupo lo preselecciona; con varios muestra un `SelectField` dentro del modal; sin grupos muestra un estado con la acción «Ir a grupos». Cuando el grupo no es fijo, resuelve sus ingresos con `useGroupSummary`.

**Por qué:** evita otro componente casi idéntico y mantiene el mismo pie, el mismo formulario y el mismo comportamiento de guardado en alta y edición.

### El detalle del grupo conserva la información y mueve el alta al modal

Se elimina la tarjeta «Registrar gasto» incrustada. La cabecera gana la acción primaria «Registrar gasto» y el estado vacío de gastos la reutiliza. La fila de un gasto sigue abriendo el modal de edición. Debajo de la posición quedan las pestañas **Resumen**, **Gastos** y **Miembros**; la posición y la acción no cambian al cambiar de pestaña.

**Por qué:** la página queda como lectura (posición, liquidación, gastos, miembros) y el alta ocurre en el mismo modal desde cualquier punto. Las pestañas reducen la densidad y permiten que la lista completa de gastos no compita con la liquidación.

### La lista y el detalle priorizan la posición personal

El miembro actual se resuelve por el nombre visible del perfil, sin distinguir mayúsculas. Si coincide, la cifra protagonista es su saldo pendiente —«Te deben» o «Debes»— y la lista repite esa etiqueta con un punto de estado; si la persona no participa en ninguna transferencia, se muestra «Pendiente entre otros»; si no hay coincidencia, se mantiene «Pendiente de liquidar» con el total. Las transferencias que afectan a la persona se anteponen y se leen como «Tú pagas a…» o «… te paga».

**Por qué:** el dato útil de un grupo no es el total del grupo, sino lo que cada persona debe cobrar o pagar, y así se evita abrir el detalle para descubrirlo.

### El resumen gana un widget de grupos

`GroupsWidget` ocupa el hueco derecho de la última fila del dashboard, junto a estadísticas. Carga todos los resúmenes con `useGroupsOverview`, calcula la posición personal con los mismos helpers que la lista y el detalle, ordena primero lo que la persona debe pagar y después lo que le deben, y muestra hasta tres grupos pendientes. Los saldados no ocupan filas: si todos lo están, el widget resume «Todo saldado». Cada fila enlaza al detalle y la cabecera a `/grupos`.

**Por qué:** las liquidaciones son accionables y no deberían exigir abrir la pestaña de Grupos. No se agregan importes entre grupos porque pueden tener divisas distintas.

### La gestión de miembros vive en `GroupMembersDialog`

La tarjeta de miembros pasa a ser de lectura, con avatar, nombre, rol, cuenta y la etiqueta «Tú». El botón «Gestionar» abre un modal con los selectores de rol, cuenta e ingreso de cada miembro.

**Por qué:** separa la información de la página de los controles de administración, que son densos y se usan esporádicamente.

### Pruebas por capas

- Unitarias: el proveedor muestra las dos opciones y monta cada flujo; el detalle del grupo ya no muestra el formulario hasta abrir el modal.
- E2E: helper común para atravesar la elección individual y otro para abrir el gasto grupal desde el detalle.

**Por qué:** el cambio afecta a casi todos los accesos de alta; centralizar el paso en helpers mantiene legibles los escenarios.

## Risks / Trade-offs

- **Dos modales encadenados** → el de elección se desmonta antes de montar el formulario; el bloqueo de scroll y el foco se liberan y se vuelven a adquirir en el mismo commit.
- **Consulta extra al elegir grupo** → solo se monta el modal grupal cuando se pide y `useGroupSummary` se reutiliza para ingresos y datos del grupo.
- **Muchos E2E tocan el alta** → se actualizan con helpers; el flujo y los textos del formulario individual no cambian.
- **Sin grupos** → el modal no inventa un grupo; ofrece ir a la lista, donde se crea con el modal existente.
