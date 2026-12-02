# Spec Delta

## MODIFIED Requirements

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
