# Desviaciones y alcance diferido

Este documento registra las diferencias entre el diseño aprobado (`docs/diseno/`) y la implementación web actual. Ninguna desviación cambia el diseño: son fases posteriores o límites explícitos de esta entrega.

## 1. Cifrado y contraseña local

- **Diseño:** la base local se cifra con una contraseña (M02/M03) y no hay recuperación remota.
- **Implementación:** IndexedDB cifrada por fila con AES-GCM, contraseña local con PBKDF2, clave de recuperación, bloqueo por inactividad y copias cifradas. El detalle está en [Cifrado local](./cifrado-local.md).
- **Consecuencia:** el administrador de Supabase sigue pudiendo leer los datos sincronizados: no hay cifrado de extremo a extremo. Los identificadores, fechas y relaciones cuenta/grupo quedan legibles en IndexedDB; los importes, conceptos, nombres y repartos no.
- **Rollback:** una versión anterior no puede leer filas cifradas. Volver atrás exige restaurar una copia exportada antes de la migración.
- **Cierre:** el cifrado de extremo a extremo, el cifrado de la demo y la app móvil quedan para changes posteriores.

## 2. Sincronización

- **Diseño:** nube opcional, tiempo real, conflictos y modo sin conexión (M04, M17, W06).
- **Implementación:** cuenta opcional con Supabase Auth, sincronización local-first por usuario y resolución «el cambio local pendiente gana». Sin tiempo real por websockets: se sincroniza al iniciar sesión, al cambiar datos, al recuperar el foco, al volver la conexión, cada 60 s si hay pendientes y a mano.
- **Consecuencia:** la app sigue funcionando sin conexión y sin cuenta; el estado «sin conexión» del panel de cuenta ya tiene datos reales. No hay fusión por campo, historial de versiones ni grupos compartidos entre usuarios.
- **Cierre:** el tiempo real, la fusión de conflictos y la colaboración entre usuarios quedan para changes posteriores.

## 3. App móvil

- **Diseño:** 19 pantallas móviles, widgets y notificaciones nativas (M01–M19).
- **Implementación:** web responsive hasta 390 px, instalable como PWA con manifest, iconos y shell sin conexión. La app nativa se prepara como contenedor Capacitor de la URL desplegada, no como React Native; las carpetas `android/` e `ios/` se generan y no se versionan.
- **Consecuencia:** la app se puede añadir a la pantalla de inicio y abrir sin la barra del navegador; la navegación móvil web reutiliza TabBar inferior. El contenedor nativo sigue siendo un WebView de la misma app, así que no hay notificaciones del sistema, widgets ni una base de datos distinta. El primer arranque nativo necesita red y Apple puede rechazar un wrapper web (guía 4.2).
- **Cierre:** una app React Native con `apps/mobile`, reutilizando `packages/tokens`, `packages/ui` y `packages/domain`, queda para un change posterior.

## 4. Invitaciones y permisos remotos

- **Diseño:** invitaciones pendientes y roles Admin/Editor/Lectora en cuentas conjuntas (M14).
- **Implementación:** los grupos tienen miembros y roles locales; Supabase aísla los datos por usuario y todavía no hay invitaciones ni grupos compartidos entre cuentas.
- **Consecuencia:** cualquier persona con acceso al navegador puede cambiar roles desde la administración local. Los datos se sincronizan entre dispositivos del mismo usuario, no entre personas distintas.
- **Cierre:** llegará con un change de grupos compartidos e invitaciones.

## 5. Divisas

- **Diseño:** gasto grupal con conversión a la divisa de cobro usando el tipo del día.
- **Implementación:** el tipo de cambio se introduce manualmente al crear el gasto y se guarda con él; no se consulta un proveedor de tipos. Los totales del dashboard se agrupan por divisa y no se convierten.
- **Consecuencia:** no hay tipos en vivo ni suma multdivisa automática.
- **Cierre:** integrar un proveedor de tipos si el producto lo requiere; la spec ya exige conservar el tipo aplicado.

## 6. Copia de seguridad

- **Diseño:** exportación de copia cifrada (M17/W06).
- **Implementación:** JSON legible, con `schemaVersion` y advertencia de que no está cifrado. Importación validada y atómica.
- **Consecuencia:** el archivo debe tratarse como sensible.
- **Cierre:** el cifrado de la copia se añadirá con el cifrado local.

## 7. Notificaciones y avisos

- **Diseño:** bandeja de avisos (M15) y notificaciones push.
- **Implementación:** panel desplegable en la web, anclado a la campana del shell, con pagos próximos y cuotas vencidas (saldo de la cuenta y cobertura), actividad reciente de cuentas conjuntas con autor, y liquidaciones pendientes o recibidas del perfil «Marta». Cada aviso es un enlace: los pagos abren su cuota o recurrencia, las cuentas y liquidaciones abren su detalle y el pie ofrece «Ver todos los pagos». El gasto o la cuota se registra desde el detalle. Los movimientos de cuentas conjuntas guardan su autor (`memberId`, esquema v3) y la campana cuenta solo avisos no vistos, que se marcan al abrir el panel. Sin push.
- **Motivo:** el diseño congelado no define el panel web; se implementa con el contenido que ya promete la spec de finanzas personales y la atribución local disponible.
- **Consecuencia:** no hay identidad real (el perfil es «Marta»), no se avisa de cuentas personales o depósitos, no hay estado de leído por aviso individual y las liquidaciones solo cubren grupos donde Marta es miembro. El registro se hace desde el detalle con toast y actualización en vivo; el aviso ya no paga al pulsarlo.
- **Cierre:** app móvil + backend de notificaciones para push, identidad y bandeja nativa.

## 8. Fechas

- **Diseño:** formato `dd mmm aaaa`.
- **Implementación:** campos `type="date"` nativos; el navegador decide el formato de entrada. Las fechas mostradas en listas y detalles usan `date-fns` con locale `es`.
- **Consecuencia:** el control de entrada puede verse en formato del sistema operativo.
- **Cierre:** sustituir por un date picker propio si se exige paridad exacta.

## 9. Iconos

- **Diseño:** ocho iconos `Icon/*` exportados en SVG desde FigCraft.
- **Implementación:** componentes SVG con la geometría documentada (24 × 24, trazo 1,75, extremos redondeados).
- **Consecuencia:** si el SVG original difiere en algún trazo, prevalece la geometría documentada hasta una revisión visual conjunta.
- **Cierre:** sustituir los paths por los SVG exportados cuando estén disponibles.

## 10. Autenticación y backend

- **Diseño:** el canvas menciona autenticación y sincronización; F3/F4 no diseñan pantallas de login.
- **Implementación:** no hay login, sesión, API ni pagos. Todo es local.
- **Cierre:** cambio de backend con su propio diseño y specs.

## 11. Pantallas no incluidas en esta entrega

Quedan fuera, además de las superficies nativas: la creación de planes de plazos desde la UI (se muestran y registran cuotas sobre planes existentes), el panel de avisos, la gestión de invitaciones y la red de amistades. La app móvil las abordará junto con su cambio de implementación.

## 12. Hero del resumen (change `rediseno-dashboard-hero`)

