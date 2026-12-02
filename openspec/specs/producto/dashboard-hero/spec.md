# producto/dashboard-hero Specification

## Purpose
Define la presentación editorial del resumen: el saldo total sobre el lienzo, la evolución del saldo del mes fuera de cualquier tarjeta y, debajo, la tarjeta con el balance del mes y el saldo total estimado, junto al detalle de cada día a partir del saldo de apertura.

## Requirements

### Requirement: Hero del resumen sin contenedor

El dashboard SHALL presentar el saldo total y la evolución del saldo del mes sobre el lienzo, sin borde, fondo, sombra ni tarjeta, y SHALL componer el hero con saldo, gráfica, últimos movimientos, balance del mes y accesos rápidos, manteniendo Cuentas y Próximas cuotas por debajo del hero. En viewport estrecho SHALL agrupar la gráfica con la tarjeta del balance del mes y SHALL presentar últimos movimientos como panel independiente debajo de ellas.

#### Scenario: Hero sin caja

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** el saldo total y la gráfica del saldo del mes aparecen sobre el lienzo sin contenedor propio
- **AND** el hero muestra en la columna izquierda saldo y últimos movimientos, y en la derecha gráfica, balance del mes y accesos rápidos
- **AND** las secciones de cuentas y próximas cuotas siguen visibles debajo del hero

#### Scenario: Viewport estrecho

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** los bloques se apilan en una columna en el orden saldo, gráfica, balance, últimos movimientos, accesos rápidos
- **AND** el bloque de saldo se alinea a la izquierda, igual que la gráfica y el balance
- **AND** la gráfica y la tarjeta de balance del mes van unidas sin separación
- **AND** el panel de últimos movimientos conserva su borde superior y su propia tarjeta, con aire respecto al balance
- **AND** la gráfica y el bloque de saldo no recuperan borde ni fondo de tarjeta

#### Scenario: Saldo con proyección

- **WHEN** existe una proyección de fin de mes para la divisa del saldo total
- **THEN** el bloque de saldo muestra solo los totales por divisa, con el importe en talla grande (52px)
- **AND** el delta proyectado aparece únicamente en la tarjeta de balance del mes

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

La gráfica del hero SHALL representar el saldo de la cuenta de referencia a lo largo del mes, partiendo del saldo de cierre del mes anterior como base. Cada ingreso SHALL subir la línea y cada gasto bajarla; la serie SHALL terminar en el día actual y MUST NOT inventar días futuros. La gráfica SHALL permitir recorrer el cierre del mes anterior y cada día transcurrido para consultar sus movimientos y el saldo resultante. El punto más alto de la serie SHALL tocar siempre el borde superior de la gráfica. Cuando el saldo sea positivo, la escala vertical SHALL partir de cero para que una variación pequeña respecto al saldo total ocupe una fracción proporcional de la altura y no todo el alto.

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
- **THEN** la línea se dibuja como una curva continua que suaviza los cambios de dirección
- **AND** la curva pasa por el saldo de cierre del mes anterior, por cada día transcurrido y por el punto más alto de la serie
- **AND** la curva arranca en la tangente de la esquina redondeada de inicio y termina en la del final, sin tocar los bordes del área
- **AND** la curva no sobresale por encima del borde superior ni por debajo del área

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

- **WHEN** hay al menos un día transcurrido en el mes
- **THEN** el punto más alto de la línea toca el borde superior de la gráfica

#### Scenario: Variación proporcional al saldo

- **WHEN** un movimiento reduce el saldo en una cantidad pequeña respecto al saldo total
- **THEN** la línea desciende solo la fracción proporcional de la altura
- **AND** no cae hasta el borde inferior ni hace que el resto de la serie se comprima

### Requirement: Altura compacta de la gráfica en móvil

En viewport estrecho, la gráfica del resumen SHALL usar una altura reducida, sin el mínimo amplio reservado en escritorio para igualar columnas, y SHALL conservar espacio suficiente para dibujar la serie y consultar el detalle de cada día.

#### Scenario: Gráfica compacta en móvil

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** el bloque de la gráfica usa una altura mínima inferior al mínimo de escritorio
- **AND** la línea, el área y el detalle de los días siguen visibles y se pueden recorrer con puntero y teclado
- **AND** la tarjeta de balance queda unida a la gráfica, sin hueco entre ambas

