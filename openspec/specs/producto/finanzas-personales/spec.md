# Producto · Finanzas Personales Specification

## Purpose

Define el comportamiento de las finanzas personales de akari —cuentas, movimientos, suscripciones, plazos, dashboard y preguntas rápidas— para que la persona usuaria gestione su dinero desde datos locales con información consistente.

## Requirements

### Requirement: Alta y edición de cuentas

La aplicación SHALL permitir crear y editar cuentas personales, conjuntas y de depósito con nombre, tipo, divisa y saldo inicial obligatorio, SHALL mostrar los campos condicionales de cada tipo y SHALL ofrecer un selector opcional de banco del catálogo local.

#### Scenario: Saldo inicial obligatorio

- **WHEN** se intenta guardar una cuenta sin saldo inicial o con saldo cero
- **THEN** la acción principal permanece deshabilitada o muestra un error en texto y la cuenta no se crea

#### Scenario: Cuenta de depósito

- **WHEN** se elige el tipo depósito
- **THEN** aparece el campo de TAE y la previsión de ingresos estimados sin ocultar el saldo real

#### Scenario: Edición de una cuenta

- **WHEN** se modifica el nombre, la divisa o el saldo inicial de una cuenta existente
- **THEN** los saldos y agregados que dependen de ella se recalculan de inmediato

#### Scenario: Selección de banco en el formulario

- **WHEN** se abre el formulario de alta o edición de una cuenta
- **THEN** aparece un selector con los bancos del catálogo, «Efectivo» y «Sin banco / Otro», y la cuenta se puede guardar sin elegir ninguno

### Requirement: Saldo agregado y saldo estimado

La aplicación SHALL mostrar el saldo total de las cuentas incluidas y SHALL separar el saldo real del saldo estimado a fin de mes o de los ingresos previstos.

#### Scenario: Total entre cuentas

- **WHEN** se consulta el resumen
- **THEN** el saldo total suma solo las cuentas incluidas y cada cuenta conserva su propio saldo

#### Scenario: Estimado negativo

- **WHEN** la proyección de una cuenta o del total resulta negativa
- **THEN** se muestra una alerta textual además del color y se explica qué partidas la provocan

### Requirement: Registro de movimientos

La aplicación SHALL permitir registrar gastos e ingresos con importe, fecha, cuenta, concepto y repetición opcional, SHALL actualizar el saldo de la cuenta afectada y SHALL abrir el alta desde el listado en un modal con ese formulario, sin abandonar el listado. En cuentas conjuntas SHALL registrar además el miembro autor del movimiento.

#### Scenario: Movimiento único

- **WHEN** se guarda un gasto o ingreso marcado como único
- **THEN** aparece en la cuenta y en el listado de movimientos y modifica su saldo una sola vez

#### Scenario: Movimiento periódico

- **WHEN** se marca un movimiento como periódico
- **THEN** se solicita una frecuencia y el movimiento queda identificado como suscripción o ingreso recurrente

#### Scenario: Validación del importe

- **WHEN** el importe está vacío, no es numérico o no corresponde al tipo de movimiento
- **THEN** se muestra un error en texto y no se guarda el movimiento

#### Scenario: Alta en modal

- **WHEN** se pulsa «Añadir movimiento» en el listado de movimientos
- **THEN** se abre un modal con el formulario completo sobre el listado y, al guardar, el nuevo movimiento aparece en la lista sin cambiar de URL

#### Scenario: Autor en cuenta conjunta

- **WHEN** se registra un movimiento en una cuenta con miembros
- **THEN** se solicita el miembro autor, se guarda en el movimiento y los avisos pueden atribuirle la actividad

#### Scenario: Cuenta sin miembros

- **WHEN** se registra un movimiento en una cuenta personal o de depósito
- **THEN** no se solicita miembro y el movimiento no queda atribuido a nadie

#### Scenario: Autor ajeno a la cuenta

- **WHEN** se intenta guardar un movimiento con un miembro que no pertenece a la cuenta
- **THEN** la operación se rechaza con un error de validación y no se guarda el movimiento