- **Diseño:** `W01` abre con tres `StatCard` y muestra «Gastos por semana» como gráfico de barras en la columna derecha.
- **Implementación:** el saldo total sigue sobre el lienzo, sin caja, a la izquierda, y a la derecha la evolución del saldo durante el mes, también fuera de tarjeta, empezando en el cierre del mes anterior como primer punto, seguido del día 1; el detalle identifica ese cierre y no hay una etiqueta fija con la fecha. Cada ingreso sube la línea y cada gasto la baja; la gráfica no lleva título, pie ni referencias visibles, y permite recorrer cada día con el puntero o el teclado para ver sus movimientos y el saldo tras ese día. Debajo, «Balance del mes» muestra el neto con signo y color (verde positivo, rojo negativo) y el saldo total estimado a fin de mes como única línea de pie. La gráfica y el widget de balance/movimientos comparten la columna derecha del hero, que fija la altura; próximas cuotas ocupa la izquierda y ambas columnas terminan a la misma altura. El widget alterna balance y movimientos sin cambiar de alto, y la tarjeta de balance conserva la unión con la gráfica, sin borde superior y con sombra superior sutil. Se han retirado el gráfico semanal y el `ChartArea` del resumen.
- **Motivo:** el saldo y su evolución mensual responden mejor a la planificación que un neto semanal; los gastos hacia abajo y los ingresos hacia arriba hacen legible el efecto de cada movimiento, y el saldo total estimado añade contexto sin competir con el hero.
- **Consecuencia:** la composición actual no coincide con el frame `W01` aprobado. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`, y la desviación queda registrada aquí.
- **Reloj real:** la app usa la fecha real del dispositivo y siembra los datos de ejemplo relativos a ese día, con tres meses de historial, para que la base y la proyección se vean coherentes. Para demos y E2E se puede fijar una fecha con `NEXT_PUBLIC_AKARI_NOW`, documentado en `puesta-en-marcha.md`.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/dashboard-hero`.

## 13. Cómo registrar una desviación nueva

1. Describe el comportamiento diseñado y el implementado.
2. Indica el motivo, la consecuencia para la persona usuaria y el cambio que la cerrará.
3. Enlaza la spec afectada.
4. Si la desviación cambia el comportamiento esperado, actualiza la spec `producto/*` en el mismo cambio; si solo es una fase, mantén la spec y anota aquí el aplazamiento.

## 14. Desenfoque del fondo en overlays (change `difuminar-fondo-modales`)

- **Diseño:** el scrim de modales y hojas se define solo por color (`overlay/scrim`) con opacidad 40–60 %; no se especifica desenfoque.
- **Implementación:** el scrim atenúa el fondo con `overlay/scrim` al 50 % y añade `backdrop-filter: blur(4px)`.
- **Motivo:** la tarjeta `wgqrx4qnq4ed` pide difuminar el fondo al abrir las modales.
- **Consecuencia:** el fondo se ve desenfocado, un efecto que el diseño congelado no recoge.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la spec afectada es `producto/componentes`.

## 15. Título en la cabecera sidebar (change `fix-mover-el-titulo-de-la-pagina-al-header-cuando-estamos-en-al-vista-sidebar`)

- **Diseño:** la cabecera de la variante sidebar no muestra el título; el H1 y el subtítulo viven solo en el contenido.
- **Implementación:** `DesktopHeader` muestra el título como único `h1` y su subtítulo (`meta`) debajo en escritorio; el `PageHeader` del contenido oculta ambos en `lg` con `hideTitleAtLg`.
- **Motivo:** la tarjeta `vg0xdmgej32g` pide mover el título a la cabecera en vista sidebar; el usuario amplió el alcance para incluir también el subtítulo (fecha y número de cuentas del resumen).
- **Consecuencia:** título y subtítulo permanecen fijos arriba en escritorio; en tablet/móvil y variante `header` siguen en el contenido.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/shell-web`.

## 16. Detalle de movimiento en modal (change `detalle-de-movimientos`)

- **Diseño:** no existe un detalle de movimiento en el diseño congelado; la consulta y la edición de un movimiento viven en la tabla de `W03`, con un botón «Editar» por fila.
- **Implementación:** al seleccionar cualquier fila de movimientos (listado, resumen o detalle de cuenta) se abre una modal con concepto, tipo, importe con signo, divisa, fecha, categoría, cuenta, nota, vínculos y fecha de creación. La modal ofrece «Editar» y «Eliminar», y se cierra con la ✕ de la cabecera; la tabla de `W03` deja de mostrar botones de edición y la columna «Acciones». No hay ruta de detalle.
- **Motivo:** la tarjeta pide un detalle por movimiento y retirar la edición de las tablas; el producto tiende a resolver crear, editar y detallar en modales, y el diseño no contempla esa superficie.
- **Consecuencia:** la tabla de movimientos difiere del frame aprobado (sin columna «Acciones») y aparece una modal no diseñada. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`, y la desviación queda registrada aquí.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/finanzas-personales`.

## 17. Fila de cuentas sin encabezado en el resumen (change `fix-unificar-dashboard-en-un-mismo-bento`)

- **Diseño:** `W01` presenta las cuentas como una sección con el encabezado «Cuentas» y el enlace «Gestionar cuentas» sobre la fila de tarjetas.
- **Implementación:** el resumen mantiene el encabezado «Cuentas · N cuentas» dentro de la tarjeta, sin enlace de gestión: cada bloque abre su cuenta y el selector de cuentas vive en el panel de detalle (`/cuentas/[id]`). Todas las cuentas se presentan como bloques dentro de un único panel que ocupa todo el ancho del contenido. Los bloques se reparten lado a lado en escritorio y se apilan en móvil, sin tabla ni líneas divisorias: se distinguen por un fondo `surface-sunken` con esquinas redondeadas y espaciado entre ellos. El panel crece con el número de cuentas sin scroll propio.
- **Motivo:** la tarjeta `xrngfyh3kjnb` pide unificar el dashboard en un mismo bento; el usuario pidió que todas las cuentas compartan un solo panel responsive y, después, que la fila conserve un título y un botón de gestión como «Últimos movimientos».
- **Consecuencia:** el hero —saldo, gráfica del mes, últimos movimientos, balance del mes, accesos rápidos y el ajuste de altura de la gráfica— queda intacto; solo cambia la fila de cuentas.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/dashboard-hero`.

## 18. Sidebar superpuesta y tamaños unificados (change `fix-sidebar`)

- **Diseño:** la `Sidebar` compacta de 76 px se expande a 240 px con hover o chevron y el panel expandido flota sobre el contenido; el `Header/Desktop` usa el logotipo S en cabeceras mientras la sidebar expandida usa el M, y no se fija una altura común de ítems ni un tamaño de avatar compartido entre variantes.
- **Implementación:** la sidebar es un panel `fixed` con inset de 16 px y el shell reserva 76 px en el flujo, de modo que la expansión no redimensiona ni desplaza el contenido. El logotipo expandido mide 32 px (M), los ítems de navegación 44 px (h-11) y el avatar 40 px (md) en sidebar, header, tablet y móvil; la barra inferior móvil conserva objetivos táctiles de `min-h-11`.
- **Motivo:** las tarjetas `c085qqmjex7u` y `s2du40zg6zju` piden que el hover se solape sobre el contenido y que se unifiquen los tamaños entre sidebar y header; el usuario eligió un término medio: conservar el logotipo de la sidebar y adoptar la altura de ítems del header.
- **Consecuencia:** el logotipo de las cabeceras es mayor que en el frame aprobado y los ítems de la sidebar y la navegación tablet son más altos; al expandirse, el panel tapa la esquina superior izquierda de la cabecera. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`, y la desviación queda registrada aquí.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/shell-web`.

