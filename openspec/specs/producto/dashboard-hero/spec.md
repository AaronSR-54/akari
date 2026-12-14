# producto/dashboard-hero Specification

## Purpose
Define la presentación editorial del resumen: el saldo total sobre el lienzo, la evolución del saldo del mes fuera de cualquier tarjeta y, debajo, la tarjeta con el balance del mes y el saldo total estimado, junto al detalle de cada día a partir del saldo de apertura.

## Requirements

### Requirement: Hero del resumen sin contenedor

El dashboard SHALL presentar el saldo total y la evolución del saldo del mes sobre el lienzo, sin borde, fondo, sombra ni tarjeta, y SHALL componer el hero con saldo, gráfica, widget de balance/movimientos y próximos pagos. Las cuentas y el panel de estadísticas SHALL quedar por debajo del hero.

#### Scenario: Hero sin caja

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** el saldo total y la gráfica del saldo del mes aparecen sobre el lienzo sin contenedor propio
- **AND** el hero muestra en la columna izquierda próximos pagos y en la derecha la gráfica, el widget y los accesos
- **AND** las secciones de cuentas y estadísticas siguen visibles debajo del hero

#### Scenario: Viewport estrecho

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** los bloques se apilan en una columna en el orden saldo, gráfica, widget de balance/movimientos, accesos rápidos, cuentas, próximos pagos y estadísticas
- **AND** el bloque de saldo se alinea a la izquierda, igual que la gráfica y el widget
- **AND** la gráfica va unida por encima del widget de balance/movimientos dentro del mismo grupo
- **AND** la gráfica no recupera borde ni fondo de tarjeta

#### Scenario: Saldo con proyección

- **WHEN** existe una proyección de fin de mes para la divisa del saldo total
- **THEN** el bloque de saldo muestra solo los totales por divisa, con el importe en talla grande (52px)
- **AND** el delta proyectado aparece únicamente en la vista de balance del widget

### Requirement: Saldo del resumen alineado con el detalle de cuenta

El bloque de saldo del resumen SHALL replicar la composición del saldo del detalle de cuenta: el importe SHALL ir primero, con la talla grande del saldo total, y la etiqueta «Saldo total · fecha» SHALL ir debajo, con el mismo hueco interno. En escritorio el bloque SHALL arrancar pegado bajo la cabecera fija, a la misma altura y con la misma altura que el saldo del detalle de cuenta, para que al cambiar de pantalla el dato no salte de posición.

#### Scenario: Importe sobre la etiqueta

- **WHEN** se abre el resumen con al menos una cuenta
- **THEN** el bloque de saldo muestra primero el importe o los importes por divisa y después la etiqueta «Saldo total» con la fecha larga del día actual en español
- **AND** el hueco entre el importe y la etiqueta es el mismo que en el saldo del detalle de cuenta

#### Scenario: Altura y posición compartidas en escritorio

- **WHEN** se abre el resumen en escritorio
- **THEN** el bloque de saldo empieza bajo la cabecera fija a la misma altura que el saldo del detalle de cuenta
- **AND** mide la misma altura que el saldo del detalle de cuenta
- **AND** la gráfica y el resto del hero siguen arrancando a la misma altura que el saldo
- **AND** el punto más alto de la gráfica y su marcador quedan visibles por debajo de la cabecera, sin recortarse

#### Scenario: Tablet y móvil

- **WHEN** el ancho disponible es menor que el breakpoint de escritorio
- **THEN** el bloque de saldo mantiene su altura natural y el centrado horizontal
- **AND** el saludo de tablet y el contenido siguen su disposición habitual

#### Scenario: Varias divisas

- **WHEN** hay totales en más de una divisa
- **THEN** el bloque mantiene el orden importe primero y etiqueta debajo
- **AND** los importes se apilan sin conversión entre divisas

### Requirement: Evolución del saldo del mes

