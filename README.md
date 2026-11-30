# BOOKFUN

> Convertimos la lectura en entretenimiento.

Prototipo navegable de alta fidelidad para el **Trabajo Final de Diseño de Interfaces** (IES 9-023, Prof. Romina Abel).
Implementa el **punto 2 de la guía** — las tres pantallas funcionales **Inicio**, **Dashboard** y **Mi lectura** — más las pantallas de apoyo que completan el producto (Acceso, Explorar libros, Detalle del libro, Perfil).

Hecho con **HTML, CSS y JavaScript** (sin frameworks ni dependencias), organizado como un proyecto de desarrollo real.

## Qué es real y qué es demostración

| Función | Estado | Cómo funciona |
|---|---|---|
| **Texto de los libros** | **Real e íntegro en los 18 títulos del catálogo** | Todas las obras son de **dominio público** y están transcriptas en **Wikisource en español**. La app lee el índice real de cada obra (capítulos en orden), reparte las páginas según la extensión de cada capítulo y descarga el texto a medida que se lee; queda en caché. *Orgullo y prejuicio* conserva además los marcadores de página de la edición de 1924. *Martín Fierro* se muestra en verso. |
| **Buscar cualquier libro de la web** | **Real** | En Explorar, `Enter` busca en **Open Library** (datos y portadas) y **Wikisource** (texto). Si la obra está en Wikisource se lee **completa**; si tiene derechos vigentes se agrega con una **vista previa** (resumen de Wikipedia, CC BY-SA) y se indica con claridad. Los libros agregados viven en el navegador. |
| | Respaldo sin conexión | Si no hay internet y el capítulo no está en caché, se muestra un fragmento ilustrativo señalado como tal. |
| **Portadas** | Reales | Ediciones en castellano en Open Library Covers, con respaldo SVG en el color del libro. |
| **Racha y protector** | **Reales** | Cada página leída registra el día. La racha se calcula con los días consecutivos; el **protector de racha** (1, se recarga los lunes) congela un día sin lectura en vez de romperla y la llama se ve de hielo hasta que volvés a leer. Se siembran 6 días de actividad de demostración la primera vez. |
| **Estadísticas** | Mixtas | Páginas por día (gráfico), días con lectura, páginas en la app y libros terminados son reales; libros previos, horario habitual y sesión más larga son un historial ilustrativo. |
| **Playlist y sonidos** | **Reales** | Ambientes sintetizados con **Web Audio** (lluvia, viento, fuego, noche, piano, atmósfera), efecto de hoja de papel al pasar de página (tres gestos, con variación aleatoria), fanfarria al terminar. Sin archivos ni licencias. Se pueden sumar .mp3 propios. |
| **Finales alternativos** | **Varían cada vez** | Dos finales escritos por libro y, después, un generador que combina los personajes del libro con motivos del género: *Otro final* nunca repite el anterior. Se pueden guardar. |
| **Cuenta, foto, progreso, favoritos, terminados, tema** | Reales (locales) | `localStorage` de este navegador; la foto se recorta a 192 px y se guarda en la cuenta. |
| **Tutorial guiado** | Real | Un recorrido corto en **cada pantalla** la primera vez que se entra (Dashboard, Explorar, Libro, Mi lectura, Perfil). Se reinicia desde Perfil. |
| IA y fichas de personajes | Demostración | Respuestas guionadas y fichas escritas para los títulos del catálogo. |

---

## Cómo ejecutarlo

| Opción | Cuándo usarla |
|---|---|
| **Doble clic en `index.html`** | Recomendada para la defensa. No necesita servidor ni instalación. |
| **Live Server (VS Code)** | Clic derecho sobre `index.html` → *Open with Live Server*. |
| **`dist/index.html`** | La misma app en **un solo archivo** (CSS y JS incluidos). Para mail, pendrive o cualquier equipo. Se regenera con `node scripts/build.js` (o `npm run build`). |

- **Con internet** se ven las portadas reales, el texto íntegro de los libros de dominio público y las vistas previas de Wikipedia. **Sin internet** todo sigue funcionando con portadas generadas y texto ilustrativo: la interfaz nunca queda rota.
- Tipografías: Inter (interfaz) y Fraunces (editorial) desde Google Fonts; sin conexión caen a la del sistema y a Georgia.
- `assets/video/intro.mp4` es el video de la apertura; `assets/audio/` queda listo para .mp3 propios (declarar `src` en la pista, en `src/data/books.js`).

### Credenciales

