# Design

## Context

Ver `proposal.md` — Why. Los avisos no se almacenan: `buildNotifications` los deriva en cada lectura de cuentas, movimientos, recurrencias, cuotas, grupos y liquidaciones. El único estado persistido hoy es `settings.seenNotificationIds`, que solo controla el indicador de la campana y se marca al abrir el panel. El panel es un componente de `apps/web` (`apps/web/src/components/shell/notifications-panel.tsx`) que recibe la lista ya calculada por `useNotifications`.

## Goals / Non-Goals

**Goals:**

- Vaciar la bandeja de forma persistente sin borrar ni alterar datos financieros.
- Mantener el indicador de la campana y el comportamiento de «visto» actuales.
- Integrar el disco del icono con el fondo elevado y semitransparente del panel.

**Non-Goals:**

- No se guardan copias de los avisos ni se crea un historial de notificaciones.
- No se añaden notificaciones nuevas ni se cambia su cálculo, orden o plazos.
- No hay cambios de esquema, sincronización ni SQL.

## Decisions

### Identificadores descartados en los ajustes locales

Se añade `dismissedNotificationIds?: string[]` a `Settings` y `buildNotifications` recibe `dismissedIds` para excluir esos identificadores antes de devolver la lista. La lista se recorta a los 200 identificadores más recientes, igual que `seenNotificationIds` se recorta a 100.

Alternativas descartadas:

- **Marca temporal de limpieza** (`notificationsClearedAt`): ocultaría también avisos futuros ya conocidos y volvería a mostrar los pasados si el reloj retrocede; los identificadores expresan mejor «este aviso ya no me interesa».
- **Filtrar los avisos vistos**: al abrir el panel se marcan todos como vistos, así que la bandeja se vaciaría sola al abrir y se perdería el comportamiento actual de la campana.
- **Borrar los datos de origen**: los avisos son derivados y borrar movimientos o pagos alteraría las finanzas.

Un identificador descartado vuelve a mostrarse solo cuando cambia su identidad (nueva fecha de ocurrencia, importe de liquidación distinto o actividad nueva), que es el comportamiento esperado de una bandeja limpia.

### Limpieza desde la cabecera del panel

El panel recibe `onClear`, que el shell conecta a un nuevo `useClearNotifications`. El botón se coloca en la fila de cabecera, a la izquierda de la ✕, con el texto visible «Limpiar» y nombre accesible «Limpiar notificaciones». Solo se muestra cuando `notifications` tiene elementos. Al limpiar se persisten todos los identificadores visibles y el panel se queda abierto mostrando su estado vacío; no se cierra para que la persona vea el resultado.

El hook reutiliza `repositories.settings.update` y combina los identificadores nuevos con los ya descartados, sin duplicados y recortando al final. También marca como vistos los identificadores limpiados para que la campana no conserve un contador obsoleto si el marcado al abrir no llegó a completarse.

### Fondo del icono

El disco del icono de cada fila usa `bg-surface-sunken`, el mismo fondo que los discos de icono de la navegación lateral y del detalle de grupo. En claro queda un disco beige sobre las filas blancas y en oscuro un disco más profundo; en ambos casos el icono se lee, en lugar de desaparecer sobre una superficie del mismo color.

## Risks / Trade-offs

- **Un pago vencido limpiado deja de avisar en la campana** → se documenta que la limpieza es una decisión explícita de la persona; el pago sigue visible en `/pagos`, `/recurrentes` y `/cuotas`, y la campana vuelve a avisar en la siguiente ocurrencia con fecha distinta.
- **Crecimiento del objeto de ajustes** → recorte a 200 identificadores y escritura única por limpieza.
- **Cambio de aspecto del icono en filas con fondo de estado** → el 90 % de superficie elevada deja pasar el tono de la fila lo justo para mantener el contraste del icono; se revisa en claro y oscuro y se cubre con prueba de componente.

## Migration Plan

No hay migración: el campo es opcional y los ajustes se leen con `defaultSettings` como base. Desplegar el cambio no altera datos existentes y revertirlo solo deja de leer el campo, que se ignora sin efecto.

## Open Questions

Ninguna.
