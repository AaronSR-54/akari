# Producto · Finanzas Personales Specification

## Purpose

Define el comportamiento de las finanzas personales de akari —cuentas, movimientos, suscripciones, plazos, dashboard y preguntas rápidas— para que la persona usuaria gestione su dinero desde datos locales con información consistente.

## Requirements

### Requirement: Alta y edición de cuentas

La aplicación SHALL permitir crear y editar cuentas personales, conjuntas y de depósito con nombre, tipo, divisa y saldo inicial obligatorio, SHALL mostrar los campos condicionales de cada tipo, SHALL ofrecer un selector opcional de banco del catálogo local y SHALL crear cuentas desde un modal sobre la pantalla actual, sin ruta de alta propia, y SHALL editar y eliminar una cuenta existente en un modal sobre su detalle, sin ruta de edición propia. Al editar una cuenta existente, SHALL mostrar su saldo actual a la fecha de hoy y, si cambia, SHALL guardarlo como saldo de referencia anclado al momento de la edición: el saldo para hoy y los días posteriores SHALL partir de ese valor y MUST NOT volver a aplicar los movimientos anteriores a la modificación. El saldo inicial de una cuenta nueva MUST seguir siendo mayor que cero.

#### Scenario: Saldo inicial obligatorio

- **WHEN** se intenta guardar una cuenta sin saldo inicial o con saldo cero
- **THEN** la acción principal permanece deshabilitada o muestra un error en texto y la cuenta no se crea

#### Scenario: Cuenta de depósito

- **WHEN** se elige el tipo depósito
- **THEN** aparece el campo de TAE y la previsión de ingresos estimados sin ocultar el saldo real

#### Scenario: Edición de una cuenta

- **WHEN** se modifica el nombre, la divisa, el banco o la inclusión en el total de una cuenta existente sin cambiar el saldo actual
- **THEN** los saldos y agregados que dependen de ella se recalculan de inmediato
- **AND** no se crea un anclaje nuevo y el saldo actual conserva su valor y su comportamiento anterior

#### Scenario: Actualizar el saldo actual

- **WHEN** en la edición de una cuenta existente se cambia el saldo actual y se guarda
- **THEN** el saldo de la cuenta queda en el importe introducido para hoy y los días posteriores
- **AND** los movimientos anteriores a la edición dejan de sumarse o restarse al saldo actual
- **AND** el histórico de días y meses anteriores a la edición se conserva sin reescribir ni borrar movimientos

#### Scenario: Movimientos posteriores a la actualización

- **WHEN** se registra un movimiento con fecha de hoy después de actualizar el saldo de la cuenta
- **THEN** el movimiento vuelve a afectar al saldo actual
- **AND** los movimientos registrados antes de la actualización siguen sin afectar al saldo actual

#### Scenario: Saldo actual cero o negativo

- **WHEN** el saldo actual de una cuenta es cero o negativo y se edita otro dato de la cuenta
- **THEN** la edición se puede guardar sin que el saldo actual bloquee el formulario

#### Scenario: Selección de banco en el formulario

- **WHEN** se abre el formulario de alta o edición de una cuenta
- **THEN** aparece un selector con los bancos del catálogo, «Efectivo» y «Sin banco / Otro», y la cuenta se puede guardar sin elegir ninguno

#### Scenario: Alta en modal

- **WHEN** la persona pulsa «Nueva cuenta» o «Añadir cuenta» desde el resumen, el selector de cuentas o un aviso de «sin cuentas»
- **THEN** se abre un modal con el formulario completo sobre la pantalla actual sin cambiar la URL
- **AND** al guardar, el modal se cierra y la nueva cuenta queda disponible para abrir su detalle
- **AND** cancelar cierra el modal sin crear nada

#### Scenario: Edición en modal

- **WHEN** la persona pulsa «Editar» en el detalle de una cuenta
- **THEN** se abre el modal «Editar cuenta» sobre la misma pantalla sin cambiar la ruta
- **AND** guardar o cancelar cierra el modal y mantiene el detalle de la cuenta

#### Scenario: Sin ruta de edición

- **WHEN** se navega directamente a `/cuentas/{id}/editar`
- **THEN** la aplicación muestra el estado de página no encontrada y no un formulario de edición

#### Scenario: Sin ruta de alta

- **WHEN** se navega directamente a `/cuentas/nueva`
- **THEN** la aplicación muestra el estado de página no encontrada y no un formulario de alta

#### Scenario: Eliminar una cuenta

- **WHEN** se abre el modal de edición de una cuenta sin movimientos
- **THEN** aparece la acción de eliminar dentro de la edición, pide confirmación y, al aceptar, vuelve al resumen
- **AND** el detalle de la cuenta no muestra una acción de eliminar
- **AND** si la cuenta tiene movimientos, la eliminación se rechaza con un mensaje comprensible

### Requirement: Saldo agregado y saldo estimado

La aplicación SHALL mostrar el saldo total de las cuentas incluidas y SHALL separar el saldo real del saldo estimado a fin de mes o de los ingresos previstos.

#### Scenario: Total entre cuentas

- **WHEN** se consulta el resumen
- **THEN** el saldo total suma solo las cuentas incluidas y cada cuenta conserva su propio saldo

#### Scenario: Estimado negativo

- **WHEN** la proyección de una cuenta o del total resulta negativa
- **THEN** se muestra una alerta textual además del color y se explica qué partidas la provocan

### Requirement: Registro de movimientos

La aplicación SHALL permitir registrar gastos e ingresos con importe, fecha, cuenta, concepto y repetición opcional, SHALL actualizar el saldo de la cuenta afectada y SHALL abrir el alta en un modal desde cualquier acceso de la app —listado, resumen, barra móvil o detalle de cuenta— sin cambiar de URL. Al abrir el alta SHALL ofrecer elegir entre un movimiento individual y un gasto grupal: la primera opción abre el formulario de movimiento y la segunda el formulario de gasto compartido. En cuentas conjuntas SHALL registrar además el miembro autor del movimiento.

#### Scenario: Elección del tipo de alta

- **WHEN** se pulsa cualquier acceso de alta de movimiento
- **THEN** se abre un modal con las opciones «Movimiento individual» y «Gasto grupal» sobre la pantalla actual, sin navegar ni cambiar la URL
- **AND** «Movimiento individual» abre el formulario de movimiento y «Gasto grupal» abre el formulario de gasto compartido en su propio modal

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

- **WHEN** se elige «Movimiento individual» desde el modal de elección
- **THEN** se abre el formulario de movimiento en un modal sobre la pantalla actual y, al guardar, el nuevo movimiento aparece en la lista sin cambiar de URL
- **AND** cancelar cierra el formulario sin crear nada

#### Scenario: Cerrar la elección sin elegir

- **WHEN** se abre el modal de elección y no se elige ninguna opción
- **THEN** se cierra con la X, con Escape o con un toque fuera sin abrir ningún formulario
- **AND** el modal no muestra un pie con «Cancelar»

#### Scenario: Alta desde cualquier acceso

- **WHEN** se pulsa un acceso de alta de movimiento en el resumen, la barra móvil o el detalle de una cuenta
- **THEN** se abre el mismo modal de elección sobre la pantalla actual, sin navegar ni cambiar la URL
- **AND** al elegir la opción individual y guardar, el movimiento aparece en las listas y saldos de la pantalla de origen

#### Scenario: Cuenta preseleccionada

- **WHEN** el alta se abre desde el detalle de una cuenta o desde un aviso de pago recurrente
- **THEN** la opción «Movimiento individual» abre el formulario con la cuenta correspondiente ya seleccionada
- **AND** la persona puede cambiarla antes de guardar

#### Scenario: Ruta de alta retirada

- **WHEN** se abre `/movimientos/nuevo` directamente
- **THEN** la aplicación muestra la página de no encontrado
- **AND** ningún enlace de la interfaz apunta a esa ruta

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
- **THEN** el saldo se muestra como texto suelto, sin tarjeta ni caja de base, con el importe grande arriba; en escritorio y tablet debajo aparece el desplegable de cuenta («Todas las cuentas» o el nombre de la cuenta) en 13 px y peso 600, con la misma tipografía y separación que el saldo del dashboard, que abre una lista flotante junto al disparador; en móvil debajo aparece «Saldo Actual» o «Saldo Actual de <cuenta>» con la fecha completa (día de la semana, día, mes y año), sin desplegable de cuenta en el saldo, y el selector de cuenta vive en la hoja «Filtros» como campo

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
- **THEN** se abre una hoja inferior modal titulada «Filtros» que sube hasta la altura de la cabecera móvil, con el buscador por concepto, el selector de cuenta como campo, el calendario de periodo, tipo, categoría y «Limpiar filtros» si hay filtros activos, con el mismo estilo que el panel de filtros de escritorio, la acción «Ver movimientos» fija al pie y cierre con ella

#### Scenario: Estilo uniforme de los filtros

- **WHEN** se muestran los filtros de movimientos en cualquier ancho
- **THEN** el buscador, los selectores de tipo y categoría y el calendario de periodo comparten el estilo de las cards de cuentas del dashboard —fondo `surface-sunken`, sin borde, esquinas redondeadas—, el calendario ocupa todo el ancho de su contenedor sin padding interior y la tarjeta blanca que agrupa los filtros en escritorio usa un padding menor que el resto de tarjetas, tanto en el panel de escritorio como en la hoja inferior de móvil

#### Scenario: Dinero fijo en una card ancha al hacer scroll en móvil

- **WHEN** en móvil la tarjeta de saldo sale de la pantalla al desplazarse por el listado
- **THEN** desaparece el logotipo de la cabecera superior, pero se conservan visibles sus botones «Buscar» y de perfil; el importe se fija en una card que ocupa todo el ancho, pegada arriba, sin esquinas superiores y con redondez solo en la inferior, de modo que los movimientos parecen el fondo que se desplaza tras ella; la card es más alta que la cabecera que sustituye y contiene, de arriba abajo, la fecha completa del día visible (día de la semana, día, mes y año), el importe con «Filtros» alineado a su derecha y el carril semanal como última fila, con una separación ligera respecto al resto; no muestra selector de cuenta; el buscador, el selector de cuenta y el resto de filtros viven en la hoja «Filtros»; no aparece la etiqueta «Saldo Actual»; el importe es el saldo a cierre del día anterior al grupo visible, y todo vuelve a su estado inicial al volver arriba

#### Scenario: Card compacta sin máscara ni solape

- **WHEN** la card compacta de saldo está visible en móvil
- **THEN** la card no aparece atenuada por la máscara del contenedor y conserva su superficie opaca
- **AND** la fecha completa, el importe, el botón «Filtros» y el carril semanal empiezan por debajo de la barra de acciones, sin quedar tapados por los botones «Buscar» y de perfil

#### Scenario: Título y cifras animadas en la card compacta

- **WHEN** la card compacta de saldo está visible en móvil
- **THEN** muestra el título «Movimientos» en la franja de la píldora de acciones, alineado con ella
- **AND** las cifras del saldo ruedan por dígito al cambiar de día o de cuenta, como en Pagos

### Requirement: Suscripciones e ingresos periódicos

La aplicación SHALL identificar suscripciones e ingresos recurrentes, mostrar su próxima fecha e importe y avisar de los pagos próximos o vencidos. Con el registro automático activo, SHALL registrar cada ocurrencia en su fecha sin exigir una acción manual.

#### Scenario: Próximo pago

- **WHEN** una suscripción o ingreso periódico tiene una fecha próxima o ya vencida
- **THEN** aparece en el resumen y en los avisos con importe, cuenta y acción para revisarlo

#### Scenario: Pago registrado

- **WHEN** llega la fecha de una suscripción o ingreso recurrente y el registro automático está activo
- **THEN** el movimiento se añade a la cuenta con la fecha de vencimiento y la próxima fecha avanza según su frecuencia
- **AND** el aviso de ese pago desaparece

