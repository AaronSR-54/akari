# Proposal

## Why

La auditoría previa a la fase 2 dejó como riesgo residual principal el punto **S1**: IndexedDB guarda importes, conceptos y grupos en claro, y las copias exportadas son JSON legible, de modo que cualquier persona con acceso al perfil del navegador o al archivo descargado puede leer la vida financiera completa. Akari se abrirá a terceras personas, así que el cifrado en reposo debe existir antes de tratar datos reales.

## What Changes

- **Espacio local cifrado.** Cada fila de las tablas financieras se guarda como un sobre AES-GCM; solo quedan en claro los campos que Dexie necesita para indexar y ordenar (identificadores, fechas, tipo, divisa y referencias). Los importes, conceptos, notas, nombres y repartos quedan cifrados.
- **Contraseña local y clave de recuperación.** La primera vez se crea una contraseña que deriva una clave con PBKDF2-SHA-256 (600.000 iteraciones y salt aleatorio). La clave de datos es aleatoria y se envuelve con esa contraseña y con una clave de recuperación de un solo uso que se muestra al crearla.
- **Desbloqueo y bloqueo.** La clave vive solo en memoria. Hay pantalla de desbloqueo con error uniforme y espera creciente, bloqueo manual y bloqueo por inactividad; al bloquear se cierra el acceso a los datos y se propaga a las demás pestañas.
- **Migración conservadora.** Las instalaciones con datos en claro piden crear la contraseña y vuelven a cifrar todo en una transacción idempotente. Si algo falla, no se borra nada y el espacio sigue recuperable.
- **Copias cifradas.** La exportación se cifra con la contraseña local y un salt nuevo. La importación acepta el formato cifrado y el JSON legado, este último solo tras un aviso explícito. **BREAKING** para quien tenga copias antiguas: se aceptan, pero dejan de ser el formato por defecto.
- **Cambio de contraseña sin recifrar.** Se vuelve a envolver la clave de datos; las filas no se tocan.
- **Fuera de alcance:** cifrado de extremo a extremo o por campo en Supabase (la nube sigue recibiendo filas en claro), cifrado de la demo, app móvil y política de privacidad.

## Capabilities

### New Capabilities

- `producto/cifrado-local`: espacio cifrado en reposo, creación y desbloqueo de la contraseña local, clave de recuperación, bloqueo por inactividad, migración de datos existentes y cambio de contraseña.

### Modified Capabilities

- `producto/datos-locales`: la copia exportable pasa a estar cifrada por defecto, la importación acepta cifrado y legado con aviso, y el reinicio elimina también el espacio cifrado para volver a crear contraseña.
- `producto/acceso`: la compuerta exige desbloquear el espacio local antes de mostrar las rutas con datos, además de la sesión de nube o temporal.

## Impact

- **`packages/data`:** nuevo módulo de criptografía (KDF, envoltura de claves, sellado de filas), tabla `vault`, migración de esquema a la versión 7, `repositories`, `backup`, `lifecycle` y el motor de sincronización adaptados al sobre cifrado.
- **`apps/web`:** proveedor de bóveda, pantalla de desbloqueo y creación de contraseña, puerta de acceso, bloqueo por inactividad, ajustes de seguridad y textos de copia.
- **Supabase:** sin cambios de esquema ni de RLS. El motor descifra en memoria antes de empujar, así que la nube sigue en claro.
- **Dependencias:** ninguna nueva; WebCrypto nativa. Las pruebas necesitan un puente de `crypto.subtle` en jsdom.
- **Documentación:** `docs/desarrollo/cifrado-local.md`, arquitectura, desviaciones y puesta en marcha.
