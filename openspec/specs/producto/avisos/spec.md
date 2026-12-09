# producto/avisos Specification

## Purpose
El panel desplegable de avisos reúne los pagos próximos, la actividad de las cuentas conjuntas y las liquidaciones, con el saldo disponible de cada pago, acciones directas sobre cada aviso y un indicador de novedades que se limpia al abrirlo.

## Requirements

### Requirement: Apertura y cierre del panel de avisos

El shell SHALL abrir un panel de avisos anclado a la campana de la cabecera, con navegación lateral o superior, y SHALL difuminar el fondo como en las modales. En móvil SHALL abrir el mismo panel como modal inferior anclado al borde del viewport, con el mismo contenido y las mismas vías de cierre. Mientras está abierto, SHALL bloquear el scroll del documento y MUST restaurarlo al cerrarlo. MUST cerrarlo con Escape, con la ✕ o al pulsar fuera del panel.

#### Scenario: Apertura con navegación lateral

- **WHEN** la persona pulsa «Avisos» en la cabecera de la variante sidebar
- **THEN** se despliega bajo la campana un panel titulado «Avisos» con el foco dentro y la lista o el estado vacío visibles

#### Scenario: Apertura con cabecera superior

- **WHEN** la persona pulsa «Avisos» en la variante header
- **THEN** se despliega el mismo panel de avisos sin una segunda instancia ni una segunda navegación

#### Scenario: Apertura en móvil

- **WHEN** la persona pulsa «Avisos» en la cabecera móvil
- **THEN** se abre el mismo panel de avisos como modal inferior anclado al borde inferior, con el foco dentro y el fondo difuminado, sin una segunda instancia

#### Scenario: Fondo difuminado

- **WHEN** el panel de avisos está abierto
- **THEN** el resto de la página se ve difuminado con un desenfoque ligero, sin trampa de foco

#### Scenario: Scroll bloqueado

- **WHEN** el panel de avisos está abierto y la persona usa la rueda, el trackpad o el teclado para desplazarse
- **THEN** la página de fondo no se desplaza y el scroll vuelve a funcionar al cerrar el panel por cualquiera de sus vías

#### Scenario: Cierre del panel

- **WHEN** el panel está abierto y la persona pulsa Escape, la ✕ o fuera del panel
- **THEN** el panel se cierra y el foco vuelve al botón de avisos

### Requirement: Lista única ordenada por fecha

El panel SHALL mostrar todos los avisos en una única lista cronológica por fecha, de la más antigua a la más reciente, sin secciones por tipo, y cada fila SHALL conservar un icono o etiqueta que identifique su categoría.

#### Scenario: Orden cronológico

- **WHEN** el panel contiene pagos, actividad de cuentas y liquidaciones
- **THEN** todos aparecen en una sola lista ordenada por fecha ascendente, con las cuotas vencidas al principio

#### Scenario: Categoría visible en la lista única

- **WHEN** se muestra un aviso dentro de la lista
- **THEN** su fila indica si es un pago, actividad de cuenta conjunta o liquidación mediante icono y etiqueta

### Requirement: Avisos de pagos con cobertura de saldo

El panel SHALL listar las cuotas de planes vencidas o que vencen en los 14 días siguientes y las suscripciones de gasto vencidas o con próximo cargo en ese plazo. Las cuotas y los pagos recurrentes vencidos SHALL mostrarse con el fondo rojo y un icono de aviso; los próximos pagos recurrentes, con el fondo azul y un icono de reloj. Ambos SHALL mostrar concepto, importe con divisa, cuenta, fecha, estado y saldo disponible de la cuenta.

#### Scenario: Cuota vencida

- **WHEN** un plan de plazos tiene una cuota pendiente con fecha anterior a hoy
- **THEN** su aviso lleva el fondo en rojo y el icono de aviso, se etiqueta como «Vencida» y muestra el importe, la cuenta, la fecha y el saldo disponible

#### Scenario: Pago recurrente vencido

- **WHEN** una suscripción de gasto tiene la próxima fecha anterior a hoy
- **THEN** su aviso lleva el fondo en rojo y el icono de aviso, se etiqueta como «Vencida» y se titula «Pago vencido»
- **AND** muestra el importe, la cuenta, la fecha y el saldo disponible

#### Scenario: Pago vencido fuera del plazo de aviso

- **WHEN** una recurrencia o cuota lleva vencida más de 14 días
- **THEN** sigue apareciendo como vencida hasta que se registre

#### Scenario: Pago próximo cubierto

- **WHEN** el saldo de la cuenta es igual o mayor que el importe del pago
- **THEN** el aviso muestra el saldo disponible sin añadir el texto «el saldo cubre el pago»