### Requirement: Tarjeta del balance del mes

El dashboard SHALL mostrar «Balance del mes» en una tarjeta justo debajo de la gráfica, alineada con ella y con su misma anchura, con el neto del mes firmado y coloreado y, como única línea de pie, el saldo total estimado a fin de mes. Esta posición SHALL cumplirse tanto en escritorio como en móvil.

#### Scenario: Tarjeta de balance

- **WHEN** el mes tiene ingresos o gastos
- **THEN** la tarjeta muestra el balance neto con signo
- **AND** queda justo debajo de la gráfica, compartiendo su columna y su anchura en escritorio y en móvil

### Requirement: Unión de la gráfica y la tarjeta

El hero SHALL componerse de dos columnas independientes de igual anchura y de igual altura: a la izquierda saldo y últimos movimientos con aire entre ambos, a la derecha gráfica, balance y accesos. La tarjeta de balance SHALL ir por delante de la gráfica, sin borde superior, con una sombra superior sutil y sin recortar el área ámbar, que queda separada de los bordes laterales y de las esquinas de la tarjeta. En desktop, la gráfica SHALL adaptar su altura para que ambas columnas terminen siempre a la misma altura, sin alterar el tamaño del panel de últimos movimientos. En móvil, la tarjeta de balance SHALL unirse a la gráfica con el mismo tratamiento y el panel de últimos movimientos SHALL conservar su borde superior y su tarjeta.

#### Scenario: Sin línea de separación

- **WHEN** la gráfica y la tarjeta comparten su borde en desktop
- **THEN** la tarjeta no dibuja una línea superior entre ellas
- **AND** el área ámbar conserva su espacio lateral y no llega a las esquinas de la tarjeta

#### Scenario: Unión en móvil

- **WHEN** el viewport es estrecho
- **THEN** la tarjeta de balance va por delante de la gráfica, sin borde superior y con sombra superior sutil
- **AND** el panel de últimos movimientos conserva su borde superior, su tarjeta y su aire respecto al balance

#### Scenario: Columnas equilibradas

- **WHEN** se abre el resumen en desktop con cualquier cantidad de movimientos
- **THEN** ambas columnas empiezan a la misma altura y terminan siempre a la misma altura
- **AND** entre el saldo y los últimos movimientos hay aire visible
- **AND** la gráfica y la tarjeta de balance van unidas sin separación
- **AND** la gráfica adapta su altura a la columna izquierda (mínimo 160px) para igualar los fondos
- **AND** la columna izquierda reparte su hueco como aire, sin cambiar el tamaño del panel de últimos movimientos

#### Scenario: Final del área redondeado

- **WHEN** se dibuja el área de la evolución del saldo
- **THEN** el trazado y el relleno dejan 8 px de espacio a cada lado del bloque de la gráfica
- **AND** el área redondea sus esquinas tanto al inicio como al final
- **AND** el mismo trazado se aplica con el mes abierto y con el mes completo
- **AND** el recorrido por puntero y teclado sigue cubriendo el cierre anterior y todos los días transcurridos

#### Scenario: Signo y color

- **WHEN** el balance del mes es positivo
- **THEN** el importe se muestra en verde y con el signo «+»
- **AND** si es negativo se muestra en rojo y con el signo «−»

#### Scenario: Balance en cero

- **WHEN** los ingresos y los gastos del mes se compensan
- **THEN** el balance se muestra sin signo y con el color de texto principal

#### Scenario: Saldo total estimado

- **WHEN** existe una proyección de fin de mes para la divisa de referencia
- **THEN** la tarjeta muestra el saldo total estimado a fin de mes como única línea de pie
- **AND** no muestra el desglose de ingresos y gastos

#### Scenario: Sin proyección

- **WHEN** no hay una proyección de fin de mes para la divisa de referencia
- **THEN** la tarjeta omite la línea del saldo total estimado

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

El dashboard MUST NOT mostrar el gráfico semanal de movimientos ni duplicar el balance del mes o las cuotas en el hero, y SHALL conservar el acceso a «Preguntas rápidas» en el panel de accesos rápidos.