### Requirement: Listado, búsqueda y filtros de movimientos

La aplicación SHALL listar los movimientos con concepto, categoría e importe, con el distintivo del banco junto al concepto, SHALL permitir buscarlos y filtrarlos, y SHALL abrir el detalle de un movimiento al seleccionarlo. El listado SHALL usar una única estructura agrupada por día, sin repetir la fecha en cada fila, con orden fijo por fecha descendente y sin encabezados de columna ni controles de ordenación. En escritorio el listado SHALL presentarse en una tarjeta por día con el formato estándar de panel de la app, sin líneas entre filas, con la etiqueta del día como encabezado fuera de la tarjeta y con la celda de concepto siguiendo la regla «1 logo, 2 frases» —un distintivo del banco como columna gráfica y, a su derecha, el concepto y la categoría como dos líneas de texto que comparten borde izquierdo—; en móvil SHALL usar el mismo formato: una tarjeta por día con la etiqueta fuera y filas con el logo y las dos frases. El listado no SHALL ofrecer acciones de edición en línea.

#### Scenario: Filtro sin resultados

- **WHEN** los filtros aplicados no devuelven movimientos
- **THEN** se muestra un estado vacío con la opción de limpiar filtros

#### Scenario: Volumen alto

- **WHEN** hay más movimientos de los que caben en la vista
- **THEN** el listado completo se consulta con el scroll global de la página, sin paginación ni «Cargar más» y sin perder filtros, y en escritorio el panel lateral permanece fijo

#### Scenario: Panel lateral fijo al desplazarse

- **WHEN** se desplaza la página en escritorio
- **THEN** el panel izquierdo con saldo y filtros permanece visible mientras el listado se desplaza con la página

#### Scenario: Apertura del detalle

- **WHEN** se selecciona una fila del listado, en escritorio o en móvil
- **THEN** se abre la modal de detalle del movimiento y el listado no muestra botones de editar ni una columna de acciones

#### Scenario: Edición en línea

- **WHEN** se consulta el listado de movimientos
- **THEN** no hay acciones de edición en la tabla ni en las tarjetas, y editar un movimiento solo es posible desde su detalle

#### Scenario: Cierre del detalle

- **WHEN** se cierra la modal de detalle
- **THEN** se sigue en el listado de movimientos con la acción de añadir movimiento disponible

#### Scenario: Estructura única en escritorio y móvil

- **WHEN** se consulta el listado en cualquier viewport
- **THEN** escritorio y móvil muestran la misma información por fila, con los mismos datos y la misma apertura del detalle, y solo cambia la disposición entre columnas y tarjetas

#### Scenario: Agrupación por día

- **WHEN** el listado devuelve movimientos
- **THEN** las filas se presentan en secciones con una cabecera por día («Hoy», «Ayer» o la fecha localizada), en orden de fecha descendente dentro de cada sección

#### Scenario: Sin fecha repetida en las filas

- **WHEN** se consulta el listado agrupado
- **THEN** las filas no muestran la fecha porque la cabecera del grupo ya la indica, y la fecha completa sigue disponible en el detalle del movimiento

#### Scenario: Sin encabezados de columna

- **WHEN** se consulta el listado en escritorio
- **THEN** la tabla no muestra una fila de encabezados de columna y las secciones por día bastan para interpretar las filas

#### Scenario: Tarjeta de panel por día en escritorio

- **WHEN** se consulta el listado en escritorio
- **THEN** cada día se presenta en una tarjeta de panel igual a las demás de la app, con borde y redondez, sin líneas entre filas, y su etiqueta aparece como encabezado de texto fuera de la tarjeta, con padding izquierdo y sin chip ni fondo

#### Scenario: Tarjeta de panel por día en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** cada día se presenta en su propia tarjeta de panel, sin líneas entre filas, con la etiqueta del día como encabezado de texto fuera de la tarjeta, igual que en escritorio

#### Scenario: Etiqueta de día no fija

- **WHEN** se desplaza la página en cualquier viewport con un día que tiene varios movimientos
- **THEN** la etiqueta del día se desplaza con el listado y no permanece fija; el contexto durante el scroll lo da la card fija del dinero

