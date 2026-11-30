/**
 * BOOKFUN · Catálogo de libros.
 *
 * Los 18 títulos del catálogo son obras de dominio público cuyo TEXTO ÍNTEGRO está
 * transcripto en Wikisource en español. Cada libro declara `source.work`: la página
 * índice de la obra en es.wikisource.org. TextService resuelve desde ahí la lista de
 * capítulos (en el orden del índice real), reparte las páginas del libro según la
 * extensión de cada capítulo y descarga el texto a medida que se lee.
 *
 * - `coverUrl`: portada real de una edición en castellano (Open Library Covers).
 *   Si la imagen no carga, BookCover muestra una portada generada en SVG.
 * - `accent`: pastel que identifica al libro en tarjetas, chips y detalle.
 * - Descripciones, fichas de personajes y finales alternativos son textos propios
 *   escritos para el prototipo (no reproducen las obras).
 */
(function (BookFun) {
  'use strict';

  const GENRES = [
    { id: 'all', label: 'Todos los géneros' },
    { id: 'aventura', label: 'Aventura' },
    { id: 'misterio', label: 'Misterio' },
    { id: 'fantasia', label: 'Fantasía' },
    { id: 'romance', label: 'Romance' },
    { id: 'drama', label: 'Drama' },
    { id: 'clasico', label: 'Clásicos' },
    { id: 'ficcion', label: 'Ficción' },
  ];

  const GENRE_LABEL = Object.fromEntries(GENRES.map((g) => [g.id, g.label]));

  /**
   * Playlists por género. Cada pista declara un `preset` que AudioService sintetiza en
   * tiempo real (lluvia, viento, fuego, noche, piano, pad). Para usar un archivo propio,
   * agregá `src: 'assets/audio/mi-pista.mp3'` a la pista.
   */
  const PLAYLISTS = {
    aventura: { title: 'Ruta sin mapa', description: 'Aire libre para capítulos que no se sueltan', tracks: [
      { title: 'Viento en la cumbre', duration: '3:20', preset: 'wind' },
      { title: 'Fogón', duration: '4:02', preset: 'fire' },
      { title: 'Noche de campamento', duration: '3:48', preset: 'night' },
      { title: 'Camino de vuelta', duration: '4:30', preset: 'pad' },
    ] },
    misterio: { title: 'Niebla en la calle', description: 'Lluvia, pasos y piano para no soltar la pista', tracks: [
      { title: 'Lluvia sobre adoquines', duration: '4:05', preset: 'rain' },
      { title: 'Farol a gas', duration: '3:36', preset: 'night' },
      { title: 'La pista', duration: '3:50', preset: 'piano' },
      { title: 'Último tren', duration: '4:12', preset: 'wind' },
    ] },
    fantasia: { title: 'Universos tranquilos', description: 'Ambientes suaves para imaginar y leer', tracks: [
      { title: 'Cielo de asteroides', duration: '3:42', preset: 'pad' },
      { title: 'Noche en el desierto', duration: '4:10', preset: 'night' },
      { title: 'Viento entre dunas', duration: '3:05', preset: 'wind' },
      { title: 'Piano lejano', duration: '5:01', preset: 'piano' },
    ] },
    romance: { title: 'Cartas a media luz', description: 'Melodías cálidas para historias de vínculos', tracks: [
      { title: 'Primer baile', duration: '3:12', preset: 'piano' },
      { title: 'Té de las cinco', duration: '2:58', preset: 'fire' },
      { title: 'Promesa en el puente', duration: '4:05', preset: 'pad' },
      { title: 'Despedida bajo la lluvia', duration: '3:40', preset: 'rain' },
    ] },
    drama: { title: 'Silencios y lluvia', description: 'Texturas lentas para escenas intensas', tracks: [
      { title: 'Lluvia en la cocina', duration: '4:15', preset: 'rain' },
      { title: 'Habitación vacía', duration: '3:52', preset: 'pad' },
      { title: 'Retrato', duration: '3:30', preset: 'piano' },
      { title: 'Amanecer gris', duration: '4:40', preset: 'wind' },
    ] },
    clasico: { title: 'Páginas de otoño', description: 'Hogar, lluvia y piano para lecturas largas', tracks: [
      { title: 'Biblioteca a las seis', duration: '4:21', preset: 'piano' },
      { title: 'Lluvia en la ventana', duration: '3:38', preset: 'rain' },
      { title: 'Chimenea encendida', duration: '3:55', preset: 'fire' },
      { title: 'Última vela', duration: '4:47', preset: 'pad' },
    ] },
    ficcion: { title: 'Ciudades invisibles', description: 'Atmósferas suaves para mundos posibles', tracks: [
      { title: 'Estación central', duration: '3:33', preset: 'pad' },
      { title: 'Mapa doblado', duration: '3:47', preset: 'piano' },
      { title: 'Noche de neón', duration: '4:08', preset: 'night' },
      { title: 'Última parada', duration: '3:59', preset: 'rain' },
    ] },
  };

  /** Capítulos ilustrativos: solo se usan si no hay conexión y el texto real no está en caché. */
  const GENERIC_CHAPTERS = [
    {
      title: 'El comienzo de la historia',
      paragraphs: [
        'Toda historia empieza con un mundo que todavía no conocemos y con alguien que está a punto de cambiarlo. En estas primeras páginas, el lector reconoce el lugar, las voces y la pregunta que va a sostener el relato.',
        'Los personajes aparecen de a uno, cada cual con un gesto que lo define. Nada es casual: lo que parece un detalle menor volverá más adelante con otro peso.',
        'La lectura avanza como una caminata al amanecer: el paisaje se aclara de a poco y el camino, recién ahora, empieza a tener dirección.',
      ],
    },
    {
      title: 'Nuevos caminos',
      paragraphs: [
        'El mundo se ensancha. Aparecen lugares nuevos, decisiones que no admiten vuelta atrás y personajes que llegan para quedarse o para irse demasiado pronto.',
        'Cada elección empieza a cambiar el rumbo de la historia. El lector ya no observa desde afuera: acompaña, duda y, a veces, se adelanta.',
        'Es la parte del viaje en que uno pierde la noción de las páginas y gana la sensación de estar adentro.',
      ],
    },
    {
      title: 'Un momento decisivo',
      paragraphs: [
        'Todo lo que se fue construyendo converge en una escena. Los vínculos se ponen a prueba y las palabras que no se dijeron pesan tanto como las que sí.',
        'Los personajes muestran lo que son cuando ya no pueden elegir con calma. La historia, por fin, enseña sus cartas.',
        'Conviene leer despacio: lo que sucede acá vuelve a aparecer en cada capítulo que sigue.',
      ],
    },
    {
      title: 'El cierre de la historia',
      paragraphs: [
        'La historia reúne lo aprendido a lo largo del camino. Algunos hilos se atan; otros quedan sueltos a propósito, para que el lector los siga pensando.',
        'Lo que al principio parecía un detalle vuelve a aparecer y ocupa, ahora sí, su lugar.',
        'Cerrar un libro es también una forma de empezar algo: la conversación con uno mismo sobre lo que acabamos de vivir.',
      ],
    },
  ];

  const cover = (id) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
  const ws = (work, attribution, extra = {}) => ({ type: 'wikisource', site: 'es', work, attribution, ...extra });

  const BOOKS = [
    {
      id: 'orgullo-y-prejuicio',
      title: 'Orgullo y prejuicio',
      author: 'Jane Austen',
      year: 1813,
      genres: ['romance', 'clasico'],
      tags: ['Romance', 'Sociedad', 'Ironía'],
      description: 'Cinco hermanas, una madre decidida a casarlas y un vecino nuevo con fortuna. Entre bailes, cartas y malentendidos, Elizabeth Bennet aprende que la primera impresión casi nunca es la última palabra. Traducción de José Jordán de Urríes y Azara (Calpe, Madrid, 1924).',
      pages: 491,
      rating: 4.8,
      accent: 'limon',
      coverUrl: cover(13745414),
      /**
       * Texto íntegro desde Wikisource. Cada capítulo es una página wiki; dentro del HTML
       * vienen marcadores de página impresa (span.pagenum), así que la app muestra
       * exactamente la página del libro de 1924. Tomo I: págs. impresas 7–249 → app 1–243.
       * Tomo II: págs. impresas 5–252 → app 244–491.
       */
      source: {
        type: 'wikisource',
        site: 'es',
        work: 'Orgullo y prejuicio',
        attribution: 'Wikisource · traducción de J. Jordán de Urríes y Azara (1924) · dominio público',
        volumes: [
          { label: 'I', firstPrinted: 7, firstApp: 1, lastApp: 243, pdfOffset: 2 },
          { label: 'II', firstPrinted: 5, firstApp: 244, lastApp: 491, pdfOffset: 2 },
        ],
        chapters: [
          ['Capítulo_I', 1], ['Capítulo_II', 4], ['Capítulo_III', 7], ['Capítulo_IV', 14], ['Capítulo_V', 18], ['Capítulo_VI', 22],
          ['Capítulo_VII', 31], ['Capítulo_VIII', 39], ['Capítulo_IX', 48], ['Capítulo_X', 55], ['Capítulo_XI', 64], ['Capítulo_XII', 71],
          ['Capítulo_XIII', 74], ['Capítulo_XIV', 80], ['Capítulo_XV', 85], ['Capítulo_XVI', 92], ['Capítulo_XVII', 105], ['Capítulo_XVIII', 110],
          ['Capítulo_XIX', 131], ['Capítulo_XX', 138], ['Capítulo_XXI', 144], ['Capítulo_XXII', 152], ['Capítulo_XXIII', 159], ['Capítulo_XXIV', 166],
          ['Capítulo_XXV', 174], ['Capítulo_XXVI', 180], ['Capítulo_XXVII', 189], ['Capítulo_XXVIII', 194], ['Capítulo_XXIX', 199], ['Capítulo_XXX', 209],
          ['Capítulo_XXXI', 214], ['Capítulo_XXXII', 221], ['Capítulo_XXXIII', 227], ['Capítulo_XXXIV', 234],
          ['Capítulo_XXXV', 244], ['Capítulo_XXXVI', 255], ['Capítulo_XXXVII', 264], ['Capítulo_XXXVIII', 269], ['Capítulo_XXXIX', 273], ['Capítulo_XL', 280],
          ['Capítulo_XLI', 286], ['Capítulo_XLII', 296], ['Capítulo_XLIII', 303], ['Capítulo_XLIV', 322], ['Capítulo_XLV', 332], ['Capítulo_XLVI', 339],
          ['Capítulo_XLVII', 351], ['Capítulo_XLVIII', 366], ['Capítulo_XLIX', 375], ['Capítulo_L', 384], ['Capítulo_LI', 393], ['Capítulo_LII', 401],
          ['Capítulo_LIII', 413], ['Capítulo_LIV', 425], ['Capítulo_LV', 431], ['Capítulo_LVI', 441], ['Capítulo_LVII', 452], ['Capítulo_LVIII', 459],
          ['Capítulo_LIX', 469], ['Capítulo_LX', 479], ['Capítulo_LXI', 485],
        ].map(([page, from], i, all) => ({ page: `Orgullo_y_prejuicio/${page}`, title: `Capítulo ${page.replace('Capítulo_', '')}`, from, to: all[i + 1] ? all[i + 1][1] - 1 : 491 })),
      },
      characters: [
        { name: 'Elizabeth Bennet', role: 'Protagonista', description: 'Inteligente, irónica y rápida para juzgar. Su viaje es aprender a revisar lo que creyó ver.' },
        { name: 'Fitzwilliam Darcy', role: 'Contraparte', description: 'Reservado hasta parecer soberbio. Cambia cuando se deja conocer, y cuando conoce.' },
        { name: 'Jane Bennet', role: 'Hermana mayor', description: 'Dulce y confiada: el contrapunto sereno de Elizabeth y su confidente.' },
      ],
      alternateEndings: [
        { title: 'La carta que no se envía', text: 'Elizabeth escribe una respuesta larga y, en vez de mandarla, la guarda en el cajón. Pasan los meses. Cuando Darcy vuelve a Longbourn, ella no necesita decir nada: la carta, leída por su propia hermana en voz alta, dice todo lo que ella no se animó.' },
        { title: 'Un baile en otra casa', text: 'La familia se muda a Londres por una herencia inesperada. Elizabeth y Darcy se encuentran en un salón donde nadie conoce la historia de los Bennet, y por primera vez conversan sin el peso de lo que los demás esperan de ellos.' },
      ],
    },
    {
      id: 'el-retrato-de-dorian-gray',
      title: 'El retrato de Dorian Gray',
      author: 'Oscar Wilde',
      year: 1890,
      genres: ['misterio', 'drama', 'clasico'],
      tags: ['Gótico', 'Belleza', 'Secretos'],
      description: 'Un joven de belleza perfecta pide que sea su retrato el que envejezca en su lugar. El deseo se cumple, y cada acto de su vida queda pintado en un lienzo escondido. La única novela de Wilde, con su prefacio célebre.',
      pages: 256,
      rating: 4.7,
      accent: 'lavanda',
      coverUrl: cover(15227029),
      source: ws('El retrato de Dorian Gray', 'Wikisource · traducción anónima · dominio público'),
      characters: [
        { name: 'Dorian Gray', role: 'Protagonista', description: 'Hermoso, impresionable y cada vez más libre de consecuencias. El retrato guarda lo que su cara no muestra.' },
        { name: 'Lord Henry Wotton', role: 'Influencia', description: 'Brillante conversador. Sus frases parecen juegos, pero moldean la vida de Dorian.' },
        { name: 'Basil Hallward', role: 'El pintor', description: 'Pinta el retrato con una devoción que lo supera. Es el único que intenta frenar lo que empezó.' },
      ],
      alternateEndings: [
        { title: 'El lienzo en blanco', text: 'Dorian lleva el retrato al estudio de Basil y lo cubre de pintura blanca, capa sobre capa, hasta que no queda nada. Al día siguiente despierta con un rostro común, ni bello ni terrible: el de un hombre de su edad que todavía puede elegir.' },
        { title: 'La exposición', text: 'Lord Henry convence a Dorian de exponer el cuadro en una galería de Londres. La ciudad entera desfila frente a la pintura y nadie reconoce al hombre que la acompaña. Dorian descubre que el anonimato es la única forma de perdón que le queda.' },
      ],
    },
    {
      id: 'la-vuelta-al-mundo-en-ochenta-dias',
      title: 'La vuelta al mundo en ochenta días',
      author: 'Julio Verne',
      year: 1872,
      genres: ['aventura', 'clasico'],
      tags: ['Viaje', 'Apuesta', 'Humor'],
      description: 'Phileas Fogg apuesta la mitad de su fortuna a que puede dar la vuelta al mundo en ochenta días. Con su criado Passepartout y un detective que lo persigue, cruza trenes, barcos y elefantes contra el reloj.',
      pages: 240,
      rating: 4.6,
      accent: 'cielo',
      coverUrl: cover(10776350),
      source: ws('La vuelta al mundo en ochenta días', 'Wikisource · edición de 1885 · dominio público'),
      characters: [
        { name: 'Phileas Fogg', role: 'Protagonista', description: 'Metódico hasta el absurdo. Su calma es el motor cómico y heroico del viaje.' },
        { name: 'Passepartout', role: 'Criado', description: 'Buscaba una vida tranquila y terminó cruzando el planeta. Improvisa, se equivoca y salva el día.' },
        { name: 'Fix', role: 'Detective', description: 'Está convencido de que Fogg es un ladrón de bancos. Lo sigue por medio mundo con una orden de arresto en el bolsillo.' },
      ],
      alternateEndings: [
        { title: 'Ochenta y un días', text: 'Fogg llega un día tarde y pierde la apuesta. Sin fortuna, abre con Passepartout una pequeña agencia de viajes en Saville Row. El primer cliente es Fix, que quiere ver el mundo sin perseguir a nadie.' },
        { title: 'El reloj de Passepartout', text: 'Es Passepartout quien descubre el error de fechas, pero decide callarlo para que Fogg disfrute una última noche sin apuro. Al amanecer lo despierta con el periódico: la fecha correcta, el club, la apuesta ganada, y un café servido a la hora exacta.' },
      ],
    },
    {
      id: 'veinte-mil-leguas-de-viaje-submarino',
      title: 'Veinte mil leguas de viaje submarino',
      author: 'Julio Verne',
      year: 1870,
      genres: ['aventura', 'ficcion'],
      tags: ['Mar', 'Ciencia', 'Misterio'],
      description: 'Un monstruo marino hunde barcos en todos los océanos. El profesor Aronnax sale a cazarlo y termina prisionero del Nautilus, el submarino del capitán Nemo, en un viaje por un mundo que nadie había visto.',
      pages: 448,
      rating: 4.6,
      accent: 'menta',
      coverUrl: cover(7296773),
      source: ws('Veinte mil leguas de viaje submarino', 'Wikisource · traducción de Vicente Guimerá (1869) · dominio público'),
      characters: [
        { name: 'Capitán Nemo', role: 'Enigma', description: 'Genio, exiliado y juez. Nadie sabe de dónde viene ni qué venganza lo mueve.' },
        { name: 'Pierre Aronnax', role: 'Narrador', description: 'Naturalista fascinado por lo que ve. Su curiosidad compite con su deseo de libertad.' },
        { name: 'Ned Land', role: 'Arponero', description: 'Impaciente y práctico. Mientras Aronnax toma notas, Ned planea la fuga.' },
      ],
      alternateEndings: [
        { title: 'La isla de Nemo', text: 'En vez de huir, Aronnax acepta la oferta de Nemo: un laboratorio en una isla volcánica, sin bandera ni nación. Ned Land se va solo en el bote. Años después, un pesquero recoge una botella con un mapa de corales que ningún atlas conoce.' },
        { title: 'El diario rescatado', text: 'El Nautilus desaparece en el remolino, pero el diario de Aronnax flota hasta una playa de Noruega. Quien lo encuentra es una maestra de escuela, que empieza a leerlo a sus alumnos cada tarde. El final del libro es la primera clase.' },
      ],
    },
    {
      id: 'viaje-al-centro-de-la-tierra',
      title: 'Viaje al centro de la Tierra',
      author: 'Julio Verne',
      year: 1864,
      genres: ['aventura', 'fantasia'],
      tags: ['Expedición', 'Ciencia', 'Volcanes'],
      description: 'Un pergamino cifrado indica el camino al centro del planeta por el cráter de un volcán islandés. El profesor Lidenbrock arrastra a su sobrino Axel a una expedición hacia abajo, cada vez más abajo.',
      pages: 288,
      rating: 4.5,
      accent: 'durazno',
      coverUrl: cover(15136618),
      source: ws('Viaje al centro de la Tierra', 'Wikisource · traducción de dominio público'),
      characters: [
        { name: 'Otto Lidenbrock', role: 'Profesor', description: 'Impulsivo y brillante. Para él, una teoría se demuestra bajando a comprobarla.' },
        { name: 'Axel', role: 'Narrador', description: 'Sobrino y asistente. Tiene miedo, y por eso su relato se parece al del lector.' },
        { name: 'Hans Bjelke', role: 'Guía', description: 'Cazador islandés de pocas palabras. Cuando todo falla, Hans ya encontró la salida.' },
      ],
      alternateEndings: [
        { title: 'El mar interior', text: 'La expedición no vuelve a la superficie: encuentra una ciudad en la orilla del mar subterráneo y decide quedarse una temporada. Axel manda cartas por una grieta que llega hasta un pozo de Hamburgo. La última dice: «Volvemos en primavera, si acá hay primavera».' },
        { title: 'Las notas de Hans', text: 'De regreso, Lidenbrock descubre que Hans anotó cada tramo del viaje en islandés, con medidas y dibujos. El libro que publica el profesor lleva el nombre del guía como primer autor, y Axel se dedica a traducirlo.' },
      ],
    },
    {
      id: 'la-isla-del-tesoro',
      title: 'La isla del tesoro',
      author: 'Robert Louis Stevenson',
      year: 1883,
      genres: ['aventura', 'clasico'],
      tags: ['Piratas', 'Mapa', 'Mar'],
      description: 'Un viejo marino muere en la posada de la familia de Jim Hawkins y deja un mapa. Lo que sigue es un barco, una tripulación que no es lo que parece y un cocinero con una sola pierna: Long John Silver. Traducción de Manuel Caballero (1901).',
      pages: 272,
      rating: 4.7,
      accent: 'limon',
      coverUrl: cover(15247731),
      source: ws('La isla del tesoro (Manuel Caballero)', 'Wikisource · traducción de Manuel Caballero (1901) · dominio público'),
      characters: [
        { name: 'Jim Hawkins', role: 'Narrador', description: 'Un chico que escucha detrás de un barril en el momento justo. Crece a la fuerza en cada capítulo.' },
        { name: 'Long John Silver', role: 'Antagonista', description: 'Encantador, calculador y leal solo a sí mismo. El pirata que todos los demás piratas imitaron.' },
        { name: 'Doctor Livesey', role: 'Aliado', description: 'Médico y magistrado. La cabeza fría del grupo cuando el oro vuelve loco a todo el mundo.' },
      ],
      alternateEndings: [
        { title: 'El cofre vacío', text: 'Cuando llegan al escondite, el tesoro ya no está. En su lugar hay una carta de Flint, escrita años antes, con la ubicación de un segundo mapa. Silver se ríe primero; después todos. La Hispaniola vuelve a zarpar, esta vez con Jim al timón.' },
        { title: 'Silver se queda', text: 'En vez de escapar con un saco de monedas, Silver pide quedarse en la isla con el loro y una barca. Jim lo ve desde la borda, pequeño en la playa, levantando la muleta a modo de saludo. Nunca sabe si fue despedida o advertencia.' },
      ],
    },
    {
      id: 'las-aventuras-de-tom-sawyer',
      title: 'Las aventuras de Tom Sawyer',
      author: 'Mark Twain',
      year: 1876,
      genres: ['aventura', 'clasico'],
      tags: ['Infancia', 'Río', 'Travesuras'],
      description: 'Un pueblo a orillas del Misisipi, una cerca que pintar, una isla para jugar a los piratas y un crimen visto a medianoche en el cementerio. Tom y Huck convierten el verano en la aventura más famosa de la literatura norteamericana.',
      pages: 304,
      rating: 4.6,
      accent: 'durazno',
      coverUrl: cover(12652205),
      source: ws('Las aventuras de Tom Sawyer (edición)', 'Wikisource · traducción anónima · dominio público'),
      characters: [
        { name: 'Tom Sawyer', role: 'Protagonista', description: 'Imaginativo, vanidoso y valiente cuando importa. Convierte un castigo en negocio y una travesura en leyenda.' },
        { name: 'Huckleberry Finn', role: 'Amigo', description: 'Vive como quiere y sin reglas. Envidiado por los chicos y temido por las madres del pueblo.' },
        { name: 'Becky Thatcher', role: 'Compañera', description: 'La hija del juez. Con ella Tom se pierde en una cueva y encuentra el coraje que le faltaba.' },
      ],
      alternateEndings: [
        { title: 'El verano no termina', text: 'Tom y Huck deciden no volver del campamento de la isla. Construyen una balsa y bajan el río con la idea de llegar a Nueva Orleans. La tía Polly recibe, cada semana, una carta con una mancha de barro distinta.' },
        { title: 'La cueva, otra vez', text: 'Años después, Tom vuelve a la cueva con una linterna y un plano que dibujó de memoria. No busca el tesoro: busca la salida secreta que nunca pudo encontrar. La encuentra, y del otro lado está Becky, que tuvo la misma idea.' },
      ],
    },
    {
      id: 'el-sabueso-de-los-baskerville',
      title: 'El sabueso de los Baskerville',
      author: 'Arthur Conan Doyle',
      year: 1902,
      genres: ['misterio', 'clasico'],
      tags: ['Sherlock Holmes', 'Páramo', 'Leyenda'],
      description: 'Una maldición familiar, un perro infernal en el páramo y la muerte sospechosa de sir Charles Baskerville. Watson viaja a Devonshire a proteger al heredero mientras Holmes trabaja desde las sombras. Traducción de Arturo Costa Álvarez (1909).',
      pages: 224,
      rating: 4.8,
      accent: 'cielo',
      coverUrl: cover(10827821),
      source: ws('El sabueso de los Baskerville (Costa Álvarez tr.)', 'Wikisource · traducción de Arturo Costa Álvarez (1909) · dominio público'),
      characters: [
        { name: 'Sherlock Holmes', role: 'Detective', description: 'Observa lo que nadie mira. En esta novela pasa buena parte del tiempo fuera de escena, y eso lo vuelve más inquietante.' },
        { name: 'Doctor Watson', role: 'Narrador', description: 'Enviado al páramo como ojos y oídos de Holmes. Es su investigación la que sostiene el libro.' },
        { name: 'Sir Henry Baskerville', role: 'Heredero', description: 'Llega de Canadá a una mansión con leyenda propia. No cree en maldiciones, hasta que escucha el aullido.' },
      ],
      alternateEndings: [
        { title: 'El perro sin dueño', text: 'El sabueso existe, pero nadie lo entrenó: es un animal perdido que aprendió a sobrevivir en el páramo. Holmes lo demuestra con una caminata nocturna y un trozo de carne. La maldición termina en un corral, con un nombre nuevo y una manta.' },
        { title: 'La carta de Laura Lyons', text: 'Watson recibe, meses después, una carta de Devonshire: hay luces otra vez en el páramo. Holmes la lee, la dobla y dice que esta vez irán los dos desde el principio. El libro termina en la estación de Paddington, con el tren en marcha.' },
      ],
    },
    {
      id: 'el-caso-extrano-del-doctor-jekyll',
      title: 'El extraño caso del doctor Jekyll y el señor Hyde',
      author: 'Robert Louis Stevenson',
      year: 1886,
      genres: ['misterio', 'drama'],
      tags: ['Doble', 'Londres', 'Ciencia'],
      description: 'Un abogado respetable investiga por qué su amigo, el doctor Jekyll, protege a un hombre brutal llamado Hyde. La respuesta está en un laboratorio, en una fórmula y en una confesión que cambió para siempre la idea del "doble".',
      pages: 128,
      rating: 4.6,
      accent: 'lavanda',
      coverUrl: cover(6857488),
      source: ws('El caso extraño del doctor Jekyll', 'Wikisource · traducción de dominio público'),
      characters: [
        { name: 'Henry Jekyll', role: 'Doctor', description: 'Médico de prestigio que quiere separar lo bueno de lo malo en sí mismo. Consigue algo peor: liberarlo.' },
        { name: 'Edward Hyde', role: 'El otro', description: 'Pequeño, veloz, sin remordimientos. Todos los que lo ven sienten rechazo sin poder explicar por qué.' },
        { name: 'Gabriel Utterson', role: 'Abogado', description: 'Discreto y leal. Investiga sin querer saber, y el lector descubre la verdad con él.' },
      ],
      alternateEndings: [
        { title: 'La fórmula compartida', text: 'Jekyll no destruye la fórmula: la deja en un sobre para Utterson con una sola instrucción, «no la pruebes». El abogado la guarda en su caja fuerte durante treinta años. El día que se jubila, la quema sin abrir el sobre, y descubre que ese gesto era la verdadera prueba.' },
        { title: 'Hyde escribe', text: 'La confesión final no la escribe Jekyll sino Hyde, con una letra torpe y una sinceridad que el doctor nunca tuvo. Pide algo simple: que no lo describan como un monstruo, sino como la parte de un hombre que nadie quiso escuchar.' },
      ],
    },
    {
      id: 'el-fantasma-de-canterville',
      title: 'El fantasma de Canterville',
      author: 'Oscar Wilde',
      year: 1887,
      genres: ['fantasia', 'clasico'],
      tags: ['Humor', 'Fantasma', 'Familia'],
      description: 'Una familia norteamericana compra un castillo inglés con fantasma incluido. El problema es que a los nuevos dueños no los asusta nada: limpian las manchas de sangre con quitamanchas y le ofrecen aceite para las cadenas.',
      pages: 96,
      rating: 4.5,
      accent: 'rosa',
      coverUrl: cover(5257996),
      source: ws('El fantasma de Canterville', 'Wikisource · traducción de dominio público'),
      characters: [
        { name: 'Sir Simon de Canterville', role: 'El fantasma', description: 'Trescientos años asustando a familias enteras, hasta que llegan los Otis. Es el personaje más humano del libro.' },
        { name: 'Virginia Otis', role: 'La hija', description: 'La única que lo escucha en vez de burlarse. Su compasión resuelve lo que ninguna cadena pudo.' },
        { name: 'Los gemelos Otis', role: 'Terror del fantasma', description: 'Tienden trampas, cuerdas y baldes de agua. Sir Simon termina escondiéndose de ellos.' },
      ],
      alternateEndings: [
        { title: 'Sir Simon se muda', text: 'El fantasma acepta una propuesta de los Otis: irse con ellos a Nueva York. En un departamento de la Quinta Avenida descubre que asustar a los vecinos de un edificio es mucho más divertido que recorrer un castillo vacío.' },
        { title: 'La mancha que vuelve', text: 'Años después de la boda de Virginia, aparece otra vez la mancha en la biblioteca. Esta vez es de tinta: una carta de sir Simon desde el jardín de los muertos, agradeciendo, y pidiendo que le manden al menor de los gemelos "para charlar".' },
      ],
    },
    {
      id: 'robinson-crusoe',
      title: 'Robinson Crusoe',
      author: 'Daniel Defoe',
      year: 1719,
      genres: ['aventura', 'clasico'],
      tags: ['Náufrago', 'Isla', 'Supervivencia'],
      description: 'Un náufrago llega solo a una isla desierta y pasa veintiocho años construyendo, sembrando y escribiendo. La primera gran novela de aventuras: un hombre, una isla y la pregunta de qué significa empezar de cero.',
      pages: 320,
      rating: 4.4,
      accent: 'menta',
      coverUrl: cover(15274846),
      source: ws('Robinson Crusoe', 'Wikisource · traducción de dominio público'),
      characters: [
        { name: 'Robinson Crusoe', role: 'Náufrago', description: 'Desobedece a su padre, se embarca y naufraga. En la isla aprende a hacer todo lo que antes compraba.' },
        { name: 'Viernes', role: 'Compañero', description: 'Llega a la isla como prisionero de otros y se queda como el único amigo de Robinson.' },
        { name: 'El capitán', role: 'Rescate', description: 'Su barco, tomado por amotinados, es la última prueba de Robinson antes de volver al mundo.' },
      ],
      alternateEndings: [
        { title: 'La isla con nombre', text: 'Robinson vuelve a Inglaterra, pero no se queda. Compra un barco, recluta familias enteras y funda en la isla una colonia sin reyes ni esclavos, donde Viernes es quien decide. El diario sigue, con otra letra.' },
        { title: 'La cabaña intacta', text: 'Treinta años después, un barco científico llega a la isla. Encuentran la cabaña, los cercos, el calendario de muescas y un último cuaderno: «Si llegaron hasta acá, cuiden las cabras». Nadie en la tripulación sabe quién fue Robinson, y eso lo hace más real.' },
      ],
    },
    {
      id: 'maria',
      title: 'María',
      author: 'Jorge Isaacs',
      year: 1867,
      genres: ['romance', 'drama', 'clasico'],
      tags: ['Amor', 'Valle del Cauca', 'Memoria'],
      description: 'Efraín vuelve a la hacienda familiar en el valle del Cauca y se enamora de María, la prima que creció con él. La novela romántica más leída de América Latina: paisaje, cartas y una despedida que todavía duele.',
      pages: 352,
      rating: 4.5,
      accent: 'rosa',
      coverUrl: cover(6131607),
      source: ws('María (Isaacs)', 'Wikisource · Jorge Isaacs (1867) · dominio público'),
      characters: [
        { name: 'Efraín', role: 'Narrador', description: 'Cuenta la historia desde la memoria. Cada detalle de la hacienda es una forma de volver a ella.' },
        { name: 'María', role: 'Amor', description: 'Delicada, devota y más fuerte de lo que todos creen. Su enfermedad marca el tiempo del relato.' },
        { name: 'Emma', role: 'Hermana', description: 'Confidente de los dos. Es quien custodia las cartas y las promesas.' },
      ],
      alternateEndings: [
        { title: 'El barco que no sale', text: 'Efraín pierde el barco a Londres por una tormenta. Decide que es una señal y vuelve a la hacienda esa misma noche. María lo espera en el corredor, sin sorpresa, como si lo hubiera sabido desde la mañana.' },
        { title: 'Las trenzas en el río', text: 'Años después, Efraín vuelve al valle con su propia hija y la lleva al río donde María se bañaba los pies. No le cuenta nada. La chica recoge una flor, la mira un rato y se la guarda en un libro: el mismo gesto, sin saberlo.' },
      ],
    },
    {
      id: 'niebla',
      title: 'Niebla',
      author: 'Miguel de Unamuno',
      year: 1914,
      genres: ['ficcion', 'drama'],
      tags: ['Nivola', 'Identidad', 'Humor'],
      description: 'Augusto Pérez sale a la calle sin saber adónde ir y termina enamorado de una pianista, de una planchadora y de la idea de estar vivo. Cuando quiere decidir su destino, va a Salamanca a discutirlo con el autor del libro.',
      pages: 288,
      rating: 4.4,
      accent: 'cielo',
      coverUrl: cover(7339182),
      source: ws('Niebla', 'Wikisource · Miguel de Unamuno (1914) · dominio público'),
      characters: [
        { name: 'Augusto Pérez', role: 'Protagonista', description: 'Rico, ocioso y lleno de preguntas. Descubre que pensar demasiado es también una forma de vivir.' },
        { name: 'Eugenia Domingo del Arco', role: 'Pianista', description: 'Independiente y práctica. Acepta el amor de Augusto con una lógica que él no entiende.' },
        { name: 'Orfeo', role: 'El perro', description: 'Escucha los monólogos de su dueño y, al final, le toca a él la última palabra.' },
      ],
      alternateEndings: [
        { title: 'Augusto escribe la nivola', text: 'En Salamanca, Augusto le propone a Unamuno un trato: él escribirá el último capítulo. El autor acepta por curiosidad. El capítulo es breve, lleno de niebla, y en la última línea Unamuno descubre que ahora es él el personaje.' },
        { title: 'La planchadora', text: 'Augusto no vuelve a Salamanca: se casa con Rosario, la planchadora, y abren una tienda de ropa con un cartel pintado por Orfeo (dicen). Eugenia pasa frente a la vidriera años después y entra a comprar guantes.' },
      ],
    },
    {
      id: 'crimen-y-castigo',
      title: 'Crimen y castigo',
      author: 'Fiódor Dostoievski',
      year: 1866,
      genres: ['drama', 'clasico', 'misterio'],
      tags: ['San Petersburgo', 'Culpa', 'Conciencia'],
      description: 'Un estudiante pobre y brillante decide que está por encima de la moral común y lo demuestra con un hacha. Lo que sigue no es una persecución policial sino algo peor: la de su propia conciencia, en un verano asfixiante de San Petersburgo.',
      pages: 672,
      rating: 4.8,
      accent: 'lavanda',
      coverUrl: cover(15159527),
      source: ws('Crimen y castigo (tr. anónima)', 'Wikisource · traducción anónima · dominio público'),
      characters: [
        { name: 'Rodión Raskólnikov', role: 'Protagonista', description: 'Ex estudiante, orgulloso y febril. Cree en una teoría y la pone a prueba con su propia vida.' },
        { name: 'Sonia Marmeládova', role: 'Redención', description: 'Sostiene a su familia como puede y a Raskólnikov como nadie. La única que lo obliga a mirarse.' },
        { name: 'Porfiri Petróvich', role: 'Juez de instrucción', description: 'No tiene pruebas y no las necesita. Conversa, espera y deja que la culpa haga su trabajo.' },
      ],
      alternateEndings: [
        { title: 'La confesión que nadie escucha', text: 'Raskólnikov confiesa en la comisaría, pero el escribiente está distraído y el papel se traspapela. Nadie lo busca. Pasa años esperando la condena que no llega, y entiende que esa espera era el castigo desde el principio.' },
        { title: 'Siberia sin Sonia', text: 'Sonia no viaja a Siberia. Le manda una carta por mes con una sola frase cada vez. Raskólnikov las pega en la pared de la barraca, en orden, y al cumplir la condena descubre que forman un párrafo entero: el único que no escribió él.' },
      ],
    },
    {
      id: 'don-segundo-sombra',
      title: 'Don Segundo Sombra',
      author: 'Ricardo Güiraldes',
      year: 1926,
      genres: ['clasico', 'aventura'],
      tags: ['Gauchesca', 'Pampa', 'Aprendizaje'],
      description: 'Un chico de pueblo se escapa detrás de un resero misterioso y aprende con él el oficio de la tropa, el silencio y la pampa. La novela gauchesca por excelencia, escrita como un adiós a un mundo que ya se iba.',
      pages: 256,
      rating: 4.5,
      accent: 'limon',
      coverUrl: cover(14555297),
      source: ws('Don Segundo Sombra', 'Wikisource · edición de 1927 · dominio público'),
      characters: [
        { name: 'Don Segundo Sombra', role: 'Maestro', description: 'Más sombra que hombre, según el narrador. Enseña sin explicar: con el ejemplo y el silencio.' },
        { name: 'Fabio Cáceres', role: 'Narrador', description: 'El "guacho" del pueblo que se hace resero. Cuenta su vida desde el otro lado, cuando ya es patrón.' },
        { name: 'Pedro Barrales', role: 'Compañero', description: 'Resero alegre y bromista. Pone el humor en los arreos largos.' },
      ],
      alternateEndings: [
        { title: 'La tropa sigue', text: 'Fabio rechaza la herencia y se va con don Segundo en el próximo arreo. No hay despedida ni loma: hay polvo, mugidos y una tropa que se aleja. Años después, un peón nuevo escucha hablar de "los dos Sombra".' },
        { title: 'El libro de Fabio', text: 'Ya patrón, Fabio escribe todo lo que aprendió y manda el manuscrito a don Segundo con un chasque. El resero no sabe leer; hace que se lo lean junto al fogón, de a un capítulo por noche. Al terminar dice: «Está bien. Pero le falta el frío».' },
      ],
    },
    {
      id: 'martin-fierro',
      title: 'El gaucho Martín Fierro',
      author: 'José Hernández',
      year: 1872,
      genres: ['clasico', 'drama'],
      tags: ['Poesía gauchesca', 'Frontera', 'Payada'],
      description: 'Un gaucho canta su vida: la familia perdida, la leva forzada a la frontera, la deserción y la amistad con Cruz. El poema fundacional de la literatura argentina, en la edición de 1894 con su ortografía original.',
      pages: 112,
      rating: 4.7,
      accent: 'durazno',
      coverUrl: cover(8242226),
      source: ws('El Gaucho Martín Fierro (1894)', 'Wikisource · edición de Martín Biedma (1894) · dominio público', { chapterLabel: 'Canto', verse: true }),
      characters: [
        { name: 'Martín Fierro', role: 'Payador', description: 'Canta porque es lo único que le queda. Su voz es la del gaucho que el progreso dejó afuera.' },
        { name: 'Cruz', role: 'Amigo', description: 'Sargento que se pasa del lado de Fierro en plena pelea. "No consiento que se mate así a un valiente".' },
        { name: 'El juez de paz', role: 'Autoridad', description: 'Representa la ley que decide quién es vago y quién no. Nunca aparece, pero manda en todo.' },
      ],
      alternateEndings: [
        { title: 'La guitarra sigue', text: 'Fierro y Cruz no cruzan la frontera. Vuelven al pueblo de noche, recuperan la guitarra y se instalan en una pulpería donde cantan lo que pasó. El juez manda a buscarlos, pero la gente ya se sabe las estrofas de memoria.' },
        { title: 'Carta del hijo', text: 'Años después, un muchacho llega a la toldería con una carta para "el que canta". Es el hijo mayor de Fierro, que aprendió a escribir en el pueblo. La carta tiene una sola estrofa, torpe y sincera, y Fierro la canta esa noche como si fuera suya.' },
      ],
    },
    {
      id: 'el-juguete-rabioso',
      title: 'El juguete rabioso',
      author: 'Roberto Arlt',
      year: 1926,
      genres: ['drama', 'ficcion'],
      tags: ['Buenos Aires', 'Juventud', 'Traición'],
      description: 'Silvio Astier quiere ser inventor, bandido o cualquier cosa menos pobre. Entre robos de libros, un empleo humillante y una traición final, Arlt escribe la primera gran novela de la Buenos Aires de los conventillos.',
      pages: 208,
      rating: 4.6,
      accent: 'menta',
      coverUrl: cover(7991871),
      source: ws('El juguete rabioso', 'Wikisource · edición de 1926 · dominio público'),
      characters: [
        { name: 'Silvio Astier', role: 'Protagonista', description: 'Lector de folletines, inventor frustrado, ladrón ocasional. Quiere una vida grande y la ciudad le da una chica.' },
        { name: 'El Rengo', role: 'Cómplice', description: 'Cuida carros en la feria y planea un robo. Confía en Silvio, y ese es su error.' },
        { name: 'Enrique Irzubeta', role: 'Amigo', description: 'Falsificador de talento, fundador del Club de los Caballeros de la Media Noche.' },
      ],
      alternateEndings: [
        { title: 'Silvio no delata', text: 'Silvio hace el robo con el Rengo y sale bien. Con su parte compra herramientas, no libros. El taller que abre en Flores funciona veinte años y nadie sabe de dónde salió el primer dinero. Él sí, y lo escribe en un cuaderno que nunca muestra.' },
        { title: 'El ingeniero', text: 'El ingeniero Vitri, en vez de agradecerle la delación, le ofrece a Silvio un puesto en la Patagonia con una condición: que invente algo que sirva. Silvio acepta. En el sur, el viento le da la idea del juguete que siempre quiso construir.' },
      ],
    },
    {
      id: 'cuentos-de-la-selva',
      title: 'Cuentos de la selva',
      author: 'Horacio Quiroga',
      year: 1918,
      genres: ['fantasia', 'aventura'],
      tags: ['Cuentos', 'Animales', 'Misiones'],
      description: 'Ocho cuentos ambientados en la selva misionera: una tortuga que carga a un hombre hasta Buenos Aires, flamencos vanidosos, yacarés en guerra y una abeja haragana. Para leer en voz alta y para releer de grande.',
      pages: 96,
      rating: 4.7,
      accent: 'menta',
      coverUrl: cover(12338200),
      source: {
        type: 'wikisource',
        site: 'es',
        work: 'Cuentos de la selva',
        attribution: 'Wikisource · Horacio Quiroga (1918) · dominio público',
        /* Cada cuento es una página propia de Wikisource; se reparte en sus páginas por extensión. */
        chapters: [
          { page: 'La_tortuga_gigante', title: 'La tortuga gigante', from: 1, to: 12 },
          { page: 'Las_medias_de_los_flamencos', title: 'Las medias de los flamencos', from: 13, to: 24 },
          { page: 'El_loro_pelado', title: 'El loro pelado', from: 25, to: 36 },
          { page: 'La_guerra_de_los_yacarés', title: 'La guerra de los yacarés', from: 37, to: 48 },
          { page: 'La_gama_ciega', title: 'La gama ciega', from: 49, to: 60 },
          { page: 'Historia_de_dos_cachorros_de_coatí_y_de_dos_cachorros_de_hombre', title: 'Historia de dos cachorros de coatí y de dos cachorros de hombre', from: 61, to: 72 },
          { page: 'El_paso_del_Yabebirí', title: 'El paso del Yabebirí', from: 73, to: 84 },
          { page: 'La_abeja_haragana', title: 'La abeja haragana', from: 85, to: 96 },
        ],
      },
      characters: [
        { name: 'La tortuga gigante', role: 'Protagonista de un cuento', description: 'Carga con un hombre enfermo hasta Buenos Aires: lealtad a prueba de kilómetros.' },
        { name: 'Los flamencos', role: 'Protagonistas de un cuento', description: 'Quieren lucirse en el baile de las víboras y pagan caro la vanidad.' },
        { name: 'Los yacarés', role: 'Protagonistas de un cuento', description: 'Defienden su río de los buques de guerra con ingenio y un torpedo prestado.' },
      ],
      alternateEndings: [
        { title: 'La tortuga vuelve', text: 'Después de dejar al hombre en el zoológico, la tortuga no se queda: desanda el camino sola, despacio, y tarda dos años en volver al Paraná. Cuando llega, los yacarés le hacen una fiesta y los flamencos, por primera vez, no bailan: miran.' },
        { title: 'La abeja maestra', text: 'La abeja haragana, ya trabajadora, descubre que lo que mejor hace no es juntar miel sino explicarles a las abejas nuevas por qué conviene hacerlo. La colmena inventa, gracias a ella, el primer oficio que no se mide en gotas.' },
      ],
    },
  ];

  BookFun.data.books = BOOKS;
  BookFun.data.GENRES = GENRES;
  BookFun.data.GENRE_LABEL = GENRE_LABEL;
  BookFun.data.PLAYLISTS = PLAYLISTS;
  BookFun.data.GENERIC_CHAPTERS = GENERIC_CHAPTERS;
  BookFun.data.DEFAULT_BOOK_ID = 'la-isla-del-tesoro';
  BookFun.data.DEFAULT_PAGE = 96;
})(window.BookFun);
