# Spec Delta

## MODIFIED Requirements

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