La gráfica del hero SHALL representar el saldo de la cuenta de referencia a lo largo del mes, partiendo del saldo de cierre del mes anterior como base. Cada ingreso SHALL subir la línea y cada gasto bajarla; la serie SHALL terminar en el día actual y MUST NOT inventar días futuros. La gráfica SHALL permitir recorrer el cierre del mes anterior y cada día transcurrido para consultar sus movimientos y el saldo resultante. La escala vertical SHALL usar el rango real de la serie, de modo que dos días con el mismo saldo queden a la misma altura y cada día se dibuje a su saldo real. La línea SHALL unir los días con tramos rectos y redondear cada cambio de dirección con el mismo radio de giro, también el del pico más alto. El trazado SHALL calcularse sobre la caja real del bloque, con aire arriba y abajo, las esquinas superiores del área redondeadas con radio de token y la base recta apoyada en su borde inferior.

#### Scenario: Base en el saldo de apertura

- **WHEN** el mes actual tiene movimientos y existe saldo del mes anterior
- **THEN** la serie arranca en el cierre del mes anterior, como primer punto antes del día 1
- **AND** el primer punto se puede recorrer y su detalle lo identifica como «Cierre del mes anterior» con su saldo
- **AND** la fecha del cierre anterior no se muestra como texto fijo en la gráfica
- **AND** el último punto de la serie coincide con el saldo actual de la divisa de referencia

#### Scenario: Gastos hacia abajo e ingresos hacia arriba

- **WHEN** un día tiene gastos o ingresos
- **THEN** los gastos reducen la línea y los ingresos la elevan
- **AND** la gráfica usa el acento mostaza para la línea y para el área, sin convertir divisas
- **AND** la línea conserva ese mismo acento mostaza en tema claro y en tema oscuro, sin teñirse por el signo del movimiento

#### Scenario: Trazado continuo suave

- **WHEN** la serie tiene al menos tres puntos
- **THEN** la línea une los días con tramos rectos y redondea cada cambio de dirección con el mismo radio de giro, sin ángulos rectos
- **AND** la línea pasa por el saldo real de cierre del mes anterior y por el de cada día transcurrido, sin desplazar ningún punto
- **AND** dos días con el mismo saldo quedan exactamente a la misma altura
- **AND** la curva arranca en la tangente de la esquina redondeada de inicio y termina en la del final, sin tocar los bordes del área
- **AND** la curva no sobresale por encima del área de dibujo ni entra en el aire inferior
- **AND** las esquinas superiores del área son circulares e iguales en cualquier ancho, y la base apoya recta en el borde inferior del bloque

#### Scenario: Detalle de un día con el puntero

- **WHEN** la persona pasa el puntero sobre un día transcurrido
- **THEN** aparece un detalle con la fecha, los movimientos con su signo y el saldo tras ese día
- **AND** el detalle se dibuja por encima de la tarjeta de balance aunque la gráfica quede detrás
- **AND** el detalle usa el mismo fondo que los bloques de cuenta del dashboard, con borde y texto legibles en tema claro y oscuro
- **AND** el detalle muestra la fecha y el saldo con tipografía reforzada y los movimientos con texto y cifras de tamaño superior al resto de la gráfica
- **AND** el punto activo del trazo lleva un borde del mismo color de fondo del detalle
- **AND** un día sin movimientos lo indica y mantiene el saldo del día anterior

#### Scenario: Detalle de un día con el teclado

- **WHEN** la gráfica recibe el foco y se usan las flechas izquierda y derecha, Inicio o Fin
- **THEN** el detalle recorre el cierre anterior y los días transcurridos y se anuncia el día activo a los lectores de pantalla
- **AND** Escape cierra el detalle sin mover el foco fuera de la gráfica

#### Scenario: Días futuros

- **WHEN** el mes aún no ha terminado
- **THEN** la serie termina hoy y los días posteriores no se pueden seleccionar
- **AND** el detalle nunca muestra datos inventados de días futuros

#### Scenario: Ingreso previsto a fin de mes

- **WHEN** hay una nómina fechada en un día posterior a hoy dentro del mes, como movimiento o como recurrencia
- **THEN** ni la serie ni el balance del mes la incluyen todavía
- **AND** el saldo total estimado a fin de mes sí la incluye
- **AND** el saldo total real no la adelanta

#### Scenario: Divisa de referencia