#### Scenario: Pago anticipado desde el aviso

- **WHEN** la persona pulsa el aviso de un pago próximo antes de su fecha
- **THEN** el movimiento se registra con la fecha del día y la próxima fecha avanza según su frecuencia

### Requirement: Pagos a plazos

La aplicación SHALL representar pagos a plazos con número de cuotas, importe pagado, importe pendiente y estado de cada cuota, y SHALL mostrar los planes activos en una tarjeta informativa «Próximas cuotas» bajo Cuentas, en filas verticales, con barra de progreso, cuotas restantes y fecha de próximo pago. Cada plan SHALL tener una categoría propia, editable, que las filas del panel de pagos muestran igual que en las recurrencias y que el movimiento de cada cuota hereda al registrarse; los planes sin categoría cuentan como «Otros».

#### Scenario: Cuota vencida

- **WHEN** una cuota sigue vencida porque el registro automático está desactivado
- **THEN** se muestra como atrasada con texto y color en la tarjeta «Próximas cuotas»
- **AND** no aparece una segunda tarjeta ni un banner duplicado con la misma cuota en el resumen
- **AND** el registro de la cuota se realiza desde los avisos de pago

#### Scenario: Próximo pago sin vencer

- **WHEN** existe un próximo pago no vencido y ninguna cuota vencida
- **THEN** la tarjeta muestra su importe, etiqueta y fecha
- **AND** no se renderiza un aviso adicional del mismo plan en otra sección del resumen
- **AND** la cuota se registra automáticamente al llegar su fecha o, con el registro automático desactivado, desde los avisos

#### Scenario: Categoría del plan

- **WHEN** la persona crea o edita un plan de cuotas
- **THEN** elige su categoría en el formulario, junto al concepto
- **AND** las filas del panel de pagos la muestran después del tipo de pago, como en las recurrencias
- **AND** el movimiento que registra cada cuota usa esa categoría en lugar de la etiqueta genérica «Plazos»
- **AND** los planes anteriores sin categoría se leen como «Otros»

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
- **THEN** se mantiene el progreso de cada plan y su próxima cuota, sin acciones de registro manual
- **AND** el resumen y el detalle usan los mismos cálculos de progreso y estado

### Requirement: Detalle de un pago a plazos

La aplicación SHALL ofrecer una página de detalle para cada plan en `/cuotas/<id>` con estado, progreso, importes pagado y pendiente, próxima cuota, calendario de pagos con vistas de calendario y lista paginada, la acción de cambiar la fecha base, la acción de registrar la siguiente cuota mientras quede pendiente —con confirmación previa de importe y fecha— y un botón «Editar» que abre la modal del plan, donde viven los cambios, la finalización y el borrado con confirmación escrita. SHALL enlazar con la cuenta del plan y mostrar un estado informativo si el plan no existe o ya está completado.

#### Scenario: Progreso y próxima cuota

- **WHEN** se abre el detalle de un plan activo
- **THEN** se ve su estado, la barra de progreso «x de y», el importe pagado y el pendiente
- **AND** la tarjeta de progreso no repite el nombre del plan, que ya es el título de la página
- **AND** el número de cuotas aparece en la barra y no se repite en cada bloque
- **AND** se muestra el importe y la fecha de la próxima cuota sin volver a numerarla

#### Scenario: Calendario de cuotas

- **WHEN** el plan tiene cuotas programadas
- **THEN** el detalle lista cada cuota con su número, fecha e importe
- **AND** cada cuota se marca como Pagada, Vencida o Pendiente según su estado

#### Scenario: Calendario de pagos

- **WHEN** el plan tiene cuotas programadas
- **THEN** el detalle permite alternar entre el calendario y una lista paginada que empieza por las pendientes
- **AND** las cuotas pagadas se marcan con fondo verde en el calendario y las vencidas con el tono de aviso
- **AND** cada día con cuota muestra su importe dentro del día

#### Scenario: Cambiar la fecha base

- **WHEN** la persona cambia la primera cuota desde el calendario de pagos
- **THEN** se recalcula el calendario completo con la nueva fecha
- **AND** el progreso, las cuotas pagadas y su importe se mantienen

#### Scenario: Cabecera con una sola acción

- **WHEN** la persona abre el detalle de un plan activo
- **THEN** la cabecera ofrece «Editar» y no muestra botones sueltos de finalizar o eliminar
- **AND** «Finalizar plan» y «Eliminar plan» se encuentran dentro de la modal de edición
- **AND** un plan finalizado añade «Reactivar» en la cabecera

#### Scenario: Registro desde el detalle

- **WHEN** la persona consulta el detalle de un plan con cuotas pendientes
- **THEN** el bloque de la próxima cuota ofrece «Registrar cuota»
- **AND** al pulsarlo se abre una confirmación con el importe y la fecha de esa cuota antes de registrar nada
- **AND** la confirmación permite fechar el movimiento hoy (por defecto) o en la fecha de vencimiento de la cuota
- **AND** al confirmar se registra la siguiente cuota con la fecha elegida, avanza el progreso y se actualizan el calendario y la próxima cuota
- **AND** el registro automático sigue creando los movimientos de las fechas vencidas sin duplicar los ya registrados

#### Scenario: Plan finalizado

- **WHEN** el plan está marcado como finalizado
- **THEN** el detalle muestra un aviso de plan finalizado y el estado Finalizado
- **AND** no ofrece registrar cuotas ni muestra una próxima cuota
- **AND** conserva el progreso, las cuotas pagadas y su historial en el calendario para consultarlos

#### Scenario: Enlace a la cuenta

- **WHEN** el plan pertenece a una cuenta existente
- **THEN** el detalle muestra un enlace a `/cuentas/<id>` con el nombre de la cuenta

#### Scenario: Plan inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver al resumen
- **AND** no se inventan importes ni cuotas

### Requirement: Detalle de cuenta

La aplicación SHALL mostrar el detalle de una cuenta como panel de cuentas: la cuenta activa con un selector para cambiar de cuenta, su saldo actual, la acción «Editar» justo encima del panel de últimos movimientos, alineada a su derecha, el balance del mes y los paneles de detalles, últimos movimientos, plazos y recurrentes.

#### Scenario: Navegación desde el resumen

- **WHEN** se selecciona una cuenta en el resumen
- **THEN** se abre su detalle con el contexto de esa cuenta y una forma de volver al resumen

#### Scenario: Selector de cuentas en escritorio

- **WHEN** se abre el panel de una cuenta en escritorio
- **THEN** el nombre de la cuenta en la cabecera tiene un chevron que despliega un selector en una sola columna con las cuentas activas en tarjetas reducidas, con banco, nombre, saldo y tipo en la esquina superior
- **AND** al elegir otra cuenta se navega a su detalle en `/cuentas/<id>` sin recargar la aplicación

#### Scenario: Selector de cuentas en móvil

- **WHEN** se abre el panel de una cuenta en viewport estrecho
- **THEN** el chevron del nombre abre una hoja inferior anclada al borde inferior de la pantalla, no un modal centrado, con las tarjetas de las cuentas activas
- **AND** al elegir otra cuenta se navega a su detalle y la hoja se cierra

#### Scenario: Resumen depurado

- **WHEN** se revisa la parte superior del panel de cuenta
- **THEN** se muestra la cifra de saldo actual con su etiqueta y la fecha debajo, sin barra de tipo, divisa ni actualización
- **AND** no aparece una tarjeta de saldo estimado ni una tarjeta de movimientos del mes
- **AND** la cabecera no muestra las acciones «Editar», «Añadir movimiento» ni «Eliminar»

#### Scenario: Acción Editar

- **WHEN** se consulta la parte superior del detalle de una cuenta
- **THEN** la acción «Editar» aparece en la parte derecha, justo encima de la caja de «Últimos movimientos»
- **AND** al pulsarla se abre la modal «Editar cuenta» sin cambiar de ruta

#### Scenario: Balance del mes

- **WHEN** se revisa el panel de balance de la cuenta
- **THEN** se muestra la evolución diaria del saldo con la base del cierre del mes anterior, el balance neto del mes con signo y color y el saldo estimado a fin de mes
- **AND** se reutiliza el mismo componente de balance del resumen y los mismos cálculos de progreso diario

#### Scenario: Panel en dos columnas

- **WHEN** se abre el panel de una cuenta en escritorio
- **THEN** el saldo, la gráfica, el balance del mes y los detalles de la cuenta ocupan la parte fija, y los últimos movimientos, las próximas cuotas y las recurrentes la columna derecha
- **AND** el scroll vive en la raíz de la aplicación, el saldo y la columna izquierda quedan siempre fijos y solo se desplaza la columna derecha, que empieza debajo del saldo
- **AND** la columna derecha sube hasta el borde superior de la raíz y pasa difuminada por detrás de la cabecera fija, sin cortarse a la altura del saldo; su borde inferior se funde con una máscara de degradado de 20 px como la del panel de avisos
- **AND** al llegar al final del scroll, el último panel de la derecha termina alineado con el último panel de la izquierda
- **AND** la gráfica se ajusta al alto disponible sin superar su tamaño máximo y deja margen arriba para que el punto de hover no se recorte

#### Scenario: Cuenta sin movimientos

- **WHEN** una cuenta no tiene movimientos
- **THEN** el detalle muestra un estado vacío con la acción de añadir el primero

#### Scenario: Detalles de la cuenta

- **WHEN** se consulta el panel «Detalles de la cuenta»
- **THEN** se ven tipo, divisa, titular, inclusión en el saldo total, TAE cuando proceda y fecha de creación

#### Scenario: Últimos movimientos con subtítulo

- **WHEN** se consulta el panel de últimos movimientos
- **THEN** el subtítulo indica cuántos movimientos tiene la cuenta este mes y la variación de gasto frente al mes anterior, o que no hay comparación
- **AND** el panel ofrece «Añadir movimiento», que abre el modal de movimiento con la cuenta preseleccionada sin cambiar de ruta
- **AND** en móvil la acción de añadir aparece en el pie del panel

#### Scenario: Plazos y recurrentes existentes

- **WHEN** la cuenta tiene planes de plazos o recurrencias
- **THEN** el panel «Próximas cuotas» reutiliza el componente, el progreso y la próxima cuota del resumen, y cada plan enlaza a su detalle para registrar la cuota
- **AND** el panel de recurrentes lista concepto e importe de cada una
- **AND** cada panel ofrece un botón para añadir un plan o una recurrencia

### Requirement: Cabecera y movimientos del detalle de cuenta

La cabecera del detalle de cuenta SHALL mostrar el distintivo del banco a la izquierda del nombre, en escritorio y en móvil, y el logo y el nombre SHALL abrir el selector de cuentas al pulsarlos. El nombre SHALL mostrarse completo, sin truncar. El panel «Últimos movimientos» del detalle SHALL listar sus filas sin el distintivo del banco.

#### Scenario: Logo junto al nombre

- **WHEN** se abre el detalle de una cuenta con banco asignado
- **THEN** el nombre de la cuenta aparece precedido por el distintivo de su banco en la cabecera, en escritorio y en móvil

#### Scenario: Cuenta sin banco

- **WHEN** se abre el detalle de una cuenta sin banco asignado
- **THEN** la cabecera muestra el distintivo genérico junto al nombre

#### Scenario: Toda la cabecera abre el selector

- **WHEN** la persona pulsa el logo, el nombre o el chevron de la cuenta
- **THEN** se abre el selector de cuentas: desplegable en escritorio y hoja inferior en móvil

#### Scenario: Nombre completo

- **WHEN** el nombre de la cuenta es largo
- **THEN** la cabecera y las tarjetas del selector lo muestran completo, ocupando varias líneas si hace falta en lugar de recortarlo

#### Scenario: Hover sobre el nombre

- **WHEN** el puntero pasa sobre el logo o el nombre de la cuenta
- **THEN** la zona pulsable muestra un fondo de hover y el cursor de puntero