#### Scenario: Pago próximo sin saldo suficiente

- **WHEN** el saldo de la cuenta es menor que el importe del pago
- **THEN** el aviso, con el fondo en rojo, indica cuánto dinero falta para cubrirlo

#### Scenario: Pago fuera del plazo

- **WHEN** el próximo cargo de una suscripción o cuota queda a más de 14 días
- **THEN** no aparece en el panel

#### Scenario: Orden de los pagos

- **WHEN** el panel tiene varios pagos
- **THEN** las cuotas y los pagos recurrentes vencidos aparecen primero y el resto se ordena por fecha ascendente

### Requirement: Acción directa sobre un aviso

Toda la fila de un aviso SHALL ser accionable, sin un botón «Pagar» separado. Un aviso de pago SHALL abrir el detalle de su cuota o recurrencia y MUST NOT registrar el pago al pulsarlo; un aviso de cuenta o liquidación SHALL abrir su destino. El panel MUST NOT ofrecer un enlace «Ver todos los pagos».

#### Scenario: Pago de una suscripción

- **WHEN** la persona pulsa un aviso de suscripción pendiente
- **THEN** el panel se cierra y se abre `/recurrentes/<id>` con el detalle de la recurrencia
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Pago de una cuota

- **WHEN** la persona pulsa un aviso de cuota de un plan de plazos
- **THEN** el panel se cierra y se abre `/cuotas/<id>` con el detalle del plan
- **AND** el pago no se registra al navegar y se puede registrar desde el detalle

#### Scenario: Salida a Pagos

- **WHEN** el panel de avisos está abierto con avisos o sin ellos
- **THEN** no muestra ningún enlace «Ver todos los pagos» ni otro acceso redundante a `/pagos`

#### Scenario: Apertura del destino

- **WHEN** la persona pulsa un aviso de actividad conjunta o de liquidación
- **THEN** se cierra el panel y se abre el detalle de la cuenta o el grupo correspondiente

### Requirement: Actividad de cuentas conjuntas

El panel SHALL listar los movimientos de los últimos 7 días en cuentas conjuntas indicando autor, concepto, cuenta, fecha e importe, y SHALL expresar si el autor añadió o quitó dinero. MUST NOT listar actividad de cuentas personales o depósitos ni los movimientos cuyo autor es la persona actual.

#### Scenario: Compañero añade dinero

- **WHEN** otro miembro registra un ingreso en una cuenta conjunta dentro de los últimos 7 días
- **THEN** el aviso indica su nombre, «añadió dinero», el importe, el concepto y la cuenta

#### Scenario: Compañero quita dinero

- **WHEN** otro miembro registra un gasto en una cuenta conjunta dentro de los últimos 7 días
- **THEN** el aviso indica su nombre, «gastó dinero», el importe, el concepto y la cuenta

#### Scenario: Movimiento sin autor

- **WHEN** un movimiento antiguo de una cuenta conjunta no tiene autor registrado
- **THEN** el aviso muestra la actividad de la cuenta sin atribuirla a una persona

### Requirement: Liquidaciones pendientes y recibidas

El panel SHALL listar las liquidaciones que afectan al perfil actual en los grupos donde es miembro: las pendientes, indicando si debe pagar o cobrar y a quién, y las recibidas en los últimos 7 días.

#### Scenario: Liquidación pendiente a favor

- **WHEN** el perfil actual es acreedor en una liquidación pendiente
- **THEN** el aviso indica que otra persona le debe dinero, el importe y el grupo

#### Scenario: Liquidación pendiente en contra

- **WHEN** el perfil actual es deudor en una liquidación pendiente
- **THEN** el aviso indica a quién debe pagar, el importe y el grupo

#### Scenario: Liquidación recibida

- **WHEN** el perfil actual ha recibido una liquidación en los últimos 7 días
- **THEN** el aviso indica quién la ha pagado, el importe y el grupo

### Requirement: Indicador de avisos no vistos

La campana SHALL mostrar el número de avisos no vistos, y al abrir el panel SHALL marcar como vistos los avisos actuales y retirar el indicador; MUST volver a mostrarlo cuando aparezca un aviso nuevo.

#### Scenario: Campana con avisos nuevos

- **WHEN** hay uno o más avisos no vistos
- **THEN** la campana muestra su número y se anuncia como «Avisos, N pendientes»

#### Scenario: Limpieza al abrir

- **WHEN** se abre el panel con avisos pendientes
- **THEN** esos avisos quedan marcados como vistos y el indicador de la campana desaparece al cerrar

#### Scenario: Nueva actividad después de abrir