## 19. Alta y edición de movimientos en modal (change `modal-nuevo-movimiento`)

- **Diseño:** `M09` plantea el alta como pantalla propia y `W03` describe la edición en línea desde la tabla de movimientos.
- **Implementación:** el alta de movimientos se abre en un modal global desde el resumen, `/movimientos`, el detalle de cuenta y la barra móvil, sin cambiar de URL; el detalle de un movimiento reutiliza el formulario completo en modo lectura y ofrece «Editar» para activarlo. La antigua ruta de alta ya no existe. La edición conserva el borrado con deshacer.
- **Motivo:** evitar salir del listado y unificar alta y edición en una sola superficie; el diálogo anterior no permitía cambiar cuenta, tipo ni nota.
- **Consecuencia:** la composición no coincide con `M09`/`W03` aprobados. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/finanzas-personales`.

## 20. Gráfica del resumen con padding y línea mostaza (change `fix-grafico-con-padding-inline`)

- **Diseño:** la evolución del saldo del `W01` usa tinta para la línea y un área ámbar que llega hasta los bordes de la columna y se recorta en las esquinas de la tarjeta de balance; el detalle diario aparece sobre un panel de fondo invertido.
- **Implementación:** el trazado y el área dejan 8 px a cada lado del bloque, el área redondea sus cuatro esquinas tanto con el mes abierto como con el completo, y la línea es una curva suave en el acento mostaza (`--color-accent-default`) en ambos temas que arranca y termina en las tangentes de las esquinas redondeadas. El panel de detalle usa el mismo fondo `surface-sunken` que los bloques de cuenta del dashboard, con borde sutil, tipografía reforzada y el borde del punto activo del mismo color.
- **Motivo:** la tarjeta `z69iv2q63eie` pide padding inline, extremos redondeados y una línea más suave; la persona responsable confirmó que la línea SHALL ser siempre mostaza y descartó el rojo/verde por signo que la tarjeta también sugería, además de pedir que el panel de detalle comparte el fondo de las tarjetas de cuenta.
- **Consecuencia:** el área ya no se prolonga bajo las esquinas de la tarjeta de balance, la línea cambia de color respecto al frame aprobado y el detalle deja de ser un panel oscuro. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/dashboard-hero`.

## 21. Perfil y ajustes unificados en el avatar (change `user-button-settings`)

- **Diseño:** `W06` vive en `/ajustes` bajo el título «Datos y sincronización» y la navegación principal incluye «Ajustes» como cuarto destino junto a Resumen, Movimientos y Grupos; el avatar de identidad es decorativo.
- **Implementación:** el avatar es un enlace a `/ajustes` en sidebar, header, tablet y móvil, con padding ligero, cambio de fondo al pasar el puntero y tooltip «Ajustes»; la navegación principal queda en tres destinos; `/ajustes` añade una tarjeta «Perfil» con la identidad compartida y un editor de nombre persistido en los ajustes locales, y pasa a titularse «Ajustes» con un subtítulo sobre perfil y datos locales; el saludo del resumen usa también el nombre guardado. La foto sigue siendo una representación por iniciales.
- **Motivo:** la tarjeta `syq5yifbebmi` pide mover el acceso al panel de ajustes al botón del usuario; el usuario pidió unificar perfil y ajustes en una sola superficie, añadir una afordancia visual al avatar y permitir editar el nombre (sin foto).
- **Consecuencia:** desaparece el destino «Ajustes» de la barra de navegación, cambia el título de la pantalla y el nombre editable se refleja también en las iniciales del avatar, respecto al frame aprobado. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/shell-web`.

## 22. Headings del resumen (change `headings-desktop-mobile`)

- **Diseño:** el saludo con el nombre guardado y su subtítulo con la fecha y el número de cuentas viven en el encabezado del contenido; en modo sidebar ambos se trasladan a la cabecera fija `DesktopHeader`, y en móvil el encabezado del contenido sigue visible.
- **Implementación:** el saludo se muestra solo, sin subtítulo, como único `h1` centrado en la cabecera fija de escritorio; en tablet sigue en el contenido y en móvil no se renderiza. La fecha se integra en la etiqueta del saldo («Saldo total · domingo, 29 de noviembre») y el recuento en el encabezado del panel («Cuentas · 3 cuentas en este dispositivo»), con la misma tipografía para ambas líneas (`text-ui-13-strong` y `text-text-primary`): etiqueta en negrita y dato en cursiva con peso normal, tanto en «Saldo total · fecha» como en «Cuentas · recuento». Los encabezados «Últimos movimientos» y «Balance del mes» comparten el mismo tamaño, color y peso de etiqueta. El estado vacío aplica el mismo patrón y traslada el aviso de datos locales al cuerpo.
- **Motivo:** la tarjeta `wgfq78hd5m3m` pide modificar los headings en desktop y mobile; el saludo con subtítulo se percibe demasiado arriba en escritorio y redundante en móvil.
- **Consecuencia:** en móvil el resumen no tiene un `h1` visible; la información que aportaba el subtítulo sigue disponible en el cuerpo. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`, y la desviación queda registrada aquí.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/shell-web` y `producto/dashboard-hero`.

**Extensión al resto de pantallas (mismo change).** Las páginas que siguen en la barra de navegación —Resumen, Movimientos y Grupos— dejan de mostrar su título en el contenido en móvil, porque la navegación ya nombra el destino; sus acciones se mantienen visibles en un bloque propio. Las pantallas a las que se entra desde otro sitio (cuentas, grupos, formularios y, desde `user-button-settings`, Ajustes a través del avatar) conservan el título en todos los breakpoints. En todas ellas el subtítulo desaparece de la cabecera y su información pasa al cuerpo con el mismo estilo: etiqueta en negrita y dato en cursiva con peso normal. El texto sobre perfil y datos locales de Ajustes se mantiene en el cuerpo junto al banner informativo.

## 23. Punto del logotipo en la línea base y favicon compacto (change `logo-dot-favicon`)

- **Diseño:** `docs/diseno/componentes.md` §0 describe el círculo ámbar como «punto final» tras la marca sin fijar su altura, y reserva el monograma reducido «a» para app icon y favicon.
- **Implementación:** el círculo de `Logo` (`initial` y `expanded`) se dibuja con `items-baseline` y un ajuste visual de `translate-y-[1px]`, de modo que actúa como punto final de frase sobre la línea base; el alto del logotipo no cambia (32 px en navegación). El favicon (`apps/web/app/icon.svg`) pasa a ser el icono compacto sin fondo: trazo de la «ı» con color adaptativo a claro/oscuro y círculo ámbar a su derecha.
- **Motivo:** las tarjetas `vnvtvx5wa8wv` y `d3hgfwy1ldfw` piden alinear el punto con el texto a nivel de línea base y llevar el icono compacto al favicon; el usuario confirmó la posición a la derecha y apoyada en la base.
- **Consecuencia:** el círculo ya no flota por encima de la base y el favicon deja de ser el monograma «a». El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** solo si la persona usuaria reabre la fase de diseño; hasta entonces la implementación se mantiene y la trazabilidad vive en `producto/componentes`.

## 24. Calendario propio en los campos de fecha (change `calendario-date-picker`)

- **Diseño:** `Field/Date` se define como caja de 48 px con icono de calendario y formato `dd mmm aaaa`; no se dibuja el panel mensual. El diseño sí define `Bottom/Sheet` para móvil (360 de ancho, radio superior 24).
- **Implementación:** el campo muestra la fecha como `dd MMM yyyy` y abre un calendario mensual propio, con cabecera de mes y año, flechas de mes anterior y siguiente, acción «Hoy», vistas de meses y años desde la cabecera y rejilla de 6×7 que empieza en lunes. En móvil (<768 px) el mismo calendario se presenta en una hoja inferior modal (el `Modal` responsive); en tablet y escritorio aparece como panel flotante junto al campo. Los tres formularios con fecha (alta de movimiento, edición de movimiento y gasto grupal) usan el componente.
- **Motivo:** la tarjeta `jzpfrh87h0yh` pide un componente calendario para los date pickers y el usuario pidió reutilizarlo como modal inferior en móvil.
- **Consecuencia:** la fecha deja de escribirse o pegarse a mano y el selector nativo desaparece. La hoja inferior coincide con el `Bottom/Sheet` de la referencia histórica; el panel mensual es una decisión de código. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/componentes`.