#### Scenario: Últimos movimientos sin distintivo

- **WHEN** se consulta el panel «Últimos movimientos» del detalle de cuenta
- **THEN** cada fila muestra concepto, categoría e importe sin el distintivo del banco

### Requirement: Detalle de movimiento

La aplicación SHALL abrir el detalle de un movimiento en una página propia en `/movimientos/<id>` con su concepto, tipo, importe con signo, divisa, fecha, categoría, cuenta, nota, saldo de la cuenta después del movimiento y el calendario del mes de la cuenta con el día del movimiento seleccionado. La página SHALL permitir eliminarlo desde la propia pantalla y editarlo en la modal del formulario de movimiento, sin volver a la modal de detalle.

#### Scenario: Acceso desde una lista

- **WHEN** se selecciona un movimiento en el listado de movimientos, en los últimos movimientos del resumen o en los de una cuenta
- **THEN** se navega a `/movimientos/<id>` y el listado conserva su estado al volver

#### Scenario: Datos completos

- **WHEN** se consulta el detalle de un movimiento
- **THEN** se ven concepto, tipo (gasto o ingreso), importe con signo y divisa, fecha completa, categoría, cuenta asociada, saldo de la cuenta antes y después del movimiento y nota cuando exista

#### Scenario: Calendario del movimiento

- **WHEN** se consulta el detalle de un movimiento
- **THEN** la columna lateral muestra el calendario del mes con el día del movimiento seleccionado; solo los movimientos vinculados a una recurrencia o a un plan marcan además los días con movimientos de la cuenta

#### Scenario: Saldo tras el movimiento

- **WHEN** se consulta un movimiento de una cuenta con otros movimientos del mismo día
- **THEN** el saldo mostrado incluye los movimientos anteriores por fecha y, a igual fecha, por orden de creación, y el propio movimiento

#### Scenario: Contexto del día

- **WHEN** la cuenta tiene más movimientos en la misma fecha
- **THEN** el detalle los lista con su importe y muestra el neto del día

#### Scenario: Contexto del mes

- **WHEN** el movimiento es un gasto
- **THEN** el detalle muestra el gasto de su categoría en ese mes, su porcentaje sobre el gasto total del mes y, si existe y es el mes en curso, el presupuesto de la categoría con lo que queda

#### Scenario: Vínculos del movimiento

- **WHEN** el movimiento está enlazado a una recurrencia, a un plan de plazos o a un gasto grupal
- **THEN** el detalle lo indica, permite ir al elemento enlazado y añade su contexto: próximo cobro y frecuencia en la recurrencia, cuota y pendiente en el plan, y pagador y parte propia en el gasto grupal

#### Scenario: Edición desde el detalle

- **WHEN** se pulsa «Editar» en la página del detalle
- **THEN** se abre la modal de edición del movimiento sobre la página y, al guardar, el detalle muestra los datos actualizados, el saldo de la cuenta se recalcula y se confirma la acción

#### Scenario: Cerrar la edición sin guardar

- **WHEN** se cierra la modal de edición con la ✕ de la cabecera, con `Escape` o con un toque fuera
- **THEN** el movimiento conserva sus datos anteriores y la página sigue en la vista de detalle

#### Scenario: Eliminación desde el detalle

- **WHEN** se pulsa «Eliminar» en el detalle y se confirma en la propia página
- **THEN** el movimiento desaparece de las listas, el saldo se recalcula, se ofrece deshacer y se vuelve al listado

#### Scenario: Movimiento desaparecido

- **WHEN** el movimiento deja de existir mientras su detalle está abierto
- **THEN** la página muestra un estado de movimiento no encontrado con enlace al listado, sin dejar una pantalla bloqueada

### Requirement: Selector de cuenta común

La aplicación SHALL ofrecer una única selección de cuenta basada en tarjetas con banco, nombre, divisa, tipo y saldo cuando exista. En escritorio SHALL abrir un panel anclado; en móvil, una hoja inferior con las mismas tarjetas. SHALL usarse en detalle, filtros y formularios, y MUST NOT abrir el desplegable nativo. El disparador SHALL adaptarse al contexto: encabezado, subtítulo, pastilla o campo.

#### Scenario: Detalle de cuenta

- **WHEN** la persona pulsa el nombre de la cuenta en su detalle
- **THEN** se abre el selector común con las cuentas activas en tarjetas reducidas
- **AND** al elegir otra cuenta se navega a su detalle y el selector se cierra

#### Scenario: Filtro de movimientos

- **WHEN** la persona abre el filtro de cuenta del listado de movimientos
- **THEN** ve la opción «Todas las cuentas» y las cuentas en tarjetas con su saldo
- **AND** al elegir una se aplica el filtro y el disparador muestra su banco y su nombre como subtítulo, sin pastilla

#### Scenario: Formularios

- **WHEN** se elige la cuenta de un movimiento, una recurrencia, un plan de cuotas o un miembro de grupo
- **THEN** el campo abre el mismo selector de tarjetas y conserva el valor elegido al cerrarse
- **AND** en un modal, el panel de tarjetas del campo tiene el mismo ancho que el disparador
- **AND** donde la cuenta sea opcional aparece la opción de dejarla vacía con su texto correspondiente

#### Scenario: Hoja inferior en móvil

- **WHEN** el selector se abre en una vista móvil
- **THEN** aparece una hoja inferior con las tarjetas de las cuentas y el foco retenido
- **AND** al elegir o cerrar la hoja vuelve el foco al disparador

### Requirement: Columnas y panel de filtros compartidos

Movimientos y pagos SHALL compartir el patrón de dos columnas y el panel de filtros. Movimientos SHALL usar el mismo ancho de columnas que pagos y pagos SHALL presentar su filtro, sus acciones y el calendario en el mismo panel en tarjeta que movimientos, con los mismos controles hundidos y sin desbordar en móvil. El calendario de ambas pantallas SHALL usar el mismo panel: superficie hundida, padding común, sin borde ni cabecera propia, y la misma densidad de celdas.

#### Scenario: Columnas alineadas en escritorio

- **WHEN** se comparan movimientos y pagos en escritorio
- **THEN** ambas pantallas reparten el contenido con la misma proporción entre panel lateral y columna principal

#### Scenario: Panel de filtros de pagos

- **WHEN** la persona consulta el panel lateral de pagos en escritorio
- **THEN** el filtro por tipo, las acciones de alta y el calendario aparecen agrupados en una única tarjeta de panel de filtros como en movimientos
- **AND** los controles comparten el estilo hundido y el selector segmentado común
- **AND** el calendario se apoya en el mismo panel hundido que el de movimientos

#### Scenario: Calendario unificado

- **WHEN** se comparan los calendarios de movimientos y pagos
- **THEN** comparten fondo hundido, radio, padding y altura de celda
- **AND** ninguno tiene borde ni muestra una cabecera «Calendario»

#### Scenario: Filtros sin desbordar en móvil

- **WHEN** se consulta cualquiera de las dos pantallas en móvil
- **THEN** el filtro y las acciones siguen accesibles sin desbordamiento horizontal
- **AND** en el modal de filtros de movimientos los selectores de tipo y categoría se apilan a todo el ancho, igual que el calendario

### Requirement: Barra de filtros unificada de movimientos

El listado de movimientos SHALL presentar búsqueda, periodo, tipo, categoría y cuenta en una única barra de filtros, sin recuento junto al buscador, SHALL ofrecer «Limpiar filtros» cuando haya filtros activos aunque queden resultados, y SHALL NOT mostrar controles de ordenación ni una cápsula de mes decorativa que no filtre. El filtro de cuenta SHALL usar el selector de cuenta común.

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

#### Scenario: Cuenta en el selector común

- **WHEN** se abre el filtro de cuenta de la barra de filtros
- **THEN** se abre el selector de cuenta común con «Todas las cuentas» y las tarjetas de las cuentas activas
- **AND** en escritorio y tablet el saldo muestra la cuenta o «Todas las cuentas» en ese mismo selector sin un desplegable distinto, y en móvil el saldo muestra «Saldo Actual» o «Saldo Actual de <cuenta>» mientras el selector vive en la hoja «Filtros»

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

La cabecera del listado SHALL mostrar un saldo dinámico: el saldo agregado de las cuentas activas incluidas en el total cuando no hay filtro de cuenta, y el saldo de la cuenta filtrada cuando lo haya. El importe del saldo SHALL NOT mostrar signo explícito ni en el agregado ni al filtrar por cuenta. En todos los anchos, bajo el importe SHALL mostrar un desplegable de cuenta que diga «Todas las cuentas» o el nombre de la cuenta filtrada y que abra el filtro de cuentas, en lugar de la etiqueta «Saldo Actual» con la fecha; SHALL NOT mostrar un logo de banco separado en el saldo, porque el nombre de la cuenta ya incluye su distintivo. En escritorio y tablet «Importar», «Exportar» y «Añadir movimiento» SHALL estar juntos, alineados a la derecha y justo encima del listado. En móvil el hero SHALL mostrar el título «Movimientos» y, en la misma fila y alineados a su derecha, «Importar» y «Exportar» como botones compactos solo-icono con nombres accesibles «Importar movimientos» y «Exportar CSV», caja de 40 × 40 px, alineada con el control «Filtros» de la barra, y sin texto visible, sin «Añadir movimiento» en la tarjeta de filtros; el alta SHALL hacerse desde el botón flotante. La pantalla SHALL NOT mostrar un recuento de movimientos.

#### Scenario: Saldo sin filtro de cuenta

- **WHEN** no hay filtro de cuenta aplicado
- **THEN** la tarjeta muestra el saldo agregado por divisa de las cuentas activas que aportan al total, calculado hasta la fecha de la app, sin signo explícito en los importes positivos

#### Scenario: Saldo con filtro de cuenta

- **WHEN** se aplica un filtro de cuenta
- **THEN** la tarjeta muestra el saldo de esa cuenta, aunque la cuenta no aporte al saldo agregado, sin signo explícito en el importe; el desplegable pasa a mostrar el nombre de la cuenta con su distintivo, sin logo separado en el saldo

#### Scenario: Acciones sobre el listado

- **WHEN** se consulta el listado en escritorio o tablet
- **THEN** «Importar», «Exportar» y «Añadir movimiento» están juntos, alineados a la derecha y justo encima del primer grupo de días, fuera de la tarjeta de saldo, y conservan su comportamiento

#### Scenario: Acciones en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** el hero muestra el título «Movimientos» y, en la misma fila y a su derecha, los botones compactos «Importar» y «Exportar» solo-icono, sin «Añadir movimiento» en la tarjeta de saldo
- **AND** los botones conservan su comportamiento y su caja de 40 × 40 px
- **AND** el alta se hace desde el botón flotante de la navegación

#### Scenario: Botones compactos sin texto visible

- **WHEN** se consulta el listado en móvil
- **THEN** «Importar» y «Exportar» no muestran texto visible
- **AND** exponen los nombres accesibles «Importar movimientos» y «Exportar CSV»
- **AND** cada botón mide 40 × 40 px

#### Scenario: Alta en móvil

- **WHEN** se consulta el listado en móvil
- **THEN** la tarjeta de saldo no muestra «Añadir movimiento» y el alta se hace desde el botón flotante de la navegación

#### Scenario: Recuento y periodo

- **WHEN** se aplica un filtro o un periodo
- **THEN** el control de periodo muestra el periodo aplicado y la tarjeta de saldo se actualiza con el filtro de cuenta

#### Scenario: Sin resultados

- **WHEN** el periodo u otro filtro no devuelve movimientos
- **THEN** se muestra el estado vacío con la acción de limpiar filtros

### Requirement: Detalle de movimiento como formulario en modo lectura

El detalle de un movimiento SHALL mostrar los mismos campos del formulario de edición —tipo, importe, cuenta, concepto, fecha, categoría y nota— en modo lectura, y SHALL ofrecer «Editar» para activarlos con el formulario editable.