No hay usuarios precargados: la primera vez se **crea una cuenta** (queda guardada en el navegador). Si ya existe una, la pantalla de acceso abre en *Iniciar sesión*.
Para la demo: nombre `Denise`, correo `denise@bookfun.com`, contraseña `lectura123` (o cualquiera de 6+ caracteres).

### Atajos útiles en la defensa

- **`G`** muestra/oculta la **grilla de 12 columnas** sobre la pantalla (para mostrar la retícula al tribunal).
- **`←` `→`** en Mi lectura pasan de página; **`F`** activa el **modo enfoque** (atenúa todo lo que no es el libro; `Esc` sale).
- **Ir a pág.** (al pie del lector) salta a cualquier página: útil para mostrar el final del libro y la celebración.
- **Perfil → Tutorial guiado → Repetir** reinicia los recorridos de todas las pantallas. La intro se repite abriendo una pestaña nueva.
- En **Explorar**, escribí un título que no esté (p. ej. *Drácula* o *El fantasma de Canterville*) y presioná **Enter**: busca en la web y lo agrega a la biblioteca.
- La **racha congelada** se puede mostrar cambiando la fecha del sistema un día adelante (o esperando): el protector se usa solo y la llama pasa a hielo.
- El conmutador **Claro / Oscuro** cambia el tema (se recuerda).

### Recorrido sugerido para la defensa (5–8 min)
1. Intro (6 s) → Inicio: propuesta de valor, CTA, portadas reales.
2. Crear cuenta → “¿Ya estás leyendo algo?” → elegir *La isla del tesoro* (o cualquiera), página 1.
3. Dashboard: tutorial guiado (6 pasos sobre la interfaz real), racha con llama animada y protector, estadísticas con gráfico, grilla con `G`.
4. Mi lectura: texto íntegro descargado de Wikisource; pasar páginas (suena la hoja); modo enfoque; *Crear final alternativo* dos veces (cambia); playlist sonando; mini reproductor.
5. Ir a la última página → celebración, insignia, recomendaciones por género/favoritos → empezar el siguiente.
6. Explorar: buscar *Drácula* + Enter → agregar desde la web. Perfil: foto, favoritos, terminados, tema oscuro.

---

## Recorrido

```
INTRO (3 s, omitible)
   │
INICIO ──► ACCESO (crear cuenta → ¿ya estás leyendo algo? / iniciar sesión)
   │                     │
   └─────────────────────▼
                     DASHBOARD ──► MI LECTURA ──► (volver al Dashboard)
                        │
                        ├──► EXPLORAR LIBROS ──► LIBRO (detalle) ──► Mi lectura
                        └──► PERFIL (cuenta, tema, favoritos, cerrar sesión)
```

| Pantalla | Rol según la guía | Tarea que resuelve |
|---|---|---|
| **Inicio** `#inicio` | Pantalla 1 · Acceso y bienvenida | Entender la propuesta y entrar |
| **Acceso** `#acceso` | Parte de la pantalla 1 (acceso) | Crear cuenta / iniciar sesión / cargar la lectura actual |
| **Dashboard** `#dashboard` | Pantalla 2 · Control y monitoreo | Ver lectura actual, racha, estadísticas y sugerencias |
| **Mi lectura** `#lectura` | Pantalla 3 · Sección (operación) | Leer, avanzar/retroceder, registrar progreso, usar herramientas |
| Explorar `#explorar` · Libro `#libro/<id>` | Apoyo | Buscar, filtrar, guardar favoritos, empezar un libro |
| Perfil `#perfil` | Apoyo | Cuenta, preferencia de tema, favoritos, cerrar sesión |

Datos ilustrativos (alcance 1.9): *El principito*, **96 de 142 páginas**, **68 %**. Progreso, cuenta, favoritos y tema se guardan en `localStorage`.

---

## Estructura del proyecto

