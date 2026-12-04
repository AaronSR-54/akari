# Proposal

## Why

Ajustes ha crecido por acumulación: perfil, apariencia, pagos, cuenta y datos conviven en una sola lista larga; el estado de sincronización, la exportación y el cierre de sesión aparecen dos veces; y dos avisos permanentes compiten con el contenido. La pantalla no sigue la jerarquía del resto de la app (cabecera y tarjetas con sección) y cuesta encontrar cada ajuste.

## What Changes

- **Secciones con jerarquía visual.** Ajustes se divide en tarjetas independientes con `SectionHeader`: Perfil, Apariencia, Pagos, Cuenta y sincronización, Almacenamiento, Datos y copia, y Privacidad.
- **Una sola fuente por control.** El estado y las acciones de la cuenta viven solo en la tarjeta de cuenta; exportar, importar, demo y borrado viven solo en Datos y copia. Se retiran las filas duplicadas del panel actual.
- **Perfil como tarjeta de identidad.** Avatar, nombre, subtítulo, divisa principal y día de ingreso en campos de detalle, con la acción Editar en la cabecera de la tarjeta.
- **Apariencia y pagos separados.** Tema y navegación de escritorio pasan a controles segmentados dentro de Apariencia; el registro automático de pagos tiene su propia tarjeta.
- **Datos y copia con zona de riesgo.** Exportar e importar comparten grupo; los datos de ejemplo y el borrado local se separan, y el borrado queda visualmente marcado como destructivo y con confirmación.
- **Privacidad sin banner permanente.** El aviso de copia sin cifrar y la ausencia de cifrado de extremo a extremo pasan a una tarjeta compacta con enlace a desviaciones. El aviso de modo demo se mantiene, pero solo cuando la demo está activa.
- **Rejilla adaptable.** En escritorio, dos columnas con las tarjetas de contenido a la izquierda y cuenta, almacenamiento y privacidad a la derecha; en móvil, una sola columna en orden Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos.
- **Sin cambios de comportamiento.** Se conservan las mismas acciones, guardas, confirmaciones, textos de estado y persistencia; solo cambia su ubicación y presentación. No se añaden ajustes nuevos ni se toca `domain`, `data` ni `ui`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. `.openspec.yaml` declara `skip_specs: true`: es una reorganización visual sin cambios de comportamiento observable.

## Impact

- `apps/web/src/components/pages/settings.tsx`: composición de la pantalla y rejilla.
- `apps/web/src/components/settings-profile-card.tsx`: nueva jerarquía visual del perfil.
- `apps/web/src/components/settings-data-panel.tsx` y `settings-storage-cards.tsx`: se sustituyen por tarjetas por sección (`settings-appearance-card`, `settings-payments-card`, `settings-data-card`, `settings-privacy-card`, `settings-storage-card`).
- `test/apps/web/src/components/pages/settings.test.tsx`: estructura, secciones y controles nuevos.
- `e2e/questions-settings.spec.ts`: localizadores de tema, navegación y acciones en su nueva ubicación.
- Sin cambios en `packages/*`, en la base de datos ni en la API.