#### Scenario: Detalle con aspecto de formulario

- **WHEN** se selecciona un movimiento en el listado, el resumen o el detalle de una cuenta
- **THEN** el modal muestra los campos del formulario con los valores del movimiento
- **AND** los campos están bloqueados y no se puede modificar el movimiento desde ese estado
- **AND** el pie conserva las acciones «Eliminar» y «Editar»

#### Scenario: Pasar a edición

- **WHEN** se pulsa «Editar» en el detalle
- **THEN** se abre el formulario editable con los mismos datos
- **AND** al guardar se actualiza el movimiento y se vuelve a mostrar el detalle en modo lectura

#### Scenario: Cerrar sin editar

- **WHEN** se cierra el detalle en modo lectura
- **THEN** el movimiento conserva sus datos anteriores

### Requirement: Reparto personalizado con entrada y pago final

Un plan de plazos SHALL permitir que la primera cuota (entrada) y la última cuota (pago final) tengan importes distintos al resto, repartiendo el importe restante a partes iguales entre las cuotas intermedias. La entrada y el pago final MUST formar parte del importe total y del número de cuotas, y MUST ser importes positivos que dejen un importe positivo para las cuotas restantes.

#### Scenario: Reparto equitativo por defecto

- **WHEN** se crea un plan sin entrada ni pago final
- **THEN** todas las cuotas tienen el mismo importe salvo el ajuste de céntimos
- **AND** la suma de las cuotas es exactamente el importe total

#### Scenario: Entrada distinta

- **WHEN** un plan de 1.200 € en 6 cuotas indica una entrada de 300 €
- **THEN** la primera cuota es de 300 €
- **AND** las cinco cuotas restantes se reparten los 900 € restantes

#### Scenario: Pago final distinto

- **WHEN** un plan de 1.200 € en 6 cuotas indica un pago final de 400 €
- **THEN** las cinco primeras cuotas se reparten 800 €
- **AND** la última cuota es de 400 €

#### Scenario: Entrada y pago final a la vez

- **WHEN** un plan de 1.200 € en 6 cuotas indica 300 € de entrada y 400 € de pago final
- **THEN** la primera cuota es de 300 €, la última de 400 € y las cuatro intermedias se reparten 500 €
- **AND** la suma de todas las cuotas sigue siendo 1.200 €

#### Scenario: Ajuste de céntimos

- **WHEN** el importe restante no se divide en céntimos exactos entre las cuotas intermedias
- **THEN** el sobrante se reparte en unidades menores entre esas cuotas
- **AND** no se pierde ni se inventa dinero respecto al importe total

#### Scenario: Plan de dos cuotas

- **WHEN** un plan tiene exactamente dos cuotas y se indica entrada, pago final o ambos
- **THEN** la suma de la entrada y el pago final debe ser igual al importe total
- **AND** no se admiten importes intermedios negativos

#### Scenario: Importes personalizados inválidos

- **WHEN** la entrada o el pago final no son positivos, o su suma no deja importe positivo para el resto de cuotas
- **THEN** se muestra un error en el campo correspondiente
- **AND** el plan no se crea ni se modifica

#### Scenario: Detalle con importes reales

- **WHEN** un plan tiene entrada o pago final distintos
- **THEN** la próxima cuota, el progreso, el importe pendiente y el calendario usan el importe real de cada cuota
- **AND** el importe pagado es la suma de las cuotas ya pagadas, no una media
- **AND** al registrar una cuota se crea el movimiento con su importe real

### Requirement: Intereses del plan de plazos

Un plan SHALL permitir indicar el capital financiado sin intereses y SHALL mostrar los intereses totales como la diferencia entre el importe total y el capital, junto con su porcentaje sobre el capital. Si no se indica capital, el plan MUST NOT inventar intereses ni mostrarlos.

#### Scenario: Intereses con capital indicado

- **WHEN** un plan tiene un importe total de 1.200 € y un capital financiado de 1.000 €
- **THEN** se muestran 200 € de intereses
- **AND** se indica que suponen un 20 % sobre el capital

#### Scenario: Sin capital

- **WHEN** el plan no indica capital financiado
- **THEN** no se muestran intereses
- **AND** el plan conserva el importe total y las cuotas calculadas

#### Scenario: Capital inválido

- **WHEN** el capital no es positivo o supera el importe total
- **THEN** se muestra un error en el campo del capital
- **AND** el plan no se crea ni se modifica

#### Scenario: Edición del capital

- **WHEN** se edita el capital de un plan existente o se deja vacío
- **THEN** los intereses se recalculan o desaparecen en el resumen y el detalle
- **AND** el progreso y las cuotas ya pagadas se conservan

### Requirement: Última cuota en una fecha explícita

Un plan SHALL permitir que la fecha de la última cuota no coincida con la cadencia de la frecuencia. En ese caso, la fecha indicada MUST contar como una cuota final más, sin desplazar las cuotas anteriores.

#### Scenario: Fecha de fin fuera de cadencia

- **WHEN** un plan mensual empieza el 29 de noviembre y termina el 10 de febrero
- **THEN** se cuentan 4 cuotas: 29 de noviembre, 29 de diciembre, 29 de enero y 10 de febrero
- **AND** la última cuota usa el importe que le corresponda y la fecha del 10 de febrero

#### Scenario: Fecha de fin en cadencia

- **WHEN** la fecha de fin coincide con un vencimiento mensual
- **THEN** no se añade una cuota extra
- **AND** la última cuota conserva esa fecha

#### Scenario: Cuotas explícitas frente a fecha de fin

- **WHEN** la persona indica un número de cuotas que no coincide con la fecha de fin
- **THEN** manda el número de cuotas y la última fecha se calcula desde la primera
- **AND** no se guarda una fecha final incoherente

### Requirement: Alta de un plan de plazos

La aplicación SHALL permitir crear un plan de plazos con concepto, fecha de la primera cuota, frecuencia y los datos que la persona recuerde del importe total, cuotas, fecha de fin o importe habitual. SHALL ofrecer reparto equitativo o personalizado con entrada y pago final, admitir un capital financiado opcional para calcular intereses y resumir cuotas, intereses y total sin registrar movimientos hasta pagar una cuota.

#### Scenario: Validación del plan

- **WHEN** faltan concepto, importe, número de cuotas o primera fecha, o el importe no es positivo o las cuotas son menores que dos
- **THEN** se muestra un error en texto y el plan no se crea

#### Scenario: Plan creado

- **WHEN** se guarda un plan válido desde el modal de la cuenta
- **THEN** el plan aparece en el panel de plazos con su progreso «0 de N» y su próxima cuota
- **AND** no se crea ningún movimiento hasta registrar la primera cuota
- **AND** la divisa del plan es la de la cuenta

#### Scenario: Formulario único

- **WHEN** la persona abre el alta o la edición de un plan
- **THEN** ve a la vez las fechas, el número de cuotas, las cuotas ya pagadas, el importe total, el importe de cada cuota, el capital financiado y la frecuencia
- **AND** las fechas, el número de cuotas y las cuotas ya pagadas aparecen antes que los importes y los campos relacionados están alineados en parejas
- **AND** una nota de ayuda indica que, con al menos dos de los campos, el resto se calcula automáticamente
- **AND** no tiene que elegir qué datos recuerda antes de rellenar el formulario

#### Scenario: Selector de reparto

- **WHEN** la persona crea o edita un plan
- **THEN** puede elegir entre reparto equitativo y personalizado mediante pestañas en la parte superior del formulario
- **AND** el reparto equitativo es el valor por defecto
- **AND** al pasar el ratón por cada pestaña aparece una explicación del reparto

#### Scenario: Reparto personalizado en el formulario

- **WHEN** la persona elige reparto personalizado
- **THEN** puede indicar la entrada (primera cuota) y el pago final (última cuota), dejando cualquiera de los dos vacío
- **AND** el resumen muestra el importe habitual de las cuotas intermedias, la última fecha y el total
- **AND** la entrada y el pago final se combinan con los demás importes y fechas sin pedir información duplicada

#### Scenario: Relleno automático de campos

- **WHEN** la persona cambia el importe de cada cuota, el número de cuotas, la primera fecha o la fecha de la última cuota
- **THEN** el importe total, el número de cuotas y la última fecha se completan con el resultado del cálculo
- **AND** si hay primera y última fecha, se calcula el número de cuotas; si hay número de cuotas, se ajusta la última fecha
- **AND** al cambiar el capital se actualizan los intereses
- **AND** el campo que la persona está editando no se sobrescribe

#### Scenario: Capital e intereses en el formulario

- **WHEN** la persona indica el capital financiado
- **THEN** el formulario muestra los intereses calculados y su porcentaje sobre el capital
- **AND** el resumen incluye los intereses junto al total
- **AND** si deja el capital vacío, no se muestran intereses

#### Scenario: Edición de importes personalizados

- **WHEN** se edita un plan que ya tiene entrada o pago final
- **THEN** el formulario muestra sus importes actuales
- **AND** se pueden mantener, cambiar o quitar sin perder el progreso ni el número de cuotas ya pagadas

### Requirement: Alta de una recurrencia

La aplicación SHALL permitir crear una recurrencia desde el panel de la cuenta con tipo, importe, concepto, categoría, frecuencia, próxima fecha y fecha de fin opcional, sin registrar el movimiento hasta que se pague.

#### Scenario: Validación de la recurrencia

- **WHEN** faltan concepto, importe, próxima fecha o frecuencia, o el importe no es positivo
- **THEN** se muestra un error en texto y la recurrencia no se crea
- **AND** si se indica una fecha de fin anterior a la próxima fecha, se rechaza con un mensaje

#### Scenario: Recurrencia creada

- **WHEN** se guarda una recurrencia válida desde el modal de la cuenta
- **THEN** aparece en el panel de recurrentes con su concepto e importe
- **AND** no se crea ningún movimiento hasta que se registre su pago
- **AND** la recurrencia queda vinculada a la cuenta y a su divisa

### Requirement: Panel global de pagos periódicos

La aplicación SHALL ofrecer una ruta `/pagos` que reúna las recurrencias y los planes de cuotas de todas las cuentas activas, con la cuenta de cada elemento bajo su importe —distintivo del banco y nombre—, una acción para añadir y un estado vacío con acción. La línea del tipo de pago SHALL reservarse al tipo, el progreso y la categoría, de modo que el nombre de la cuenta no compita con ellos. Cada cobro SHALL aparecer en el mes en el que se pasa y el panel SHALL incluir un resumen del compromiso mensual y un filtro por tipo en el panel de filtros compartido. Cada elemento MUST ser navegable a su detalle y MUST NOT mostrar botones de edición o borrado en la fila.

#### Scenario: Pagos de todas las cuentas

- **WHEN** la persona abre `/pagos` con varias cuentas
- **THEN** ve sus recurrencias y sus planes de cuotas en una sola lista agrupada por mes, cada elemento con la cuenta a la que pertenece
- **AND** puede abrir el detalle de cualquier pago y la cuenta a la que pertenece
- **AND** el resumen muestra el compromiso mensual de los pagos visibles; los ingresos recurrentes no se suman

#### Scenario: Cuenta bajo el importe

- **WHEN** la persona revisa las filas de `/pagos`
- **THEN** bajo el importe aparece el distintivo del banco y el nombre de la cuenta, alineados a la derecha
- **AND** la línea bajo el concepto queda para el tipo de pago, su progreso y la categoría
- **AND** las filas sin banco asignado usan el distintivo genérico de cuenta

#### Scenario: Cobros repetidos por mes

- **WHEN** la persona consulta un plan con varias cuotas pendientes
- **THEN** cada cuota aparece en el mes de su vencimiento, con su número de cuota y la cuenta
- **AND** dentro de cada mes los cobros se ordenan por fecha
- **AND** las recurrencias activas se repiten mes a mes durante los próximos doce meses y las pausadas no aparecen

#### Scenario: Total del mes

