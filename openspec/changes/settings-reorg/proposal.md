# Proposal

## Why

Ajustes ha crecido por acumulación: perfil, apariencia, pagos, cuenta y datos conviven en una sola lista larga; el estado de sincronización, la exportación y el cierre de sesión aparecen dos veces; y dos avisos permanentes compiten con el contenido. La pantalla no sigue la jerarquía del resto de la app (cabecera y tarjetas con sección) y cuesta encontrar cada ajuste.

Además, el modo demo solo se puede activar desde el entorno y, cuando está activo, no hay una salida visible: no hay «cerrar sesión» que devuelva a los datos reales.

## What Changes

- **Secciones con jerarquía visual.** Ajustes se divide en tarjetas con `SectionHeader`: Perfil y cuenta, Apariencia, Pagos, Almacenamiento, Datos y copia, y Privacidad.
- **Una sola fuente por control.** El estado y las acciones de la cuenta viven solo en la caja de identidad; exportar, importar, demo y borrado viven solo en Datos y copia. Se retiran las filas duplicadas del panel actual.
- **Perfil como cabecera de identidad.** Avatar, nombre, subtítulo, divisa principal y día de ingreso en campos de detalle, con la acción Editar en la cabecera de la tarjeta.
- **Apariencia y pagos separados.** El tema se elige con un `SelectPill` compacto dentro de Apariencia, como antes; el registro automático de pagos tiene su propia tarjeta. El control de navegación de escritorio desaparece de Ajustes.
- **Barra lateral por defecto.** El escritorio usa siempre la barra lateral y la cabecera superior queda como variante interna del shell para la navegación responsive y pruebas; una migración devuelve al lateral las instalaciones que tuvieran `header` guardado.
- **Datos y copia con filas de movimiento y zona de riesgo.** Exportar, importar, datos de ejemplo, modo demo y borrado local son filas dentro de una tarjeta, con icono circular, título, descripción y acción a la derecha, como el listado de movimientos. El borrado ocupa una fila con fondo destructivo y mantiene su confirmación.
- **Privacidad sin banner permanente.** El aviso de copia sin cifrar y la ausencia de cifrado de extremo a extremo pasan a una tarjeta compacta con enlace a desviaciones. El aviso de modo demo se mantiene, pero solo cuando la demo está activa.
- **Identidad en una caja adaptada.** Perfil y «Cuenta y sincronización» comparten una sola tarjeta: el perfil manda la cabecera y sus datos, y la cuenta aparece debajo en una franja separada por una línea, con estado, acciones y salida de demo integrados. No son dos tarjetas pegadas ni dos columnas enfrentadas.
- **Rejilla adaptable.** La caja de identidad ocupa el ancho completo; debajo, dos columnas con Apariencia y Pagos a la izquierda y Almacenamiento y Privacidad a la derecha, y «Datos y copia» a todo el ancho. En móvil, una sola columna en orden Perfil → Cuenta → Apariencia → Almacenamiento → Pagos → Privacidad → Datos.
- **Modo demo seleccionable desde Ajustes.** En desarrollo se puede activar o salir del modo demo desde la interfaz, sin tocar el entorno. La elección se guarda en el navegador y la app se recarga con la base aislada `akari-demo` o con la normal. `--no-demo` sigue forzando el apagado.
- **Salida visible del modo demo.** El aviso de Ajustes y la fila de datos ofrecen «Salir del modo demo», y la caja de identidad muestra «Cerrar sesión», que sale del modo demo y vuelve a la base normal sin borrar ni la demo ni los datos reales.
- **Sin cambios en los flujos de datos.** Se conservan las mismas acciones, guardas, confirmaciones, textos de estado y persistencia; los cambios de comportamiento se limitan a la selección y salida del modo demo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `desarrollo/modo-demo`: el modo demo se puede activar y desactivar desde Ajustes en desarrollo, la elección persiste en el navegador, `--no-demo` mantiene la precedencia y Ajustes y la caja de identidad ofrecen una salida visible.

## Impact

- `apps/web/src/components/pages/settings.tsx`: composición de la pantalla y rejilla.
- `apps/web/src/components/settings-identity-card.tsx`: la identidad reúne perfil y cuenta en una cabecera compacta más una fila de detalles, con las acciones de sesión integradas.
- `apps/web/src/components/settings-data-panel.tsx` y `settings-storage-cards.tsx`: se sustituyen por tarjetas por sección (`settings-appearance-card`, `settings-payments-card`, `settings-data-section`, `settings-privacy-card`, `settings-storage-card`).
- `apps/web/src/lib/demo-mode.ts`, `providers.tsx` y `cloud-provider.tsx`: modo demo resuelto en tiempo de ejecución y elección persistida.
- `apps/web/src/hooks/screens/use-demo-mode.ts` y `cloud-account-card.tsx`: activación y salida visibles.
- `test/apps/web/src/components/pages/settings.test.tsx`, `cloud-provider.test.tsx` y E2E de Ajustes.
- Sin cambios en `packages/*`, en la base de datos ni en la API.