## 25. Cuenta y nube con Supabase (change `supabase-sync`)

- **Diseño:** nube opcional con identidad, sincronización y conflictos; el cifrado local y de extremo a extremo seguía pendiente.
- **Implementación:** email y contraseña con Supabase Auth, perfil con nombre, divisa principal y día de ingreso, onboarding guiado de cinco pasos (nombre, divisa, día de ingreso opcional, bancos y nube) y guía de primera cuenta y primer movimiento dentro de la app, sincronización local-first por usuario, borrados lógicos y panel de cuenta en Ajustes. El paso de bancos se pintó como informativo; el parser de archivos llegó después en el change `bank-csv-import`. Cada modificación del esquema remoto vive en `supabase/migrations/`. Importar copias, cargar ejemplos y borrar la base local se deshabilitan mientras hay una cuenta conectada.
- **Motivo:** las tarjetas `4meqc4n99j2g` y `6x8444lhgadh` piden guardar los datos en la nube y completar el onboarding con datos de usuario y perfil; se confirmó Supabase/PostgreSQL, local-first y alcance de un solo usuario.
- **Consecuencia:** la app deja de ser «solo local» cuando se conecta una cuenta, pero mantiene el funcionamiento sin conexión y sin cuenta. No hay cifrado de extremo a extremo, tiempo real, grupos compartidos ni resolución por campo.
- **Cierre:** el cifrado de extremo a extremo y la colaboración entre usuarios quedan para changes posteriores. La trazabilidad vive en `producto/nube-supabase` y `producto/datos-locales`.

## 26. Barra de desplazamiento propia (change `scrollbar-style`)

- **Diseño:** la referencia histórica no define una barra de desplazamiento; cada motor dibuja la nativa con su gris y sus esquinas rectas.
- **Implementación:** solo en escritorio, el scroll vive dentro del área de contenido (`main`), con la sidebar y la cabecera fijas; el lienzo no reserva padding a la derecha, así que la barra queda pegada al borde de la ventana. La barra es la del motor, con `scrollbar-width: thin` y `scrollbar-color` en ámbar (`--color-accent-default-rgb`) al 55 % sobre carril transparente; ambos valores siguen el tema claro u oscuro. Al ser overlay, aparece mientras se desplaza y se desvanece sola al dejar de interactuar, sin reservar carril. Los modales desplazan solo su cuerpo y `no-scrollbar` sigue ocultando la barra en los carruseles. Los overlays bloquean también el scroll del área de contenido. En móvil y tablet no se aplica el tinte propio: manda la barra por defecto del motor y el documento conserva su flujo.
- **Motivo:** la tarjeta `kegfwn3u66zt` pide que la barra encaje visualmente con la app. Las iteraciones previas con pseudoelementos propios quedaron fuera del lienzo, con pista beige, separadas del borde, persistentes o tapando cabecera y navegación en móvil; la versión final usa la barra del motor teñida de ámbar, se limita a escritorio y se apoya en el desvanecimiento nativo.
- **Consecuencia:** el documento deja de hacer scroll en escritorio; lo hace el área de contenido. La barra conserva la forma y el arrastre del motor y se oculta sola; en Safari el tinte puede no aplicarse, pero mantiene su barra nativa. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/fundaciones-ui`.

## 27. Navegación móvil flotante y cabecera con estados de scroll (change `floating-mobile-nav`)

- **Diseño:** la referencia histórica describe una barra inferior pegada al borde con fondo opaco, una cabecera móvil con fondo y borde, y avisos como panel anclado a la campana. El desplazamiento del documento en móvil se daba por supuesto.
- **Implementación:** la barra inferior es una superficie totalmente redondeada (`rounded-full`), con sombra `elevation-3` y fondo difuminado, separada 12 px del borde inferior y alineada lateralmente con el ancho del contenido; mantiene tres destinos y la acción central. La cabecera es transparente y conserva el logotipo a la izquierda; buscador y avisos se agrupan en botones de 48 px con iconos de 24 px dentro de una píldora compacta `fixed` en la esquina superior derecha, alineada con el borde del contenido, junto al avatar de 40 px; los controles se agrupan con `gap-0` y `ml-2` en el avatar para que las tres separaciones visuales queden equilibradas en 24 px; solo muestra superficie al desplazarse y mientras el logotipo se oculta. El panel de avisos se abre como modal inferior anclado al borde inferior en móvil y sigue anclado a la campana en escritorio y tablet. El contenido scrollea dentro del viewport en móvil, empieza en el borde superior bajo la cabecera y lleva `mask-image` que lo desvanece desde y=0 hasta los 56 px de la cabecera y en los últimos 200 px antes de la barra flotante; al llegar al final del contenido el degradado inferior se retira y solo queda el superior, para que el último widget no se atenúe. El destino activo rellena todo el elemento con `surface-sunken` y texto principal —el mismo tono que las tarjetas de cuentas del dashboard—, con el icono del activo elevado 6 px mediante una transición mientras la etiqueta absoluta, subida a `bottom-1.5`, se queda en su sitio, en una barra de tres columnas (izquierda / añadir / derecha) donde el activo se expande 2:1 dentro de su columna. Una píldora `rounded-full` cubre ese ancho, se desplaza con `left` en 180 ms y deja 8 px de separación con el botón central, mientras el texto solo cambia de color. El número de huecos se deriva del número de destinos; solo se muestra la etiqueta del activo y las etiquetas ocultas mantienen su hueco para que los iconos no se desplacen al cambiar de pestaña. La geometría se validó con un cuarto destino temporal que se retiró antes de archivar, dejando tres destinos y la acción central.
- **Motivo:** la tarjeta `otzs8noyp5hq` pide rediseñar la navegación móvil como barra flotante, y se amplió en la misma sesión para dar a la cabecera transparencia, acciones completas y estados de scroll con máscaras de contenido.
- **Consecuencia:** en móvil el documento ya no hace scroll: lo hace el área de contenido, con `overscroll-contain`, lo que matiza lo descrito en la desviación 26. Mientras hay un overlay abierto, la barra flotante baja de capa para que los modales renderizados dentro de `main` reciban clics. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/shell-web` y `producto/avisos`.