- **WHEN** la persona mira la cabecera de un mes
- **THEN** a la derecha del nombre del mes ve cuántos pagos tiene y el total en dinero de sus cobros
- **AND** el total respeta el filtro activo y no cuenta los ingresos recurrentes

#### Scenario: Filas navegables

- **WHEN** la persona pulsa una recurrencia en `/pagos`
- **THEN** se abre `/recurrentes/<id>` con el detalle de esa recurrencia
- **AND** al pulsar un plan de cuotas se abre `/cuotas/<id>`
- **AND** ninguna fila muestra botones de editar, pausar o eliminar

#### Scenario: Sin pagos registrados

- **WHEN** la persona abre `/pagos` y no hay recurrencias ni planes
- **THEN** el panel muestra un estado vacío explicativo con la acción de crear un pago

#### Scenario: Calendario en el panel

- **WHEN** la persona abre `/pagos`
- **THEN** debajo de las acciones de alta ve, dentro de la misma tarjeta, un calendario con los pagos recurrentes y a plazos, pasados y futuros, sobre una superficie hundida
- **AND** cada día con pago muestra su importe y el mismo fondo por estado que el detalle: verde para los pagados, acento para los pendientes y aviso para los vencidos
- **AND** al filtrar por recurrentes o por plazos, el calendario se acota al tipo elegido

#### Scenario: Cambio de filtro

- **WHEN** la persona cambia entre «Todo», «Recurrentes» y «A plazos»
- **THEN** la lista y el calendario se actualizan
- **AND** cada cifra del compromiso mensual rueda por separado hacia arriba o hacia abajo según si su nuevo valor es mayor o menor

#### Scenario: Alta sin salir de la ruta

- **WHEN** la persona crea una recurrencia o un plan desde `/pagos`
- **THEN** el alta se abre en una modal con selección de cuenta cuando haya más de una cuenta activa
- **AND** al guardar se vuelve a `/pagos` con el pago nuevo visible y sin cambiar de URL

#### Scenario: Filtro de tipo en el panel compartido

- **WHEN** la persona consulta el panel lateral de pagos
- **THEN** el filtro Todo/Recurrentes/A plazos usa el selector segmentado común dentro del panel de filtros compartido
- **AND** el filtro se mantiene visible y accesible en móvil sin desbordar

### Requirement: Cabecera compacta de pagos

En móvil, al salir el calendario grande de `/pagos` por arriba, la aplicación SHALL fijar una cabecera compacta con la fecha completa del día visible (día de la semana, día, mes y año), el total, el carril semanal y el botón «Filtros». El botón SHALL abrir una hoja con el buscador por concepto, el selector de cuenta como campo, el tipo y «Limpiar filtros» cuando haya filtros activos. La cabecera MUST NOT heredar la máscara del scroll ni mostrar un selector de cuenta ni quedar bajo la barra superior. En escritorio y tablet el selector de cuenta SHALL mostrarse en el hero, bajo «Compromiso mensual», fuera del panel de filtros y calendario. El filtro de cuenta SHALL acotar recurrencias, planes, calendario y compromiso mensual en todos los anchos.

#### Scenario: Cabecera compacta con carril y filtros

- **WHEN** la persona desplaza `/pagos` en móvil y el calendario grande sale de la pantalla
- **THEN** se fija una cabecera compacta con la fecha completa del día visible, el total con «Filtros» a su derecha y el carril semanal
- **AND** no muestra selector de cuenta en la cabecera
- **AND** el botón «Filtros» abre una hoja con el buscador, el selector de cuenta y el filtro de tipo

#### Scenario: Búsqueda de pagos

- **WHEN** la persona escribe un concepto en el buscador de la hoja de filtros
- **THEN** el listado y el compromiso mensual se acotan a los pagos cuyo concepto coincide, sin distinguir mayúsculas
- **AND** si no hay coincidencias se muestra un estado vacío con la acción de limpiar filtros

#### Scenario: Cabecera compacta sin máscara ni solape

- **WHEN** la cabecera compacta de pagos está visible en móvil
- **THEN** no aparece atenuada por la máscara del contenedor
- **AND** la fecha completa, el total, el botón «Filtros» y el carril semanal empiezan por debajo de la barra de acciones, sin quedar tapados

#### Scenario: Título y cifras animadas en Pagos

- **WHEN** la cabecera compacta de pagos está visible en móvil
- **THEN** muestra el título «Pagos» en la franja de la píldora de acciones, alineado con ella
- **AND** las cifras del total ruedan por dígito al cambiar de mes, como en Movimientos

### Requirement: Separación entre recurrentes y pagos a plazos

La aplicación SHALL distinguir en cada fila si un pago es una recurrencia o un plan de cuotas y SHALL ofrecer un filtro —Todo, Recurrentes y A plazos— para acotar la lista, y MUST NOT mezclar ni sumar los importes de una recurrencia con los de un plan como si fueran el mismo tipo de pago.

#### Scenario: Filtro de recurrentes

- **WHEN** la persona filtra por recurrentes
- **THEN** aparecen suscripciones, facturas, alquiler e ingresos periódicos con su importe, su frecuencia y su fecha de cobro
- **AND** los planes de cuotas desaparecen de la lista y del resumen

#### Scenario: Filtro de pagos a plazos

- **WHEN** la persona filtra por pagos a plazos
- **THEN** aparecen compras, hipotecas y préstamos con su progreso y su próxima cuota
- **AND** las recurrencias desaparecen de la lista y del resumen

#### Scenario: Un pago no se duplica ni se suma como el otro tipo

- **WHEN** la persona consulta la lista completa
- **THEN** cada pago aparece una sola vez, con el tipo indicado en su fila
- **AND** el compromiso mensual solo suma gastos y trata los ingresos recurrentes por separado

### Requirement: Calendario de pagos

Las páginas de detalle de una recurrencia y de un plan de cuotas SHALL incluir un «Calendario de pagos» con dos vistas, calendario y lista paginada, SHALL mostrar los pagos pasados y próximos con su importe y un fondo de color por estado —verde para los pagados, acento para los pendientes y rojo para los vencidos—, SHALL resumir los pagos del día sin tapar la rejilla y SHALL permitir cambiar la fecha base del pago desde la propia sección. En las celdas del calendario los importes SHALL compactarse y redondearse cuando alcanzan mil unidades de la divisa para no sobresalir del cuadrado.

#### Scenario: Vista de calendario

- **WHEN** la persona abre el calendario de pagos
- **THEN** ve el mes con un fondo de color en cada día que tiene pago y el importe dentro del día
- **AND** los días con pagos ya realizados tienen fondo verde, no solo el importe
- **AND** los pendientes usan el color de acento y los vencidos el color de aviso
- **AND** los días con pago quedan separados entre sí y el importe conserva la divisa sin tocar los bordes de la caja
- **AND** al seleccionar un día se listan los pagos de ese día con su importe y estado

#### Scenario: Importe compacto en la celda

- **WHEN** un día acumula pagos por un importe desde mil unidades de la divisa o más
- **THEN** la etiqueta visual de la celda muestra el importe redondeado en notación abreviada —`1,2k`, `12k`, `1,2M`— conservando la divisa cuando la vista la muestra
- **AND** por debajo de mil unidades conserva la abreviatura compacta sin los céntimos nulos
- **AND** el importe exacto sigue disponible en la etiqueta accesible del día, en el resumen al pasar el ratón y en el resumen del día seleccionado
- **AND** el texto de la celda queda contenido dentro del cuadrado del día también en el calendario compacto del resumen

#### Scenario: Resumen del día al pasar el ratón

- **WHEN** la persona pasa el puntero sobre un día con pagos
- **THEN** aparece un resumen pequeño con la fecha y cada pago de ese día con su concepto e importe
- **AND** el resumen no tapa el día ni impide pulsarlo, y desaparece al salir
- **AND** el total del día sigue disponible para lectores de pantalla en la etiqueta del día

#### Scenario: Vista de lista

- **WHEN** la persona elige la vista de lista
- **THEN** ve solo los pagos pendientes desde hoy, en orden cronológico, con su concepto, fecha, estado e importe
- **AND** los pagos ya pasados —realizados o vencidos— no aparecen en la lista: se consultan en el calendario
- **AND** cada pago se muestra como una tarjeta blanca separada, igual que cada movimiento en la lista de movimientos, con icono, concepto, fecha y estado en la línea secundaria, e importe a la derecha
- **AND** el estado de cada pago se marca con su color en la línea secundaria: verde si está pagado, aviso si venció y acento si está pendiente
- **AND** la lista se pagina en bloques de cinco desde el próximo pago, con «Anterior» y «Siguiente» sobre los pendientes
- **AND** el pie indica el rango visible y el total de pagos
- **AND** si no queda ningún pago pendiente, la lista muestra un aviso y remite al calendario
- **AND** la lista cabe en la ventana en escritorio sin obligar a hacer scroll a la página

#### Scenario: Pagos pasados y próximos

- **WHEN** el pago periódico tiene pagos ya realizados y pagos futuros
- **THEN** ambos aparecen en las dos vistas
- **AND** los realizados se marcan como pagados en verde y los futuros conservan su fecha e importe

#### Scenario: Cambiar la fecha base

- **WHEN** la persona pulsa «Cambiar fecha» en el calendario de pagos
- **THEN** se abre un campo con la fecha base actual —la próxima fecha de la recurrencia o la primera cuota del plan—
- **AND** al guardar se recalcula todo el calendario con la nueva fecha
- **AND** los pagos ya realizados conservan su fecha e importe

#### Scenario: Sin pagos

- **WHEN** todavía no hay pagos realizados ni próximos
- **THEN** la sección muestra un estado informativo con la fecha base y la acción de cambiarla
- **AND** no se inventan importes ni fechas

### Requirement: Detalle de una recurrencia

La aplicación SHALL ofrecer una página `/recurrentes/<id>` con el concepto, tipo, importe, cuenta, categoría, frecuencia, próxima fecha, fecha de fin y estado de la recurrencia, compuesta con la misma estructura que el detalle de un plan de cuotas, y SHALL concentrar allí las acciones de registrar el siguiente pago —con confirmación previa de importe y fecha—, editar, pausar o reanudar y finalizar, además del calendario de pagos.

#### Scenario: Ver el detalle

- **WHEN** la persona abre una recurrencia existente
- **THEN** ve sus datos, su estado (activa o pausada), su próximo pago y un enlace a su cuenta
- **AND** las acciones de registrar el pago, editar, pausar o reanudar y finalizar están disponibles en la página
- **AND** el calendario de pagos muestra los pagos realizados y los próximos

#### Scenario: Registrar el pago desde el detalle

- **WHEN** la persona pulsa «Registrar pago» en una recurrencia activa
- **THEN** se abre una confirmación con el importe y la fecha de la siguiente ocurrencia antes de registrar nada
- **AND** la confirmación permite fechar el movimiento hoy (por defecto) o en la fecha prevista de la ocurrencia
- **AND** al confirmar se registra la ocurrencia con la fecha elegida, importe, concepto y categoría
- **AND** la próxima fecha avanza según la frecuencia y se actualizan el calendario y los totales
- **AND** una recurrencia pausada no ofrece registrar el pago

#### Scenario: Editar desde el detalle

- **WHEN** la persona pulsa «Editar» en el detalle y guarda
- **THEN** la modal se cierra y el detalle muestra los valores nuevos
- **AND** `/pagos`, el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Recurrencia inexistente

- **WHEN** se abre un detalle con un identificador que no existe
- **THEN** se muestra un estado informativo con la acción de volver a `/pagos`
- **AND** no se inventan importes ni fechas

### Requirement: Edición de recurrencias

La aplicación SHALL permitir editar el concepto, el importe, la categoría, la frecuencia, la próxima fecha y la fecha de fin de una recurrencia, y SHALL reflejar los cambios en el panel, en el resumen y en los avisos sin recargar la aplicación.

#### Scenario: Edición desde el detalle

