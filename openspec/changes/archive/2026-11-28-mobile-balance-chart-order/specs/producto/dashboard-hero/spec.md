# Spec Delta

## ADDED Requirements

### Requirement: Altura compacta de la gráfica en móvil

En viewport estrecho, la gráfica del resumen SHALL usar una altura reducida, sin el mínimo amplio reservado en escritorio para igualar columnas, y SHALL conservar espacio suficiente para dibujar la serie y consultar el detalle de cada día.

#### Scenario: Gráfica compacta en móvil

- **WHEN** el ancho disponible no permite mostrar dos columnas en el hero
- **THEN** el bloque de la gráfica usa una altura mínima inferior al mínimo de escritorio
- **AND** la línea, el área y el detalle de los días siguen visibles y se pueden recorrer con puntero y teclado
- **AND** la tarjeta de balance queda unida a la gráfica, sin hueco entre ambas

### Requirement: Espaciado compacto del hero en escritorio

En escritorio, el hero SHALL separar sus bloques con 8 px en lugar de 16 px, manteniendo la gráfica y la tarjeta de balance unidas y las dos columnas terminando a la misma altura.

#### Scenario: Huecos reducidos

- **WHEN** se abre el resumen en desktop
- **THEN** el hueco entre las dos columnas del hero es de 8 px
- **AND** el hueco entre el saldo y «Últimos movimientos» y antes de los accesos rápidos es de 8 px como mínimo
- **AND** la gráfica recalcula su altura con el nuevo hueco y ambas columnas siguen terminando a la misma altura

## MODIFIED Requirements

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

### Requirement: Contexto del resumen en las etiquetas del cuerpo

El resumen SHALL mostrar la fecha actual en la etiqueta del saldo, colocada debajo del importe y con el texto «Saldo actual», y el número de cuentas en el encabezado del panel. El saludo SHALL mostrarse también en móvil como `h1` sobre el saldo, sin subtítulo.

#### Scenario: Fecha junto al saldo total

- **WHEN** se abre el dashboard con al menos una cuenta
- **THEN** la etiqueta bajo el importe incluye la fecha larga en español: «Saldo actual · domingo, 29 de noviembre»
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