#### Scenario: Concepto sin columna de fecha

- **WHEN** se consulta el listado en escritorio
- **THEN** el concepto de cada fila arranca tras el distintivo del banco, sin una columna de fecha delante, y la etiqueta del día lleva un padding izquierdo que la alinea con el inicio del concepto

#### Scenario: Un logo y dos frases en la fila

- **WHEN** se consulta el listado
- **THEN** el distintivo del banco aparece como única columna gráfica a la izquierda del bloque de texto, el concepto y la categoría forman las dos frases de ese bloque en una sola fila, y la fila no muestra el nombre de la cuenta

#### Scenario: Categoría como subtítulo en cualquier viewport

- **WHEN** se consulta el listado
- **THEN** la categoría aparece como texto secundario justo debajo del concepto, sin separación vertical, alineada con el inicio del texto del concepto, sin cápsula ni fondo propio, y sin columna propia en la tabla; el fondo del hover de la fila no lleva radio propio porque ya lo aporta la tarjeta del día

#### Scenario: Dos columnas en escritorio

- **WHEN** el viewport es de escritorio
- **THEN** el saldo suelto y la barra de filtros ocupan un panel izquierdo que crece por escalones con el ancho disponible, el listado agrupado por día ocupa una columna derecha ancha y no hay desbordamiento horizontal

#### Scenario: Saldo suelto con desplegable de cuenta

- **WHEN** se consulta el listado en cualquier viewport
- **THEN** el saldo se muestra como texto suelto, sin tarjeta ni caja de base, con el importe grande arriba y el desplegable de cuenta («Todas las cuentas» o el nombre de la cuenta) en 13 px y peso 600 justo debajo, con la misma tipografía y separación que el saldo del dashboard; en móvil el desplegable abre una hoja inferior «Cuenta» que sube hasta la altura de la cabecera, como la de filtros, y en escritorio y tablet una lista flotante junto al disparador

#### Scenario: Acciones sobre el listado

- **WHEN** hay movimientos que consultar
- **THEN** en escritorio y tablet «Exportar CSV» y «Añadir movimiento» aparecen juntos y alineados a la derecha en una fila encima del listado; en móvil «Exportar CSV» aparece como botón con icono junto al título del hero y el alta se hace desde el botón flotante; en ningún caso dentro de la tarjeta del saldo ni debajo de la lista

#### Scenario: Saldo y acciones jerarquizadas

- **WHEN** se consulta la cabecera del listado
- **THEN** el importe destaca sobre el resto del panel, las acciones quedan sobre el primer día (o en la tarjeta de filtros en móvil) y no dentro del saldo

#### Scenario: Apilado en móvil y tablet

- **WHEN** el viewport es móvil o tablet
- **THEN** el panel de saldo y filtros y el listado se muestran apilados en una sola columna, conservando el mismo contenido y las mismas acciones

#### Scenario: Buscador y botón de filtros en móvil

- **WHEN** el viewport es móvil
- **THEN** bajo el saldo suelto aparece una fila sin tarjeta con el buscador ampliado y un único botón «Filtros» a su derecha, sin los selectores ni «Limpiar filtros» a la vista y sin «Exportar CSV» ni «Añadir movimiento»; en escritorio y tablet permanecen todos los filtros en el panel lateral

#### Scenario: Modal de filtros en móvil

- **WHEN** se pulsa «Filtros» en móvil
- **THEN** se abre una hoja inferior modal titulada «Filtros» que sube hasta la altura de la cabecera móvil, con el calendario de periodo, tipo, categoría y «Limpiar filtros» si hay filtros activos, sin el buscador ni el selector de cuenta (que siguen en la fila sobre el listado y en el desplegable bajo el saldo), con el mismo estilo que el panel de filtros de escritorio, la acción «Ver movimientos» fija al pie y cierre con ella

#### Scenario: Estilo uniforme de los filtros