- **WHEN** la persona edita una recurrencia desde `/recurrentes/<id>` y guarda
- **THEN** la modal se cierra y la fila de `/pagos` muestra los valores nuevos
- **AND** el resumen y los próximos pagos usan el importe y la fecha actualizados

#### Scenario: Edición inválida

- **WHEN** la persona guarda una recurrencia sin concepto, con importe no positivo o con una fecha de fin anterior a la próxima fecha
- **THEN** se muestra el error en el campo correspondiente y no se guarda ningún cambio

### Requirement: Pausa y reanudación de recurrencias

La aplicación SHALL permitir pausar y reanudar una recurrencia desde su detalle. Una recurrencia pausada MUST NOT aparecer en próximos pagos, proyecciones ni avisos, y SHALL quedar marcada como pausada en el panel. Al reanudarla, si su próxima fecha ya pasó, la aplicación SHALL avanzar la próxima fecha a la siguiente ocurrencia futura sin registrar movimientos intermedios.

#### Scenario: Pausar

- **WHEN** la persona pausa una recurrencia desde `/recurrentes/<id>`
- **THEN** el detalle queda marcado como pausado y la acción cambia a reanudar
- **AND** la fila de `/pagos` muestra el estado pausado
- **AND** la recurrencia deja de aparecer en próximos pagos, proyecciones y avisos
- **AND** no se registra ningún movimiento

#### Scenario: Reanudar con la fecha pasada

- **WHEN** la persona reanuda una recurrencia cuya próxima fecha ya pasó
- **THEN** la próxima fecha pasa a la siguiente ocurrencia posterior a hoy
- **AND** no se crean movimientos por las ocurrencias omitidas

#### Scenario: Reanudar con la fecha futura

- **WHEN** la persona reanuda una recurrencia cuya próxima fecha es futura
- **THEN** la fecha se conserva y la recurrencia vuelve a los próximos pagos y a los avisos

### Requirement: Fin de una recurrencia

La aplicación SHALL permitir finalizar una recurrencia desde su detalle, retirándola del panel y de los próximos pagos, y SHALL conservar los movimientos ya registrados en la cuenta.

#### Scenario: Finalizar

- **WHEN** la persona finaliza una recurrencia desde su detalle y confirma
- **THEN** vuelve a `/pagos` sin la recurrencia y esta desaparece de los próximos pagos
- **AND** los movimientos ya registrados siguen en la cuenta con su concepto e importe

#### Scenario: Cancelar la finalización

- **WHEN** la persona abre la confirmación de finalizar y cancela
- **THEN** la recurrencia se mantiene sin cambios

### Requirement: Planes de cuotas con datos parciales

La aplicación SHALL permitir crear un plan de cuotas indicando distintas combinaciones de datos conocidos —importe total, número de cuotas o fecha de fin, e importe de cada cuota— y SHALL derivar el dato que falte para completar el plan, mostrando antes de guardar un resumen con el número de cuotas, el importe aproximado de cada una y la fecha de la última.

#### Scenario: Importe total y fecha de fin

- **WHEN** la persona indica el importe total, la primera cuota, la frecuencia y la fecha de fin
- **THEN** la aplicación calcula el número de cuotas entre la primera fecha y la de fin según la frecuencia
- **AND** reparte el importe total entre esas cuotas

#### Scenario: Importe de cada cuota y fecha de fin

- **WHEN** la persona indica el importe de cada cuota y la fecha de fin
- **THEN** la aplicación calcula el número de cuotas y el importe total aproximado
- **AND** el resumen muestra el total derivado antes de guardar

#### Scenario: Importe total e importe de cada cuota

- **WHEN** la persona indica el importe total y el importe de cada cuota
- **THEN** la aplicación calcula el número de cuotas necesario para cubrir el total
- **AND** el reparto de importes absorbe la diferencia de redondeo de modo que la suma coincide con el total

#### Scenario: Datos insuficientes

- **WHEN** la persona intenta guardar un plan sin al menos dos de los tres datos —importe total, número de cuotas o fecha de fin, e importe de cada cuota—
- **THEN** se muestra un error que indica qué dato falta y no se crea el plan

#### Scenario: Fechas incoherentes

- **WHEN** la fecha de fin es anterior a la primera cuota o el plan resulta con menos de dos cuotas
- **THEN** se muestra el error correspondiente y no se crea el plan

### Requirement: Plan de cuotas en curso

La aplicación SHALL permitir indicar cuántas cuotas de un plan ya estaban pagadas al crearlo, para que el progreso, el importe pendiente y la próxima cuota reflejen el estado real de un pago largo como una hipoteca o un préstamo.

#### Scenario: Plan con cuotas ya pagadas

- **WHEN** la persona crea un plan de 240 cuotas mensuales e indica que ya ha pagado 60
- **THEN** el panel y el detalle muestran el progreso «60 de 240» y el importe pendiente de las 180 cuotas restantes
- **AND** la próxima cuota es la 61 y no se marcan como vencidas las 60 ya pagadas

#### Scenario: Plan recién empezado

- **WHEN** la persona crea un plan sin indicar cuotas ya pagadas
- **THEN** el plan empieza en 0 cuotas pagadas y la próxima cuota es la primera

#### Scenario: Cuotas pagadas fuera de rango

- **WHEN** la persona indica un número de cuotas ya pagadas igual o mayor que el total de cuotas
- **THEN** se muestra el error correspondiente y no se crea el plan

### Requirement: Finalización de un pago a plazos

La aplicación SHALL permitir marcar un plan de cuotas como finalizado sin borrarlo. Un plan finalizado MUST dejar de aparecer en próximos pagos, proyecciones y avisos, pero SHALL conservar sus cuotas, su progreso y los movimientos ya registrados para poder consultarlos en el futuro. La aplicación SHALL permitir reactivarlo.

#### Scenario: Marcar como finalizado

- **WHEN** la persona abre «Editar» en el detalle y elige «Finalizar plan»
- **THEN** el plan deja de contar en próximos pagos y avisos
- **AND** sigue apareciendo en `/pagos` dentro de «Finalizados» y conserva su detalle y sus cuotas
- **AND** el detalle muestra el estado Finalizado y la fecha en que se finalizó

#### Scenario: Reactivar un plan finalizado

- **WHEN** la persona reactiva un plan finalizado
- **THEN** vuelve a contar en próximos pagos y avisos con su próxima cuota pendiente
- **AND** conserva el progreso y los movimientos que ya tenía

#### Scenario: Registro desde el detalle

- **WHEN** la persona consulta el detalle de un plan
- **THEN** no se ofrece registrar cuotas manualmente desde ahí
- **AND** con el registro automático activo las cuotas se registran solas al llegar su fecha
- **AND** con el registro automático desactivado el registro se gestiona desde los avisos de pago

#### Scenario: Plan finalizado no registra cuotas

- **WHEN** un plan está finalizado
- **THEN** no se ofrece ni se ejecuta el registro automático de sus cuotas
- **AND** sus datos siguen disponibles solo para consulta

### Requirement: Edición de un plan de cuotas

La aplicación SHALL permitir editar el concepto, la cuenta, el importe total, el número de cuotas, la primera cuota y la frecuencia de un plan desde su detalle. La edición MUST conservar las cuotas ya pagadas y MUST rechazar un número de cuotas menor que las pagadas.

#### Scenario: Editar los datos del plan

- **WHEN** la persona abre «Editar» en el detalle, ajusta el concepto o el importe y guarda
- **THEN** la modal se cierra y el detalle muestra los valores nuevos
- **AND** el progreso, las cuotas pagadas y su importe se conservan
- **AND** `/pagos`, el resumen y los próximos pagos usan el plan actualizado

#### Scenario: Cuotas nuevas por debajo de las pagadas

- **WHEN** la persona indica un número de cuotas menor que las ya pagadas
- **THEN** se muestra el error en el campo y no se guarda el plan

#### Scenario: Datos inválidos al editar

- **WHEN** la persona guarda sin concepto, con un importe total no positivo o con menos de dos cuotas
- **THEN** se muestra el error correspondiente y el plan conserva sus datos

### Requirement: Eliminación de un pago a plazos

La aplicación SHALL permitir eliminar un plan de cuotas desde su detalle, con una confirmación que exija escribir «eliminar», y SHALL conservar los movimientos ya registrados en la cuenta.

#### Scenario: Eliminar desde el detalle

- **WHEN** la persona abre «Editar», elige «Eliminar plan» y escribe «eliminar» para confirmar
- **THEN** se vuelve al panel de pagos sin el plan
- **AND** los movimientos de las cuotas ya pagadas siguen en la cuenta y en su saldo

#### Scenario: Confirmación incompleta

- **WHEN** la persona no ha escrito «eliminar» en la confirmación
- **THEN** la acción de eliminar permanece deshabilitada y el plan no se borra

#### Scenario: Cancelar la eliminación

- **WHEN** la persona cancela la confirmación de eliminar
- **THEN** el plan conserva su progreso y su próxima cuota

### Requirement: Saldo del listado sin importes

La tarjeta de saldo del listado de movimientos SHALL mostrar `0,00 €` en la divisa principal del perfil, sin el guion largo, cuando ya se han cargado los datos y no hay cuentas incluidas en el total o la cuenta filtrada no existe.

#### Scenario: Listado sin cuentas incluidas

- **WHEN** se abre el listado de movimientos con los datos cargados y ninguna cuenta activa aporta al total
- **THEN** la tarjeta muestra `0,00 €` en la divisa principal en lugar de `—`

#### Scenario: Cuenta filtrada inexistente

- **WHEN** el filtro de cuenta apunta a una cuenta que ya no existe
- **THEN** la tarjeta muestra `0,00 €` en la divisa principal en lugar de quedar vacía

#### Scenario: Carga en curso

- **WHEN** las cuentas o los movimientos todavía no han llegado de IndexedDB
- **THEN** la tarjeta puede mostrar el guion mientras dura la carga, sin presentar un cero prematuro

### Requirement: Compromiso mensual sin pagos

La cabecera «Compromiso mensual» de Pagos SHALL mostrar `0,00 €` en la divisa principal del perfil cuando no haya pagos programados, en lugar del guion largo.

#### Scenario: Sin pagos programados

- **WHEN** se abre Pagos sin recurrencias ni planes de cuotas
- **THEN** el compromiso mensual muestra `0,00 €` en la divisa principal
- **AND** el estado vacío de la derecha sigue invitando a añadir un pago

### Requirement: Registro automático de pagos periódicos

Con el registro automático activo, la aplicación SHALL convertir en movimientos las ocurrencias de recurrencias y las cuotas cuya fecha de vencimiento ya llegó, usando esa fecha real. SHALL ejecutarlo al abrir la app, al volver a la pestaña, tras una sincronización y al cambiar el día, sin exigir abrir la pantalla de pagos.

#### Scenario: Ocurrencia de hoy

- **WHEN** una recurrencia activa tiene como próxima fecha el día de hoy y el registro automático está activo
- **THEN** se crea un movimiento en su cuenta con la fecha de hoy, el importe, el concepto y la categoría de la recurrencia
- **AND** la próxima fecha avanza según su frecuencia

#### Scenario: Cuota de hoy

- **WHEN** un plan activo tiene una cuota con vencimiento hoy y el registro automático está activo
- **THEN** se crea el movimiento de esa cuota con su importe y la etiqueta «cuota x/y»
- **AND** el progreso del plan avanza una cuota

#### Scenario: Ingreso recurrente

- **WHEN** una recurrencia de ingreso llega a su fecha y el registro automático está activo
- **THEN** se registra un movimiento de ingreso con la fecha de vencimiento

#### Scenario: Fecha futura

- **WHEN** la próxima ocurrencia o cuota todavía no ha llegado
- **THEN** no se crea ningún movimiento y la próxima fecha no cambia

#### Scenario: Aviso que deja de estar vencido