- **WHEN** las cuentas activas usan más de una divisa
- **THEN** la gráfica usa la divisa de referencia y la etiqueta de forma explícita
- **AND** suma solo las cuentas incluidas en el saldo total

#### Scenario: Sin movimientos en el mes

- **WHEN** el mes actual no tiene movimientos en la divisa de referencia
- **THEN** la serie se mantiene plana en el saldo de apertura
- **AND** el detalle de cada día indica que no hay movimientos

#### Scenario: Movimiento nuevo o editado

- **WHEN** se registra o edita un movimiento del mes actual
- **THEN** la serie, el saldo y el detalle del día se actualizan
- **AND** la gráfica no reinicia su animación de entrada por ese refresco de datos

#### Scenario: Máximo a alto completo

- **WHEN** la serie tiene al menos un día transcurrido y más de un saldo distinto
- **THEN** el punto más alto de la línea ocupa el extremo superior del área de dibujo, con aire hasta el borde superior del bloque y sin tocarlo
- **AND** la llegada a ese punto se redondea como los demás cambios de dirección, sin morir contra el borde

#### Scenario: Variación proporcional al saldo

- **WHEN** el mes tiene una variación pequeña respecto al saldo total
- **THEN** la línea usa el alto disponible de forma proporcional a esa variación, con tramos de importe igual a igual altura
- **AND** la variación no queda reducida a una línea plana ni comprime el resto de la serie
- **AND** los puntos más bajos quedan separados de la base y los más altos del borde superior

#### Scenario: Serie plana

- **WHEN** todos los saldos de la serie coinciden
- **THEN** la línea se dibuja plana y centrada en el área de dibujo, sin inventar variación
- **AND** el detalle de cada día sigue indicando el saldo real

### Requirement: Altura compacta de la gráfica en móvil

En viewport estrecho, la gráfica del resumen SHALL usar una altura reducida, sin el mínimo amplio reservado en escritorio para igualar columnas, y SHALL conservar espacio suficiente para dibujar la serie y consultar el detalle de cada día.

#### Scenario: Gráfica compacta en móvil

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** el bloque de la gráfica usa una altura mínima inferior al mínimo de escritorio
- **AND** la línea, el área y el detalle de los días siguen visibles y se pueden recorrer con puntero y teclado
- **AND** la tarjeta de balance queda unida a la gráfica, sin hueco entre ambas

### Requirement: Tarjeta del balance del mes

El dashboard SHALL mostrar «Balance del mes» en una tarjeta justo debajo de la gráfica, alineada con ella y con su misma anchura, con el saldo estimado a fin de mes como cifra principal y el saldo actual como pie. La cifra principal SHALL poder alternar entre saldo estimado, cambio previsto, media diaria y variación porcentual. La tarjeta SHALL completar su alto útil con un resumen del mes —ingresos, gastos y neto— alineado al pie, sin dejar un bloque vacío bajo la cifra. Esta posición y este relleno SHALL cumplirse tanto en escritorio como en móvil.

#### Scenario: Tarjeta de balance

- **WHEN** el mes tiene ingresos o gastos
- **THEN** la tarjeta muestra el saldo estimado a fin de mes y el saldo actual
- **AND** cierra con el resumen del mes de ingresos, gastos y neto, repartiendo el alto con la cifra principal
- **AND** queda justo debajo de la gráfica, compartiendo su columna y su anchura en escritorio y en móvil

### Requirement: Unión de la gráfica y la tarjeta

El hero SHALL componerse de dos columnas independientes de igual anchura: a la izquierda próximos pagos, a la derecha la gráfica encima y al fondo, el widget de balance/movimientos delante y los accesos rápidos debajo. En desktop, la columna derecha SHALL fijar la altura del hero con el contenido de sus tres filas y próximos pagos SHALL ocupar esa altura sin estirarla ni recortar filas a medias. En móvil, la gráfica y el widget SHALL ir juntos, con la gráfica encima y unida al widget, que conserva su tarjeta.

#### Scenario: Orden de la columna derecha