- **WHEN** se muestran los filtros de movimientos en cualquier ancho
- **THEN** el buscador, los selectores de tipo y categoría y el calendario de periodo comparten el estilo de las cards de cuentas del dashboard —fondo `surface-sunken`, sin borde, esquinas redondeadas—, el calendario ocupa todo el ancho de su contenedor sin padding interior y la tarjeta blanca que agrupa los filtros en escritorio usa un padding menor que el resto de tarjetas, tanto en el panel de escritorio como en la hoja inferior de móvil

#### Scenario: Dinero fijo en una card ancha al hacer scroll en móvil

- **WHEN** en móvil la tarjeta de saldo sale de la pantalla al desplazarse por el listado
- **THEN** desaparece el logotipo de la cabecera superior, pero se conservan visibles sus botones «Buscar» y de perfil, que quedan sobre la card; el importe se fija en una card que ocupa todo el ancho, pegada arriba, sin esquinas superiores y con redondez solo en la inferior, de modo que los movimientos parecen el fondo que se desplaza tras ella; la card es más alta que la cabecera que sustituye y contiene, de arriba abajo, la fecha del día visible, el importe, el desplegable de cuenta y el buscador con «Filtros» al final, con una separación ligera respecto al resto; no aparece la etiqueta «Saldo Actual»; el importe es el saldo a cierre del día anterior al grupo visible, y todo vuelve a su estado inicial al volver arriba

### Requirement: Suscripciones e ingresos periódicos

La aplicación SHALL identificar suscripciones y ingresos recurrentes, mostrar su próxima fecha e importe y avisar de los pagos próximos.

#### Scenario: Próximo pago

- **WHEN** una suscripción o ingreso periódico tiene una fecha próxima
- **THEN** aparece en el resumen y en los avisos con importe, cuenta y acción para revisarlo

#### Scenario: Pago registrado

- **WHEN** se registra el pago de una suscripción
- **THEN** el movimiento se añade a la cuenta y la próxima fecha avanza según su frecuencia

### Requirement: Pagos a plazos

La aplicación SHALL representar pagos a plazos con número de cuotas, importe pagado, importe pendiente y estado de cada cuota, y SHALL mostrar los planes activos en una tarjeta informativa «Próximas cuotas» bajo Cuentas, en filas verticales, con barra de progreso, cuotas restantes y fecha de próximo pago.

#### Scenario: Cuota vencida

- **WHEN** una cuota está vencida
- **THEN** se muestra como atrasada con texto y color en la tarjeta «Próximas cuotas»
- **AND** no aparece una segunda tarjeta ni un banner duplicado con la misma cuota en el resumen
- **AND** el registro de la cuota se realiza desde el detalle de la cuenta

#### Scenario: Próximo pago sin vencer

- **WHEN** existe un próximo pago no vencido y ninguna cuota vencida
- **THEN** la tarjeta muestra su importe, etiqueta y fecha
- **AND** no se renderiza un aviso adicional del mismo plan en otra sección del resumen
- **AND** el registro se mantiene en el detalle de la cuenta, no en el resumen

#### Scenario: Progreso del plazo

- **WHEN** se consulta un pago a plazos
- **THEN** se ve el progreso en formato «x de y» sobre una barra
- **AND** se indica cuántas cuotas quedan y qué importe falta por pagar

#### Scenario: Varios planes activos

- **WHEN** hay más de un plan con cuotas pendientes
- **THEN** todos aparecen en la misma tarjeta, cada uno en su fila
- **AND** las cuotas vencidas se ordenan antes que las futuras
- **AND** el resto se ordena por fecha de próximo pago ascendente

#### Scenario: Plan completado

- **WHEN** se registra la última cuota de un plan
- **THEN** el plan deja de aparecer entre las próximas cuotas
- **AND** su historial de movimientos se conserva en la cuenta

#### Scenario: Detalle de cuenta

- **WHEN** se consulta el detalle de una cuenta con planes de plazos
- **THEN** se mantiene el progreso de cada plan con su próxima cuota y la acción de registrar
- **AND** el resumen y el detalle usan los mismos cálculos de progreso y estado

### Requirement: Detalle de un pago a plazos

