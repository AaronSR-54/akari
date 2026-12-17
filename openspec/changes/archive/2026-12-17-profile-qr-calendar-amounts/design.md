# Design

## Context

La tarjeta «Perfil» de Ajustes (`SettingsIdentityCard`) ya muestra la identidad y la acción «Editar», que abre `SettingsProfileDialog` y guarda con `updateProfilePreferences` (validación de nombre obligatorio y máximo 40 caracteres; sincronización remota a través de `CloudProvider`). La invitación de contacto propia vive hoy en `ContactInvitePanel`, dentro de `ContactsDialog` y `GroupAddMemberDialog`, y su estado lo gestiona `useContactsManager`: lee `Settings.contactCode`, lo genera con `generateContactCode` si falta y construye el token con `createContactInviteToken({ name, code })`.

Los calendarios de pagos (`PaymentCalendar` y `UpcomingCalendar`) pasan a `Calendar` un mapa `dayBadges` construido por `paymentDayBadges` en `apps/web/src/lib/payment-calendar.ts`. La etiqueta visual usa `formatMinor` y elimina los céntimos nulos, pero no compacta importes grandes; en las celdas estrechas un importe de cuatro cifras sobresale o se corta. `Calendar` pinta la etiqueta con `truncate` y un estilo menor cuando supera seis caracteres, pero sin garantizar que el texto quede contenido en el ancho de la celda.

## Goals / Non-Goals

**Goals:**

- Compartir la invitación de contacto propia entre la tarjeta de usuario de Ajustes, el modal de Contactos y el alta de miembro sin duplicar generación de código ni estado.
- Mostrar el QR y el código en la tarjeta de perfil y mantenerlos sincronizados con el nombre visible del perfil.
- Formatear en un único sitio el importe de las celdas del calendario de pagos, redondeando y compactando desde mil unidades y conservando el valor exacto en los textos accesibles y el detalle.
- Garantizar que la etiqueta de una celda del calendario no desborde su cuadrado.

**Non-Goals:**

- Sincronizar contactos o invitaciones con la nube; siguen siendo locales y el código sigue guardado en `Settings.contactCode`.
- Añadir una librería de QR nueva: se reutiliza `qrcode.react` y `ContactInvitePanel`.
- Cambiar el esquema de datos, migraciones o la forma en que `CloudProvider` sincroniza el perfil.
- Cambiar la edición existente de divisa e ingreso principal, el alta de contactos, la cámara o los estados de los días.
- Convertir divisas entre sí ni cambiar totales o listas fuera de la etiqueta visual de la celda.

## Decisions

### Un hook compartido para la invitación de contacto

Se extrae la lógica de invitación de `useContactsManager` a un hook headless `useContactInvite` en `apps/web/src/hooks/screens`. El hook lee `useSettings`, `useCloud` y `useData`, resuelve el nombre visible con `resolveProfileName` (con `'Mi cuenta'` como último recurso), asegura que `Settings.contactCode` exista y devuelve `displayName`, `code`, `invite` y `copyInvite`. `useContactsManager` lo compone con las operaciones de libreta; `useSettingsScreen` lo invoca para pasar la invitación a `SettingsIdentityCard`, que sigue siendo presentacional.

- **Por qué:** evita dos implementaciones del mismo código y token, y hace que la tarjeta de usuario pueda mostrar la invitación aunque el modal de Contactos no se haya abierto nunca.
- **Concurrencia:** la generación del código se centraliza en un helper con una promesa en curso compartida a nivel de módulo y claveada por el objeto de repositorios, de modo que si la tarjeta de perfil y un diálogo se montan a la vez solo se genere y persista un código. Si la escritura falla, la promesa se libera para reintentar. El código ya guardado nunca se regenera al cambiar el nombre.
- **Alternativa descartada:** duplicar el `useEffect` actual en la tarjeta de perfil. Generaría dos códigos distintos si ambas superficies se montan antes de que termine la primera escritura y dejaría un código visible distinto del persistido.

### La invitación se incorpora a la tarjeta de usuario

`SettingsIdentityCard` muestra solo un botón con el QR de contacto (`ContactQrPreview`) centrado en la tarjeta; al pulsarlo, `SettingsScreen` abre un modal «Tu invitación» con `ContactInvitePanel`, que reutiliza el detalle ya existente con el QR grande, el código numérico y la acción de copiar. No se elimina la tarjeta «Contactos», que sigue siendo el acceso a la libreta. Bajo el nombre se muestra un badge de estado de cuenta y sincronización con un detalle corto de cambios pendientes o última sincronización; los datos de la tarjeta se limitan a divisa principal, día de ingreso principal y correo solo si hay cuenta nube conectada, retirando subtítulo, bloques densos de cuenta/sincronización y pie informativo.