- **WHEN** el registro automático convierte en movimiento una ocurrencia o cuota vencida
- **THEN** deja de aparecer como vencida en los avisos y en el panel de pagos
- **AND** el movimiento puede consultarse en la cuenta con su fecha real

### Requirement: Recuperación de atrasos sin duplicados

Si hay varias ocurrencias pendientes, la aplicación SHALL registrarlas todas en orden y con su fecha real. MUST NOT crear movimientos duplicados al repetir la comprobación, reabrir la app o registrar el mismo pago desde el detalle.

#### Scenario: Varios periodos sin abrir la app

- **WHEN** una recurrencia mensual lleva tres meses sin registrarse y la persona vuelve a abrir la app
- **THEN** se crean tres movimientos, uno por cada fecha de vencimiento, y la próxima fecha queda en el futuro

#### Scenario: Varias cuotas atrasadas

- **WHEN** un plan tiene dos cuotas vencidas sin registrar
- **THEN** se crean los dos movimientos con su número e importe correspondientes
- **AND** el progreso avanza dos cuotas

#### Scenario: Repetición sin cambios

- **WHEN** la comprobación automática se ejecuta otra vez sin que haya nuevas fechas vencidas
- **THEN** no se crea ningún movimiento adicional

#### Scenario: Pago manual y automático

- **WHEN** una persona registra desde el detalle el mismo pago que iba a registrar el proceso automático
- **THEN** el movimiento resultante es único y la próxima fecha avanza una sola vez

### Requirement: Exclusiones del registro automático

El registro automático MUST NOT crear movimientos para recurrencias pausadas, planes finalizados o completados, ni para pagos cuya cuenta esté archivada o no exista. Al reactivar una entidad, SHALL volver a considerar sus pagos pendientes.

#### Scenario: Recurrencia pausada

- **WHEN** una recurrencia está pausada y su fecha ya pasó
- **THEN** no se crea ningún movimiento mientras siga pausada

#### Scenario: Reanudar una recurrencia

- **WHEN** la persona reanuda una recurrencia pausada
- **THEN** su próxima fecha se sitúa en la próxima ocurrencia futura y no se registran los periodos que estuvo pausada

#### Scenario: Plan finalizado

- **WHEN** un plan está finalizado y tiene cuotas con fecha pasada
- **THEN** no se crea ningún movimiento para esas cuotas
- **AND** al reactivarlo se registran las cuotas que vuelvan a estar vencidas

#### Scenario: Plan completado

- **WHEN** un plan ya tiene registradas todas sus cuotas
- **THEN** el registro automático no crea movimientos adicionales

#### Scenario: Cuenta archivada

- **WHEN** la cuenta de una recurrencia o de un plan está archivada
- **THEN** sus pagos pendientes no se registran
- **AND** al desarchivar la cuenta se recuperan las ocurrencias que hayan vencido

### Requirement: Ajuste de registro automático

La aplicación SHALL ofrecer en Ajustes un interruptor «Registro automático de pagos», activo por defecto y guardado en los ajustes locales. Al desactivarlo MUST dejar de crear movimientos automáticos y SHALL conservar el registro manual desde los avisos. Al activarlo SHALL recuperar las ocurrencias pendientes.

#### Scenario: Activo por defecto

- **WHEN** la persona abre la app por primera vez con el ajuste sin definir
- **THEN** el registro automático está activo y las ocurrencias vencidas se registran solas

#### Scenario: Desactivar el registro automático

- **WHEN** la persona desactiva el interruptor en Ajustes
- **THEN** un pago vencido deja de registrarse solo
- **AND** sigue apareciendo en los avisos con la acción para registrarlo a mano

#### Scenario: Volver a activarlo

- **WHEN** la persona vuelve a activar el interruptor
- **THEN** se registran las ocurrencias que hayan vencido mientras estaba desactivado

#### Scenario: Preferencia persistente

- **WHEN** la persona recarga la app después de cambiar el interruptor
- **THEN** el ajuste conserva el valor elegido

### Requirement: Pago de recurrencia idempotente

La aplicación SHALL impedir que el mismo pago de una recurrencia se registre dos veces para la misma fecha. Un segundo registro MUST devolver el movimiento ya creado y MUST NOT volver a avanzar la próxima fecha.

#### Scenario: Doble registro del mismo pago

- **WHEN** se registra el pago de una recurrencia dos veces con la misma fecha
- **THEN** solo existe un movimiento asociado a esa recurrencia y fecha
- **AND** la próxima fecha de la recurrencia avanza una sola vez

### Requirement: Dashboard con métricas del periodo

La aplicación SHALL mostrar en el resumen métricas del gasto calculadas para el periodo elegido en el panel de estadísticas y SHALL indicar cuándo no hay datos suficientes en lugar de inventar cifras.

#### Scenario: Métricas con datos

- **WHEN** existen movimientos en el periodo elegido
- **THEN** el panel de estadísticas muestra el reparto por categorías, los límites y los mayores gastos del periodo
- **AND** las tres vistas comparten el mismo periodo

#### Scenario: Datos insuficientes

- **WHEN** no hay movimientos suficientes para una de las vistas
- **THEN** esa vista muestra un estado informativo con la acción de registrar datos y no una cifra inventada

### Requirement: Panel de próximos pagos del resumen

El panel «Pagos» del resumen SHALL mezclar planes de cuotas y recurrencias de gasto activas en una lista única de filas de agenda: cada fila SHALL empezar por una ficha con el día y el mes del próximo pago y SHALL mostrar el concepto y el importe al lado, con el estado debajo. Todas las filas SHALL medir lo mismo. Los planes SHALL mostrar una cápsula neutra con la barra de progreso corta y la etiqueta «x de y»; las recurrencias, la misma cápsula con su frecuencia, de modo que ambos tipos pesen lo mismo.

#### Scenario: Fila de plan con progreso

- **WHEN** el panel muestra un plan de cuotas con cuotas pendientes
- **THEN** la fila empieza por la ficha del día y el mes de la próxima cuota y muestra el concepto y el importe de esa cuota al lado
- **AND** debajo aparecen una cápsula con la barra corta y la etiqueta «x de y»
- **AND** la etiqueta alterna entre fracción, cuotas restantes e importe pagado al pulsarla, igual que hoy
- **AND** la barra usa el acento del tema y el tono de peligro cuando la cuota está atrasada, sobre una pista que deja ver el tramo pendiente

#### Scenario: Fila de recurrencia con cadencia

- **WHEN** el panel muestra una recurrencia de gasto activa
- **THEN** la fila empieza por la ficha del día y el mes del próximo cargo y muestra el concepto y el importe al lado
- **AND** debajo aparece una cápsula con su frecuencia
- **AND** la fila ocupa el mismo alto que una fila de plan y no muestra barra de progreso

#### Scenario: Fecha completa accesible

- **WHEN** un lector de pantalla recorre la ficha de fecha de una fila
- **THEN** anuncia la fecha completa del próximo pago, no solo el día y el mes visibles

#### Scenario: Lista mezclada y ordenada

- **WHEN** coinciden planes y recurrencias activas
- **THEN** aparecen juntos en la misma lista, con los atrasados primero y después por fecha de próximo pago ascendente
- **AND** cada fila enlaza al detalle de su plan o de su recurrencia

#### Scenario: Pago atrasado

- **WHEN** la próxima fecha de una fila es anterior a hoy
- **THEN** la etiqueta «Atrasado» aparece junto al concepto y la barra del plan vencido usa el tono de peligro

#### Scenario: Cabecera en móvil

- **WHEN** el panel se ve en un ancho de móvil
- **THEN** la cabecera muestra el título y el enlace «Ver todos los pagos» sin partirse en varias líneas
- **AND** el contador de pagos activos queda oculto

### Requirement: Filas de la lista de pagos

La lista de `/pagos` SHALL mostrar cada pago con la fila de agenda del resumen: ficha con día y mes, concepto con etiquetas, tipo de pago, categoría y cuenta, e importe a la derecha. La fila SHALL navegar al detalle del pago y la ficha SHALL anunciar la fecha completa a los lectores de pantalla.

#### Scenario: Fila de pago con ficha de fecha

- **WHEN** la persona abre `/pagos`
- **THEN** cada pago muestra a la izquierda la ficha con el día y el mes de su fecha
- **AND** el concepto con sus etiquetas y, debajo, la cápsula de la cuota —barra y «x de y»— o la cápsula de tipo, la categoría y la cuenta separadas por una regla vertical
- **AND** el importe aparece a la derecha, más grande y centrado en vertical con la fila

#### Scenario: Tipo de pago con las piezas del resumen

- **WHEN** la lista mezcla recurrencias y planes de cuotas
- **THEN** los planes muestran la cápsula con la barra corta y «x de y» y las recurrencias de gasto la cápsula con su frecuencia, con el mismo peso visual
- **AND** las recurrencias de ingreso sustituyen esa cápsula por una «Ingreso» en tono positivo
- **AND** el tipo de pago se distingue sin abrir el detalle

#### Scenario: Pago de hoy

- **WHEN** un pago vence el día de hoy
- **THEN** su fila muestra la etiqueta «Hoy» junto al concepto

#### Scenario: Pago atrasado

- **WHEN** un pago tiene una fecha anterior a hoy
- **THEN** su fila muestra la etiqueta «Vencido» junto al concepto

#### Scenario: Navegación al detalle

- **WHEN** la persona pulsa una fila de pago
- **THEN** se abre el detalle de su recurrencia o de su plan de cuotas

### Requirement: Planificador mensual de dinero

La aplicación SHALL ofrecer la planificación como una pestaña dentro de Pagos, en la ruta `/pagos/planificacion`, que muestre el plan de un mes seleccionable mediante `?mes=YYYY-MM`, con navegación al mes anterior, al siguiente y al actual. El mes por defecto SHALL ser el actual y el rango navegable SHALL ir desde el primer mes con datos —partidas, movimientos vinculados o creación de una recurrencia— hasta doce meses después del mes actual. La navegación principal MUST mantener cuatro destinos y SHALL marcar «Pagos» como activo en esta vista.

#### Scenario: Mes actual por defecto

- **WHEN** la persona abre `/pagos/planificacion` sin parámetro de mes
- **THEN** ve el mes actual seleccionado y su fecha en el título de la pantalla
- **AND** la URL no necesita cambios para mostrar ese contenido

#### Scenario: Navegación entre meses

- **WHEN** la persona pulsa el mes anterior o el mes siguiente
- **THEN** la URL pasa a `?mes=YYYY-MM` con el mes elegido y la pantalla actualiza sus partidas, totales y dinero disponible
- **AND** desde un mes distinto al actual aparece una acción para volver al mes actual

#### Scenario: Enlace directo a un mes

- **WHEN** se abre `/pagos/planificacion?mes=2026-12`
- **THEN** la aplicación carga directamente ese mes con su plan, su resumen y la pestaña «Planificación» seleccionada

#### Scenario: Mes fuera del rango

- **WHEN** el parámetro de mes no tiene el formato `YYYY-MM` o queda fuera del rango navegable
- **THEN** la pantalla cae al mes actual sin mostrar un error de página
- **AND** el resto de la navegación sigue disponible

#### Scenario: Acceso desde Pagos y el resumen

- **WHEN** la persona consulta `/pagos` o el resumen
- **THEN** encuentra la pestaña o el enlace a la planificación con el mes actual
- **AND** al abrirlo puede volver a la pantalla de origen sin perder el contexto de la cuenta o del pago

#### Scenario: Sin datos

- **WHEN** no hay partidas previstas, recurrencias ni planes activos
- **THEN** el planificador muestra un estado vacío explicativo con una acción para añadir una partida y otra para crear un pago en `/pagos`

#### Scenario: Plan agrupado por día

- **WHEN** el mes tiene apuntes en varios días
- **THEN** el plan se organiza en secciones por día, como los meses de Pagos, con el recuento de apuntes y el neto por divisa en la cabecera
- **AND** la sección del día actual se identifica como «Hoy» y las filas no repiten la fecha

