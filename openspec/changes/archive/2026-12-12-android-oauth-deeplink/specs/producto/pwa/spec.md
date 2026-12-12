# Spec Delta

## ADDED Requirements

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