- **WHEN** se revisa el hero en desktop
- **THEN** la gráfica queda arriba y por detrás, el widget de balance/movimientos delante y los accesos rápidos debajo
- **AND** la gráfica se une al borde superior del widget sin dibujarse por delante de él, salvo el detalle de un día, que se superpone al widget
- **AND** la columna izquierda termina a la misma altura que la derecha

#### Scenario: Sin línea de separación

- **WHEN** la gráfica y el widget comparten su borde en desktop
- **THEN** el widget no dibuja una línea superior entre ellos
- **AND** el área ámbar conserva su espacio lateral y no llega a las esquinas de la tarjeta

#### Scenario: Unión en móvil

- **WHEN** el viewport es estrecho
- **THEN** la gráfica se apila justo encima del widget de balance/movimientos y ambos quedan unidos
- **AND** el widget conserva su tarjeta y la gráfica sigue sin borde ni fondo

#### Scenario: Columnas equilibradas

- **WHEN** se abre el resumen en desktop con cualquier cantidad de planes y movimientos
- **THEN** ambas columnas empiezan a la misma altura y terminan siempre a la misma altura
- **AND** la columna derecha fija la altura con el widget, los accesos y la gráfica
- **AND** próximos pagos ocupa el alto de la columna sin recortar filas a medias

#### Scenario: Final del área redondeado

- **WHEN** se dibuja el área de la evolución del saldo
- **THEN** el trazado y el relleno dejan 8 px de espacio a cada lado del bloque de la gráfica
- **AND** el área redondea sus esquinas tanto al inicio como al final
- **AND** el mismo trazado se aplica con el mes abierto y con el mes completo
- **AND** el recorrido por puntero y teclado sigue cubriendo el cierre anterior y todos los días transcurridos

#### Scenario: Detalle por encima del widget y fijo al tocar

- **WHEN** la persona toca un día de la gráfica y el detalle se solapa con el widget de balance
- **THEN** el detalle se dibuja por encima del widget sin mover ni redibujar la gráfica
- **AND** el detalle permanece visible después de soltar el dedo, sin mantener la pulsación
- **AND** se cierra al tocar fuera de la gráfica o con Escape

#### Scenario: Signo y color

- **WHEN** el balance del mes es positivo
- **THEN** el importe se muestra en verde y con el signo «+»
- **AND** si es negativo se muestra en rojo y con el signo «−»

#### Scenario: Balance en cero

- **WHEN** los ingresos y los gastos del mes se compensan
- **THEN** el balance se muestra sin signo y con el color de texto principal

#### Scenario: Saldo total estimado

- **WHEN** existe una proyección de fin de mes para la divisa de referencia
- **THEN** la vista de balance muestra el saldo total estimado a fin de mes como única línea de pie
- **AND** no muestra el desglose de ingresos y gastos

#### Scenario: Sin proyección

- **WHEN** no hay una proyección de fin de mes para la divisa de referencia
- **THEN** la vista de balance omite la línea del saldo total estimado

### Requirement: Demo reproducible

La demo SHALL construir su histórico relativo a la fecha de carga, que por defecto es la fecha real del dispositivo y se puede fijar con `NEXT_PUBLIC_AKARI_NOW` para demos y E2E.

#### Scenario: Demo con historial

- **WHEN** se cargan los datos de ejemplo
- **THEN** la demo incluye movimientos del mes en curso y de al menos dos meses anteriores
- **AND** la gráfica muestra el saldo desde el cierre del mes anterior y la tarjeta el mismo saldo total estimado entre sesiones y recargas

#### Scenario: Fecha fijada para pruebas

- **WHEN** se define `NEXT_PUBLIC_AKARI_NOW` con una fecha ISO 8601
- **THEN** la demo y el resto de la aplicación usan esa fecha como «hoy» y el resultado es reproducible

### Requirement: Sin gráficos semanales ni tarjetas duplicadas

El dashboard MUST NOT mostrar el gráfico semanal de movimientos ni duplicar el balance del mes o las cuotas en el hero.

#### Scenario: Un único balance del mes

- **WHEN** se revisa el dashboard completo
- **THEN** el balance del mes solo aparece en la vista de balance del widget del hero
- **AND** no hay un gráfico semanal ni una segunda tarjeta con el balance o el gasto mensual

