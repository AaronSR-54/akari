# producto/pwa Specification

## Purpose

Define cómo akari se instala y se abre como aplicación en iOS, Android y escritorio, cómo mantiene el shell disponible sin conexión y cómo se comporta dentro del contenedor nativo.

## Requirements

### Requirement: Instalación como aplicación

La aplicación SHALL exponer un manifest en `/manifest.webmanifest` con nombre, nombre corto, descripción, `start_url` y `scope` en `/`, `display: standalone`, idioma `es`, color de tema y de fondo, y SHALL declarar iconos de 192 y 512 px y una variante maskable. El documento raíz SHALL declarar `viewport-fit=cover`, `theme-color` para tema claro y oscuro y un icono de Apple.

#### Scenario: Manifest disponible

- **WHEN** se solicita `/manifest.webmanifest`
- **THEN** responde con un manifest válido que declara nombre, `start_url`, `scope`, `display: standalone`, idioma y colores
- **AND** el documento HTML enlaza ese manifest

#### Scenario: Iconos de instalación

- **WHEN** se revisa el manifest
- **THEN** incluye un icono de 192 px, uno de 512 px y una variante maskable
- **AND** la aplicación sirve un icono de Apple para añadir a la pantalla de inicio en iOS

#### Scenario: Apertura desde la pantalla de inicio

- **WHEN** la persona abre akari desde el icono instalado
- **THEN** la aplicación se muestra en modo `standalone`, sin la barra del navegador
- **AND** conserva las rutas y los datos locales del dispositivo

#### Scenario: Instalación en iOS

- **WHEN** la persona añade akari a la pantalla de inicio desde Safari
- **THEN** el icono y el nombre que aparecen son los de akari
- **AND** al abrirla se usa el mismo shell que en el navegador

### Requirement: Shell disponible sin conexión

La aplicación SHALL registrar un service worker en producción que precargue el shell y sus assets, y SHALL servir las navegaciones con red primero y respaldo en caché. El shell y las pantallas ya visitadas SHALL seguir abriéndose sin conexión con los datos locales; una pantalla no visitada MAY no estar disponible. MUST NOT cachear peticiones a Supabase ni respuestas de origen distinto.

#### Scenario: Recarga sin conexión tras la primera visita

- **WHEN** la persona ha abierto la app y después pierde la conexión y recarga
- **THEN** el shell se abre desde la caché y los datos locales siguen visibles
- **AND** no aparece una página de error del navegador

#### Scenario: Navegación a una pantalla visitada sin conexión

- **WHEN** la persona navega sin conexión a una pantalla que ya había abierto
- **THEN** la pantalla se muestra con sus datos locales

#### Scenario: Datos creados sin conexión

- **WHEN** la persona crea un movimiento mientras no hay red
- **THEN** el movimiento se guarda en IndexedDB y aparece en la interfaz
- **AND** sigue disponible al recargar sin conexión

#### Scenario: Peticiones a la nube

- **WHEN** la sincronización con Supabase realiza una petición
- **THEN** el service worker no guarda esa respuesta en la caché de la aplicación

### Requirement: Actualización de la caché

El service worker SHALL versionar sus cachés, eliminar las versiones anteriores al activarse y servir la versión nueva sin exigir que la persona borre los datos del navegador. MUST NOT eliminar IndexedDB, el vault ni los ajustes locales. Si un recurso opcional no se puede precargar, el resto del shell SHALL seguir disponible.

#### Scenario: Nueva versión publicada

- **WHEN** se publica una versión nueva y la persona recarga la app
- **THEN** el service worker nuevo se activa y elimina las cachés anteriores
- **AND** las cuentas, movimientos y ajustes locales se conservan

#### Scenario: Fallo parcial de precarga

- **WHEN** uno de los recursos opcionales no se puede descargar durante la instalación del service worker
- **THEN** el resto del shell sigue sirviéndose desde la caché o desde la red
- **AND** la app no queda bloqueada

### Requirement: Acción de instalación en Ajustes