## 28. Límites de gasto y desglose por categoría (change `category-budgets`)

- **Diseño:** la referencia histórica no contempla límites por categoría ni un reparto circular del gasto; el panel de cuotas marcaba el único precedente de progreso por categoría.
- **Implementación:** el dashboard añade bajo Cuentas una fila con el anillo de gasto del mes y los límites en la columna izquierda, y «Próximas cuotas» en la derecha. El anillo usa el color del catálogo por categoría, sin bordes ni separadores entre segmentos; al pasar el ratón o enfocar un arco, el centro muestra la categoría, sus movimientos y la media por movimiento. El panel de límites combina cifra grande de margen, una barra de uso y filas ordenadas por porcentaje gastado, con el mismo patrón de separación y hover que «Próximas cuotas»; la barra reparte tramos iguales, uno por categoría con límite, tiñe el pendiente con el color suave de la categoría, rellena lo gastado en color pleno y pinta en rojo el exceso. Se reutiliza en variante compacta y el alta, edición y borrado viven en un modal. El gasto se recalcula al leer desde los movimientos; no se guardan agregados.
- **Implementación (catálogo):** «Configurar» en la cabecera del anillo abre un modal maestro-detalle: lista compacta de categorías y un único editor con una sola paleta, el uso real y un solo borrado con reasignación. El alta reutiliza el editor desde «Nueva categoría». El catálogo sustituye a la lista fija en los selectores de movimientos y límites, y su punto de color acompaña a la categoría en movimientos, buscador, filas de límites y selectores; «Últimos movimientos» lo omite para no cargar la lista. Se guarda en la tabla `categories` (Dexie v6 + Supabase) y arranca con diez categorías de fábrica. Borrar una categoría en uso obliga a elegir destino y mueve sus movimientos y límites.
- **Motivo:** las tarjetas `19vnkr6e9q39` y la petición de un desglose circular independiente de los límites piden ambas piezas en el resumen; la gestión de categorías y colores llega en la misma iteración porque el anillo necesita un color estable por categoría.
- **Consecuencia:** el panel no repite el patrón de barra por plan de «Próximas cuotas»; la barra de tramos y el anillo separan ambos lenguajes. Se retira el banner de próximo pago recurrente del resumen: los plazos y los recurrentes comparten la tarjeta «Próximos pagos» y los avisos. El catálogo añade una tabla remota nueva y una migración SQL aditiva; las categorías de fábrica reponen el catálogo tras un restablecimiento o una copia antigua. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/limites-gasto`, `producto/desglose-categorias` y `producto/categorias`.

## 29. Unión de la gráfica y el balance en móvil (change `mobile-balance-chart-order`)

- **Diseño:** la referencia histórica del bento apila en móvil saldo, gráfica, últimos movimientos, balance y accesos, con «Últimos movimientos» unido a la gráfica sin borde superior y con sombra.
- **Implementación:** en móvil el hero se apila en saldo, gráfica, «Balance del mes», «Últimos movimientos» y accesos rápidos. La tarjeta de balance queda pegada a la gráfica, sin borde superior y con sombra superior sutil, igual que en escritorio; «Últimos movimientos» recupera su tarjeta y su borde, con aire respecto al balance. La gráfica móvil usa un mínimo de 112 px (96 px en el grupo interactivo) en lugar de los 160 px que se reservaban para igualar columnas; en escritorio el orden, la altura calculada con `ResizeObserver` y las dos columnas equilibradas no cambian. El orden del DOM se conserva para lectores de pantalla.
- **Motivo:** la tarjeta `qst5yxbwj5l1` pide que en móvil la gráfica se lea como parte del balance del mes y no de los últimos movimientos, y que ocupe menos altura.
- **Consecuencia:** el orden visual móvil difiere del orden del DOM —saldo, últimos movimientos, gráfica, balance, accesos— y de la referencia congelada, pero coincide con la agrupación de escritorio. El detalle diario sigue disponible con puntero y teclado y se dibuja por encima de la tarjeta de balance.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/dashboard-hero`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 30. Espaciado del saludo y del marco del shell (change `mobile-balance-chart-order`)

- **Diseño:** la referencia histórica deja aire entre el saludo y el saldo, con la etiqueta del saldo encima del importe, y mantiene el contenido separado del borde de la ventana.
- **Implementación:** en móvil el saludo es un `h1` de 40 px pegado al importe; en escritorio el primer bloque del hero arranca a ras del borde inferior de la cabecera fija, sin el hueco del `Stack`; en el resumen `<main>` conserva el scroll interno, llega hasta el borde inferior del viewport y deja 32 px inferiores para separar el último bloque, mientras el detalle de cuenta mantiene su `lg:pb-0` para que las columnas sigan cerrando alineadas; el marco exterior ya no recorta el desbordamiento.
- **Motivo:** iteración visual sobre el frontal para eliminar huecos sobrantes, dejar que las sombras del contenido se pinten sin recorte y que el área de contenido ocupe todo el alto disponible.
- **Consecuencia:** el resumen y el detalle de cuenta arrancan pegados a la cabecera fija; el resto de páginas conserva sus 24 px de aire. El área de scroll termina en el borde inferior, el resumen deja aire inferior y la sidebar sigue flotando con su margen. El documento no scrollea ni desborda en horizontal.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/dashboard-hero` y `producto/shell-web`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 31. Pantalla de carga con el logo (change `logo-loading-screen`)

- **Diseño:** la referencia histórica y la spec anterior describían esqueletos con la forma del contenido final y descartaban un indicador genérico de pantalla completa.
- **Implementación:** cada carga de contenido y el arranque usan una pantalla de carga de marca: la pelota bota en el suelo con la `ı` compacta; en uno de esos botes la `ı` se inclina, cae con un estiramiento, aplasta la pelota al tocarla y el rebote elástico la devuelve a su sitio con un pequeño bamboleo. La pelota no deja de botar: el pulso de espera se sustituyó por un bote cada 680 ms. Después la palabra «akar» crece desde la `ı` y el punto queda como punto final del logo expandido. Mientras la carga sigue, el ciclo se repite en bucle cada 3,4 s: el logo expandido se sostiene, la palabra se recoge con el recorte inverso y la marca vuelve a la forma compacta antes de la siguiente caída. El arranque monta el shell debajo de un splash a pantalla completa con una secuencia mínima de unos 1350 ms y un fundido de salida; después solo se ve la app ya cargada. Las cargas de contenido usan la misma pieza integrada en el área de contenido, con 120 ms de retardo para no parpadear si el dato llega antes. `prefers-reduced-motion` muestra el logo expandido estático.
- **Motivo:** la tarjeta `tiiqxq6abj1k` pedía adaptar los esqueletos a cada pantalla, y la conversación la reencuadró como una pantalla de carga que juega con el logo compacto y el expandido. Se implementó como momento de marca único en lugar de mantener esqueletos grises genéricos.
- **Consecuencia:** `PageSkeleton` se sustituye por `PageLoader`; `Skeleton` de `@akari/ui` se conserva para usos puntuales, pero ninguna pantalla de página lo usa como estado de carga. El arranque duro añade ~1350 ms percibidos para completar la secuencia, compensados montando el contenido debajo. Se actualiza la spec `producto/shell-web`; no se tocan FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/shell-web`.