#### Scenario: Cuota sin duplicar

- **WHEN** existe un plan de plazos con cuotas pendientes
- **THEN** su información aparece una sola vez, en «Próximos pagos»
- **AND** el resto del resumen no muestra tarjeta ni banner duplicado de la cuota
- **AND** el aviso de próximo pago recurrente no repite la información de los planes de plazos

#### Scenario: Acceso conservado

- **WHEN** la persona busca los últimos movimientos desde el resumen
- **THEN** los encuentra en la vista «Movimientos» del widget de balance/movimientos
- **AND** esa vista conserva el enlace «Ver todos» hacia `/movimientos`
- **AND** no hay un segundo acceso a preguntas rápidas en el resumen

### Requirement: Entrada animada del hero

El bloque de la gráfica SHALL animar su entrada sin desplazar el contenido y SHALL respetar `prefers-reduced-motion`.

#### Scenario: Entrada animada

- **WHEN** el dashboard aparece por primera vez tras cargar los datos
- **THEN** la gráfica se asienta en su posición sin saltos de layout
- **AND** el espacio del hero ya está reservado durante la animación

#### Scenario: Movimiento reducido

- **WHEN** el sistema operativo indica `prefers-reduced-motion: reduce`
- **THEN** la gráfica aparece directamente en su estado final
- **AND** la interacción con la línea de días se mantiene

#### Scenario: Refresco de datos

- **WHEN** los datos locales cambian y la vista se actualiza sin remontar el dashboard
- **THEN** la gráfica actualiza sus valores sin repetir la animación de entrada

### Requirement: Hero sin datos disponibles

El hero SHALL mostrar un estado informativo cuando no hay cuentas activas y MUST NOT presentar cifras de saldo o gasto cuando no existen datos.

#### Scenario: Sin cuentas

- **WHEN** el dashboard se abre sin cuentas activas
- **THEN** el hero se sustituye por el estado vacío existente con la acción de añadir una cuenta
- **AND** no se renderiza una gráfica con valores inventados

### Requirement: Panel único de cuentas

El resumen SHALL presentar todas las cuentas en una sola sección, con un encabezado que empieza por «Cuentas» y bloques distinguidos por fondo hundido, sin tabla ni líneas divisorias. El encabezado SHALL incluir el número de cuentas del dispositivo. En escritorio la sección SHALL tener superficie de tarjeta y paginar los bloques de tres en tres —cuatro en pantallas muy anchas— con puntos de paginación. En móvil la sección MUST NOT tener superficie de tarjeta ni encabezado visible: solo se muestran las tarjetas de cuenta, con el estilo de tarjeta normal, en un carrusel horizontal a sangre que llega al borde del viewport, con las tarjetas alineadas al relleno del contenido y sin puntos de paginación.

#### Scenario: Panel único responsive

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** todas las cuentas aparecen dentro de una sola sección que ocupa todo el ancho del contenido
- **AND** la sección muestra en su interior un encabezado «Cuentas · N cuentas en este dispositivo», sin un enlace adicional de gestión
- **AND** en escritorio la sección tiene superficie de tarjeta y los bloques se reparten lado a lado, sin tabla ni líneas divisorias, distinguidos por un fondo de superficie hundida con esquinas redondeadas y espaciado entre ellos

#### Scenario: Páginas de cuentas en escritorio

- **WHEN** hay más cuentas que las que caben en una página del ancho disponible
- **THEN** cada página muestra tres cuentas en rejilla —cuatro en pantallas muy anchas— y las cuentas de la página siguiente quedan fuera del borde
- **AND** los puntos de paginación pasan a la página anterior o siguiente
- **AND** el carrusel se puede recorrer también con la rueda, el arrastre y el teclado
- **AND** el contenido se recorta contra el borde de la tarjeta, no contra su relleno

#### Scenario: Carrusel de cuentas sin contenedor en móvil

