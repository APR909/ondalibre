/* SPDX-License-Identifier: MIT — OndaLibre
 * Spanish/English UI strings. Language priority:
 * ?lang=en|es → localStorage → navigator.language (en* → en, otherwise es).
 * Station proper names stay unchanged; descriptions, genres and tags translate.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "ondalibre.lang";
  const SUPPORTED = new Set(["es", "en"]);

  const UI = {
    es: {
      "meta.title.home": "Radio en directo · OndaLibre",
      "meta.title.about": "Acerca de · OndaLibre",
      "meta.title.statsRadios": "Mis radios · OndaLibre",
      "meta.title.statsGenres": "Mis géneros · OndaLibre",
      "meta.description": "OndaLibre: radio española en directo con identidad neón, 60 emisoras, favoritas, filtros regionales y PWA. Código abierto y sin cuentas obligatorias.",
      "meta.ogTitle": "OndaLibre · radio en directo",
      "nav.aria": "Secciones",
      "nav.stations": "Emisoras",
      "nav.statsRadios": "Mis radios",
      "nav.statsGenres": "Mis géneros",
      "nav.about": "Acerca de",
      "lang.aria": "Idioma",
      "theme.aria": "Tema de color",
      "theme.dark": "Oscuro",
      "theme.light": "Claro",
      "theme.contrast": "Alto contraste",
      "auth.signIn": "Iniciar sesión",
      "auth.signInAria": "Cuenta: iniciar sesión con Google",
      "auth.accountAria": "Cuenta de Google: {name}",
      "auth.title": "Cuenta de Google",
      "auth.hint": "Opcional. Accede para ver tus estadísticas personales de escucha, guardadas solo en este navegador.",
      "auth.signOut": "Salir de OndaLibre",
      "auth.unconfigured": "El acceso requiere configurar un ID de cliente de Google.",
      "auth.unconfiguredOpen": "El acceso con Google está pendiente de configurar el ID de cliente. Consulta el README del proyecto.",
      "auth.googleAccount": "Cuenta de Google",
      "auth.savedLocal": "Tu actividad se guarda para esta cuenta en este navegador. No se sincroniza entre dispositivos.",
      "auth.badCredential": "No se pudo leer la respuesta de Google. Inténtalo de nuevo.",
      "auth.noCrypto": "Este navegador no permite guardar estadísticas de forma segura. Prueba con HTTPS.",
      "auth.sdkMissing": "No se pudo cargar Google Identity Services.",
      "auth.googleManaged": "Google gestiona el acceso. OndaLibre no guarda tus credenciales.",
      "auth.loading": "Cargando acceso con Google…",
      "auth.loadFailed": "No se pudo cargar Google. Comprueba la conexión y los bloqueadores del navegador.",
      "auth.signedOut": "Has salido de OndaLibre. Tu sesión general de Google sigue abierta en el navegador.",
      "home.sr": "Emisoras en directo",
      "personal.eyebrow": "TU RADIO, A TU MANERA",
      "personal.title": "Para ti",
      "personal.explainer": "Tus favoritas y últimas escuchas, en este navegador.",
      "personal.favorites": "Favoritas",
      "personal.showAll": "Ver todas",
      "personal.favEmpty": "Marca una radio con la estrella para verla aquí.",
      "personal.favEmptyJs": "Marca una emisora con la estrella para acceder a ella directamente.",
      "personal.recents": "Escuchadas recientemente",
      "personal.clearRecents": "Borrar historial",
      "personal.export": "Exportar JSON",
      "personal.import": "Importar JSON",
      "personal.recentsEmpty": "Empieza a escuchar una emisora para verla aquí.",
      "personal.recentsEmptyJs": "Las radios que escuches aparecerán aquí.",
      "personal.emptyCompact": "Para ti: marca favoritas o reproduce una radio para ver tus accesos rápidos aquí.",
      "filter.toggle": "Filtros",
      "search.placeholder": "Buscar…",
      "search.aria": "Buscar emisora",
      "btn.favorites": "Favoritas",
      "btn.add": "Añadir",
      "filter.title": "Explorar emisoras",
      "filter.help": "Combina los filtros para encontrar lo que buscas.",
      "filter.content": "Contenido",
      "filter.contentAll": "Todo el contenido",
      "filter.music": "Música",
      "filter.news": "Noticias y programas",
      "filter.custom": "Mis emisoras",
      "filter.genre": "Género",
      "filter.genreAll": "Todos los géneros",
      "filter.region": "Zona",
      "filter.regionAll": "Todas las zonas",
      "filter.national": "Ámbito nacional",
      "filter.granadaLocal": "Granada · emisoras locales",
      "filter.chipsAria": "Accesos rápidos al catálogo",
      "filter.available": "{count} emisoras disponibles",
      "filter.showing": "Mostrando {shown} de {total} emisoras",
      "filter.clear": "Limpiar filtros",
      "filter.chipAll": "Todas",
      "filter.chipMusic": "Música",
      "filter.chipNews": "Noticias",
      "filter.chipGranada": "Granada",
      "list.aria": "Emisoras encontradas",
      "list.empty": "No hay emisoras con estos filtros. Prueba otra selección o pulsa «Limpiar filtros».",
      "list.live": "En directo",
      "list.siteAria": "Web oficial de {name}",
      "list.siteTitle": "Web oficial",
      "list.removeAria": "Quitar {name}",
      "list.removeTitle": "Quitar",
      "list.favAria": "Favorita: {name}",
      "list.favTitle": "Favorita",
      "list.playAria": "Reproducir {name}",
      "list.stopAria": "Detener {name}",
      "note": "Las imágenes identificativas de las emisoras se solicitan a proveedores externos al mostrarse. Las marcas pertenecen a sus titulares. OndaLibre no aloja ni retransmite audio y no está afiliada a ninguna emisora.",
      "note.more": "Más información",
      "about.title": "Acerca de OndaLibre",
      "about.lead": "OndaLibre es un reproductor de radio en directo de código abierto con identidad visual neón. Reúne 60 emisoras españolas nacionales, autonómicas y locales, y reproduce sus emisiones directamente en tu navegador: sin cuentas obligatorias, sin anuncios añadidos, sin servidor intermedio ni cookies propias.",
      "about.how": "Cómo funciona",
      "about.how1": "La página es un directorio de enlaces. Cuando eliges una emisora, tu navegador se conecta directamente al servidor de emisión de esa emisora y reproduce el audio tal cual lo emite, incluida su publicidad. OndaLibre no recibe, almacena, graba, modifica ni redistribuye el sonido.",
      "about.how2": "Puedes marcar favoritas y añadir tus propias emisoras pegando la dirección de su emisión. Puedes buscar y combinar filtros de contenido, género y zona, o usar los accesos rápidos del catálogo para mostrar música, noticias o radios locales de Granada. La sección «Para ti» coloca tus favoritas y tus últimas escuchas sobre el catálogo, con accesos rápidos. Todo eso se guarda únicamente en tu navegador. También puedes iniciar sesión con Google opcionalmente para mostrar tu perfil en esta página y consultar tus radios y géneros más escuchados en este navegador. El acceso no sincroniza las favoritas ni las estadísticas entre dispositivos.",
      "about.tech": "Tecnología",
      "about.techHtml": "HTML, CSS y JavaScript",
      "about.techHtmlDd": "Sin frameworks, sin compilación y sin dependencias de servidor. El código se entrega sin minificar para que pueda leerse y copiarse.",
      "about.techAudio": "Elemento <code>&lt;audio&gt;</code>",
      "about.techAudioDd": "Reproduce de forma nativa las emisiones MP3 y AAC (Icecast / SHOUTcast).",
      "about.techHls": "hls.js 1.6.13",
      "about.techHlsDd": "Reproduce emisiones HLS (<code>.m3u8</code>) mediante Media Source Extensions siempre que el navegador lo permita. El HLS nativo queda como respaldo, por ejemplo en Safari de iPhone. Es la biblioteca de reproducción externa, con licencia Apache-2.0, y se sirve desde esta misma página, no desde una CDN.",
      "about.techGis": "Google Identity Services (opcional)",
      "about.techGisDd": "Permite mostrar el perfil de Google en esta pestaña después de abrir el panel de acceso, si el propietario ha configurado un ID de cliente. No crea cuentas propias ni sincroniza datos.",
      "about.techLogos": "Logotipos de emisoras",
      "about.techLogosDd": "Se muestran imágenes de identificación enlazadas desde servidores externos, con carga diferida y un distintivo de texto cuando no hay imagen disponible. El navegador puede contactar con esos proveedores al mostrar las emisoras.",
      "about.techNow": "Información «Ahora suena»",
      "about.techNowDd": "La barra inferior muestra una descripción de la emisión. En 12 cadenas musicales puede consultar de forma opcional el índice público de Tuneping para obtener canción y artista, comprobando que la emisora coincida y que los datos sean recientes. Gozadera FM mantiene una fuente independiente de AzuraCast. Cuando faltan datos compatibles se muestra una descripción genérica, sin inventar títulos.",
      "about.techMedia": "Media Session API",
      "about.techMediaDd": "Conecta con las teclas multimedia y los controles de la pantalla de bloqueo. El indicador de barras de la parte inferior se anima cuando hay sonido en reproducción.",
      "about.techStorage": "localStorage",
      "about.techStorageDd": "Guarda en tu dispositivo el tema, el volumen, las favoritas, las emisoras añadidas, hasta ocho radios recientes, la última emisora y, si inicias sesión, las estadísticas locales de escucha. También guarda el idioma elegido.",
      "about.techCss": "Propiedades personalizadas de CSS",
      "about.techCssDd": "Tres temas (oscuro, claro y alto contraste) que por defecto siguen la preferencia del sistema. Tipografía del sistema: no se descargan fuentes.",
      "about.techHost": "Alojamiento estático",
      "about.techHostDd": "Son archivos estáticos: funcionan en GitHub Pages, en cualquier servidor web o abriendo <code>index.html</code>.",
      "about.techPwa": "Manifiesto de aplicación web",
      "about.techPwaDd": "Permite añadir la página a la pantalla de inicio del móvil y abrirla a pantalla completa, como una app.",
      "about.keys": "Atajos de teclado",
      "about.keySpace": "<kbd>Espacio</kbd>",
      "about.keySpaceDd": "Reproducir o detener",
      "about.keyArrows": "<kbd>←</kbd> <kbd>→</kbd>",
      "about.keyArrowsDd": "Emisora anterior o siguiente",
      "about.keySearch": "<kbd>/</kbd>",
      "about.keySearchDd": "Enfocar el buscador",
      "about.keyMute": "<kbd>M</kbd>",
      "about.keyMuteDd": "Silenciar o reactivar el sonido",
      "about.privacy": "Privacidad",
      "about.privacy1": "OndaLibre no establece cookies propias ni incorpora publicidad. Tus estadísticas personales de escucha solo se calculan en este dispositivo cuando inicias sesión. Los servidores de emisión se contactan cuando eliges una radio.",
      "about.privacy2": "Los logos de las emisoras se cargan desde servidores de terceros (por ejemplo, Facebook, X/Twitter o Wikimedia) al mostrarse en la lista o en el reproductor. Esos proveedores pueden recibir tu dirección IP, datos técnicos de la conexión y establecer cookies de terceros según sus políticas y los ajustes de tu navegador. Las imágenes se cargan en diferido y sin enviar la URL de procedencia; puedes bloquearlas en tu navegador.",
      "about.privacy3": "Al escuchar emisoras musicales configuradas para «Ahora suena», la aplicación puede consultar el servicio público <a href=\"https://tuneping.com/es/\" target=\"_blank\" rel=\"noopener noreferrer\">Tuneping</a>, que indexa metadatos de emisiones, o el servidor AzuraCast de Gozadera FM. Los proveedores pueden recibir tu dirección IP y datos técnicos. Estas consultas solo se realizan con la emisión activa y la página visible, sin enviar credenciales, cuenta de Google, favoritas ni estadísticas. La información puede no estar disponible y no implica que el proveedor tenga una relación con OndaLibre.",
      "about.privacy4": "Si abres el panel de acceso con Google y está configurado, se carga Google Identity Services desde los servidores de Google. Al iniciar sesión, Google devuelve datos básicos de tu cuenta (nombre y correo) para mostrarlos en la interfaz. OndaLibre no guarda el token ni tu perfil y no dispone de una base de datos de usuarios. Google puede tratar datos conforme a su propia política de privacidad. <a href=\"https://policies.google.com/privacy\" target=\"_blank\" rel=\"noopener noreferrer\">Privacidad de Google</a>.",
      "about.privacy5": "Tus preferencias, incluidas las emisoras favoritas y las escuchadas recientemente, se guardan solo en el almacenamiento local de tu navegador y no se envían a OndaLibre ni a Google. El historial reciente registra como máximo ocho emisoras y solo después de comenzar la reproducción; puedes borrarlo desde «Para ti» o desde los ajustes del navegador.",
      "about.privacy6": "Si inicias sesión, se registra el tiempo de reproducción por emisora y género en el almacenamiento local de este navegador, separado por un identificador derivado de tu cuenta de Google. No se guarda tu correo, identificador original ni token de acceso junto a las estadísticas. No se comparten, no se sincronizan entre dispositivos y puedes borrarlas desde las pestañas «Mis radios» y «Mis géneros». Al cerrar sesión se ocultan, pero permanecen en este dispositivo hasta que las borres.",
      "about.privacy7": "Al abrir la página, el navegador puede anticipar la conexión con unos pocos servidores de emisión muy usados (preconexión DNS/TLS). Esos proveedores pueden recibir tu dirección IP aunque todavía no hayas pulsado una radio. Al reproducir una emisora, tu navegador se conecta a los servidores de esa emisora o de su proveedor de emisión, que reciben tu dirección IP y los datos técnicos habituales de cualquier conexión web. Ese tratamiento corresponde a cada emisora y se rige por su propia política de privacidad.",
      "about.privacy8": "Las emisiones de audio directo se reproducen mediante el reproductor nativo del navegador, sin exigir cabeceras CORS a los servidores de las radios. Esto evita fallos y reconexiones innecesarias, pero el proveedor de emisión recibe tu dirección IP y puede tratar datos técnicos de conexión. Las posibles cookies de terceros se rigen por las políticas y ajustes del navegador. OndaLibre no establece cookies propias ni transmite datos de Google o favoritos a las emisoras.",
      "about.privacy9": "Las fuentes HLS procesadas mediante hls.js sí requieren que sus servidores permitan el acceso CORS a los fragmentos. La reconexión no puede eludir restricciones del navegador ni garantizar reproducción en segundo plano en Brave para Android.",
      "about.privacy10": "El servidor que aloja esta página (por ejemplo, GitHub Pages) puede registrar tu dirección IP en sus registros técnicos, como cualquier sitio web.",
      "about.privacy11": "Esta página usa Cloudflare Web Analytics sin cookies para medir visitas de forma agregada. Cloudflare puede recibir tu dirección IP y datos técnicos de la carga.",
      "about.legal": "Aviso legal",
      "about.legal1": "OndaLibre es un proyecto independiente y no está afiliado, patrocinado ni avalado por ninguna de las emisoras que aparecen. Los nombres y logotipos de las emisoras son marcas e imágenes de sus respectivos titulares y se usan únicamente para identificarlas. La inclusión de un logo no implica permiso para reutilizarlo en otros contextos. Todos los contenidos emitidos pertenecen a sus titulares.",
      "about.legal2": "La página solo enlaza emisiones que las emisoras ofrecen públicamente y sin restricciones de acceso. Cada emisora de la lista incluye un enlace a su web oficial.",
      "about.legal3": "<strong>Retirada de enlaces.</strong> Si representas a una emisora y quieres que se retire o se corrija su enlace, escribe al responsable de esta copia y se hará sin demora.",
      "about.owner": "<strong>Contacto y avisos:</strong> <a href=\"https://github.com/APR909/ondalibre/issues\" target=\"_blank\" rel=\"noopener noreferrer\">Incidencias en GitHub (APR909/ondalibre)</a>",
      "about.license": "Licencia",
      "about.license1": "El código de OndaLibre se publica bajo licencia MIT: puedes usarlo, copiarlo, modificarlo y redistribuirlo, también con fines comerciales, conservando el aviso de copyright. Incluye hls.js (© Dailymotion y colaboradores, licencia Apache-2.0), cuyo aviso está en la carpeta <code>lib/</code>. La licencia cubre el código, no las marcas ni las emisiones de las emisoras.",
      "about.back": "← Volver a las emisoras",
      "stats.eyebrow": "Tu actividad · este navegador",
      "stats.radiosTitle": "Radios más escuchadas",
      "stats.radiosIntro": "Porcentaje del tiempo total de reproducción de cada emisora desde que iniciaste el seguimiento. No cuenta las conexiones ni las pausas.",
      "stats.genresTitle": "Géneros más escuchados",
      "stats.genresIntro": "Distribución del tiempo escuchado por el género principal de cada emisora. Las radios personalizadas se agrupan como «Personalizadas».",
      "stats.empty": "Todavía no hay escuchas registradas.",
      "stats.radiosAria": "Clasificación de emisoras por tiempo escuchado",
      "stats.genresAria": "Clasificación de géneros por tiempo escuchado",
      "stats.radiosNote": "Solo para la cuenta iniciada en este dispositivo. Los porcentajes se calculan sobre el tiempo total escuchado y no se sincronizan.",
      "stats.genresNote": "Las estadísticas se guardan en este navegador, sin enviarlas a OndaLibre ni a Google.",
      "stats.clear": "Borrar mis estadísticas",
      "stats.needLogin": "Inicia sesión para consultar tu actividad.",
      "stats.total": "Tiempo total escuchado: {duration}",
      "stats.radioEmpty": "Empieza a reproducir una radio para ver aquí tus emisoras favoritas.",
      "stats.genreEmpty": "Escucha alguna emisora para conocer los géneros que más utilizas.",
      "stats.percentAria": "{percent} por ciento de las escuchas",
      "stats.listened": "{duration} de escucha",
      "stats.storageFail": "No se pueden guardar las estadísticas en este navegador. Comprueba sus permisos o espacio.",
      "stats.confirmClear": "¿Borrar todas las estadísticas de escucha de esta cuenta en este navegador?",
      "stats.stationFallback": "Emisora",
      "stats.genreFallback": "Otros",
      "player.aria": "Reproductor",
      "player.prev": "Emisora anterior",
      "player.next": "Emisora siguiente",
      "player.play": "Reproducir",
      "player.stop": "Detener",
      "player.choose": "Elige una emisora",
      "player.idle": "Parado",
      "player.connecting": "Conectando…",
      "player.buffering": "Cargando…",
      "player.retrying": "Reconectando…",
      "player.live": "En directo",
      "player.paused": "Pausado",
      "player.error": "Sin señal",
      "player.offline": "Sin Internet",
      "player.retry": "Reintento {n}/{total} · {seconds} s",
      "player.retryShort": "Reintento {n}/{total}",
      "player.tryingSource": "Probando otra señal…",
      "player.retryBtn": "Reintentar",
      "player.nextBtn": "Siguiente emisora",
      "player.favorite": "Añadir o quitar de favoritas",
      "player.share": "Copiar enlace de la emisora",
      "player.sleepAria": "Temporizador de apagado",
      "player.sleepOff": "⏱ Apagado",
      "player.sleep15": "⏱ 15 min",
      "player.sleep30": "⏱ 30 min",
      "player.sleep60": "⏱ 60 min",
      "toast.linkCopied": "Enlace copiado.",
      "toast.sleepSet": "Se apagará en {mins} min.",
      "toast.sleepOff": "Temporizador desactivado.",
      "toast.sleepDone": "Temporizador finalizado.",
      "toast.undo": "Deshacer",
      "toast.historyCleared": "Historial borrado.",
      "toast.historyRestored": "Historial restaurado.",
      "toast.exported": "Copia exportada.",
      "toast.imported": "Importadas {favs} favoritas y {custom} emisoras.",
      "toast.importError": "No se pudo leer el archivo JSON.",
      "player.noSignalPlay": "Sin señal. Pulsa Play.",
      "player.noConnectionPlay": "Sin conexión. Pulsa Play.",
      "player.forbiddenPlay": "No autorizada. Pulsa Play.",
      "player.gonePlay": "Retirada. Pulsa Play.",
      "player.missingPlay": "No encontrada. Pulsa Play.",
      "player.tapAgain": "Pulsa Play otra vez",
      "player.resuming": "Reanudando…",
      "player.volume": "Volumen",
      "player.liveRadio": "Radio en directo",
      "now.aria": "Información sobre lo que está sonando",
      "now.label": "AHORA SUENA",
      "now.pick": "Selecciona una radio",
      "now.pickTitle": "Selecciona una radio",
      "now.content": "Contenido de la emisión",
      "now.info": "Información de la emisión",
      "now.paused": "Emisión en pausa",
      "now.recovering": "Recuperando…",
      "now.noSignal": "No hay señal",
      "now.checkStream": "Comprueba la emisión",
      "now.recoverAudio": "Recuperando el audio…",
      "now.stopped": "Emisión detenida",
      "now.musicLive": "Música en directo",
      "now.classicalLive": "Música clásica en directo",
      "now.songUnavailable": "Canción no disponible",
      "now.news": "Noticias y programas",
      "now.newsLive": "Información en directo",
      "now.programmeLive": "Programación en directo",
      "now.data": "Datos: {provider}",
      "now.providerStation": "Emisora",
      "dialog.title": "Añadir emisora",
      "dialog.hint": "Pega la dirección directa de la emisión (MP3, AAC o <code>.m3u8</code>). Se guarda solo en este navegador.",
      "dialog.name": "Nombre",
      "dialog.url": "Dirección de la emisión",
      "dialog.cancel": "Cancelar",
      "dialog.add": "Añadir",
      "dialog.badUrl": "La dirección debe empezar por https:// o http://",
      "dialog.httpBlocked": "Los navegadores bloquean emisiones http:// en páginas https://. Busca una dirección https://",
      "custom.desc": "Añadida por ti",
      "custom.tag": "Mías",
      "custom.genre": "Personalizadas",
      "quick.play": "Reproducir {name}",
      "quick.stop": "Detener {name}"
    },
    en: {
      "meta.title.home": "Live radio · OndaLibre",
      "meta.title.about": "About · OndaLibre",
      "meta.title.statsRadios": "My stations · OndaLibre",
      "meta.title.statsGenres": "My genres · OndaLibre",
      "meta.description": "OndaLibre: live Spanish radio with a neon identity, 60 stations, favourites, regional filters and a PWA. Open source, with no required account.",
      "meta.ogTitle": "OndaLibre · live radio",
      "nav.aria": "Sections",
      "nav.stations": "Stations",
      "nav.statsRadios": "My stations",
      "nav.statsGenres": "My genres",
      "nav.about": "About",
      "lang.aria": "Language",
      "theme.aria": "Colour theme",
      "theme.dark": "Dark",
      "theme.light": "Light",
      "theme.contrast": "High contrast",
      "auth.signIn": "Sign in",
      "auth.signInAria": "Account: sign in with Google",
      "auth.accountAria": "Google account: {name}",
      "auth.title": "Google account",
      "auth.hint": "Optional. Sign in to see your personal listening stats, stored only in this browser.",
      "auth.signOut": "Sign out of OndaLibre",
      "auth.unconfigured": "Sign-in needs a Google client ID to be configured.",
      "auth.unconfiguredOpen": "Google sign-in is waiting for a client ID. See the project README.",
      "auth.googleAccount": "Google account",
      "auth.savedLocal": "Your activity is saved for this account in this browser. It is not synced across devices.",
      "auth.badCredential": "Could not read the Google response. Please try again.",
      "auth.noCrypto": "This browser cannot store stats securely. Try HTTPS.",
      "auth.sdkMissing": "Could not load Google Identity Services.",
      "auth.googleManaged": "Google handles sign-in. OndaLibre does not store your credentials.",
      "auth.loading": "Loading Google sign-in…",
      "auth.loadFailed": "Could not load Google. Check the connection and any browser blockers.",
      "auth.signedOut": "You have signed out of OndaLibre. Your Google session in this browser is still open.",
      "home.sr": "Live stations",
      "personal.eyebrow": "YOUR RADIO, YOUR WAY",
      "personal.title": "For you",
      "personal.explainer": "Your favourites and recent listens, in this browser.",
      "personal.favorites": "Favourites",
      "personal.showAll": "See all",
      "personal.favEmpty": "Star a station to see it here.",
      "personal.favEmptyJs": "Star a station to play it from here.",
      "personal.recents": "Recently played",
      "personal.clearRecents": "Clear history",
      "personal.export": "Export JSON",
      "personal.import": "Import JSON",
      "personal.recentsEmpty": "Start listening to a station to see it here.",
      "personal.recentsEmptyJs": "Stations you play will appear here.",
      "personal.emptyCompact": "For you: favourite or play a station to keep quick shortcuts here.",
      "filter.toggle": "Filters",
      "search.placeholder": "Search…",
      "search.aria": "Search stations",
      "btn.favorites": "Favourites",
      "btn.add": "Add",
      "filter.title": "Browse stations",
      "filter.help": "Combine filters to find what you want.",
      "filter.content": "Content",
      "filter.contentAll": "All content",
      "filter.music": "Music",
      "filter.news": "News and talk",
      "filter.custom": "My stations",
      "filter.genre": "Genre",
      "filter.genreAll": "All genres",
      "filter.region": "Area",
      "filter.regionAll": "All areas",
      "filter.national": "Nationwide",
      "filter.granadaLocal": "Granada · local stations",
      "filter.chipsAria": "Quick catalogue filters",
      "filter.available": "{count} stations available",
      "filter.showing": "Showing {shown} of {total} stations",
      "filter.clear": "Clear filters",
      "filter.chipAll": "All",
      "filter.chipMusic": "Music",
      "filter.chipNews": "News",
      "filter.chipGranada": "Granada",
      "list.aria": "Stations found",
      "list.empty": "No stations match these filters. Try another selection or tap “Clear filters”.",
      "list.live": "Live",
      "list.siteAria": "Official site of {name}",
      "list.siteTitle": "Official site",
      "list.removeAria": "Remove {name}",
      "list.removeTitle": "Remove",
      "list.favAria": "Favourite: {name}",
      "list.favTitle": "Favourite",
      "list.playAria": "Play {name}",
      "list.stopAria": "Stop {name}",
      "note": "Station images are requested from external providers when shown. Trademarks belong to their owners. OndaLibre does not host or rebroadcast audio and is not affiliated with any station.",
      "note.more": "More information",
      "about.title": "About OndaLibre",
      "about.lead": "OndaLibre is an open-source live radio player with a neon visual identity. It lists 60 Spanish national, regional and local stations and plays their streams directly in your browser: no required account, no added ads, no intermediate server and no first-party cookies.",
      "about.how": "How it works",
      "about.how1": "The page is a directory of links. When you choose a station, your browser connects directly to that station’s stream server and plays the audio as broadcast, including its advertising. OndaLibre does not receive, store, record, modify or redistribute the sound.",
      "about.how2": "You can mark favourites and add your own stations by pasting a stream URL. You can search and combine content, genre and area filters, or use the catalogue shortcuts for music, news or local Granada stations. The “For you” section places your favourites and recent listens above the catalogue, with one-tap shortcuts. All of that is stored only in your browser. You can also optionally sign in with Google to show your profile on this page and view your most-played stations and genres in this browser. Sign-in does not sync favourites or stats across devices.",
      "about.tech": "Technology",
      "about.techHtml": "HTML, CSS and JavaScript",
      "about.techHtmlDd": "No frameworks, no build step and no server dependencies. The code is shipped unminified so it can be read and copied.",
      "about.techAudio": "<code>&lt;audio&gt;</code> element",
      "about.techAudioDd": "Plays MP3 and AAC streams natively (Icecast / SHOUTcast).",
      "about.techHls": "hls.js 1.6.13",
      "about.techHlsDd": "Plays HLS streams (<code>.m3u8</code>) through Media Source Extensions whenever the browser allows it. Native HLS remains the fallback, for example in iPhone Safari. It is the external playback library, Apache-2.0 licensed, and is served from this same page, not from a CDN.",
      "about.techGis": "Google Identity Services (optional)",
      "about.techGisDd": "Shows the Google profile in this tab after the sign-in panel is opened, if the owner has configured a client ID. It does not create first-party accounts or sync data.",
      "about.techLogos": "Station logos",
      "about.techLogosDd": "Identification images are linked from external servers, with lazy loading and a text badge when no image is available. The browser may contact those providers when stations are shown.",
      "about.techNow": "“Now playing” information",
      "about.techNowDd": "The bottom bar shows a description of the broadcast. On 12 music networks it may optionally query the public Tuneping index for song and artist, checking that the station matches and that the data is recent. Gozadera FM keeps an independent AzuraCast source. When compatible data is missing, a generic description is shown, without inventing titles.",
      "about.techMedia": "Media Session API",
      "about.techMediaDd": "Connects to media keys and lock-screen controls. The bar indicator at the bottom animates while sound is actually playing.",
      "about.techStorage": "localStorage",
      "about.techStorageDd": "Stores the theme, volume, favourites, added stations, up to eight recent stations, the last station and, if you sign in, local listening stats on your device. It also stores the chosen language.",
      "about.techCss": "CSS custom properties",
      "about.techCssDd": "Three themes (dark, light and high contrast) that follow the system preference by default. System fonts: no fonts are downloaded.",
      "about.techHost": "Static hosting",
      "about.techHostDd": "These are static files: they work on GitHub Pages, any web server, or by opening <code>index.html</code>.",
      "about.techPwa": "Web app manifest",
      "about.techPwaDd": "Lets you add the page to a phone home screen and open it full screen, like an app.",
      "about.keys": "Keyboard shortcuts",
      "about.keySpace": "<kbd>Space</kbd>",
      "about.keySpaceDd": "Play or stop",
      "about.keyArrows": "<kbd>←</kbd> <kbd>→</kbd>",
      "about.keyArrowsDd": "Previous or next station",
      "about.keySearch": "<kbd>/</kbd>",
      "about.keySearchDd": "Focus search",
      "about.keyMute": "<kbd>M</kbd>",
      "about.keyMuteDd": "Mute or unmute audio",
      "about.privacy": "Privacy",
      "about.privacy1": "OndaLibre sets no first-party cookies and includes no advertising. Your personal listening stats are calculated on this device only when you sign in. Stream servers are contacted when you choose a station.",
      "about.privacy2": "Station logos load from third-party hosts (for example Facebook, X/Twitter or Wikimedia) when shown in the list or player. Those providers may receive your IP address and technical connection data and may set third-party cookies according to their policies and your browser settings. Images load lazily without sending the referring URL; you can block them in browser settings.",
      "about.privacy3": "When you listen to music stations configured for “Now playing”, the app may query the public <a href=\"https://tuneping.com/es/\" target=\"_blank\" rel=\"noopener noreferrer\">Tuneping</a> service, which indexes broadcast metadata, or Gozadera FM’s AzuraCast server. Providers may receive your IP address and technical data. These requests happen only while a stream is active and the page is visible, without sending credentials, Google account, favourites or stats. The information may be unavailable and does not imply a relationship between the provider and OndaLibre.",
      "about.privacy4": "If you open the Google sign-in panel and it is configured, Google Identity Services loads from Google’s servers. When you sign in, Google returns basic account data (name and email) to display in the interface. OndaLibre does not store the token or your profile and has no user database. Google may process data under its own privacy policy. <a href=\"https://policies.google.com/privacy\" target=\"_blank\" rel=\"noopener noreferrer\">Google privacy</a>.",
      "about.privacy5": "Your preferences, including favourite and recently played stations, are stored only in this browser’s local storage and are not sent to OndaLibre or Google. Recent history records at most eight stations and only after playback has started; you can clear it from “For you” or from browser settings.",
      "about.privacy6": "If you sign in, playback time by station and genre is recorded in this browser’s local storage, separated by an identifier derived from your Google account. Your email, original identifier and access token are not stored with the stats. They are not shared, not synced across devices, and you can delete them from the “My stations” and “My genres” tabs. Signing out hides them, but they remain on this device until you delete them.",
      "about.privacy7": "When the page opens, the browser may preconnect to a few heavily used stream servers (DNS/TLS preconnect). Those providers may receive your IP address even if you have not yet chosen a station. When you play a station, your browser connects to that station’s servers or its streaming provider, which receive your IP address and the usual technical data of any web connection. That processing belongs to each station and is governed by its own privacy policy.",
      "about.privacy8": "Direct audio streams play through the browser’s native player, without requiring CORS headers from radio servers. This avoids failures and unnecessary reconnects, but the streaming provider receives your IP address and may process technical connection data. Any third-party cookies follow browser and provider policies and settings. OndaLibre sets no first-party cookies and does not send Google data or favourites to stations.",
      "about.privacy9": "HLS sources processed through hls.js do require their servers to allow CORS access to fragments. Reconnection cannot bypass browser restrictions or guarantee background playback in Brave for Android.",
      "about.privacy10": "The server that hosts this page (for example GitHub Pages) may log your IP address in its technical logs, like any website.",
      "about.privacy11": "This page uses cookie-free Cloudflare Web Analytics to count visits in aggregate. Cloudflare may receive your IP address and technical page-load data.",
      "about.legal": "Legal notice",
      "about.legal1": "OndaLibre is an independent project and is not affiliated with, sponsored by or endorsed by any of the stations listed. Station names and logos are trademarks and images of their respective owners and are used only to identify them. Including a logo does not grant permission to reuse it in other contexts. All broadcast content belongs to its owners.",
      "about.legal2": "The page only links streams that stations offer publicly and without access restrictions. Each station in the list includes a link to its official website.",
      "about.legal3": "<strong>Link removal.</strong> If you represent a station and want its link removed or corrected, write to the person responsible for this copy and it will be done without delay.",
      "about.owner": "<strong>Contact &amp; reports:</strong> <a href=\"https://github.com/APR909/ondalibre/issues\" target=\"_blank\" rel=\"noopener noreferrer\">GitHub Issues (APR909/ondalibre)</a>",
      "about.license": "Licence",
      "about.license1": "OndaLibre’s code is published under the MIT licence: you may use, copy, modify and redistribute it, including commercially, while keeping the copyright notice. It includes hls.js (© Dailymotion and contributors, Apache-2.0 licence), whose notice is in the <code>lib/</code> folder. The licence covers the code, not station trademarks or broadcasts.",
      "about.back": "← Back to stations",
      "stats.eyebrow": "Your activity · this browser",
      "stats.radiosTitle": "Most played stations",
      "stats.radiosIntro": "Share of total playback time for each station since tracking started. Connections and pauses are not counted.",
      "stats.genresTitle": "Most played genres",
      "stats.genresIntro": "Share of listening time by each station’s primary genre. Custom stations are grouped as “Custom”.",
      "stats.empty": "No listening recorded yet.",
      "stats.radiosAria": "Station ranking by listening time",
      "stats.genresAria": "Genre ranking by listening time",
      "stats.radiosNote": "Only for the account signed in on this device. Percentages are of total listening time and are not synced.",
      "stats.genresNote": "Stats are stored in this browser and are not sent to OndaLibre or Google.",
      "stats.clear": "Delete my stats",
      "stats.needLogin": "Sign in to view your activity.",
      "stats.total": "Total listening time: {duration}",
      "stats.radioEmpty": "Start playing a station to see your favourites here.",
      "stats.genreEmpty": "Play a station to see the genres you use most.",
      "stats.percentAria": "{percent} percent of listening",
      "stats.listened": "{duration} listened",
      "stats.storageFail": "Stats cannot be saved in this browser. Check its permissions or free space.",
      "stats.confirmClear": "Delete all listening stats for this account in this browser?",
      "stats.stationFallback": "Station",
      "stats.genreFallback": "Other",
      "player.aria": "Player",
      "player.prev": "Previous station",
      "player.next": "Next station",
      "player.play": "Play",
      "player.stop": "Stop",
      "player.choose": "Pick a station",
      "player.idle": "Stopped",
      "player.connecting": "Connecting…",
      "player.buffering": "Loading…",
      "player.retrying": "Retrying…",
      "player.live": "Live",
      "player.paused": "Paused",
      "player.error": "No signal",
      "player.offline": "Offline",
      "player.retry": "Retry {n}/{total} · {seconds} s",
      "player.retryShort": "Retry {n}/{total}",
      "player.tryingSource": "Trying another source…",
      "player.retryBtn": "Retry",
      "player.nextBtn": "Next station",
      "player.favorite": "Toggle favorite",
      "player.share": "Copy station link",
      "player.sleepAria": "Sleep timer",
      "player.sleepOff": "⏱ Off",
      "player.sleep15": "⏱ 15 min",
      "player.sleep30": "⏱ 30 min",
      "player.sleep60": "⏱ 60 min",
      "toast.linkCopied": "Station link copied.",
      "toast.sleepSet": "Sleep timer set for {mins} min.",
      "toast.sleepOff": "Sleep timer off.",
      "toast.sleepDone": "Sleep timer finished.",
      "toast.undo": "Undo",
      "toast.historyCleared": "History cleared.",
      "toast.historyRestored": "History restored.",
      "toast.exported": "Backup exported.",
      "toast.imported": "Imported {favs} favorites and {custom} custom stations.",
      "toast.importError": "Could not read that JSON file.",
      "player.noSignalPlay": "No signal. Tap Play.",
      "player.noConnectionPlay": "Offline. Tap Play.",
      "player.forbiddenPlay": "Denied. Tap Play.",
      "player.gonePlay": "Gone. Tap Play.",
      "player.missingPlay": "Not found. Tap Play.",
      "player.tapAgain": "Tap Play again",
      "player.resuming": "Resuming…",
      "player.volume": "Volume",
      "player.liveRadio": "Live radio",
      "now.aria": "Information about what is playing",
      "now.label": "NOW PLAYING",
      "now.pick": "Pick a station",
      "now.pickTitle": "Pick a station",
      "now.content": "Broadcast content",
      "now.info": "Broadcast information",
      "now.paused": "Broadcast paused",
      "now.recovering": "Recovering…",
      "now.noSignal": "No signal",
      "now.checkStream": "Check the stream",
      "now.recoverAudio": "Recovering audio…",
      "now.stopped": "Broadcast stopped",
      "now.musicLive": "Live music",
      "now.classicalLive": "Live classical music",
      "now.songUnavailable": "Song unavailable",
      "now.news": "News and talk",
      "now.newsLive": "Live news",
      "now.programmeLive": "Live programming",
      "now.data": "Data: {provider}",
      "now.providerStation": "Station",
      "dialog.title": "Add station",
      "dialog.hint": "Paste the direct stream URL (MP3, AAC or <code>.m3u8</code>). It is saved only in this browser.",
      "dialog.name": "Name",
      "dialog.url": "Stream URL",
      "dialog.cancel": "Cancel",
      "dialog.add": "Add",
      "dialog.badUrl": "The URL must start with https:// or http://",
      "dialog.httpBlocked": "Browsers block http:// streams on https:// pages. Look for an https:// URL",
      "custom.desc": "Added by you",
      "custom.tag": "Mine",
      "custom.genre": "Custom",
      "quick.play": "Play {name}",
      "quick.stop": "Stop {name}"
    }
  };

  const TAGS = {
    es: {},
    en: {
      "Noticias": "News", "Pública": "Public", "Música": "Music", "Regional": "Regional",
      "Nacional": "National", "Clásica": "Classical", "Clásicos": "Classics", "Rock": "Rock",
      "Flamenco": "Flamenco", "Granada": "Granada", "Deportes": "Sports", "Economía": "Economy",
      "Programas": "Programmes", "Urbana": "Urban", "Electrónica": "Electronic",
      "Reguetón": "Reggaeton", "Andalucía": "Andalusia", "Aragón": "Aragon",
      "Asturias": "Asturias", "Baleares": "Balearic Islands", "Canarias": "Canary Islands",
      "Castilla-La Mancha": "Castile-La Mancha", "Castilla y León": "Castile and León",
      "Cataluña": "Catalonia", "Comunidad Valenciana": "Valencian Community",
      "Extremadura": "Extremadura", "Galicia": "Galicia", "Murcia": "Murcia",
      "País Vasco": "Basque Country", "Mías": "Mine"
    }
  };

  const GENRES = {
    es: {},
    en: {
      "Noticias": "News", "Clásica": "Classical", "Alternativa": "Alternative", "Pop": "Pop",
      "Música en español": "Spanish music", "Rock": "Rock", "Clásicos": "Classics",
      "Flamenco": "Flamenco", "Música": "Music", "Deportes": "Sports", "Economía": "Economy",
      "Programas": "Programmes", "Urbana": "Urban", "Electrónica": "Electronic",
      "Reguetón": "Reggaeton", "Personalizadas": "Custom", "Otros": "Other"
    }
  };

  const REGIONS = {
    es: {
      "Andalucía": "Andalucía", "Aragón": "Aragón", "Asturias": "Asturias",
      "Baleares": "Islas Baleares", "Canarias": "Canarias",
      "Castilla-La Mancha": "Castilla-La Mancha", "Cataluña": "Cataluña",
      "Extremadura": "Extremadura", "Galicia": "Galicia", "País Vasco": "País Vasco",
      "Comunidad Valenciana": "Comunidad Valenciana", "Murcia": "Región de Murcia",
      "Castilla y León": "Castilla y León"
    },
    en: {
      "Andalucía": "Andalusia", "Aragón": "Aragon", "Asturias": "Asturias",
      "Baleares": "Balearic Islands", "Canarias": "Canary Islands",
      "Castilla-La Mancha": "Castile-La Mancha", "Cataluña": "Catalonia",
      "Extremadura": "Extremadura", "Galicia": "Galicia", "País Vasco": "Basque Country",
      "Comunidad Valenciana": "Valencian Community", "Murcia": "Region of Murcia",
      "Castilla y León": "Castile and León"
    }
  };

  const STATIONS_EN = {
    rne: "News and magazine shows from Spain’s state public radio",
    radioclasica: "Classical music, opera and jazz",
    radio3: "Alternative music and culture",
    radio5: "News around the clock",
    ser: "News, talk and sport",
    cope: "News, talk and sport",
    ondacero: "News, talk and sport",
    esradio: "Current affairs and opinion",
    canalsur: "Andalusia’s public radio",
    canalfiesta: "Spanish-language music from Andalusia",
    catradio: "Catalonia’s public radio",
    icat: "Contemporary music and culture",
    los40: "Pop and current hits",
    dial: "Spanish-language music",
    cadena100: "Pop from yesterday and today",
    rockfm: "Rock classics",
    kissfm: "Greatest hits from the 80s, 90s and today",
    los40classic: "Pop and rock classics from the 80s, 90s and 2000s",
    radiole: "Copla, flamenco and rumba",
    europafm: "Current hits, pop and entertainment",
    melodiafm: "Music classics from the 80s, 90s and beyond",
    megastarfm: "Pop, dance and youth hits",
    rac1: "News, sport and entertainment in Catalan",
    radio4: "News and culture in Catalan",
    radioeuskadi: "News and sport from the Basque Country",
    euskadiirratia: "General public radio in Basque",
    gaztea: "Youth music and culture in Basque",
    radiovitoria: "Local news, current affairs and sport from Álava",
    eitbmusika: "Music selection from Basque public radio",
    radiogalega: "News, culture and current affairs from Galicia in Galician",
    radiogalegamusica: "Music selection from Galician public radio",
    aragonradio: "News and regional programming from Aragon",
    canariasradio: "News, culture and sport from the Canary Islands",
    ib3radio: "News from the Balearic Islands in Catalan",
    cmmradio: "Regional news from Castile-La Mancha",
    rpa: "Asturias public radio, news and local coverage",
    canalextremaduraradio: "News, culture and life in Extremadura",
    sergranada: "Local news and current affairs from Granada",
    ondacerogranada: "News and local programming from Granada",
    granadafm: "Local station with music and Granada programming",
    gozaderafm: "Reggaeton, electrolatino and urban music",
    radiomarca: "Live sport and sports broadcasts",
    capitalradio: "Economy, markets, business and finance",
    radiointereconomia: "Economy, business and current affairs",
    los40urban: "Urban hits, reggaeton and trap",
    los40dance: "Dance, electronic music and DJ sets",
    radiomaria: "Religious, cultural and companion programmes",
    rac105: "Music hits in Catalan",
    flaixfm: "Dance and electronic music from Catalonia",
    flaixbac: "Pop and current music in Catalan",
    radioteletaxi: "Popular music, rumba and Spanish-language songs",
    apunt: "Valencian public radio: news and culture",
    ondaregional: "News and culture from the Region of Murcia",
    ondaregionalmusica: "Music selection from Murcia’s public radio",
    ondavasca: "News, talk and sport from the Basque Country",
    flamencoradio: "Flamenco and Andalusian music from Canal Sur",
    copegranada: "News and local programming from Granada",
    ondacadiz: "Local news and programming from Cádiz",
    esradiocyl: "News and programmes from Castile and León",
    radio7: "Local news and entertainment from Biscay"
  };

  function readQueryLang() {
    try {
      const value = new URLSearchParams(location.search).get("lang");
      return SUPPORTED.has(value) ? value : null;
    } catch { return null; }
  }

  function readSavedLang() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.has(value) ? value : null;
    } catch { return null; }
  }

  function browserLang() {
    const raw = String((navigator.languages && navigator.languages[0]) || navigator.language || "");
    return raw.toLowerCase().startsWith("en") ? "en" : "es";
  }

  function resolveLang() {
    return readQueryLang() || readSavedLang() || browserLang();
  }

  let lang = resolveLang();

  function interpolate(template, vars) {
    return String(template).replace(/\{(\w+)\}/g, (_, key) =>
      vars && vars[key] != null ? String(vars[key]) : "");
  }

  function t(key, vars) {
    const table = UI[lang] || UI.es;
    const fallback = UI.es[key];
    const value = table[key] != null ? table[key] : fallback;
    return value == null ? key : interpolate(value, vars);
  }

  function tagLabel(tag) {
    if (lang === "es") return tag;
    return (TAGS.en && TAGS.en[tag]) || tag;
  }

  function genreLabel(genre) {
    if (!genre) return genre;
    if (lang === "es") return genre;
    return (GENRES.en && GENRES.en[genre]) || genre;
  }

  function regionLabel(region) {
    const table = REGIONS[lang] || REGIONS.es;
    return table[region] || region;
  }

  function stationDesc(station) {
    if (!station) return t("custom.desc");
    if (lang === "en" && STATIONS_EN[station.id]) return STATIONS_EN[station.id];
    if (station.desc === "Añadida por ti" || !station.desc) return t("custom.desc");
    return station.desc;
  }

  function stationGenre(station) {
    const genre = station && station.genre ? station.genre : "Personalizadas";
    if (genre === "Personalizadas") return t("custom.genre");
    return genreLabel(genre);
  }

  function stationTags(station) {
    const tags = Array.isArray(station && station.tags) ? station.tags : [];
    return tags.map((tag) => tag === "Mías" ? t("custom.tag") : tagLabel(tag));
  }

  function searchBlob(station, regionName) {
    const tags = Array.isArray(station.tags) ? station.tags : [];
    const englishTags = tags.map((tag) => TAGS.en[tag] || tag);
    return [
      station.name, station.desc, station.genre, regionName,
      REGIONS.es[regionName] || "", REGIONS.en[regionName] || "",
      STATIONS_EN[station.id] || "",
      GENRES.en[station.genre] || "",
      ...tags, ...englishTags
    ].join(" ");
  }

  function currentView() {
    const view = document.documentElement.getAttribute("data-view") || "home";
    if (view === "about") return "about";
    if (view === "stats-radios") return "statsRadios";
    if (view === "stats-genres") return "statsGenres";
    return "home";
  }

  function applyMeta() {
    document.documentElement.lang = lang;
    const titleKey = "meta.title." + currentView();
    document.title = t(titleKey);
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", t("meta.description"));
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", t("meta.ogTitle"));
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", t("meta.description"));
  }

  function applyDom() {
    applyMeta();
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-html]").forEach((node) => {
      node.innerHTML = t(node.getAttribute("data-i18n-html"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      node.setAttribute("placeholder", t(node.getAttribute("data-i18n-placeholder")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria")));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((node) => {
      node.setAttribute("title", t(node.getAttribute("data-i18n-title")));
    });
    document.querySelectorAll("[data-lang-btn]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.langBtn === lang));
    });
  }

  function persist(next) {
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }

  function syncUrl(next) {
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", next);
      history.replaceState(null, "", url);
    } catch { /* ignore malformed URLs */ }
  }

  function setLang(next, options = {}) {
    if (!SUPPORTED.has(next)) return lang;
    lang = next;
    if (options.persist !== false) persist(next);
    if (options.updateUrl) syncUrl(next);
    applyDom();
    document.dispatchEvent(new CustomEvent("ondalibre:lang", { detail: { lang } }));
    return lang;
  }

  function bindSwitcher() {
    const group = document.querySelector(".langs");
    if (!group || group.dataset.bound === "true") return;
    group.dataset.bound = "true";
    group.addEventListener("click", (event) => {
      const button = event.target.closest("[data-lang-btn]");
      if (!button) return;
      setLang(button.dataset.langBtn, { persist: true, updateUrl: true });
    });
  }

  function boot() {
    lang = resolveLang();
    if (readQueryLang()) persist(lang);
    applyDom();
    bindSwitcher();
  }

  window.OndaI18n = {
    get lang() { return lang; },
    t, setLang, apply: applyDom, applyMeta,
    tagLabel, genreLabel, regionLabel,
    stationDesc, stationGenre, stationTags, searchBlob,
    resolveLang
  };

  document.documentElement.lang = lang;
  if (document.body) boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