```
bookfun/
├── index.html                   # Punto de entrada: carga estilos y scripts en orden
├── README.md
├── package.json                 # Solo el script de build (sin dependencias)
├── assets/video/intro.mp4       # Video de la apertura (assets/audio/ para mp3 propios)
├── dist/                        # Build: index.html de archivo único + assets/ (generado)
├── scripts/build.js             # Inlinea src/ dentro de index.html → dist/
└── src/
    ├── main.js                  # Inicializa tema, grilla, router, favoritos e intro
    ├── router.js                # Hash router con parámetros (#libro/<id>) y guardas de sesión
    ├── config/constants.js      # Namespace global, rutas, claves de storage
    ├── utils/
    │   ├── dom.js               # html`` (plantillas con escape automático), $, $$, render
    │   ├── format.js            # percent, greeting, longDate, minutes, hash, isEmail…
    │   └── gridOverlay.js       # Overlay de 12 columnas (tecla G)
    ├── data/
    │   ├── books.js             # 18 obras de dominio público: portada, acento, Wikisource, personajes, finales
    │   └── user.js              # Historial previo ilustrativo (libros terminados antes de la app)
    ├── services/
    │   ├── storage.service.js   # Capa sobre localStorage (respaldo en memoria)
    │   ├── theme.service.js     # Claro / oscuro (sistema → preferencia guardada)
    │   ├── auth.service.js      # Registro, login, sesión (demo local, contraseña hasheada)
    │   ├── library.service.js   # Búsqueda, filtros, favoritos, recomendaciones (géneros + favoritos)
    │   ├── text.service.js      # Índice y texto íntegro desde Wikisource (paginación por extensión, verso) → Wikipedia → local, con caché
    │   ├── web.service.js       # Buscar libros en Open Library + Wikisource y sumarlos a la biblioteca
    │   ├── streak.service.js    # Racha real por días, protector de racha, páginas por día
    │   ├── story.service.js     # Finales alternativos que varían (plantillas + personajes) y guardados
    │   ├── reading.service.js   # Progreso (página, capítulo, %), libros terminados
    │   └── audio.service.js     # Ambientes Web Audio, sonido de hoja al pasar de página, fanfarria, mp3 opcional
    ├── components/
    │   ├── Icon.js              # Set propio de iconos duotono (49 iconos)
    │   ├── ThemeToggle.js       # Conmutador ☀ / ☾
    │   ├── Flame.js             # Fueguito de la racha (SVG animado: encendido, pendiente, congelado, apagado)
    │   ├── Avatar.js            # Avatar con foto (o iniciales) + reducción de imagen a 192 px
    │   ├── BookCover.js         # Portada real + respaldo SVG con el acento del libro
    │   ├── BookCard.js          # Tarjeta de catálogo con favorito
    │   ├── ProgressBar.js       # Progreso accesible (role="progressbar")
    │   ├── Sidebar.js           # Logo, barra lateral, barra móvil y pestañas inferiores
    │   ├── AppShell.js          # Shell de pantallas internas
    │   ├── StatTile.js · StreakWeek.js · ToolButton.js
    │   ├── Modal.js             # Panel de herramienta (dialog accesible)
    │   ├── Toast.js             # Avisos breves
    │   ├── Intro.js             # Apertura con video, omitible
    │   └── Tour.js              # Tutorial guiado por pantalla (coach marks), se recuerda cuál se vio
    ├── screens/
    │   ├── HomeScreen.js        # Pantalla 1 · Inicio
    │   ├── AuthScreen.js        # Acceso + configuración inicial
    │   ├── DashboardScreen.js   # Pantalla 2 · Dashboard
    │   ├── ReadingScreen.js     # Pantalla 3 · Mi lectura
    │   ├── CatalogScreen.js     # Explorar libros
    │   ├── BookDetailScreen.js  # Detalle del libro
    │   └── ProfileScreen.js     # Perfil
    └── styles/
        ├── tokens.css           # Paleta pastel, temas, tipografía, escala 8pt, grilla
        ├── base.css             # Reset, jerarquía tipográfica, foco visible
        ├── layout.css           # Grilla 12 col, shell, sidebar, pestañas móviles, overlay
        ├── components.css       # Estilos de componentes
        └── screens/             # intro · home · auth · dashboard · reading · catalog
```

### Cómo está armado el código

- **Sin bundler ni módulos ES**, a propósito: los navegadores bloquean `type="module"` al abrir desde el disco (`file://`). Cada archivo registra lo suyo en `window.BookFun` (`config`, `utils`, `data`, `services`, `components`, `screens`), que replica la separación de carpetas de un proyecto con bundler.
- **Componentes = funciones que devuelven HTML** con el template tag `html\`\`` (`utils/dom.js`), que escapa las interpolaciones automáticamente.
- **Pantallas** exponen `{ id, title, requiresAuth?, render(), mount?(root), unmount?() }`. El router las monta en `#app`, aplica las guardas de sesión y recuerda a dónde se quería ir.
- **Estado** centralizado en servicios: `ReadingService` (progreso y terminados), `TextService` (contenido por página con tres proveedores y caché), `AudioService` (sonido), `AuthService` (sesión), `LibraryService` (catálogo, favoritos, recomendaciones), `ThemeService` (tema). Las pantallas solo leen y muestran.
- **Contenido por página**: `TextService.getPage(libro, página)` devuelve párrafos + fuente. Para Wikisource usa la API con `origin=*` (CORS) y recorta el HTML del capítulo por los `span.pagenum`; para Wikipedia usa `prop=extracts`. Todo se guarda en `localStorage` (`bookfun.text.v1.*`).