#### Scenario: Un único balance del mes

- **WHEN** se revisa el dashboard completo
- **THEN** el balance del mes solo aparece en la tarjeta del hero, bajo la gráfica
- **AND** no hay un gráfico semanal ni una segunda tarjeta con el balance o el gasto mensual

#### Scenario: Cuota sin duplicar

- **WHEN** existe un plan de plazos con cuotas pendientes
- **THEN** su información aparece una sola vez, en la tarjeta «Próximas cuotas» debajo de Cuentas
- **AND** el hero no muestra tarjeta ni banner duplicado de la cuota
- **AND** el aviso de próximo pago recurrente no repite la información de los planes de plazos

#### Scenario: Acceso conservado

- **WHEN** la persona busca las preguntas rápidas desde el resumen
- **THEN** encuentra un acceso visible dentro del panel de accesos rápidos que lleva a `/preguntas`
- **AND** el panel de últimos movimientos conserva el enlace «Ver todos» hacia `/movimientos`
- **AND** no hay un segundo enlace a preguntas rápidas en el panel de últimos movimientos

### Requirement: Tarjeta de próximas cuotas en el resumen

El dashboard SHALL mostrar bajo el panel de Cuentas una tarjeta «Próximos pagos» con los cuatro pagos activos más próximos, combinando planes de plazos y recurrentes de gasto, en filas enlazadas a su detalle y ordenadas por vencidos y fecha. Los planes SHALL mostrar progreso y una barra; los recurrentes, concepto, frecuencia y próxima fecha sin barra. El texto del progreso SHALL alternar entre fracción, cuotas restantes e importe pagado del total al pulsarlo. Sin pagos activos, la tarjeta SHALL mantener el acceso a `/pagos` con un estado vacío explicativo y MUST NOT mostrar cifras inventadas ni barras vacías.

#### Scenario: Planes activos bajo Cuentas

- **WHEN** el dashboard tiene planes de plazos o recurrentes de gasto activos
- **THEN** aparece una tarjeta «Próximos pagos» directamente debajo del panel de Cuentas
- **AND** cada pago ocupa una fila de la misma tarjeta, una debajo de otra, separadas solo por espacio y sin líneas ni cajas independientes
- **AND** cada plan muestra su concepto, el progreso, la fecha y el importe de la próxima cuota
- **AND** cada recurrente muestra su concepto, frecuencia, fecha e importe del próximo pago, sin barra de progreso
- **AND** la tarjeta ocupa el mismo ancho que el panel de Cuentas

#### Scenario: Límite de cuatro planes

- **WHEN** hay más de cuatro pagos activos entre planes y recurrentes
- **THEN** la tarjeta lista los cuatro con la próxima fecha más cercana
- **AND** el encabezado ofrece «Ver todos los pagos», que abre `/pagos`
- **AND** el resto de pagos sigue completo en `/pagos` y en su detalle

#### Scenario: Progreso del plan

- **WHEN** un plan tiene cuotas pagadas sobre el total
- **THEN** la tarjeta muestra una barra de progreso con el tramo completado
- **AND** el texto del progreso muestra la fracción «x de y» por defecto
- **AND** la línea inferior solo muestra el importe y la fecha de la próxima cuota

#### Scenario: Ciclo del progreso

- **WHEN** la persona pulsa el texto del progreso de un plan
- **THEN** alterna entre «x de y», «Quedan n cuotas» y el importe pagado sobre el total
- **AND** el cambio no navega ni registra ningún pago

#### Scenario: Orden de los planes

- **WHEN** hay varios planes o recurrentes activos
- **THEN** los que tienen una fecha vencida aparecen primero
- **AND** el resto se ordena por fecha de próximo pago ascendente

#### Scenario: Cuota vencida

- **WHEN** la próxima cuota de un plan o el próximo pago de una recurrencia tiene fecha anterior a hoy
- **THEN** la fila se marca como atrasada con texto y color de aviso
- **AND** la barra de progreso del plan usa el color de peligro

#### Scenario: Fila con hover y enlace al detalle

