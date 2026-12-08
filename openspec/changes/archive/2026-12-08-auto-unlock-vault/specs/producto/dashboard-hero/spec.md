# Spec Delta

## MODIFIED Requirements

### Requirement: Widget único de balance y movimientos

El resumen SHALL reunir los últimos movimientos y el balance del mes en una sola superficie con dos vistas en carrusel horizontal paginado: «Movimientos» y «Balance». La vista por defecto SHALL ser «Movimientos», el carrusel SHALL mostrar puntos de paginación y el alto de la superficie SHALL adaptarse a su contenido, sin altura fija y sin cambiar al pasar de una vista a otra. La vista de movimientos SHALL mostrar como máximo tres filas y el enlace «Ver todos» hacia `/movimientos`. La vista de balance SHALL presentar el saldo estimado a fin de mes y SHALL permitir alternar la misma cifra entre saldo estimado, cambio previsto desde hoy, media diaria hasta el cierre y variación porcentual con un control «Cambiar»; el saldo actual SHALL permanecer visible como pie.

#### Scenario: Cambio de vista

- **WHEN** la persona pulsa el punto de la vista «Balance»
- **THEN** el carrusel se desplaza al balance del mes
- **AND** la superficie conserva su altura y el resto del resumen no se desplaza

#### Scenario: Contenido del carrusel

- **WHEN** la persona desliza el widget en horizontal
- **THEN** cada vista se detiene alineada con el borde del panel
- **AND** los puntos marcan la vista visible
- **AND** el desplazamiento no provoca scroll horizontal en la página

#### Scenario: Navegación con ratón y teclado en escritorio

- **WHEN** la persona usa el gesto horizontal del trackpad sobre el widget, lo arrastra con el ratón o pulsa las flechas con el carrusel enfocado
- **THEN** el carrusel avanza o retrocede una vista y los puntos marcan la vista visible
- **AND** un gesto continuo del trackpad, impulso incluido, mueve una sola página
- **AND** la rueda vertical no se captura y la página se desplaza con normalidad
- **AND** el gesto horizontal deja de paginar en la primera o la última vista
- **AND** el arrastre termina con la vista alineada y no abre por accidente la fila de un movimiento

#### Scenario: Vista de balance

- **WHEN** la vista activa es «Balance»
- **THEN** muestra el saldo estimado a fin de mes y el saldo actual como pie
- **AND** conserva el comportamiento de la tarjeta de balance descrito en este capability

#### Scenario: Cambio de métrica del balance

- **WHEN** la persona pulsa «Cambiar» en la vista de balance
- **THEN** la cifra principal alterna entre saldo estimado, cambio previsto, media diaria y variación prevista
- **AND** el saldo actual sigue visible como pie y el estimado se añade en las vistas derivadas
- **AND** en la media diaria se indica cuántos días quedan de mes

#### Scenario: Últimos dos movimientos

- **WHEN** hay más de dos movimientos recientes
- **THEN** la vista de movimientos muestra los tres más recientes
- **AND** conserva el enlace «Ver todos» hacia `/movimientos`
- **AND** no aparece scroll interno ni se recorta una fila a medias

#### Scenario: Sin movimientos

- **WHEN** todavía no hay movimientos
- **THEN** la vista de movimientos muestra su estado vacío con la acción de añadir un movimiento
- **AND** la altura del widget la determina el contenido de la vista más alta

### Requirement: Tarjeta del balance del mes

El dashboard SHALL mostrar «Balance del mes» en una tarjeta justo debajo de la gráfica, alineada con ella y con su misma anchura, con el saldo estimado a fin de mes como cifra principal y el saldo actual como pie. La cifra principal SHALL poder alternar entre saldo estimado, cambio previsto, media diaria y variación porcentual. La tarjeta SHALL completar su alto útil con un resumen del mes —ingresos, gastos y neto— alineado al pie, sin dejar un bloque vacío bajo la cifra. Esta posición y este relleno SHALL cumplirse tanto en escritorio como en móvil.

#### Scenario: Tarjeta de balance

- **WHEN** el mes tiene ingresos o gastos
- **THEN** la tarjeta muestra el saldo estimado a fin de mes y el saldo actual
- **AND** cierra con el resumen del mes de ingresos, gastos y neto, repartiendo el alto con la cifra principal
- **AND** queda justo debajo de la gráfica, compartiendo su columna y su anchura en escritorio y en móvil

### Requirement: Próximos pagos en el hero

El resumen SHALL mostrar «Próximos pagos» en la columna izquierda del hero en escritorio y después de cuentas en móvil, combinando planes activos y recurrentes de gasto en filas enlazadas a su detalle. En escritorio SHALL mostrar cuatro pagos completos por página y en móvil dos, sin tope total: todos los pagos activos SHALL estar disponibles en la paginación. Sin pagos, en escritorio SHALL mostrar un estado vacío compacto y en móvil MUST NOT renderizarse.