---

## Sistema de diseño

### Grilla
- **12 columnas**, canal **24 px**, contenedor máximo **1200 px**, espaciado en escala **8 pt** (`--space-*`).
- Cada pantalla declara sus spans: Inicio **7 + 5**, Acceso **5 + 7**, Dashboard **8 + 4 / 12 / 3 × 4**, Mi lectura **8 + 4**, Explorar **6 + 3 + 3** y **4 × 3**, Libro **4 + 8 / 12**, Perfil **5 + 7 / 4 × 3**.
- Breakpoints: 1100 px (notebook), 960 px (barra lateral → pestañas inferiores), 760 px (tablet), 560 px (móvil).
- Tecla **G** para mostrar la retícula.

### Paleta (pastel, para reemplazar la tabla 2.3 del PDF)

| Color | HEX | Aplicación |
|---|---|---|
| Fondo claro | `#F7F5FD` | Fondo general (modo claro) |
| Superficie clara | `#FFFFFF` / `#F2EEFC` | Tarjetas / elementos internos |
| Fondo oscuro | `#191630` | Fondo general (modo oscuro) |
| Superficie oscura | `#231F3E` / `#2C274B` | Tarjetas / elementos internos |
| Tinta | `#231E3A` | Texto principal (claro) |
| Tinta secundaria | `#6F6A8A` | Descripciones y metadatos |
| Lavanda | `#C4B5FF` (acción) · `#5B48C4` (énfasis) | Botón primario, enlaces, iconos, color de identidad |
| Cielo | `#CFE6FF` · `#5E9DF2` | Degradado del botón primario, acentos |
| Menta | `#CDF1E3` · `#4FB894` | Estados positivos (racha, guardado) |
| Durazno | `#FFDCCB` · `#EF9468` | Calidez: racha, personajes |
| Limón | `#FFF0BF` · `#D9A82E` | Valoración, destacados |
| Rosa | `#FFD6E6` · `#EC7AA5` | Favoritos, errores suaves |

**Justificación:** la tinta índigo sobre superficies claras mantiene contraste alto (AA) y los pasteles quedan reservados para *acción, estado y codificación por libro*: cada libro tiene un acento que viaja con él (tarjeta, chips, detalle, panel de lectura), así la persona lo reconoce de un vistazo. El modo oscuro conserva los mismos pasteles sobre superficies índigo profundas: la identidad no cambia, cambia el soporte.

### Tipografía
- **Inter** para toda la interfaz (títulos, botones, chips, metadatos). Escala: 12 / 14 / 16 / 18 / 22 / 28 / 40 / display fluido.
- **Fraunces** (serif de display, con **Georgia** como respaldo) para lo editorial: logotipo *Book*fun, títulos de libro, portadas, título del capítulo, cuerpo de lectura (18 px, interlineado 1.9, columna ≤ 68 caracteres) y letra capital.
- **Logotipo**: isotipo (libro abierto con señalador) + wordmark “Book” romana y “fun” itálica en lavanda. En la intro el isotipo va en línea fina sobre el video.

### Iconografía propia
Set de 42 iconos dibujados en retícula de 24 px, estilo **duotono**: trazo de 1.75 px con terminaciones redondeadas + relleno al 22 %. Entre ellos: libro abierto con señalador (lectura), brújula (explorar), biblioteca (libros leídos), llama (racha), auriculares (playlist), ramificación (final alternativo), destello (IA). Siempre acompañados de texto.

### Movimiento y sonido
Entradas suaves (`fade-up`, 260 ms), flotación lenta de las portadas en Inicio, intro con video de 6 s omitible, tutorial con foco que se desplaza entre elementos, confeti al terminar un libro. Todo se desactiva con `prefers-reduced-motion`. El sonido nunca arranca solo: requiere tocar reproducir (política de autoplay de los navegadores).

---

## Mapeo con la guía del final (punto 2)