- **WHEN** la persona pasa el puntero sobre una fila
- **THEN** la fila muestra un fondo de hover coherente con el resto del dashboard
- **AND** la fila es un enlace accesible que abre `/cuotas/<id>` o `/recurrentes/<id>`
- **AND** el foco por teclado muestra el mismo estado visual y conserva el anillo de foco

#### Scenario: Sin acción de registro en el resumen

- **WHEN** se revisa la tarjeta «Próximos pagos»
- **THEN** las filas son informativas y no incluyen un botón para registrar el pago
- **AND** el registro sigue disponible en el detalle del plan o de la recurrencia
- **AND** el resumen no crea movimientos por sí solo

#### Scenario: Sin planes activos

- **WHEN** no hay ningún plan ni recurrente de gasto activo
- **THEN** la tarjeta «Próximos pagos» sigue visible con un estado vacío que explica que no hay pagos activos
- **AND** el encabezado ofrece «Ver todos los pagos», que abre `/pagos`
- **AND** no se muestra una barra de progreso vacía ni cifras inventadas

#### Scenario: Varias divisas

- **WHEN** los pagos activos usan divisas distintas
- **THEN** cada importe se muestra en la divisa de su plan o recurrencia
- **AND** la tarjeta no convierte importes entre divisas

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

El resumen SHALL presentar todas las cuentas en un único panel a todo el ancho, con un encabezado que empieza por «Cuentas» dentro de la tarjeta y bloques distinguidos por fondo hundido, sin tabla ni líneas divisorias, manteniendo íntegro el bento superior. El encabezado SHALL incluir el número de cuentas del dispositivo.

#### Scenario: Panel único responsive

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** todas las cuentas aparecen como bloques dentro de una sola superficie que ocupa todo el ancho del contenido, directamente debajo de los accesos rápidos
- **AND** la tarjeta del panel muestra en su interior un encabezado «Cuentas · N cuentas en este dispositivo», sin un enlace adicional de gestión
- **AND** en escritorio los bloques se reparten lado a lado, sin tabla ni líneas divisorias, y se distinguen por un fondo de superficie hundida con esquinas redondeadas y espaciado entre ellos
- **AND** en móvil los bloques se apilan unos sobre otros
- **AND** el saldo, la gráfica del mes, los últimos movimientos, el balance del mes y los accesos rápidos conservan su composición y comportamiento anteriores
- **AND** la tarjeta de próximas cuotas queda debajo de este panel

#### Scenario: Escalado de 0 a N cuentas

- **WHEN** el número de cuentas cambia entre ninguna, una y muchas
- **THEN** con ninguna cuenta no se renderiza el panel de cuentas y se muestra el estado vacío existente
- **AND** con una o muchas cuentas el panel acomoda los bloques en columnas y pasa a siguientes líneas cuando hace falta, sin desbordar el ancho del contenido ni introducir scroll propio
- **AND** los nombres largos de cuenta se truncan sin desplazar a los demás bloques

#### Scenario: Accesos a cuentas conservados

- **WHEN** se revisan los accesos del resumen
- **THEN** el pill «Nueva cuenta» abre el modal de alta de cuenta sin cambiar de ruta
- **AND** cada bloque del panel abre el detalle de su cuenta, donde vive el selector para cambiar de cuenta

#### Scenario: Agrupación accesible

- **WHEN** una persona usa un lector de pantalla en el resumen
- **THEN** las cuentas siguen formando un grupo con un nombre accesible
- **AND** el encabezado «Cuentas · N cuentas en este dispositivo» nombra la sección
- **AND** el enlace «Nueva cuenta» de los accesos rápidos es un control independiente de los bloques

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

### Requirement: Últimos movimientos a altura completa

La tarjeta de últimos movimientos del resumen SHALL ocupar el alto restante de la columna del hero en escritorio, aunque haya pocos o ningún movimiento, para que el bloque no se encoja ni deje un hueco entre el saldo y la tarjeta.

#### Scenario: Pocos movimientos

- **WHEN** el resumen tiene una o dos entradas en últimos movimientos
- **THEN** la tarjeta conserva el alto completo de la columna y las filas se apilan desde arriba

#### Scenario: Sin movimientos

- **WHEN** el resumen todavía no tiene movimientos
- **THEN** la tarjeta de últimos movimientos sigue ocupando el alto completo de la columna y muestra su estado vacío dentro