- **WHEN** el dashboard se abre en viewport estrecho con varias cuentas
- **THEN** la sección no dibuja tarjeta, borde, relleno de contenedor ni encabezado visible
- **AND** solo se ven las tarjetas de cuenta, a sangre sobre el contenido y con el estilo de tarjeta normal
- **AND** el carrusel ocupa todo el ancho del viewport y las tarjetas arrancan alineadas con el relleno del contenido, de modo que la siguiente se recorta contra el borde de la pantalla y no contra el relleno
- **AND** se muestran una cuenta por vista, con una parte visible de la siguiente como pista de desplazamiento
- **AND** el desplazamiento horizontal es nativo y con puntos de anclaje, sin puntos de paginación, y no provoca scroll horizontal en la página

#### Scenario: Columnas según el ancho

- **WHEN** se cambia el ancho de la ventana
- **THEN** el número de cuentas por fila pasa por 1 en móvil, 2 en tablet, 3 en escritorio y 4 en pantallas muy anchas
- **AND** cuando sobran cuentas se recorren en horizontal sin romper la rejilla ni recortar bloques

#### Scenario: Escalado de 0 a N cuentas

- **WHEN** el número de cuentas cambia entre ninguna, una y muchas
- **THEN** con ninguna cuenta no se renderiza el panel y se muestra el estado vacío existente
- **AND** con una o muchas cuentas el panel acomoda los bloques sin desbordar el ancho del contenido
- **AND** los nombres largos de cuenta se truncan sin desplazar a los demás bloques

#### Scenario: Accesos a cuentas conservados

- **WHEN** se revisan los accesos del resumen
- **THEN** el pill «Nueva cuenta» abre el modal de alta de cuenta sin cambiar de ruta
- **AND** cada bloque del panel abre el detalle de su cuenta, donde vive el selector para cambiar de cuenta

#### Scenario: Agrupación accesible

- **WHEN** una persona usa un lector de pantalla en el resumen
- **THEN** las cuentas siguen formando un grupo con un nombre accesible
- **AND** el encabezado «Cuentas · N cuentas en este dispositivo» nombra la sección aunque en móvil no se muestre visualmente
- **AND** el carrusel móvil se anuncia como una lista desplazable y cada bloque conserva su nombre accesible

### Requirement: Contexto del resumen en las etiquetas del cuerpo

El resumen SHALL mostrar la fecha actual en la etiqueta del saldo, colocada debajo del importe y con el texto «Saldo actual», y el número de cuentas en el encabezado del panel. El saludo SHALL mostrarse también en móvil como `h1` sobre el saldo, sin subtítulo.

#### Scenario: Fecha junto al saldo total

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** la etiqueta bajo el importe incluye la fecha larga en español del día actual, con el formato «Saldo actual · domingo, 29 de noviembre»
- **AND** la etiqueta queda alineada a la izquierda, igual que el importe, en móvil y en escritorio
- **AND** la fecha no aparece como subtítulo del saludo ni duplicada en la cabecera fija

#### Scenario: Saludo en móvil

- **WHEN** se abre el dashboard en móvil
- **THEN** el saludo con el nombre guardado aparece como único `h1` visible, sobre el saldo y alineado a la izquierda
- **AND** el saludo ocupa 40 px de alto y queda pegado al importe, sin hueco intermedio
- **AND** el saludo no lleva subtítulo

#### Scenario: Estado vacío sin subtítulo

- **WHEN** se abre el dashboard sin cuentas
- **THEN** el saludo se muestra sin subtítulo y también en móvil
- **AND** el cuerpo del estado vacío indica que los datos se guardan en este dispositivo

### Requirement: Saldo del resumen sin importes

El bloque de saldo del resumen SHALL mostrar `0,00 €` en la divisa principal del perfil, sin el guion largo, cuando haya cuentas pero ninguna aporte al saldo total o cuando todavía no exista ningún importe que sumar.

#### Scenario: Cuentas excluidas del total

- **WHEN** todas las cuentas activas están excluidas del saldo total
- **THEN** el bloque de saldo muestra `0,00 €` en la divisa principal en lugar de `—`

#### Scenario: Perfil sin nombre ni cuentas incluidas

- **WHEN** la persona acaba de crear el espacio local y todavía no hay cuentas incluidas en el total
- **THEN** cualquier vista que muestre el saldo total usa la divisa principal del perfil y muestra cero, nunca un guion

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