## 32. Estados vacíos con panel global (change `empty-states-global`)

- **Diseño:** la referencia histórica no fijaba un tamaño común para los estados vacíos; cada pantalla resolvía el suyo con una tarjeta estrecha de 420 px o con alturas de viewport escritas a mano.
- **Implementación:** `StatePage` añade `layout="panel"`, que ocupa todo el ancho de la columna de contenido, centra el contenido y reserva una altura mínima de 20 rem. En Movimientos y Pagos la columna derecha se estira con la fila del grid y el panel termina a la misma altura que la columna izquierda del calendario, sin alturas de `100vh`. Grupos, el Resumen sin cuentas y los avisos de página no encontrada usan el panel completo; los vacíos dentro de tarjetas o micro-paneles siguen compactos, incluido «Últimos movimientos» del Resumen.
- **Motivo:** la tarjeta AKA-83 pide coherencia global entre estados vacíos tomando como referencia el de Movimientos y ajustando su tamaño al calendario de la izquierda.
- **Consecuencia:** los vacíos de pantalla dejan de ser tarjetas estrechas centradas y pasan a ser paneles anchos; en Preguntas el panel puede requerir un desplazamiento corto porque vive después de las tarjetas de respuesta. El código es la fuente de verdad visual; la trazabilidad vive en `producto/componentes`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/componentes`.

## 33. Detalle de movimiento en página y patrón de detalle compartido (change `detail-experience`)

- **Diseño:** no existe un detalle de movimiento en el diseño congelado y las pantallas de detalle no comparten un patrón de columnas ni de bloques de datos.
- **Implementación:** el detalle de movimiento pasa a `/movimientos/<id>`; la modal queda solo para el alta. La página usa `DetailColumns` (35 % lateral / 65 % contenido en escritorio), calendario de la cuenta en la columna lateral y bloques `DetailField` hundidos con etiqueta y valor en una rejilla de como máximo tres columnas. Muestra los saldos de la cuenta antes y después del movimiento —calculados en `domain` con el mismo orden que el saldo diario—, el neto y los movimientos del día, el peso de la categoría en el mes, su presupuesto cuando el movimiento es del mes en curso y el contexto de sus vínculos (próximo cobro, cuota y pendiente, pagador y parte propia). Los detalles de Pagos, recurrencia y cuota usan el mismo esquema. Las fechas de texto pasan a «2 de enero de 2026»; el calendario y los ejes conservan el formato compacto. La navegación lateral centra verticalmente la lista de destinos entre el logotipo y el perfil.
- **Motivo:** el detalle de movimiento no se podía enlazar ni recargar y convivía con tres listas que abrían la misma modal; los datos de los detalles no encajaban entre pantallas y las fechas abreviadas dificultaban la lectura.
- **Consecuencia:** la modal de detalle desaparece y la edición pasa a la modal del formulario; los accesos desde el listado, el resumen y el detalle de cuenta navegan a la página. En el detalle de cuenta, el panel «Recurrentes» adopta el mismo formato que «Últimos movimientos» (tarjeta, subtítulo, filas con concepto, fecha y categoría, importe y enlace). Las columnas del detalle de movimiento ocupan el alto disponible en escritorio, con el calendario estirándose a la altura del detalle y el detalle con scroll interno. El diseño está congelado: no se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 34. Avisos navegables, Pagos en el resumen y escala proporcional de la gráfica (change `payments-summary-chart`)

- **Diseño:** los avisos de pago pagaban en el propio panel, la tarjeta «Próximas cuotas» desaparecía sin planes y la gráfica estiraba el mínimo y el máximo del mes hasta ocupar todo el alto.
- **Implementación:** cada aviso es un enlace a `/cuotas/<id>` o `/recurrentes/<id>` y el panel ofrece «Ver todos los pagos» hacia `/pagos`; el pago se registra desde el bloque de próxima cuota o próximo pago del detalle, con una confirmación previa que muestra importe y fecha y permite elegir entre hoy (por defecto) y la fecha programada. La tarjeta «Próximos pagos» combina planes y recurrentes de gasto ordenados por fecha, con las recurrentes sin barra, el ciclo del progreso en los planes y el alto ajustado al contenido en el resumen; sigue visible sin pagos activos, con estado vacío y el enlace a Pagos. La gráfica incluye el cero en su escala cuando el saldo es positivo y mantiene el máximo real en el borde superior, de modo que una variación pequeña se dibuja proporcionalmente. `PageTitle` renderiza un `<title>` de React 19 por delante del metadato del layout, con un `MutationObserver` de respaldo, y las pruebas de dominio fijan el reloj con `vi.setSystemTime`.
- **Motivo:** las tarjetas del Kan piden un camino desde los avisos al detalle y a Pagos, un acceso visible a Pagos en el resumen sin cuotas, una gráfica que no exagere las variaciones pequeñas, un título estable y una suite que no dependa del mes real.
- **Consecuencia:** el panel de avisos deja de registrar pagos y el registro manual vive en los detalles; la escala de la gráfica es más plana en variaciones pequeñas, pero el detalle por día conserva las cifras exactas; el título ya no depende de un `MutationObserver`; la suite usa una fecha fija. No se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 35. Reordenación del hero y carruseles del resumen (change `dashboard-recompose`)

- **Diseño:** la referencia histórica colocaba la gráfica por delante del balance, reservaba un máximo fijo de cuatro cuotas y mantenía las cuentas dentro de una tarjeta también en móvil.
- **Implementación:** el widget de balance/movimientos pasa a ser un carrusel paginado con puntos, alto según contenido y un máximo de dos movimientos. En escritorio la columna derecha del hero apila la gráfica arriba y por detrás, el widget delante y los accesos rápidos debajo; próximas cuotas se alinea arriba en la izquierda y ajusta su alto a tres filas, con tres planes por página recorridos con puntos. La gráfica se estira con `flex-1` al alto sobrante de la columna, sin altura fija, y el hero crece hasta el mayor entre las tres filas y el contenido mínimo de la derecha. En móvil la gráfica va dentro del mismo grupo que el widget, por encima y unida a él, y las cuotas se limitan a cuatro en un carrusel paginado. Las cuentas pierden en móvil la tarjeta contenedora y la cabecera visible, pasan al estilo de tarjeta normal y se desplazan sin paginado explícito, con el carrusel a sangre hasta el borde del viewport y las tarjetas alineadas al relleno del contenido; en escritorio se agrupan en páginas de tres —cuatro en pantallas muy anchas— con puntos de paginación y los mismos gestos que el resto de carruseles. Próximas cuotas muestra dos planes completos por página con puntos, alineados con el relleno de la tarjeta. En escritorio los tres carruseles admiten rueda vertical paginada (liberada en los extremos), arrastre con ratón con snap y supresión del clic posterior, y flechas con el carrusel enfocado. El panel de estadísticas deja solo puntos en el carrusel de tres vistas y coloca la cabecera rotativa de cada vista en la misma fila que el filtro, que permanece fijo, y deja 16 px entre esa fila y el carrusel en todos los anchos; «Configurar» abre la leyenda dentro del bloque del anillo, alineado a la derecha, y la vista de límites se rediseña en el apartado 36. La leyenda del anillo sube a 13 px y se queda con nombre y, desde tablet, porcentaje; en móvil solo el nombre. El importe y el porcentaje de cada categoría pasan al detalle central del hover/foco, junto a los movimientos y la media. En móvil el anillo sube a 160 px entre 360 y 389 px y a 192 px desde 390 px, con la leyenda a su derecha y limitada al nombre; por debajo de 360 px se apila con un anillo de 192 px. «Configurar» queda arriba de la columna y el porcentaje de cada categoría se consulta en el detalle. El widget de balance/movimientos abre en «Últimos movimientos» y deja «Balance del mes» en la segunda vista. En móvil los accesos rápidos van dentro del grupo de la gráfica y el widget, pero con el mismo aire de bloque (22 px) que separa accesos y cuentas, en lugar de los 8 px que los pegaban al widget. La gráfica del mes baja a 112 px de alto (160 px desde tablet) para no dejar tanto aire sobre el widget.
- **Integración:** al convivir con «Próximos pagos» de `payments-summary-chart`, la tarjeta del hero pasa a llamarse «Próximos pagos», combina planes y recurrentes de gasto y conserva el carrusel de tres pagos por página en escritorio y dos en móvil.
- **Motivo:** iteración visual para que el contenido dicte el alto del hero, evitar el control segmentado y el scroll interno, y hacer explícita la navegación de los carruseles en escritorio y móvil.
- **Consecuencia:** el orden visual de escritorio cambia respecto a la implementación anterior del change; el panel de estadísticas conserva la mitad inferior izquierda y el hueco derecho. El código es la fuente de verdad visual; la trazabilidad vive en `producto/dashboard-hero`, `producto/accesos-rapidos` y `producto/estadisticas`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/dashboard-hero`.