La aplicación SHALL ofrecer una página de detalle para cada plan en `/cuotas/<id>` con estado, progreso, importes pagado y pendiente, próxima cuota, calendario de cuotas y la acción de registrar la siguiente. SHALL enlazar con la cuenta del plan y mostrar un estado informativo si el plan no existe o ya está completado.

#### Scenario: Progreso y próxima cuota

- **WHEN** se abre el detalle de un plan activo
- **THEN** se ve su estado, la barra de progreso «x de y», el importe pagado y el pendiente
- **AND** se muestra el importe y la fecha de la próxima cuota

#### Scenario: Calendario de cuotas

- **WHEN** el plan tiene cuotas programadas
- **THEN** el detalle lista cada cuota con su número, fecha e importe
- **AND** cada cuota se marca como Pagada, Vencida o Pendiente según su estado

#### Scenario: Registro desde el detalle

- **WHEN** la persona registra la cuota desde el detalle
- **THEN** se crea el movimiento, el plan avanza y el detalle actualiza el progreso y el calendario sin recargar
- **AND** al registrar la última cuota el plan pasa a completado y desaparece la acción de registrar

#### Scenario: Enlace a la cuenta

- **WHEN** el plan pertenece a una cuenta existente
- **THEN** el detalle muestra un enlace a `/cuentas/<id>` con el nombre de la cuenta

#### Scenario: Plan inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver al resumen
- **AND** no se inventan importes ni cuotas

### Requirement: Detalle de cuenta

La aplicación SHALL mostrar el detalle de una cuenta con su saldo real, su estimado, la evolución reciente y los movimientos asociados.

#### Scenario: Navegación desde el resumen

- **WHEN** se selecciona una cuenta en el resumen
- **THEN** se abre su detalle con el contexto de esa cuenta y una forma de volver al resumen

#### Scenario: Cuenta sin movimientos

- **WHEN** una cuenta no tiene movimientos
- **THEN** el detalle muestra un estado vacío con la acción de añadir el primero

### Requirement: Dashboard y preguntas rápidas

La aplicación SHALL mostrar un dashboard con métricas del mes y accesos que respondan preguntas rápidas sobre los datos, y SHALL indicar cuándo no hay datos suficientes.

#### Scenario: Mayor gasto del mes

- **WHEN** la persona abre la pregunta de mayor gasto
- **THEN** ve el resultado con importe, categoría y periodo suficiente para interpretarlo

#### Scenario: Datos insuficientes

- **WHEN** no hay movimientos suficientes para responder una pregunta
- **THEN** se muestra un estado informativo con la acción de registrar datos y no una cifra inventada

#### Scenario: Una idea por tarjeta

- **WHEN** se revisa una tarjeta del dashboard
- **THEN** contiene una sola métrica principal con su contexto y, si aplica, una microserie

### Requirement: Detalle de movimiento

La aplicación SHALL mostrar el detalle de un movimiento con su concepto, tipo, importe con signo, divisa, fecha, categoría, cuenta y nota, y SHALL permitir editarlo y eliminarlo solo desde ahí.

#### Scenario: Acceso desde una lista

- **WHEN** se selecciona un movimiento en el listado de movimientos, en los últimos movimientos del resumen o en los de una cuenta
- **THEN** se abre el detalle de ese movimiento en una modal sobre el listado y se cierra sin perder la vista

#### Scenario: Datos completos

- **WHEN** se consulta el detalle de un movimiento
- **THEN** se ven concepto, tipo (gasto o ingreso), importe con signo y divisa, fecha, categoría, cuenta asociada y nota cuando exista

#### Scenario: Vínculos del movimiento

- **WHEN** el movimiento está enlazado a una recurrencia, a un plan de plazos o a un gasto grupal
- **THEN** el detalle lo indica y permite ir al elemento enlazado

#### Scenario: Edición desde el detalle

- **WHEN** se pulsa «Editar» en el detalle y se guardan los cambios
- **THEN** el detalle muestra los datos actualizados, el saldo de la cuenta se recalcula y se confirma la acción

#### Scenario: Eliminación desde el detalle

