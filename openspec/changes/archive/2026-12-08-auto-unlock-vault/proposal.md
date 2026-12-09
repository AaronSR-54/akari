# Proposal

## Why

El espacio local cifrado pide demasiadas claves para un flujo que ya está protegido por la sesión de Supabase: crear contraseña, confirmarla, guardar una clave de recuperación, desbloquear al recargar y bloquear por inactividad. Esas pantallas interrumpen el uso normal y duplican una puerta que la persona ya ha cruzado al iniciar sesión.

## What Changes

- **Sin contraseña local**: el espacio cifrado se crea solo la primera vez y se abre automáticamente al arrancar. Desaparecen las pantallas de creación, desbloqueo, clave de recuperación, cambio de contraseña, bloqueo manual y bloqueo por inactividad.
- **Cifrado local intacto**: los datos siguen cifrados en IndexedDB. La clave de datos se envuelve con una clave de dispositivo no exportable guardada en IndexedDB, así que no hay clave que recordar.
- **Sin clave de recuperación**: no se genera, no se muestra y no se acepta ninguna clave antigua.
- **Sin migración visible**: un espacio creado con la versión anterior se descarta al abrir y se crea un vault nuevo con clave de dispositivo; no aparece ninguna pantalla de clave. Los datos locales antiguos se pierden y se pueden volver a bajar de Supabase.
- **Copias de seguridad**: la exportación e importación mantienen su propia contraseña de copia, porque el archivo sale del dispositivo y es independiente del vault local.
- **Reinicio**: reiniciar el espacio elimina el vault y su clave de dispositivo; la siguiente apertura crea uno nuevo sin pedir nada.
- **Logo de carga uniforme**: el logo de la pantalla de carga conserva el mismo tamaño en el arranque y dentro del contenido, sin cambiar su animación.
- **Avisos**: la bandeja se limpia desde la cabecera del panel y los discos de icono usan el fondo hundido, sin el enlace «Ver todos los pagos».
- **Separación y carruseles**: todas las pantallas comparten la separación del Resumen y los carruseles de escritorio paginan con el gesto horizontal del trackpad.
- **Calendarios y columnas**: todos los calendarios comparten el fondo hundido con padding y el tamaño de Pagos, salvo el rango de Movimientos, algo más alto; las pantallas con panel lateral, incluido el detalle de cuenta, usan la proporción `7fr`/`13fr`. El detalle de pagos anima el cambio de altura entre calendario y lista.
- **Ajustes por secciones**: la pantalla se reorganiza en tarjetas —Perfil y cuenta, Apariencia, Pagos, Almacenamiento, Datos y copia y Privacidad—, con una sola fuente por control, una zona de riesgo separada y la barra lateral como navegación de escritorio por defecto.
- **Modo demo desde Ajustes**: en desarrollo se puede activar y salir del modo demo desde la interfaz, con persistencia en el navegador y salida visible en el aviso y en la caja de identidad.
- **Balance del mes alternable**: el widget del resumen muestra tres movimientos recientes y la cifra principal del balance se puede cambiar entre neto, ingresos, gastos y gasto estimado, manteniendo el saldo total estimado como pie.
- **Nube en los worktrees**: los worktrees enlazan `apps/web/.env.local` desde el checkout principal para que Supabase quede configurado por defecto.

## Capabilities

### New Capabilities

<!-- Ninguna: se modifica el cifrado local existente. -->

### Modified Capabilities

- `producto/cifrado-local`: el vault se crea y desbloquea solo con una clave de dispositivo; se eliminan la contraseña local, la clave de recuperación, el bloqueo y el cambio de contraseña.
- `producto/acceso`: la compuerta ya no exige desbloquear el espacio local; la sesión de Supabase o la sesión temporal siguen siendo la única puerta.
- `producto/datos-locales`: el reinicio recrea el vault automáticamente y las copias usan una contraseña propia de la copia.
- `producto/avisos`: limpieza persistente de la bandeja, sin enlace de salida y con discos de icono visibles.
- `producto/componentes`: tamaño compacto único del calendario, sin variantes que estiren la rejilla.
- `producto/shell-web`: separación cabecera-contenido única y tamaño de logo de carga unificado.
- `producto/dashboard-hero` y `producto/estadisticas`: carruseles de escritorio con gesto horizontal de trackpad; el widget de balance muestra tres movimientos y alterna sus métricas.
- `desarrollo/modo-demo`: selección y salida del modo demo desde Ajustes, con persistencia en el navegador y `--no-demo` con precedencia.

## Impact

- `packages/data`: nuevo formato de vault v2 con clave de dispositivo, creación y migración; se retiran `createVault`, `rewrapPasscode` y `updateAutoLock`.
- `apps/web`: proveedor y compuerta del vault, ajustes reorganizados sin bloqueo ni cambio de contraseña, panel de avisos, separación del shell, hero de Pagos, carruseles y textos de onboarding y almacenamiento.
- `apps/web`: nuevas tarjetas de Ajustes (identidad, apariencia, pagos, almacenamiento, privacidad y datos), resolución del modo demo en tiempo de ejecución y su control.
- `packages/data`: la migración v7 añade la bóveda y normaliza `shellMode` a `sidebar`.
- `scripts/kan-sync.mjs` y `scripts/worktree-ports.mjs`: enlazan `apps/web/.env.local` desde el checkout principal al crear o arrancar un worktree.
- Pruebas de criptografía, proveedor, compuerta, ajustes y E2E de acceso.
- Sin cambios en Supabase, SQL, Dexie, copias JSON ni grupos.
