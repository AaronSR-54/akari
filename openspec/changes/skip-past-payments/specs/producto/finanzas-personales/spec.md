# Spec Delta

## MODIFIED Requirements

### Requirement: Registro automático de pagos periódicos

Con el registro automático activo, la aplicación SHALL convertir en movimientos las ocurrencias de recurrencias y las cuotas cuya fecha de vencimiento ya llegó y sea igual o posterior al día de alta de la entidad, usando esa fecha real. MUST NOT convertir en movimientos las ocurrencias anteriores al día de alta: SHALL saltarlas y avanzar el progreso o la próxima fecha sin crear movimientos. SHALL ejecutarlo al abrir la app, al volver a la pestaña, tras una sincronización y al cambiar el día, sin exigir abrir la pantalla de pagos.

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

#### Scenario: Cuotas anteriores al alta

- **WHEN** un plan se da de alta hoy con una primera cuota de hace dos años y el registro automático está activo
- **THEN** no se crea ningún movimiento para las cuotas anteriores al alta
- **AND** esas cuotas cuentan como pagadas y el progreso del plan avanza hasta la primera cuota igual o posterior al alta
- **AND** las cuotas siguientes se convierten en movimientos cuando llega su vencimiento

#### Scenario: Recurrencia anterior al alta

- **WHEN** una recurrencia se da de alta hoy con una próxima fecha de hace tres meses
- **THEN** no se crea ningún movimiento para las ocurrencias anteriores al alta
- **AND** la próxima fecha avanza a la primera ocurrencia igual o posterior al alta
- **AND** a partir de esa ocurrencia se registran los movimientos con su fecha real

#### Scenario: Ocurrencia del mismo día del alta

- **WHEN** la primera cuota o la próxima fecha de una entidad coincide con el día de su alta
- **THEN** la ocurrencia no se considera anterior al alta y se convierte en movimiento cuando corresponde

#### Scenario: Aviso que deja de estar vencido

- **WHEN** el registro automático convierte en movimiento una ocurrencia o cuota vencida
- **THEN** deja de aparecer como vencida en los avisos y en el panel de pagos
- **AND** el movimiento puede consultarse en la cuenta con su fecha real

### Requirement: Recuperación de atrasos sin duplicados

Si hay varias ocurrencias pendientes con fecha igual o posterior al alta de la entidad, la aplicación SHALL registrarlas todas en orden y con su fecha real. MUST NOT crear movimientos duplicados al repetir la comprobación, reabrir la app o registrar el mismo pago desde un aviso. Las ocurrencias anteriores al alta MUST NOT recuperarse como movimientos.

#### Scenario: Varios periodos sin abrir la app

- **WHEN** una recurrencia creada antes de los periodos pendientes lleva tres meses sin registrarse y la persona vuelve a abrir la app
- **THEN** se crean tres movimientos, uno por cada fecha de vencimiento posterior al alta, y la próxima fecha queda en el futuro

#### Scenario: Varias cuotas atrasadas

- **WHEN** un plan con cuotas vencidas posteriores al alta tiene dos cuotas sin registrar
- **THEN** se crean los dos movimientos con su número e importe correspondientes
- **AND** el progreso avanza dos cuotas

#### Scenario: Atrasos anteriores al alta

- **WHEN** un plan o una recurrencia se creó hoy y tiene vencimientos anteriores a hoy
- **THEN** esos vencimientos no se recuperan como movimientos y solo avanzan el progreso o la próxima fecha
- **AND** los vencimientos posteriores sí se recuperan cuando llegue su fecha

#### Scenario: Repetición sin cambios

- **WHEN** la comprobación automática se ejecuta otra vez sin que haya nuevas fechas vencidas
- **THEN** no se crea ningún movimiento adicional

#### Scenario: Pago manual y automático

- **WHEN** una persona registra desde el aviso el mismo pago que iba a registrar el proceso automático
- **THEN** el movimiento resultante es único y la próxima fecha avanza una sola vez

### Requirement: Plan de cuotas en curso

La aplicación SHALL permitir indicar cuántas cuotas de un plan ya estaban pagadas al crearlo, para que el progreso, el importe pendiente y la próxima cuota reflejen el estado real de un pago largo como una hipoteca o un préstamo. Las cuotas con vencimiento anterior al día de alta SHALL contarse como pagadas sin generar movimientos, aunque no se indiquen a mano.

#### Scenario: Plan con cuotas ya pagadas

- **WHEN** la persona crea un plan de 240 cuotas mensuales e indica que ya ha pagado 60
- **THEN** el panel y el detalle muestran el progreso «60 de 240» y el importe pendiente de las 180 cuotas restantes
- **AND** la próxima cuota es la 61 y no se marcan como vencidas las 60 ya pagadas

#### Scenario: Plan recién empezado

- **WHEN** la persona crea un plan sin indicar cuotas ya pagadas y la primera cuota no es anterior al alta
- **THEN** el plan empieza en 0 cuotas pagadas y la próxima cuota es la primera

#### Scenario: Plan con cuotas anteriores al alta

- **WHEN** la persona crea hoy un plan cuya primera cuota es de hace dos años y no indica cuotas ya pagadas
- **THEN** las cuotas con vencimiento anterior al alta cuentan como pagadas y no generan movimientos
- **AND** el progreso refleja el número de cuotas anteriores al alta
- **AND** la próxima cuota es la primera con vencimiento igual o posterior al alta

#### Scenario: Cuotas pagadas fuera de rango

- **WHEN** la persona indica un número de cuotas ya pagadas igual o mayor que el total de cuotas
- **THEN** se muestra el error correspondiente y no se crea el plan