- **WHEN** se pulsa «Eliminar» en el detalle y se confirma
- **THEN** el movimiento desaparece de las listas, el saldo se recalcula y se ofrece deshacer

#### Scenario: Movimiento desaparecido

- **WHEN** el movimiento deja de existir mientras su detalle está abierto
- **THEN** la modal se cierra y el listado refleja su ausencia, sin dejar una pantalla bloqueada

### Requirement: Edición de movimiento en modal

La aplicación SHALL editar un movimiento en un modal con el mismo formulario completo del alta —tipo, importe, cuenta, concepto, fecha, categoría y nota—, SHALL conservar el contexto desde el que se abre y SHALL ofrecer eliminarlo con opción de deshacer.

#### Scenario: Edición completa

- **WHEN** se abre la edición de un movimiento y se cambian el tipo, la cuenta, el importe, la fecha, la categoría o la nota
- **THEN** el movimiento y el saldo de las cuentas afectadas se actualizan y se confirma la acción

#### Scenario: Cerrar sin guardar

- **WHEN** se cierra el modal de edición con «Cancelar», con `Escape` o con un toque fuera
- **THEN** el movimiento conserva sus datos anteriores

#### Scenario: Eliminar desde el modal

- **WHEN** se pulsa «Eliminar» en el modal de edición
- **THEN** el movimiento desaparece de las listas, el saldo se recalcula y se ofrece deshacer

### Requirement: Barra de filtros unificada de movimientos

El listado de movimientos SHALL presentar búsqueda, periodo, tipo, categoría y cuenta en una única barra de filtros, sin recuento junto al buscador, SHALL ofrecer «Limpiar filtros» cuando haya filtros activos aunque queden resultados, y SHALL NOT mostrar controles de ordenación ni una cápsula de mes decorativa que no filtre.

#### Scenario: Tipo en un selector único

- **WHEN** se consulta la barra de filtros
- **THEN** el tipo se elige entre Todos, Gastos, Ingresos y Suscripciones desde un solo selector y no desde botones separados

#### Scenario: Sin cápsula de mes decorativa

- **WHEN** se muestra la barra de filtros
- **THEN** no aparece una cápsula con el mes actual como elemento independiente

#### Scenario: Alineación de los filtros

- **WHEN** la pantalla es de tablet
- **THEN** el grupo de filtros se alinea a la derecha de la barra, el buscador permanece a la izquierda y el periodo se muestra entre ambos grupos

#### Scenario: Filtros en el panel lateral

- **WHEN** la pantalla es de escritorio
- **THEN** la barra de filtros se apila en el panel izquierdo bajo la tarjeta de saldo, con el buscador a todo el ancho y el resto de selectores en una rejilla de dos columnas

#### Scenario: Filtros sin huecos

- **WHEN** se consulta la barra de filtros en escritorio o móvil
- **THEN** los cuatro selectores comparten la misma rejilla de dos columnas con anchos iguales, sin filas huérfanas ni espacios irregulares

#### Scenario: Sin limpieza duplicada

- **WHEN** hay filtros activos y quedan resultados
- **THEN** la barra muestra un único botón discreto «Limpiar filtros» bajo la rejilla que devuelve todos los filtros a su valor inicial, y el estado vacío no se muestra

#### Scenario: Filtros accesibles en móvil

- **WHEN** la pantalla es móvil
- **THEN** la búsqueda, el periodo y los filtros de tipo, categoría y cuenta siguen accesibles sin desbordar horizontalmente

### Requirement: Filtro de periodo por rango de fechas

El periodo SHALL mostrarse como un control dentro de la barra de filtros, junto al buscador y los selectores, con atajos —cualquier fecha, este mes, mes anterior y últimos 30 días— y con un rango personalizado elegido con el calendario, aplicado por fecha de negocio con ambos extremos incluidos.

#### Scenario: Calendario junto al resumen

- **WHEN** se consulta el listado
- **THEN** el control de periodo aparece dentro de la barra de filtros, junto al resto de selectores

#### Scenario: Periodo activo