## 36. Rediseño del panel de límites (change `dashboard-recompose`)

- **Diseño:** el panel acumulaba una cifra grande, la franja de tramos iguales y hasta cuatro filas, y podía seguir creciendo al expandir la lista; además, el estado global decía «Dentro del límite» aunque una categoría estuviera excedida.
- **Implementación:** la vista de límites deja el resumen global en una etiqueta con la acción «Añadir límite», la cifra grande del margen o exceso y una línea con el límite sumado y el porcentaje en cursiva. Debajo vuelve el card de la categoría enfocada con su punto de color, su nombre, la acción «Editar», la cifra grande de su margen o exceso y una línea con su límite y su porcentaje en cursiva; su barra va al pie del card, pintada con el color de la categoría y con el exceso en rojo, y el card se estira para ocupar el alto que deja el resumen en la vista. Después, una fila de chips con el punto de color de cada categoría, el color de estado en el texto y el tinte reservado al chip activo. Resumen, card y chips se apilan en una columna; en escritorio los chips caben en una fila. Las categorías se ordenan de peor a mejor; el foco arranca en la peor, se mantiene al cambiar de periodo y pasa a la nueva al crearla o a la peor al borrar la enfocada. Se muestran cinco chips y el enfocado, y el resto se resume en «+N», que abre una hoja con todos los límites y su edición. La franja de tramos iguales, la lista de filas, los contadores y la píldora de estado desaparecen del panel; el estado se lee en la etiqueta del resumen, en el tinte del card y en el texto de los chips.
- **Motivo:** el panel podía crecer sin control con cada límite y la franja igualaba tramos de límites muy distintos; el foco único mantiene la altura acotada y deja el detalle a un toque.
- **Consecuencia:** el panel conserva una altura estable con cualquier número de límites; la lista completa vive en una hoja y la edición sigue en el modal existente. Se actualiza `producto/limites-gasto`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/limites-gasto`.

## 37. Ranking de mayores gastos (change `dashboard-recompose`)

- **Diseño:** la referencia histórica mostraba un único gasto con una cifra grande y su peso sobre el total; no aprovechaba el alto del widget ni daba acceso al resto de gastos del periodo.
- **Implementación:** «Mayor gasto» pasa a «Mayores gastos» y se convierte en un ranking sin resumen ni separadores. Cada fila lleva su puesto, el concepto y el nombre de la categoría, la fecha, el importe y el porcentaje que representa sobre el total del periodo; debajo, una barra medida contra el primer gasto. El primer puesto sube el concepto y el importe a 20 px; el resto queda en 12 px de concepto y 13 px de importe. La vista pinta solo las filas completas que caben en el alto que le dejan las otras vistas del carrusel, sin fijar un top y con un mínimo de tres; si hay menos filas que hueco, se reparten en ese alto sin cambiar su tamaño. Pulsar una fila abre el detalle del movimiento en el diálogo existente. El dominio expone `topExpenses` en lugar de `biggestExpense`.
- **Motivo:** un ranking responde mejor a «cuáles son mis mayores gastos» y se adapta a cualquier alto sin crecer con el número de movimientos; el detalle enlazado evita una fila muerta.
- **Consecuencia:** la vista no depende de un máximo fijo y encaja con los carruseles de cuotas y cuentas. Se actualiza `producto/estadisticas`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/estadisticas`.

## 38. Detalle de la gráfica y desvanecido final en móvil (change `dashboard-recompose`)