- **WHEN** aparece un aviso con un identificador que no se había visto
- **THEN** la campana vuelve a mostrar el indicador

#### Scenario: Campana sin avisos

- **WHEN** no hay avisos pendientes ni no vistos
- **THEN** la campana sigue visible, sin indicador y con el nombre «Avisos»

### Requirement: Estado vacío y actualización del panel

Cuando no hay avisos, el panel SHALL mostrar un estado vacío comprensible; el listado y el indicador SHALL reflejar los cambios de los datos locales sin recargar la página.

#### Scenario: Bandeja sin avisos

- **WHEN** el panel se abre sin pagos, actividad conjunta ni liquidaciones
- **THEN** muestra un mensaje de que no hay avisos y explica qué actividad aparecerá

#### Scenario: Datos en carga

- **WHEN** el panel se abre antes de que los datos locales estén listos
- **THEN** muestra un mensaje de carga y no un estado vacío prematuro

#### Scenario: Pago registrado desde el panel

- **WHEN** se registra un pago y su próxima fecha queda fuera del plazo
- **THEN** el aviso desaparece del panel y el contador se actualiza sin recargar

### Requirement: Recurrencias pausadas fuera de los avisos

El panel de avisos MUST NOT listar pagos de recurrencias pausadas ni contarlas en la campana, y SHALL volver a incluirlas cuando se reanuden.

#### Scenario: Pago pausado

- **WHEN** una recurrencia está pausada y su próxima fecha cae dentro del plazo de avisos
- **THEN** el panel de avisos no muestra ese pago
- **AND** la campana no cuenta esa recurrencia entre los avisos pendientes

#### Scenario: Reanudación

- **WHEN** la persona reanuda una recurrencia con una próxima fecha dentro del plazo de avisos
- **THEN** el pago vuelve a aparecer en el panel de avisos con su importe, cuenta y fecha

### Requirement: Desenfoque de página completa en los avisos

El fondo difuminado del panel de avisos SHALL cubrir todo el viewport, incluida la cabecera. El contenido de la cabecera SHALL quedar desenfocado junto con el resto de la página, salvo el botón de avisos y el propio panel, que SHALL seguir nítidos y operables.

#### Scenario: Avisos con la variante sidebar

- **WHEN** se abre el panel de avisos con la cabecera superior difuminada
- **THEN** el desenfoque cubre toda la página, incluidos el título, el buscador y el resto de la cabecera
- **AND** el botón de avisos y el panel quedan nítidos y por encima del desenfoque

#### Scenario: Avisos en móvil tras hacer scroll

- **WHEN** se abre el panel de avisos en móvil con la barra superior ya difuminada
- **THEN** el panel se ancla al borde inferior del viewport y el desenfoque cubre toda la pantalla
- **AND** el logo, el buscador y el acceso a ajustes quedan desenfocados, mientras la campana y el panel siguen nítidos

### Requirement: Limpieza de la bandeja de avisos

La cabecera del panel SHALL mostrar un botón «Limpiar notificaciones» a la izquierda de la ✕, visible solo cuando hay avisos. Al pulsarlo, la bandeja SHALL vaciarse, el panel SHALL quedar en su estado vacío y la campana MUST dejar de contar esos avisos; la limpieza MUST persistir entre sesiones para no reaparecer al reabrir el panel.

#### Scenario: Botón disponible con avisos

- **WHEN** el panel se abre con uno o más avisos
- **THEN** la cabecera muestra el botón «Limpiar notificaciones» junto a la ✕, a su izquierda

#### Scenario: Botón oculto sin avisos

- **WHEN** el panel se abre sin avisos o tras limpiarlos
- **THEN** la cabecera no muestra el botón «Limpiar notificaciones»

#### Scenario: Limpieza de la bandeja

- **WHEN** la persona pulsa «Limpiar notificaciones»
- **THEN** los avisos desaparecen de la lista, el panel muestra el estado vacío y la campana deja de mostrar el indicador

#### Scenario: La limpieza persiste

- **WHEN** la persona cierra y vuelve a abrir el panel después de limpiarlo
- **THEN** los avisos limpiados siguen sin aparecer y la campana sigue sin contarlos

#### Scenario: Aviso nuevo tras limpiar

- **WHEN** aparece un aviso con un identificador distinto de los limpiados, por ejemplo una nueva fecha de pago o una liquidación con otro importe
- **THEN** el aviso se lista de nuevo y la campana vuelve a mostrar el indicador

#### Scenario: La limpieza no borra datos

- **WHEN** la persona limpia los avisos
- **THEN** los pagos, movimientos, grupos y liquidaciones siguen disponibles en sus pantallas y no se modifica ningún dato financiero