- **WHEN** se elige un atajo o un rango personalizado
- **THEN** el control muestra el periodo activo y el listado se actualiza conservando el orden por fecha descendente

#### Scenario: Periodo por defecto

- **WHEN** se abre el listado sin haber elegido periodo
- **THEN** se muestran los movimientos de cualquier fecha y el selector indica «Cualquier fecha»

#### Scenario: Atajo de periodo

- **WHEN** se elige «Este mes», «Mes anterior» o «Últimos 30 días»
- **THEN** solo aparecen los movimientos cuya fecha cae dentro de ese periodo y el selector muestra su etiqueta

#### Scenario: Rango personalizado

- **WHEN** se elige un rango personalizado con el calendario y se aplica
- **THEN** solo aparecen los movimientos entre la fecha inicial y la final, ambas incluidas

#### Scenario: Rango incompleto

- **WHEN** solo se ha elegido una de las dos fechas del rango personalizado
- **THEN** la acción de aplicar permanece deshabilitada hasta que existan los dos extremos

#### Scenario: Rango invertido

- **WHEN** la segunda fecha elegida es anterior a la primera
- **THEN** ambas se reordenan para formar un rango válido y se muestra el resultado

#### Scenario: Limpiar filtros

- **WHEN** se pulsa «Limpiar filtros»
- **THEN** la búsqueda, el tipo, el periodo, la categoría y la cuenta vuelven a su valor inicial

### Requirement: Resumen coherente con el periodo

La cabecera del listado SHALL mostrar un saldo dinámico: el saldo agregado de las cuentas activas incluidas en el total cuando no hay filtro de cuenta, y el saldo de la cuenta filtrada cuando lo haya. El importe del saldo SHALL NOT mostrar signo explícito ni en el agregado ni al filtrar por cuenta. En todos los anchos, bajo el importe SHALL mostrar un desplegable de cuenta que diga «Todas las cuentas» o el nombre de la cuenta filtrada y que abra el filtro de cuentas, en lugar de la etiqueta «Saldo Actual» con la fecha; SHALL NOT mostrar un logo de banco separado en el saldo, porque el nombre de la cuenta ya incluye su distintivo. En escritorio y tablet «Añadir movimiento» y «Exportar CSV» SHALL estar juntos, alineados a la derecha y justo encima del listado; en móvil el hero SHALL mostrar el título «Movimientos» y, a su derecha, «Exportar CSV» como botón con icono de descarga y el estilo de botón del dashboard, sin «Añadir movimiento» en la tarjeta de filtros; el alta SHALL hacerse desde el botón flotante. La pantalla SHALL NOT mostrar un recuento de movimientos.

#### Scenario: Saldo sin filtro de cuenta

- **WHEN** no hay filtro de cuenta aplicado
- **THEN** la tarjeta muestra el saldo agregado por divisa de las cuentas activas que aportan al total, calculado hasta la fecha de la app, sin signo explícito en los importes positivos

#### Scenario: Saldo con filtro de cuenta

- **WHEN** se aplica un filtro de cuenta
- **THEN** la tarjeta muestra el saldo de esa cuenta, aunque la cuenta no aporte al saldo agregado, sin signo explícito en el importe; el desplegable pasa a mostrar el nombre de la cuenta con su distintivo, sin logo separado en el saldo

#### Scenario: Acciones sobre el listado

- **WHEN** se consulta el listado en escritorio o tablet
- **THEN** «Añadir movimiento» y «Exportar CSV» están juntos, alineados a la derecha y justo encima del primer grupo de días, fuera de la tarjeta de saldo, y ambas conservan su comportamiento

#### Scenario: Alta en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** la tarjeta de saldo no muestra «Añadir movimiento» y el alta se hace desde el botón flotante de la navegación

#### Scenario: Recuento y periodo

- **WHEN** se aplica un filtro o un periodo
- **THEN** el control de periodo muestra el periodo aplicado y la tarjeta de saldo se actualiza con el filtro de cuenta

#### Scenario: Sin resultados

- **WHEN** el periodo u otro filtro no devuelve movimientos
- **THEN** se muestra el estado vacío con la acción de limpiar filtros