| Pantalla | Requerimiento | Cómo se resuelve |
|---|---|---|
| **1. Inicio** | Propuesta de valor clara | Claim en display + un párrafo concreto; sección *Cómo funciona* (5 + 7 columnas) con cifras reales del catálogo (obras, páginas, autores, géneros) y tres filas con una muestra viva de cada función. |
| | Navegación directa sin ambigüedades | Una acción primaria (*Comenzar a leer* / *Continuar leyendo*). *Ingresar* y el logo llevan al mismo destino. |
| | Integración equilibrada texto/imagen | Hero 7 + 5: copy a la izquierda, pila de **portadas reales** con tarjetas flotantes de progreso y racha a la derecha. |
| | Llamado a la acción evidente | Botón grande con degradado lavanda → cielo y sombra; único elemento con ese tratamiento. |
| **2. Dashboard** | Agrupamiento lógico (máx. 5–7 bloques) | Grupo *Tu actividad de lectura*: 4 bloques (lectura actual, racha, estadísticas, para vos). Dentro de estadísticas, 7 indicadores en disposición *bento* (gráfico de 7 días + 6 tiles con anillo, dial y mini-llama). |
| | Controles amplios y cercanos | *Continuar leyendo* grande, dentro de la tarjeta principal, junto al dato que lo motiva. |
| | Lectura rápida de estados | Chips (*En curso*, *Al día / Pendiente hoy / Congelada*), llama animada con cuatro estados, porcentaje grande, barra, semana con fueguitos y copo de hielo, mensaje de racha. Estado vacío claro cuando no hay lectura. |
| **3. Mi lectura** | Resolución de una tarea concreta | Continuar la lectura y registrar el avance: *Anterior / Siguiente* (y flechas) actualizan página, capítulo, progreso y lo persisten. |
| | Jerarquía tipográfica marcada | Etiqueta de capítulo (Inter, versalitas) → título (Fraunces 36 px) → letra capital con el acento del libro → cuerpo (Fraunces 18 / 1.9) → metadatos (Inter 12). |
| | Escalas adaptables | Columna de lectura ≤ 68 ch; en notebook y móvil el panel de herramientas pasa debajo; controles a dos columnas en móvil. |
| | Comunicación transparente | Página y porcentaje siempre visibles, **fuente del texto** señalada en cada página (íntegro / vista previa / ilustrativo, con enlace), aviso *progreso guardado*, toasts al avanzar, al cambiar de capítulo y cuando la racha del día queda cumplida, **modo enfoque** para concentrarse. |

### Reemplazo sugerido para el punto 3.7 del PDF (eliminación de distractores)

> Para mantener el foco en el recorrido principal, el prototipo distingue **pantallas principales** (Inicio, Dashboard, Mi lectura) de **pantallas de apoyo** (Acceso, Explorar libros, Detalle del libro y Perfil). Las de apoyo existen para que el recorrido sea verosímil —hay que entrar, elegir un libro y administrar la cuenta—, pero no compiten con él: no aparecen en el flujo evaluado, se acceden desde la navegación secundaria y no repiten información entre sí. Se excluyen configuraciones que no aportan a la demostración. Las herramientas complementarias de Mi lectura se mantienen porque forman parte de la propuesta de valor, en un panel secundario.

### Accesibilidad (2.10)
Contraste AA en ambos temas, foco visible (`:focus-visible`), `aria-current` en navegación, `role="progressbar"`, diálogos con `role="dialog"` + Escape, formularios con errores asociados (`role="alert"`), `prefers-reduced-motion`, navegación completa por teclado.

---

## Alcance y licencias

No hay base de datos ni servidor (las cuentas viven en el navegador) ni IA real. El texto íntegro solo se muestra para obras de **dominio público** publicadas en Wikisource (todo el catálogo lo es); un libro traído de la web que tenga derechos vigentes se muestra como **vista previa** con el resumen de Wikipedia (CC BY-SA 4.0, con enlace a la fuente) y nunca con el texto del libro. Las portadas provienen de Open Library Covers. Las recomendaciones cruzan géneros del libro actual con los de tus favoritos. Los ambientes sonoros se generan localmente y no usan grabaciones de terceros. Los finales alternativos son ficción propia del prototipo y no reproducen las obras.

### Catálogo (18 obras completas)

Orgullo y prejuicio · El retrato de Dorian Gray · La vuelta al mundo en ochenta días · Veinte mil leguas de viaje submarino · Viaje al centro de la Tierra · La isla del tesoro · Las aventuras de Tom Sawyer · El sabueso de los Baskerville · El extraño caso del doctor Jekyll y el señor Hyde · El fantasma de Canterville · Robinson Crusoe · María · Niebla · Crimen y castigo · Don Segundo Sombra · El gaucho Martín Fierro · El juguete rabioso · Cuentos de la selva.

Cada entrada de `src/data/books.js` declara `source.work`, la página índice de la obra en es.wikisource.org; el resto (capítulos, extensión, páginas) se resuelve en tiempo de ejecución y queda en caché.
