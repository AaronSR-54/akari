# Spec Delta

## MODIFIED Requirements

### Requirement: Estados de página del shell

El shell SHALL mostrar estados de carga, vacío, error y datos insuficientes sin romper la navegación disponible. El estado de carga SHALL ser la pantalla de carga de marca definida en este capability, tanto en el arranque como dentro del contenido.

#### Scenario: Error de una sección

- **WHEN** una sección no puede cargar sus datos
- **THEN** muestra un mensaje comprensible, una acción de reintento y mantiene la navegación principal operativa

#### Scenario: Carga inicial

- **WHEN** una vista está cargando sus datos
- **THEN** muestra la pantalla de carga integrada en el área de contenido, sin tapar la navegación ni bloquear la interacción del shell, y la sustituye por el contenido cuando está lista

## ADDED Requirements

### Requirement: Pantalla de carga de marca

El arranque y las cargas de contenido SHALL usar una pantalla de carga basada en el logo de akari, que anima la forma compacta `ı` con su punto hasta la forma expandida `akarı` con el punto final. La animación MUST respetar `prefers-reduced-motion` y MUST anunciarse como estado de carga.

#### Scenario: Secuencia del logo

- **WHEN** la pantalla de carga está visible
- **THEN** el punto bota en el suelo junto a la `ı`; en uno de esos botes la `ı` se tumba sobre él con un estiramiento al caer, el contacto aplasta el punto y devuelve la `ı` a su sitio con un rebote elástico; después la palabra «akar» crece desde la `ı` y el punto sigue botando como punto final de la marca
- **AND** mientras la carga continúe, la secuencia se repite en bucle: la palabra se recoge, el logo vuelve a la forma compacta y el punto vuelve a saltar

#### Scenario: Arranque

- **WHEN** la aplicación se abre por primera vez en una sesión o tras una recarga completa
- **THEN** el shell se monta bajo una capa a pantalla completa con la pantalla de carga, que permanece al menos el tiempo de la secuencia (unos 1,3 s) y se funde cuando IndexedDB y los ajustes están listos
- **AND** el shell no muestra la barra lateral con el modo o el nombre por defecto durante ese arranque

#### Scenario: Carga de contenido

- **WHEN** una vista espera datos locales que aún no están disponibles
- **THEN** muestra la pantalla de carga dentro del área de contenido, con un retardo breve para no parpadear en cargas instantáneas, y conserva la navegación operativa

#### Scenario: Navegación cliente

- **WHEN** la persona navega entre vistas con contenido ya cacheado
- **THEN** no se reproduce la pantalla de carga a pantalla completa; como mucho aparece la variante integrada mientras se resuelve la consulta

#### Scenario: Movimiento reducido

- **WHEN** el sistema pide `prefers-reduced-motion: reduce`
- **THEN** la pantalla de carga muestra el logo expandido estático, sin caída, rebote, crecimiento ni botes de espera, y sigue anunciando el estado de carga

#### Scenario: Error de almacenamiento

- **WHEN** falla la apertura del almacenamiento local
- **THEN** la pantalla de carga se retira y se muestra el estado de error con su acción de reintento, sin taparlo con la animación

#### Scenario: Accesibilidad

- **WHEN** la pantalla de carga está visible
- **THEN** el contenedor anuncia «Cargando contenido» como estado y el logo animado queda oculto a los lectores de pantalla
