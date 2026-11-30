# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Alta de un plan de plazos

La aplicación SHALL permitir crear un plan de plazos desde el panel de la cuenta con concepto, fecha de la primera cuota, frecuencia y los datos que la persona recuerde del importe total, el número de cuotas, la fecha de fin o el importe habitual. SHALL ofrecer un reparto equitativo o personalizado con entrada y pago final, SHALL admitir un capital financiado opcional para calcular los intereses, SHALL calcular las cuotas sin registrar ningún movimiento hasta que se registre una cuota y SHALL resumir el importe habitual, los intereses y el total resultante.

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