#### Scenario: Próximos pagos en el hero

- **WHEN** el dashboard tiene planes de plazos o recurrentes de gasto activos y el ancho es de escritorio
- **THEN** «Próximos pagos» ocupa la columna izquierda del hero
- **AND** cada pago ocupa una fila, una debajo de otra, separadas solo por espacio y sin líneas ni cajas independientes
- **AND** cada plan muestra su concepto, el progreso y el importe y la fecha de la próxima cuota
- **AND** cada recurrente muestra su concepto, frecuencia, importe y próxima fecha, sin barra de progreso
- **AND** el encabezado ofrece «Ver todos los pagos», que abre `/pagos`

#### Scenario: Páginas de tres pagos en escritorio

- **WHEN** hay más de cuatro pagos activos
- **THEN** cada página muestra cuatro pagos completos, con la fecha más cercana primero
- **AND** el alto del panel se ajusta a esas cuatro filas y no se estira para llenar la columna derecha
- **AND** los puntos de paginación pasan a la siguiente página de pagos
- **AND** no se recorta una fila a medias ni aparece scroll vertical interno

#### Scenario: Todos los pagos en la paginación

- **WHEN** hay más pagos activos que los que caben en una página
- **THEN** los puntos recorren todos los pagos activos sin un tope de cuatro
- **AND** el encabezado indica el total de pagos activos, no solo los visibles

#### Scenario: Navegación con ratón y teclado en escritorio

- **WHEN** la persona usa el gesto horizontal del trackpad sobre los pagos, los arrastra con el ratón o pulsa las flechas con el carrusel enfocado
- **THEN** el carrusel pasa a la página anterior o siguiente y los puntos marcan la posición
- **AND** la rueda vertical no se captura y la página se desplaza con normalidad
- **AND** el gesto horizontal deja de paginar en la primera o la última página
- **AND** el arrastre termina con la página alineada y no abre por accidente el detalle de un pago

#### Scenario: Carrusel de pagos en móvil

- **WHEN** se abre el resumen en viewport estrecho con más de dos pagos activos
- **THEN** se listan todos los pagos activos y cada página muestra dos pagos completos, uno debajo de otro, a todo el ancho, alineados con el relleno de la tarjeta
- **AND** los puntos de paginación pasan a la siguiente pareja de pagos
- **AND** el resto de pagos sigue completo en `/pagos` y en su detalle

#### Scenario: Progreso del plan

- **WHEN** un plan tiene cuotas pagadas sobre el total
- **THEN** la fila muestra una barra de progreso con el tramo completado
- **AND** el texto del progreso muestra la fracción «x de y» por defecto
- **AND** la línea inferior solo muestra el importe y la fecha de la próxima cuota

#### Scenario: Ciclo del progreso

- **WHEN** la persona pulsa el texto del progreso de un plan
- **THEN** alterna entre «x de y», «Quedan n cuotas» y el importe pagado sobre el total
- **AND** el cambio no navega ni registra ningún pago

#### Scenario: Orden de los pagos

- **WHEN** hay varios planes o recurrentes activos
- **THEN** los que tienen una fecha vencida aparecen primero
- **AND** el resto se ordena por fecha de próximo pago ascendente

#### Scenario: Pago vencido

- **WHEN** la próxima cuota de un plan o el próximo pago de una recurrencia tiene fecha anterior a hoy
- **THEN** la fila se marca como atrasada con texto y color de aviso
- **AND** la barra de progreso del plan usa el color de peligro

#### Scenario: Fila con hover y enlace al detalle

- **WHEN** la persona pasa el puntero sobre una fila
- **THEN** la fila muestra un fondo de hover coherente con el resto del dashboard
- **AND** la fila es un enlace accesible que abre `/cuotas/<id>` o `/recurrentes/<id>`
- **AND** el foco por teclado muestra el mismo estado visual y conserva el anillo de foco

#### Scenario: Sin acción de registro en el resumen

- **WHEN** se revisa «Próximos pagos»
- **THEN** las filas son informativas y no incluyen un botón para registrar el pago
- **AND** el registro sigue disponible en el detalle del plan o de la recurrencia
- **AND** el resumen no crea movimientos por sí solo

#### Scenario: Sin pagos activos

- **WHEN** no hay ningún plan ni recurrente de gasto activo y el ancho es de escritorio
- **THEN** la columna izquierda muestra un estado vacío compacto con el enlace a `/pagos`
- **AND** no se muestra una barra de progreso vacía ni cifras inventadas
- **WHEN** no hay pagos y el ancho es de móvil
- **THEN** el bloque no se renderiza y el resto del resumen sube

#### Scenario: Varias divisas

- **WHEN** los pagos activos usan divisas distintas
- **THEN** cada importe se muestra en la divisa de su plan o recurrencia
- **AND** el bloque no convierte importes entre divisas