### Requirement: Orden de los bloques del resumen

El resumen SHALL ordenar sus bloques según el ancho. En móvil: saludo, saldo, gráfica, widget de balance/movimientos, accesos, cuentas, próximos pagos y estadísticas. En escritorio: saludo y saldo; dos columnas con próximos pagos a la izquierda y gráfica arriba y por detrás, widget delante y accesos debajo en la derecha; después cuentas a todo el ancho y estadísticas a la izquierda con hueco a la derecha.

#### Scenario: Orden en móvil

- **WHEN** se abre el resumen en viewport estrecho con cuentas, planes y gastos
- **THEN** los bloques aparecen en el orden saludo, saldo, gráfica, widget de balance/movimientos, accesos rápidos, cuentas, próximos pagos y estadísticas
- **AND** la gráfica queda encima del widget y unida a él, dentro del mismo grupo visual
- **AND** ningún bloque cambia de sitio por tener más o menos datos

#### Scenario: Composición en escritorio

- **WHEN** se abre el resumen en escritorio
- **THEN** próximos pagos ocupa la columna izquierda del hero
- **AND** próximos pagos se alinea arriba y su alto depende de las tres filas de la página, no del alto de la columna derecha
- **AND** la columna derecha pone la gráfica arriba y por detrás, ocupando el alto sobrante de la columna, el widget de balance/movimientos delante y los accesos rápidos debajo
- **AND** los accesos rápidos quedan solo en la columna derecha
- **AND** el panel de cuentas ocupa todo el ancho
- **AND** el panel de estadísticas ocupa la mitad inferior izquierda

#### Scenario: Hueco reservado

- **WHEN** se revisa la mitad inferior derecha en escritorio
- **THEN** queda libre, sin tarjeta ni marcador de posición
- **AND** no rompe la alineación del panel de estadísticas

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
- **AND** el resumen no muestra un contador de pagos activos en el encabezado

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

#### Scenario: Vista de calendario

- **WHEN** se pulsa «Calendario» en el control de vista de la cabecera de «Próximos pagos»
- **THEN** se muestra el mes en curso en una rejilla que estira sus semanas al alto del contenedor, con cada pago pendiente o vencido marcado con su importe y flechas para cambiar de mes sin retroceder antes del mes actual
- **AND** a la derecha, el panel de detalle ocupa el alto del contenedor y muestra «Próximo pago» con concepto, importe, fecha y estado, seguido de los dos siguientes
- **AND** al seleccionar un día, el panel muestra los pagos de ese día o «Sin pagos este día» y permite volver al próximo pago
- **AND** no hay leyenda de colores ni total del mes al pie del calendario
- **AND** el control de vista muestra el icono de calendario o de lista según la vista activa y la tarjeta conserva el mismo alto en ambas
- **AND** «Lista» conserva el carrusel y la paginación actuales
- **AND** la cabecera muestra el cambio de vista donde antes iba el contador, conserva «Ver todos los pagos» a la derecha y ya no ofrece «Planificar»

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

### Requirement: Acceso a la importación desde el resumen

El resumen SHALL ofrecer una acción «Importar» cuando exista al menos una cuenta: en la cabecera en escritorio y tablet, y en los accesos rápidos en todos los anchos. SHALL abrir el mismo flujo de importación que el listado de movimientos. La acción MUST NOT alterar la composición ni las métricas del hero, y MUST ocultarse o deshabilitarse mientras no haya una cuenta destino.

#### Scenario: Importar desde el resumen

- **WHEN** hay cuentas y se elige «Importar» en las acciones del resumen de escritorio o tablet, o en los accesos rápidos en móvil
- **THEN** se abre el flujo de importación con la elección de cuenta y, al confirmar, el resumen refleja los movimientos y saldos actualizados

#### Scenario: Cabecera móvil sin importar

- **WHEN** se abre el resumen en móvil
- **THEN** la cabecera solo muestra el saludo del perfil, sin botón de importar
- **AND** «Importar» sigue disponible en los accesos rápidos

#### Scenario: Resumen sin cuentas