### Requirement: Partidas previstas manuales

La aplicación SHALL permitir crear, editar y eliminar partidas previstas de gasto o ingreso con concepto, importe, fecha, cuenta, categoría y nota opcional. La divisa SHALL ser la de la cuenta y el importe MUST ser positivo. Una partida pagada MUST desmarcarse antes de poder eliminarse.

#### Scenario: Alta de una partida

- **WHEN** la persona pulsa «Añadir partida» y guarda un gasto o ingreso con concepto, importe, fecha y cuenta válidos
- **THEN** la partida aparece en el planificador en su mes y cuenta
- **AND** no se crea ningún movimiento hasta que se marca como cobrada o pagada

#### Scenario: Validación de la partida

- **WHEN** faltan concepto, importe, fecha o cuenta, o el importe no es positivo
- **THEN** se muestra un error en texto y la partida no se guarda

#### Scenario: Edición de una partida pendiente

- **WHEN** la persona edita una partida pendiente y guarda cambios válidos
- **THEN** el plan del mes refleja el nuevo concepto, importe, fecha o cuenta
- **AND** los totales y el dinero disponible se recalculan

#### Scenario: Eliminación de una partida pendiente

- **WHEN** la persona elimina una partida pendiente y confirma
- **THEN** la partida desaparece del planificador y de los totales
- **AND** no se borra ningún movimiento porque todavía no existía

#### Scenario: Eliminación de una partida pagada

- **WHEN** la persona intenta eliminar una partida que ya tiene movimiento
- **THEN** la acción se rechaza con un mensaje que pide desmarcarla primero

#### Scenario: Varias partidas con el mismo concepto

- **WHEN** la persona crea dos partidas con el mismo concepto y fechas distintas
- **THEN** ambas se conservan como partidas independientes
- **AND** marcarlas o editarlas afecta solo a la partida elegida

### Requirement: Plan del mes combinado

El planificador SHALL reunir las partidas previstas manuales con las recurrencias activas y las cuotas no completadas que vencen en el mes seleccionado. Cada partida SHALL mostrar su concepto, cuenta, fecha, importe, divisa y estado, y MUST NOT duplicarse cuando una misma entidad tenga partida manual y pago programado.

#### Scenario: Partidas y pagos programados juntos

- **WHEN** la persona abre un mes con una partida manual y una cuota programada
- **THEN** ambas aparecen en el mismo plan ordenadas por fecha
- **AND** cada una conserva su cuenta, importe y estado

#### Scenario: Sin partidas en el mes

- **WHEN** el mes seleccionado no tiene partidas ni pagos programados
- **THEN** el planificador muestra un estado vacío para ese mes sin inventar importes

#### Scenario: Recurrencia pausada

- **WHEN** una recurrencia está pausada
- **THEN** el planificador no muestra ocurrencias suyas en meses pasados ni futuros
- **AND** las partidas manuales y los movimientos que ya tenía registrados siguen visibles

### Requirement: Previsión de gastos e ingresos

Para el mes seleccionado, el planificador SHALL mostrar por divisa el total de gastos previstos, el total de ingresos previstos y su neto, calculados a partir de las partidas manuales, las ocurrencias de recurrencias activas y las cuotas no completadas. MUST NOT convertir entre divisas ni sumar los ingresos con los gastos en una sola cifra.

#### Scenario: Previsión del mes siguiente

- **WHEN** la persona abre el planificador en el mes actual
- **THEN** una tarjeta en la columna izquierda resume los gastos, los ingresos y el neto previstos para el mes siguiente
- **AND** al seleccionar ese mes, la cabecera muestra los mismos importes como previsión del mes elegido

#### Scenario: Ingresos separados de los gastos

- **WHEN** una partida de ingreso o una recurrencia de ingreso vence en el mes seleccionado
- **THEN** su importe aparece en el total de ingresos y no en el de gastos
- **AND** el neto se calcula restando los gastos a los ingresos de esa divisa

#### Scenario: Varias ocurrencias en el mismo mes

- **WHEN** una recurrencia semanal tiene cuatro ocurrencias en el mes
- **THEN** las cuatro cuentan para el total del mes con su importe
- **AND** no se usa el equivalente mensual de la recurrencia

#### Scenario: Varias divisas

- **WHEN** hay partidas o pagos previstos en euros y en otra divisa
- **THEN** cada divisa muestra sus propios gastos, ingresos y neto
- **AND** no se ofrece un total convertido entre divisas

### Requirement: Dinero disponible y faltante

Para el mes actual y los meses futuros, el planificador SHALL calcular por divisa el saldo disponible de las cuentas incluidas, los cobros pendientes y los pagos pendientes, y SHALL mostrar el resultado de sumar el saldo y los cobros y restar los pagos. Cuando el resultado sea negativo SHALL mostrarlo como «Te falta» con el importe en positivo; cuando sea positivo, como «Te quedan». SHALL indicar además los ingresos ya registrados en el mes, que forman parte del saldo y MUST NOT sumarse dos veces. MUST NOT convertir divisas.

#### Scenario: Dinero suficiente

- **WHEN** el saldo disponible más los cobros pendientes cubre los pagos pendientes del mes
- **THEN** la cabecera muestra «Te quedan» con el importe restante

#### Scenario: Dinero insuficiente

- **WHEN** los pagos pendientes superan el saldo disponible más los cobros pendientes
- **THEN** la cabecera muestra «Te falta» con el importe que falta

#### Scenario: Pagos ya realizados

- **WHEN** una partida o un pago ya está marcado como pagado
- **THEN** no se vuelve a restar del dinero pendiente
- **AND** su importe ya está reflejado en el saldo disponible

#### Scenario: Mes pasado

- **WHEN** la persona selecciona un mes anterior
- **THEN** la cabecera muestra el resultado real del mes —ingresos menos gastos— en lugar de «Te falta» o «Te quedan»
- **AND** no se ofrece añadir partidas a ese mes

#### Scenario: Varias divisas en la caja

- **WHEN** hay cuentas o partidas en varias divisas
- **THEN** cada divisa muestra su propio resultado
- **AND** no se ofrece un total convertido

### Requirement: Calendario de caja y punto más bajo

Para el mes actual y los meses futuros, la planificación SHALL mostrar un calendario de caja por divisa con el saldo al cerrar cada día, teñir los días con saldo negativo y señalar el punto más bajo del mes. La serie SHALL partir del saldo actual, aplicar los apuntes pendientes por fecha y mover los vencidos a hoy; MUST NOT reescribir el pasado. Con varias divisas SHALL mostrar una a la vez mediante un selector y MUST NOT convertir importes.

#### Scenario: Mes con un hueco antes de un cobro

- **WHEN** los pagos pendientes dejan el saldo negativo antes de un cobro posterior
- **THEN** los días afectados aparecen teñidos como saldo negativo
- **AND** la cabecera avisa del punto más bajo con su fecha e importe
- **AND** el calendario marca el día del mínimo

#### Scenario: Mes sin saldo negativo

- **WHEN** ningún día de la serie queda por debajo de cero
- **THEN** no aparece el aviso de punto más bajo
- **AND** el calendario no tiñe días como negativos

#### Scenario: Vencido del mes

- **WHEN** una partida o pago pendiente tiene fecha anterior a hoy
- **THEN** cuenta en la serie desde hoy, sin modificar los días ya pasados

#### Scenario: Detalle de un día

- **WHEN** la persona selecciona un día con apuntes
- **THEN** el panel muestra sus conceptos, importes y el saldo al cerrar el día

### Requirement: Historial de meses anteriores

Al seleccionar un mes anterior al actual, el planificador SHALL mostrar las partidas manuales, los movimientos vinculados a recurrencias o planes cuya ocurrencia caiga en ese mes y las cuotas ya pagadas. La siguiente ocurrencia pendiente de cada recurrencia o plan SHALL aparecer como vencida si su fecha cae en ese mes. MUST NOT inventar ocurrencias no registradas ni pagos de periodos en pausa.

#### Scenario: Mes pasado con pagos registrados

- **WHEN** la persona selecciona un mes anterior
- **THEN** ve las partidas y pagos ya registrados de ese mes con su concepto, cuenta, importe y divisa
- **AND** cada pago indica que está pagado; los que tienen movimiento vinculado permiten abrirlo y el resto abre el detalle de su recurrencia o plan

#### Scenario: Partida prevista pasada

- **WHEN** una partida manual de un mes anterior no se marcó
- **THEN** aparece como vencida y permite marcarla como cobrada o pagada
- **AND** al marcarla conserva su mes de previsión y enlaza al movimiento registrado

#### Scenario: Pago pendiente antiguo

- **WHEN** la siguiente ocurrencia pendiente de una recurrencia o de una cuota tiene fecha en el mes seleccionado y ya pasó
- **THEN** aparece con el estado «Vencido»
- **AND** ofrece la acción de marcarla como pagada

#### Scenario: Recurrencia pausada en el historial

- **WHEN** una recurrencia está pausada
- **THEN** sus movimientos ya registrados siguen visibles en su mes
- **AND** no se proyectan ocurrencias en periodos en pausa

### Requirement: Marcado y desmarcado de partidas

La aplicación SHALL permitir marcar una partida prevista como cobrada o pagada, creando un movimiento real en su cuenta con la fecha del marcado y vinculándolo a la partida. SHALL permitir desmarcarla, eliminando ese movimiento y devolviéndola a pendiente. El marcado MUST ser idempotente y MUST NOT crear movimientos duplicados.

#### Scenario: Marcar una partida de gasto

- **WHEN** la persona marca como pagada una partida de gasto
- **THEN** se registra un movimiento de gasto con el concepto, importe, categoría y cuenta de la partida, fechado el día del marcado
- **AND** la partida sigue visible en su mes como pagada y enlaza al movimiento

#### Scenario: Marcar una partida de ingreso

- **WHEN** la persona marca como cobrada una partida de ingreso
- **THEN** se registra un movimiento de ingreso con la fecha real del marcado
- **AND** la partida deja de contar como cobro pendiente en el dinero disponible

#### Scenario: Desmarcar una partida

- **WHEN** la persona desmarca una partida previamente marcada
- **THEN** se elimina el movimiento vinculado y la partida vuelve a pendiente
- **AND** los totales y el dinero disponible se recalculan

#### Scenario: Marcado repetido

- **WHEN** la persona marca dos veces la misma partida o la registra desde otra pestaña
- **THEN** el movimiento resultante es único
- **AND** la pantalla confirma el pago sin mostrar un error de duplicado

#### Scenario: Recurrencias y cuotas

- **WHEN** la persona marca la siguiente ocurrencia de una recurrencia o la siguiente cuota de un plan
- **THEN** se crea el movimiento vinculado y avanza la próxima fecha o cuota
- **AND** las ocurrencias posteriores no ofrecen la acción

### Requirement: Vínculo con el movimiento registrado

Cada partida pagada en el planificador SHALL indicar su estado pagado y SHALL enlazar al movimiento que la registró mediante `/movimientos?movimiento=<id>`. El listado de movimientos SHALL abrir el detalle de ese movimiento al recibir el parámetro y SHALL mantener su estado normal si el identificador no existe.

#### Scenario: Abrir el movimiento vinculado

- **WHEN** la persona pulsa una partida marcada como pagada
- **THEN** se abre `/movimientos?movimiento=<id>` con el detalle de ese movimiento
- **AND** al cerrarlo vuelve al listado de movimientos con sus filtros

#### Scenario: Movimiento inexistente

- **WHEN** se abre `/movimientos?movimiento=<id>` con un identificador que no existe
- **THEN** el listado de movimientos se muestra con normalidad y sin un diálogo vacío

#### Scenario: Movimiento con filtro de cuenta

- **WHEN** el enlace del planificador se combina con un filtro de cuenta
- **THEN** el listado conserva el filtro y abre el detalle del movimiento indicado
