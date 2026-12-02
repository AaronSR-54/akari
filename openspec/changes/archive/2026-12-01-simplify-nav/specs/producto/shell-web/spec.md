# Spec Delta

## ADDED Requirements

### Requirement: Acceso a las cuentas sin destino en la navegación

La navegación principal MUST NOT incluir «Cuentas» como destino en ninguna de sus variantes. Las cuentas SHALL seguir siendo alcanzables desde el panel de Cuentas del resumen, el buscador global y los enlaces contextuales de movimiento, cuota, recurrencia y avisos.

#### Scenario: Sin destino de cuentas en ninguna variante

- **WHEN** se revisan la sidebar de escritorio, la cabecera superior, la cabecera de tablet y la barra inferior móvil
- **THEN** ninguna variante muestra un destino «Cuentas»
- **AND** ninguna de esas variantes enlaza a `/cuentas/{id}`

#### Scenario: Las cuentas se abren desde el resumen

- **WHEN** hay al menos una cuenta activa y la persona abre el resumen
- **THEN** el panel de Cuentas lista todas las cuentas con su saldo
- **AND** cada bloque abre el detalle de su cuenta

#### Scenario: Las cuentas se encuentran por el buscador

- **WHEN** la persona escribe el nombre de una cuenta en el buscador global
- **THEN** el resultado abre el detalle de esa cuenta

#### Scenario: Sin cuentas activas

- **WHEN** no hay ninguna cuenta activa y la persona abre el resumen
- **THEN** el resumen muestra su estado vacío con la acción de añadir la primera cuenta
- **AND** no aparece ningún destino de cuentas en la navegación

### Requirement: Destino activo de las rutas de cuenta

Las rutas `/cuentas/{id}` y `/cuentas/{id}/editar` SHALL mostrar «Resumen» como destino activo de la navegación principal en todas sus variantes, sin un destino propio de cuentas. Ningún otro destino SHALL quedar activo en esas rutas.

#### Scenario: Detalle de una cuenta

- **WHEN** la persona abre el detalle de una cuenta
- **THEN** «Resumen» aparece como destino activo con `aria-current`
- **AND** no existe un destino de cuentas que pueda quedar activo

#### Scenario: Edición de una cuenta

- **WHEN** la persona abre la edición de una cuenta
- **THEN** «Resumen» sigue siendo el destino activo

#### Scenario: Mismo destino en todas las variantes

- **WHEN** se compara el estado activo de la sidebar, la cabecera superior, la cabecera de tablet y la barra inferior móvil con una ruta de cuenta abierta
- **THEN** las cuatro variantes marcan «Resumen» como activo

#### Scenario: Rutas sin destino propio

- **WHEN** la persona abre una ruta que no pertenece a ningún destino, como `/ajustes` o `/preguntas`
- **THEN** ningún destino aparece como activo
- **AND** la navegación sigue visible y operable

## MODIFIED Requirements

### Requirement: Navegación principal de escritorio

La aplicación web SHALL ofrecer una navegación principal persistente en escritorio con los destinos Resumen, Movimientos, Grupos y Pagos, y SHALL indicar el destino activo. MUST NOT incluir «Ajustes» como destino de la navegación principal. La expansión transitoria por hover o foco SHALL superponerse al contenido con sombra y atenuación sin alterar el ancho del área principal; la expansión fijada SHALL reservar el ancho completo y redimensionar el contenido.

#### Scenario: Destino activo

- **WHEN** la persona navega a cualquier sección principal
- **THEN** el shell marca esa sección como activa de forma textual y visual, no solo por color

#### Scenario: Destino de pagos

- **WHEN** la persona abre `/pagos` desde cualquier variante de la navegación principal
- **THEN** «Pagos» aparece como destino con el estado activo
- **AND** la navegación conserva el resto de destinos y el acceso al avatar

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

#### Scenario: Cuatro destinos en todas las variantes

- **WHEN** se comparan la sidebar, la cabecera superior, la cabecera de tablet y la barra inferior móvil
- **THEN** las cuatro ofrecen exactamente Resumen, Movimientos, Grupos y Pagos
- **AND** ninguna añade ni omite destinos respecto a las demás

### Requirement: Barra inferior flotante en móvil

En el breakpoint móvil la navegación principal SHALL mostrarse como una superficie flotante y elevada, separada de los bordes inferior y laterales, sin una franja opaca que cruce todo el ancho. SHALL conservar los destinos Resumen, Movimientos, Grupos y Pagos, la acción «Añadir movimiento», el destino activo con `aria-current` y un objetivo táctil de al menos 44 px por destino.

#### Scenario: Superficie flotante

- **WHEN** se abre cualquier pantalla de la aplicación en móvil
- **THEN** la navegación inferior aparece separada de los bordes del viewport, con esquinas redondeadas, sombra y fondo difuminado, sin borde superior que ocupe todo el ancho

#### Scenario: Alineada con el contenido

- **WHEN** se abre una pantalla en móvil
- **THEN** la barra flotante ocupa el mismo ancho que el área de contenido, alineada con sus bordes laterales, sin un tope que la estreche en pantallas anchas

#### Scenario: Destinos y acción central

- **WHEN** la persona usa la navegación inferior flotante
- **THEN** siguen disponibles los destinos Resumen, Movimientos, Grupos y Pagos, y la acción «Añadir movimiento» abre la creación de movimiento
- **AND** la acción central queda entre «Movimientos» y «Grupos»

#### Scenario: Reparto en dos columnas

- **WHEN** la barra inferior muestra sus cuatro destinos en móvil
- **THEN** «Resumen» y «Movimientos» ocupan la columna izquierda y «Grupos» y «Pagos» la derecha, separadas por la acción central
- **AND** el destino activo se expande al doble que su vecino dentro de su columna, como antes de retirar «Cuentas»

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

## REMOVED Requirements

### Requirement: Acceso directo a cuentas desde la navegación principal

**Reason**: La navegación deja de incluir «Cuentas» como destino porque no abría una pantalla de cuentas, sino el detalle de la cuenta activa más antigua, y las cuentas ya tienen un acceso completo en el panel del resumen y el buscador.

**Migration**: Las cuentas se abren desde el panel de Cuentas del resumen, el buscador global y los enlaces contextuales de movimiento, cuota, recurrencia y avisos. Las rutas `/cuentas/{id}` y `/cuentas/{id}/editar` quedan bajo el destino activo «Resumen». Desaparecen `resolveAccountsHref` y el enlace dinámico del destino.