- **WHEN** no hay ninguna cuenta activa
- **THEN** el resumen no ofrece la acción de importar porque no existe una cuenta destino

#### Scenario: Composición intacta

- **WHEN** se añade la acción de importar
- **THEN** el saldo, la gráfica, el balance del mes, los últimos movimientos y los accesos rápidos conservan su posición y su tamaño

### Requirement: Ritmo del hero en escritorio

En escritorio, el hero SHALL usar el mismo hueco de 16 px que el resto de paneles del resumen: 16 px entre las dos columnas, 16 px entre el saldo y «Últimos movimientos» y 16 px antes de los accesos rápidos. SHALL mantener la gráfica y la tarjeta de balance unidas y las dos columnas terminando a la misma altura.

#### Scenario: Huecos alineados con los demás paneles

- **WHEN** se abre el resumen en desktop
- **THEN** el hueco entre las dos columnas del hero es de 16 px
- **AND** el hueco entre el saldo y «Últimos movimientos» y antes de los accesos rápidos es de 16 px
- **AND** la gráfica recalcula su altura con el nuevo hueco y ambas columnas siguen terminando a la misma altura

### Requirement: Widget de grupos en el resumen

El resumen SHALL incluir un widget de grupos con la posición personal de hasta tres grupos —primero los pendientes, con los que la persona debe pagar antes que los que le deben, y después los saldados—, mostrados de uno en uno en un carrusel con puntos, y un enlace a la lista completa de grupos. El widget SHALL mantener el mismo alto haya o no liquidaciones, mostrando los totales por divisa a cero y los grupos saldados cuando no hay deuda. SHALL NOT sumar importes de grupos con divisas distintas.

#### Scenario: Grupos con liquidaciones pendientes

- **WHEN** se abre el resumen y hay grupos con transferencias pendientes
- **THEN** el widget resume por divisa lo que la persona debe y lo que le deben en dos cajas neutras —«Debes en total» y «Te deben en total»— y muestra hasta tres grupos, primero los que debe pagar, después los que le deben, luego los que no le afectan y al final los saldados
- **AND** la cabecera muestra el número de grupos pendientes como contador
- **AND** cada grupo aparece como una tarjeta blanca dentro de un bloque hundido, con avatares, nombre, número de miembros y los dos importes —«Debes» y «Te deben»— en cajas tintadas, mostrando «0 €» atenuado en el sentido que no tenga deuda
- **AND** los grupos se separan por el fondo hundido y el aire entre tarjetas, sin líneas divisorias
- **AND** un grupo con deudas en ambos sentidos muestra los dos importes a la vez
- **AND** debajo de los importes se resume la contraparte: «Pagas a…», «… te debe», «Entre otros» o «Sin tu parte»
- **AND** los grupos que no afectan a la persona aparecen después con «Entre otros»
- **AND** cada mini-tarjeta enlaza al detalle del grupo y «Ver todos» enlaza a `/grupos`

#### Scenario: Todo saldado

- **WHEN** se abre el resumen y ningún grupo tiene transferencias pendientes
- **THEN** el widget mantiene su altura, muestra las dos cajas de totales por divisa a «0 €» y la insignia positiva «Al día» en la cabecera
- **AND** el carrusel sigue mostrando hasta tres grupos, con sus importes a cero y la línea «Saldado», en lugar de ocultarlos

#### Scenario: Paginación de grupos

- **WHEN** hay más de un grupo
- **THEN** el widget muestra una tarjeta por página y puntos para cambiar de grupo, conservando el orden por urgencia
- **AND** con un solo grupo no aparecen puntos

#### Scenario: Sin grupos

- **WHEN** no hay ningún grupo
- **THEN** el widget invita a crear uno y enlaza a `/grupos`

#### Scenario: Todo saldado

- **WHEN** hay grupos pero ninguno tiene liquidaciones pendientes
- **THEN** el widget resume «Todo saldado» sin listar los grupos

#### Scenario: Carga de los resúmenes

- **WHEN** los resúmenes de los grupos aún no han llegado
- **THEN** el widget muestra un esqueleto y no bloquea el resto del resumen