- **Por qué:** mantener la tarjeta ligera y reutilizar `ContactInvitePanel` como detalle único del QR legible en claro y oscuro, el código en monoespaciada y el copiado con confirmación.
- **Nombre editable:** se conserva la acción «Editar» que abre `SettingsProfileDialog`, sin añadir un segundo editor dentro de la tarjeta. Al guardar, `profileName` y la invitación se recalculan desde los datos vivos, así que el nombre accesible y el contenido del QR cambian sin recargar ni regenerar el código. Se añade una prueba que verifica esa propagación.
- **Ajustes en dos columnas:** la página usa `DetailColumns` (7/13) en escritorio con la tarjeta de perfil en la columna lateral fija y todos los apartados restantes apilados en una única columna derecha con `overflow-y-auto`; la raíz de la página se adapta al alto disponible del shell para que sea la columna derecha la que scrollee sin mover el perfil. En móvil las columnas se apilan y el scroll vuelve a la página. La tarjeta se compone en vertical para encajar en la columna estrecha.

### Formato compacto de importes de calendario

Se extrae un formateador puro en `apps/web/src/lib/payment-calendar.ts` que decide la etiqueta visual de cada importe según su magnitud, usando `minorDigits`/`factorFor` de `@akari/domain` para respetar divisas de 0, 2 y 3 decimales. Por debajo de 1000 unidades se mantiene la abreviatura actual (se omiten los céntimos nulos); desde 1000 se redondea y abrevia en miles (`1,2k`, `12k` con un decimal solo cuando aporta) y en millones (`1,2M`) a partir de un millón, normalizando el acarreo para no mostrar `1000k`. La divisa se conserva cuando la vista no usa `hideCurrency`; en el calendario compacto del resumen se elimina solo la parte de divisa, no la letra `k`/`M`.

- **Por qué:** es determinista y testeable sin medir el DOM, cubre todas las divisas y mantiene el texto corto incluso con importes de seis o siete cifras. La medición real en celdas variaba con la anchura y el número de divisas acumuladas.
- **Alternativa descartada:** mostrar `+999` a partir de cuatro cifras. Es más corto pero oculta la magnitud real y confunde un importe cercano a mil con uno de millones; la notación `k`/`M` comunica el orden de magnitud.
- **Alternativa descartada:** usar `Intl.NumberFormat` en notación compacta (`1,2 mil €`). En español produce etiquetas más largas que el ancho de la celda y varía entre entornos.

El valor exacto sigue en `ariaLabel`, en los `details` del tooltip y en `DaySummary`/detalle del día; solo cambia `label`. En `Calendar`, el contenedor de la etiqueta del día pasa a tener ancho acotado y `overflow-hidden`/`truncate` con `min-w-0`, de modo que, aun con varias divisas acumuladas en un mismo día, el texto nunca pinta fuera del cuadrado.

## Risks / Trade-offs

- **El importe redondeado de la celda difiere del exacto** → el lector de pantalla, el tooltip y el resumen del día muestran siempre el importe exacto con `formatMinor`; las pruebas fijan ambos valores.
- **Dos superficies montadas a la vez intentan generar el código** → promesa compartida por repositorios y persistencia en `Settings.contactCode`; prueba de montaje concurrente y de recarga.
- **La tarjeta de perfil crece en móvil** → composición en columna única con la invitación debajo de los datos; el QR mantiene tamaño legible y el panel conserva los tokens existentes.
- **Divisas sin decimales o con tres decimales** → los umbrales se calculan con `factorFor`/`minorDigits` y se cubren con pruebas de divisa de 0, 2 y 3 decimales.
- **El formato del símbolo varía según la divisa** → se reutiliza la salida de `formatMinor` para extraer el sufijo de divisa y se prueba EUR y USD además de la variante sin divisa.

## Migration Plan

No hay migración de datos ni cambio de esquema: `Settings.contactCode` ya existe y los importes se formatean al vuelo. En caso de rollback basta con revertir los cambios de UI y del formateador; los datos guardados siguen siendo compatibles.
