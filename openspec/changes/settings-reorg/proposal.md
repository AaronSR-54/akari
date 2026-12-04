# Proposal

## Why

Ajustes ha crecido por acumulación: perfil, apariencia, pagos, cuenta y datos conviven en una sola lista larga; el estado de sincronización, la exportación y el cierre de sesión aparecen dos veces; y dos avisos permanentes compiten con el contenido. La pantalla no sigue la jerarquía del resto de la app (cabecera y tarjetas con sección) y cuesta encontrar cada ajuste.

Además, el modo demo solo se puede activar desde el entorno y, cuando está activo, no hay una salida visible: no hay «cerrar sesión» que devuelva a los datos reales.

## What Changes

- **Secciones con jerarquía visual.** Ajustes se divide en tarjetas independientes con `SectionHeader`: Perfil, Apariencia, Pagos, Cuenta y sincronización, Almacenamiento, Datos y copia, y Privacidad.
- **Una sola fuente por control.** El estado y las acciones de la cuenta viven solo en la tarjeta de cuenta; exportar, importar, demo y borrado viven solo en Datos y copia. Se retiran las filas duplicadas del panel actual.
- **Perfil como tarjeta de identidad.** Avatar, nombre, subtítulo, divisa principal y día de ingreso en campos de detalle, con la acción Editar en la cabecera de la tarjeta.
- **Apariencia y pagos separados.** Tema y navegación de escritorio pasan a controles segmentados dentro de Apariencia; el registro automático de pagos tiene su propia tarjeta.
- **Datos y copia con filas de movimiento y zona de riesgo.** Exportar, importar, datos de ejemplo, modo demo y borrado local son filas dentro de una tarjeta, con icono circular, título, descripción y acción a la derecha, como el listado de movimientos. El borrado lleva icono y título en tono destructivo y mantiene su confirmación.
- **Privacidad sin banner permanente.** El aviso de copia sin cifrar y la ausencia de cifrado de extremo a extremo pasan a una tarjeta compacta con enlace a desviaciones. El aviso de modo demo se mantiene, pero solo cuando la demo está activa.
- **Identidad en dos tarjetas alineadas.** Perfil y «Cuenta y sincronización» siguen siendo dos tarjetas independientes, una al lado de la otra en escritorio y apiladas en móvil. Comparten altura para que la fila quede nivelada, sin fusionarlas en una sola caja.
- **Rejilla adaptable.** En escritorio, dos columnas con Perfil y Pagos a la izquierda y Cuenta y Almacenamiento/Privacidad a la derecha; «Datos y copia» ocupa el ancho completo. En móvil, una sola columna en orden Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos.
- **Modo demo seleccionable desde Ajustes.** En desarrollo se puede activar o salir del modo demo desde la interfaz, sin tocar el entorno. La elección se guarda en el navegador y la app se recarga con la base aislada `akari-demo` o con la normal. `--no-demo` sigue forzando el apagado.
- **Salida visible del modo demo.** La tarjeta de cuenta y el aviso de Ajustes muestran «Salir del modo demo», que devuelve a la base normal sin borrar ni la demo ni los datos reales.
- **Sin cambios en los flujos de datos.** Se conservan las mismas acciones, guardas, confirmaciones, textos de estado y persistencia; los cambios de comportamiento se limitan a la selección y salida del modo demo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `desarrollo/modo-demo`: el modo demo se puede activar y desactivar desde Ajustes en desarrollo, la elección persiste en el navegador, `--no-demo` mantiene la precedencia y Ajustes y la tarjeta de cuenta ofrecen una salida visible.

## Impact

- `apps/web/src/components/pages/settings.tsx`: composición de la pantalla y rejilla.
- `apps/web/src/components/settings-profile-card.tsx` y `cloud-account-card.tsx`: nueva jerarquía visual del perfil y tarjeta de cuenta con altura completa para nivelar la fila de identidad.
- `apps/web/src/components/settings-data-panel.tsx` y `settings-storage-cards.tsx`: se sustituyen por tarjetas por sección (`settings-appearance-card`, `settings-payments-card`, `settings-data-section`, `settings-privacy-card`, `settings-storage-card`).
- `apps/web/src/lib/demo-mode.ts`, `providers.tsx` y `cloud-provider.tsx`: modo demo resuelto en tiempo de ejecución y elección persistida.
- `apps/web/src/hooks/screens/use-demo-mode.ts` y `cloud-account-card.tsx`: activación y salida visibles.
- `test/apps/web/src/components/pages/settings.test.tsx`, `cloud-provider.test.tsx` y E2E de Ajustes.
- Sin cambios en `packages/*`, en la base de datos ni en la API.