- **Diseño:** en móvil, el detalle de un día se dibujaba por debajo de la tarjeta de balance porque la gráfica vivía en un contexto `z-0`, y el desvanecido inferior de 200 px atenuaba el último widget incluso al llegar al final del resumen.
- **Implementación:** la gráfica deja de crear contexto de apilamiento propio (`z-0`) y su detalle `z-30` se pinta por encima del widget `z-10`; la gráfica no cambia de posición ni de tamaño. En táctil, un toque fija el día y el detalle permanece tras soltar el dedo; se cierra al tocar fuera o con Escape. El contenedor de contenido retira el degradado inferior cuando `scrollTop + clientHeight` alcanza el final y conserva el superior de 56 px.
- **Motivo:** el detalle debía leerse completo aunque se solape con la tarjeta, y el último widget no debía quedar atenuado al terminar el scroll.
- **Consecuencia:** el apilamiento no altera el resto del hero; la máscara solo cambia al final del scroll y sigue ocultando el contenido que pasa bajo la cabecera. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/dashboard-hero`.

## 39. Importación de movimientos desde CSV y Excel (change `bank-csv-import`)

- **Diseño:** la referencia histórica mostraba el paso de bancos del onboarding como informativo y dejaba el parser para un change posterior; no había flujo de importación.
- **Implementación:** un modal de cuatro pasos (archivo, formato, vista previa y resultado) abierto desde «Importar» en Movimientos y en el resumen. El parser puro de `packages/domain/src/csv.ts` reconoce presets de BBVA, Santander, CaixaBank, Revolut y Trade Republic; el resto pasa por mapeo manual, con vista previa obligatoria antes de escribir. Los `.xlsx` se leen en el navegador con `read-excel-file` y los `.xls` con `@e965/xlsx` (primera hoja, `findHeaderRowIndex` para saltar filas de título, `Date` a `DD/MM/YYYY` y números a decimal); ambos se convierten a la misma tabla que el CSV. La vista previa reproduce el listado de movimientos (cabeceras de día, tarjetas por día y filas con banco, concepto, categoría e importe) dentro de una caja hundida con scroll interno, y cada fila permite cambiar su categoría antes de importar. La cuenta destino se elige con el selector de tarjetas de cuenta; la categoría se toma del archivo o, si no existe, se limpia el concepto y se infiere con reglas locales, admitiendo plurales y frases, con «Otros» como último recurso y la categoría del comercio en devoluciones. El tipo respeta la columna o el signo explícito; si el extracto mezcla signos, el positivo es ingreso, y si todo es positivo se deduce por el concepto («Nómina», «Transferencia de», «Bizum de», «Retrocesión») para que los ingresos no aparezcan negativos. Los duplicados se revisan en la vista previa: exactos y posibles se omiten por defecto, se pueden importar igualmente y cualquier fila se puede asociar a un movimiento existente o a una recurrencia; el vínculo se guarda en `Settings.csvImportLinks`. Un movimiento asociado se omite en próximas importaciones; una recurrencia se importa vinculada, avanza su próxima fecha y se propone de nuevo en las próximas importaciones aunque cambie el importe. La detección de posibles duplicados compara importe y concepto similar con una ventana de fechas que depende de la recurrencia, y `payRecurrence` no duplica un pago para la misma fecha. Los mapeos guardados viven en `Settings.csvImportProfiles` (local, máximo 20, incluido en la copia JSON y no sincronizado con Supabase) y los vínculos en `Settings.csvImportLinks` (local, máximo 200). El paso de bancos del onboarding ya no promete una función futura y solo explica los dos accesos.
- **Motivo:** la tarjeta `g4gb7vt62wjv` pide la importación de movimientos de bancos en CSV y el usuario pidió además aceptar los Excel `.xlsx` y `.xls` que exportan algunos bancos como Santander; eligió presets más mapeo manual con vista previa y perfil por banco.
- **Consecuencia:** no se añade tabla Dexie ni migración: el campo es opcional en la fila de ajustes. Los bancos sin preset reconocible se resuelven con el mapeo manual. No se importan PDF, OFX, QIF, recurrencias ni gastos de grupo. No se han modificado FigCraft, `design/` ni `docs/diseno/`.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/importacion-csv`, `producto/finanzas-personales` y `producto/dashboard-hero`.

## 40. Auditoría UI y design system (change `ui-audit-design-system`)

- **Diseño:** la referencia histórica no definía jerarquía de componentes ni un documento único consultable por agentes.
- **Implementación:** se crea `docs/desarrollo/ui-design-system.md` como referencia AI-readable con tokens, catálogo por niveles, decisiones y checklist. Se identifican valores literales residuales: máscaras de degradado en `notifications-panel.tsx` y en páginas de detalle usan `#000` para `mask-image` en lugar de un token de overlay; el logotipo de Google de `cloud-auth-form.tsx` (entonces dentro de `account-panel.tsx`) incrusta sus colores de marca (`#FFC107`, `#FF3D00`, `#4CAF50`, `#1976D2`), aceptables por ser colores de marca externa. No hay clases de color de paleta (`text-white`, `bg-gray-*`) ni `rgb`/`hsl` sueltos, pero sí unos 43 valores arbitrarios de Tailwind (`px`/`rem`) para tamaños y espaciados puntuales (logo, avatar, segmented, sidebar y alturas): los colores están prácticamente tokenizados, los espaciados y tamaños solo en parte.
- **Motivo:** auditoría completa de la UI para establecer una fuente única y legible por agentes.
- **Consecuencia:** la deuda visual queda registrada; su corrección se hará en cambios acotados posteriores.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `diseno/design-system` y `producto/componentes`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 41. Tokenización de dimensiones y tipografía (change `tokenize-ui-dimensions`)

- **Diseño:** la referencia histórica no incluía tokens semánticos para header, sidebar, avatar, segmented, filas de gasto, tracking ni breakpoints de 360/390 px; la UI usaba valores arbitrarios de Tailwind.
- **Implementación:** se añaden a `packages/tokens` los grupos `sizes` (avatar, control, header, sidebar, offsets, filas), `letterSpacing`, `screens`, `brandSizes` y utilidades de tipografía con `line-height` exacto (`text-ui-40-bold-tight`, `text-ui-52-bold-tight`, `text-ui-13-*`). Se sustituyen los valores que ya equivalían a la escala y los nuevos tokens; las máscaras usan `overlay/scrim` y el desplazamiento inline usa `space/5`. Un guard (`no-arbitrary`, en `test/packages/tokens/src/`) impide introducir `-[Npx]`, `#hex` o `rgb()` sin justificar. Tras el refactor de `apps/web`, la tokenización se reaplica sobre los componentes extraídos (`cloud-auth-form`, `onboarding-stepper`, `onboarding-banks-step`, `desktop-header`, `header-nav`, `sidebar-nav`) y sobre `lib/account-detail-layout.ts`.
- **Motivo:** eliminar la deuda de tokenización detectada en la auditoría y hacer que el design system sea la única fuente también para dimensiones y tipografía.
- **Consecuencia:** quedan como excepciones documentadas en la allowlist los hex de marca de Google y los ajustes ópticos de 1 px (`translate-y-[1px]`, `rounded-[1px]`), las alineaciones `mt-[23/31/41px]` del listado de movimientos y el `rootMargin` de `600px` de `use-near-viewport` (margen técnico de montaje, no una medida de diseño).
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/fundaciones-ui` y `docs/desarrollo/ui-design-system.md`. No se han modificado FigCraft, `design/` ni `docs/diseno/`.

## 42. Acciones compactas de Movimientos en móvil (change `compact-import-export`)

- **Diseño:** el hero móvil de Movimientos gastaba una fila completa en «Importar» y «Exportar» con icono y texto visible, empujando el saldo y la lista hacia abajo.
- **Implementación:** ambas acciones pasan a dos `IconButton` solo-icono con `appearance="surface"` (fondo y borde) en la fila del título. El tamaño es `md` (40 × 40 px) con icono de 18 px, el mismo del botón «Filtros» de la barra; conservan sus `aria-label` («Importar movimientos» y «Exportar CSV») y su comportamiento. La apariencia `surface` se añade como variante reutilizable de `IconButton`; el resto de usos siguen en `plain`.
- **Motivo:** la tarjeta `s1hakmjg96tk` pedía botones compactos en móvil. La primera pasada usó 44 px, pero en pantalla dominaban el título y no encajaban con «Filtros» (40 px); se ajustó a 40 px por coherencia visual.
- **Consecuencia:** los botones quedan 4 px por debajo del mínimo táctil de 44 px que fija UI-014. Se asume como excepción consciente alineada con el control «Filtros» ya existente, con 8 px de separación entre ambos y foco visible. El E2E comprueba que miden 40 × 40 px, no muestran texto y mantienen el nombre accesible.
- **Cierre:** el código es la fuente de verdad visual; la trazabilidad vive en `producto/finanzas-personales` y `docs/desarrollo/ui-design-system.md` (UI-045). No se han modificado FigCraft, `design/` ni `docs/diseno/`.