La ruta `/ajustes` SHALL mostrar una tarjeta «Aplicación» con la acción «Instalar app» cuando el navegador permita instalar. En iOS SHALL explicar el flujo Compartir → Añadir a inicio; si la app ya está instalada o se ejecuta como app nativa SHALL indicarlo sin ofrecer el prompt web; si el navegador no permite instalar SHALL explicar cómo hacerlo desde su menú. MUST NOT mostrar un botón que no ejecute ninguna acción.

#### Scenario: Instalación desde Android o Chrome

- **WHEN** el navegador emite `beforeinstallprompt` y la persona pulsa «Instalar app»
- **THEN** se abre el diálogo de instalación del navegador
- **AND** al aceptar, la tarjeta indica que la app ya está instalada

#### Scenario: Instalación en iOS

- **WHEN** la persona abre Ajustes desde Safari en iOS
- **THEN** la tarjeta muestra las instrucciones Compartir → Añadir a inicio
- **AND** no muestra un botón de instalación que iOS no puede atender

#### Scenario: App ya instalada

- **WHEN** la app se ejecuta en modo `standalone`
- **THEN** la tarjeta indica que ya está instalada y no muestra la acción de instalar

#### Scenario: App nativa

- **WHEN** la app se ejecuta dentro del contenedor nativo
- **THEN** la tarjeta no ofrece la instalación web y explica que ya se usa como aplicación

#### Scenario: Navegador sin instalación directa

- **WHEN** el navegador no emite `beforeinstallprompt` ni es iOS
- **THEN** la tarjeta explica cómo instalar la app desde el menú del navegador
- **AND** no deja un botón deshabilitado sin explicación

### Requirement: Ejecución en contenedor nativo

La app nativa SHALL cargar la URL desplegada de akari, usar el mismo shell y los mismos datos locales del dispositivo, respetar las áreas seguras y manejar el botón atrás de Android: SHALL retroceder en el historial cuando sea posible y salir solo en la raíz. MUST NOT usar una base de datos distinta ni duplicar pantallas.

#### Scenario: Apertura de la app nativa

- **WHEN** la persona abre la app instalada desde Android o iOS
- **THEN** carga la misma aplicación que la versión web
- **AND** los datos guardados en el dispositivo siguen disponibles

#### Scenario: Áreas seguras del dispositivo

- **WHEN** la app se abre en un dispositivo con notch o barra de gestos
- **THEN** la navegación y el contenido respetan las áreas seguras y no quedan ocultos

#### Scenario: Botón atrás de Android

- **WHEN** la persona pulsa el botón atrás en una pantalla con historial
- **THEN** la app retrocede a la pantalla anterior
- **AND** en la pantalla raíz sale de la aplicación

### Requirement: Retorno por deep link en el contenedor nativo

El contenedor nativo SHALL declarar un esquema propio y SHALL entregar a la aplicación web las direcciones que lo abren, tanto con la app en primer plano como recién abierta, sin sustituir la aplicación por una página web.

#### Scenario: Apertura en caliente

- **WHEN** el sistema entrega a la app una dirección con su esquema propio mientras está abierta
- **THEN** la aplicación web recibe esa dirección y actúa conforme a ella
- **AND** el WebView no navega fuera de la app

#### Scenario: Arranque en frío

- **WHEN** la app se abre porque el sistema le entrega una dirección con su esquema propio y el proceso no estaba en marcha
- **THEN** la aplicación web recibe esa dirección al arrancar
- **AND** el arranque se completa en la misma app, con sus datos locales

#### Scenario: Dirección ajena al esquema

- **WHEN** llega una dirección que no usa el esquema propio o no corresponde a un flujo conocido
- **THEN** la app la ignora y sigue funcionando con normalidad

### Requirement: Proyecto nativo regenerable con el esquema registrado

El esquema propio SHALL quedar registrado por un paso reproducible del flujo nativo, de modo que regenerar el proyecto Android o iOS a partir del repositorio conserve el retorno por deep link. MUST NOT depender de carpetas nativas versionadas.

#### Scenario: Regeneración del proyecto nativo

- **WHEN** se borra `apps/web/android/` y se vuelve a generar con los comandos del proyecto
- **THEN** el paso reproducible vuelve a registrar el esquema propio
- **AND** el acceso con Google sigue devolviendo el control a la app
