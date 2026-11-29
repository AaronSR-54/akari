# Spec Delta

## ADDED Requirements

### Requirement: Acceso directo a cuentas desde la navegación principal

La navegación principal SHALL incluir el destino «Cuentas» y, al activarlo, SHALL abrir el detalle de la primera cuenta activa en el mismo orden que usa el resumen (la más antigua por fecha de creación), sin crear ni mostrar una pantalla de listado nueva. Cuando no haya cuentas activas SHALL llevar al resumen, donde se ofrece el alta de la primera cuenta. El destino SHALL quedar marcado como activo en cualquier ruta de la sección de cuentas.

#### Scenario: Primera cuenta activa

- **WHEN** la persona activa «Cuentas» y existe al menos una cuenta activa
- **THEN** la aplicación abre el detalle de la cuenta activa más antigua por fecha de creación

#### Scenario: Cuentas archivadas

- **WHEN** la cuenta más antigua está archivada y hay otra cuenta activa
- **THEN** «Cuentas» abre el detalle de la cuenta activa más antigua, sin detenerse en la archivada

#### Scenario: Sin cuentas activas

- **WHEN** la persona activa «Cuentas» y no hay ninguna cuenta activa
- **THEN** la aplicación muestra el resumen con su estado vacío y la acción de añadir la primera cuenta

#### Scenario: Sección de cuentas activa

- **WHEN** la persona está en el detalle o en la edición de cualquier cuenta
- **THEN** «Cuentas» aparece como destino activo de la navegación, con el mismo tratamiento visual y accesible que el resto de destinos

#### Scenario: Enlace estable en todas las variantes

- **WHEN** se compara el destino «Cuentas» en la sidebar, el header superior, la cabecera de tablet y la barra móvil
- **THEN** las cuatro variantes enlazan a la misma cuenta y muestran la misma etiqueta e icono

## MODIFIED Requirements

### Requirement: Navegación principal de escritorio

La aplicación web SHALL ofrecer una navegación principal persistente en escritorio con los destinos Resumen, Movimientos, Grupos y Cuentas, y SHALL indicar el destino activo. MUST NOT incluir «Ajustes» como destino de la navegación principal. La expansión transitoria por hover o foco SHALL superponerse al contenido con sombra y atenuación sin alterar el ancho del área principal; la expansión fijada SHALL reservar el ancho completo y redimensionar el contenido.

#### Scenario: Destino activo

- **WHEN** la persona navega a cualquier sección principal
- **THEN** el shell marca esa sección como activa de forma textual y visual, no solo por color

#### Scenario: Sidebar compacta y expandida

- **WHEN** la ventana está en escritorio
- **THEN** la sidebar arranca compacta, se expande con hover o con el control dedicado y se colapsa al salir o al usar el control

#### Scenario: Expansión de la sidebar sin desplazar el contenido

- **WHEN** la persona hace hover sobre la sidebar compacta y esta pasa a la vista expandida sin fijarla
- **THEN** el panel se dibuja sobre el contenido con sombra pronunciada y una atenuación ligera, y el área principal conserva el mismo ancho y posición que en estado compacto

#### Scenario: Sidebar fijada abierta

- **WHEN** la persona usa el control para fijar la sidebar en la vista expandida
- **THEN** el shell reserva 240 px para la navegación, el contenido se redimensiona para verse entero y no aparece la atenuación

#### Scenario: Colapso tras la expansión superpuesta

- **WHEN** la persona retira el puntero de la sidebar expandida sin haber fijado el panel
- **THEN** la sidebar vuelve a la vista compacta, desaparecen la sombra pronunciada y la atenuación, y el contenido recupera su ancho sin desplazarse

#### Scenario: Navegación exclusiva

- **WHEN** se muestra la sidebar
- **THEN** no se muestra simultáneamente el header superior alternativo como segunda navegación principal

#### Scenario: Sin acceso duplicado a ajustes

- **WHEN** se muestra cualquiera de las variantes de la navegación principal
- **THEN** no aparece «Ajustes» como destino de esa navegación

### Requirement: Barra inferior flotante en móvil

En el breakpoint móvil la navegación principal SHALL mostrarse como una superficie flotante y elevada, separada de los bordes inferior y laterales, sin una franja opaca que cruce todo el ancho. SHALL conservar los destinos Resumen, Movimientos, Grupos y Cuentas, la acción «Añadir movimiento», el destino activo con `aria-current` y un objetivo táctil de al menos 44 px por destino.

#### Scenario: Superficie flotante

- **WHEN** se abre cualquier pantalla de la aplicación en móvil
- **THEN** la navegación inferior aparece separada de los bordes del viewport, con esquinas redondeadas, sombra y fondo difuminado, sin borde superior que ocupe todo el ancho

#### Scenario: Alineada con el contenido

- **WHEN** se abre una pantalla en móvil
- **THEN** la barra flotante ocupa el mismo ancho que el área de contenido, alineada con sus bordes laterales, sin un tope que la estreche en pantallas anchas

#### Scenario: Destinos y acción central

- **WHEN** la persona usa la navegación inferior flotante
- **THEN** siguen disponibles los destinos Resumen, Movimientos, Grupos y Cuentas, y la acción «Añadir movimiento» abre la creación de movimiento

#### Scenario: Capacidad para más destinos

- **WHEN** la barra recibe un destino adicional
- **THEN** la píldora indicadora reparte los huecos entre todos los destinos y la acción central, solo se muestra la etiqueta del destino activo, las etiquetas ocultas conservan su hueco y ninguna etiqueta visible desborda ni provoca scroll horizontal a 320 px

#### Scenario: Etiqueta del activo e iconos fijos

- **WHEN** cambia el destino activo en móvil
- **THEN** la etiqueta del nuevo activo aparece con una transición de opacidad, la del anterior se oculta sin dejar de ocupar su espacio, el centro de todos los iconos permanece en la misma posición y cada icono sigue centrado verticalmente en su hueco

#### Scenario: Destino activo

- **WHEN** la persona navega a una sección principal en móvil
- **THEN** el destino correspondiente queda marcado con `aria-current`, se expande al doble que su vecino dentro de su columna lateral y una píldora redonda cubre ese ancho sin tocar el botón central; el icono se eleva con una transición mientras la etiqueta permanece en su sitio, sin mover el contenido ni duplicar la navegación

#### Scenario: Objetivos táctiles

- **WHEN** se mide cada enlace de la barra inferior flotante en móvil
- **THEN** su altura es de al menos 44 px y la barra no produce desplazamiento horizontal de página

#### Scenario: Area segura del dispositivo

- **WHEN** el dispositivo expone un margen inferior de área segura
- **THEN** la barra respeta ese margen y no queda cortada ni solapa los controles del sistema

#### Scenario: Contenido no tapado

- **WHEN** se recorre una página larga hasta el final en móvil
- **THEN** el último bloque de contenido queda por encima de la barra flotante y no queda oculto tras ella

#### Scenario: Estable durante el scroll

- **WHEN** la persona desplaza el contenido o el documento recibe un rebote elástico
- **THEN** la barra flotante conserva su posición, sin animaciones inducidas por el scroll

#### Scenario: Solo en móvil

- **WHEN** la ventana alcanza el breakpoint de tablet
- **THEN** la barra inferior flotante desaparece y la navegación superior ocupa su lugar sin destinos duplicados
