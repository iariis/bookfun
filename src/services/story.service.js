/**
 * BOOKFUN · StoryService
 * Finales alternativos que varían: combina los finales escritos para cada libro con un
 * generador por plantillas (personajes reales del libro + motivos del género + giros),
 * de modo que "Otro final" nunca repite el anterior. Los finales guardados viven en
 * localStorage por libro.
 */
(function (BookFun) {
  'use strict';

  const { StorageService } = BookFun.services;
  const SAVED_KEY = 'bookfun.endings.saved';

  const MOTIFS = {
    aventura: { places: ['el puerto', 'la cubierta del barco', 'la posada del camino', 'la cumbre nevada', 'la orilla del río'], objects: ['un mapa doblado en cuatro', 'una brújula que ya no marca el norte', 'un catalejo roto', 'una carta de navegación con una isla de más'], weather: ['con el viento a favor', 'bajo una lluvia fina', 'al amanecer', 'con la marea alta'] },
    misterio: { places: ['la biblioteca a oscuras', 'el andén vacío', 'el despacho cerrado con llave', 'el callejón detrás de la posada', 'el salón del club'], objects: ['una carta sin firma', 'una llave que no abre ninguna puerta', 'un reloj detenido a las once', 'una página arrancada de un diario'], weather: ['entre la niebla', 'con las farolas recién encendidas', 'durante la tormenta', 'a medianoche'] },
    fantasia: { places: ['el jardín que nadie riega', 'la torre más alta', 'el bosque de los límites', 'la casa que cambia de lugar', 'el puente de piedra'], objects: ['una semilla que brilla', 'un espejo que muestra el martes', 'una pluma de ave desconocida', 'una campana sin badajo'], weather: ['en la primera nevada', 'bajo la luna llena', 'al caer la tarde', 'en el silencio de la siesta'] },
    romance: { places: ['el corredor de la casa', 'el salón de baile', 'la estación de tren', 'el jardín de la quinta', 'la ventana del comedor'], objects: ['una carta que se escribió tres veces', 'un guante olvidado', 'una flor seca dentro de un libro', 'un pañuelo con iniciales ajenas'], weather: ['en la última tarde del verano', 'con la lluvia golpeando los vidrios', 'en una mañana clara', 'durante la fiesta'] },
    drama: { places: ['la cocina de la pensión', 'el patio de la cárcel', 'la escalera del edificio', 'la plaza del pueblo', 'la habitación de arriba'], objects: ['una deuda anotada en un cuaderno', 'un retrato con el marco roto', 'una moneda guardada años', 'una carta que nadie leyó'], weather: ['en el calor del verano', 'con la primera helada', 'un domingo cualquiera', 'de madrugada'] },
    clasico: { places: ['el camino real', 'la casa del juez', 'la pulpería', 'la biblioteca de la hacienda', 'el embarcadero'], objects: ['un libro con anotaciones al margen', 'una guitarra sin una cuerda', 'un reloj heredado', 'un cuaderno de cuentas'], weather: ['al final del otoño', 'con el sol a pique', 'después de la cosecha', 'en una noche sin luna'] },
    ficcion: { places: ['la ciudad que nunca duerme', 'el tranvía de la mañana', 'la azotea', 'la oficina vacía', 'el café de la esquina'], objects: ['un boleto de ida', 'una llave sin etiqueta', 'una foto borrosa', 'una lista con un nombre tachado'], weather: ['en una noche de neón', 'un lunes gris', 'con el primer calor', 'cuando cierran los negocios'] },
  };

  const TEMPLATES = [
    { title: 'La decisión contraria', text: ({ p, s, place, object, weather }) => `${p} toma, ${weather}, la decisión que descartó unas páginas atrás. Nada se rompe de golpe: ${s} lo nota recién al día siguiente, en ${place}, cuando encuentra ${object}. Desde ahí cada escena cambia de tono, y el final llega por otra puerta.` },
    { title: 'Diez años después', text: ({ p, s, place, object }) => `Diez años después, ${p} vuelve a ${place}. Ya nadie recuerda la historia, salvo ${s}, que guardó ${object} todo ese tiempo. No hablan de lo que pasó: hablan del clima, de los precios, de los hijos. Y al despedirse, por primera vez, se dan la razón.` },
    { title: 'El capítulo perdido', text: ({ p, s, object, weather }) => `Entre el último capítulo y el epílogo faltaba una escena. En ella, ${s} le entrega a ${p} ${object} ${weather}, sin explicaciones. Es un gesto mínimo, pero alcanza para que el lector entienda que el final que conocíamos era, en realidad, un comienzo.` },
    { title: 'Cambio de narrador', text: ({ p, s, place }) => `El final lo cuenta ${s}, no ${p}. Lo que para uno fue una derrota, para el otro fue un alivio; lo que parecía una traición, visto desde ${place}, era una forma torpe de cuidar. El libro termina con la misma frase, dicha por otra boca, y significa lo contrario.` },
    { title: 'La carta', text: ({ p, s, object, weather }) => `${weather.charAt(0).toUpperCase() + weather.slice(1)}, llega una carta para ${p}. La escribió ${s} mucho antes de que todo empezara, y adentro hay ${object}. No cambia los hechos: cambia el orden en que los recordamos. ${p} la lee dos veces y la guarda donde nadie la va a buscar.` },
    { title: 'Nadie se va', text: ({ p, s, place }) => `En esta versión nadie parte, nadie muere, nadie gana del todo. ${p} y ${s} se quedan en ${place}, con las mismas discusiones de siempre y una rutina nueva. Es el final menos épico y, quizá por eso, el más difícil de escribir: el de la vida que sigue.` },
    { title: 'El objeto equivocado', text: ({ p, s, object, place }) => `Todo dependía de ${object}, y resulta que ${p} tenía el equivocado desde el principio. ${s} lo sabía. Cuando lo confiesa, en ${place}, no hay enojo: hay una carcajada larga, de esas que cierran una historia mejor que cualquier revelación.` },
    { title: 'La versión del que mira', text: ({ p, place, weather }) => `Hay alguien que vio todo desde ${place} y nunca habló: un chico, un vecino, un perro, el lector. ${weather.charAt(0).toUpperCase() + weather.slice(1)}, ese testigo cuenta por fin lo que pasó con ${p}. Es la misma historia, pero más chica y más cierta.` },
    { title: 'Un final sin palabras', text: ({ p, s, place, object }) => `${p} llega a ${place} y encuentra ${object} sobre la mesa. No hay nota. ${s} está en la otra habitación, de espaldas, y no se da vuelta. Se escucha una cuchara, una silla, la respiración de los dos. Así, sin una palabra, termina el libro: con todo dicho.` },
    { title: 'El viaje de vuelta', text: ({ p, place, object, weather }) => `El libro no termina en la llegada sino en el regreso. ${p} desanda el camino ${weather}, pasa otra vez por ${place} y reconoce cada cosa con otros ojos. En el bolsillo lleva ${object}, que ahora pesa distinto. La última página es la primera, leída de nuevo.` },
  ];

  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

  /** Generador pseudoaleatorio con semilla (mulberry32) para poder reproducir un final. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate(book, seed) {
    const rnd = rng(seed);
    const genre = (book.genres || []).find((g) => MOTIFS[g]) || 'ficcion';
    const motifs = MOTIFS[genre];
    const names = (book.characters || []).map((c) => c.name);
    const p = names[0] || 'El protagonista';
    const s = names[1] || names[0] || 'alguien que lo conoce';
    const template = TEMPLATES[Math.floor(rnd() * TEMPLATES.length)];
    const ctx = { p, s, place: pick(motifs.places, rnd), object: pick(motifs.objects, rnd), weather: pick(motifs.weather, rnd), title: book.title };
    return { title: template.title, text: template.text(ctx), seed, generated: true };
  }

  /**
   * Secuencia de finales para un libro: primero los escritos a mano, después generados
   * sin repetir plantilla consecutiva. `next(prev)` devuelve siempre uno distinto del anterior.
   */
  function sequence(book) {
    const authored = (book.alternateEndings || []).map((e) => ({ ...e, generated: false }));
    let index = 0;
    let lastTitle = null;
    return {
      next() {
        let ending;
        if (index < authored.length) ending = authored[index];
        else {
          let tries = 0;
          do {
            ending = generate(book, (Date.now() + index * 7919 + tries * 104729) >>> 0);
            tries += 1;
          } while (ending.title === lastTitle && tries < 6);
        }
        index += 1;
        lastTitle = ending.title;
        return ending;
      },
      total: authored.length,
    };
  }

  /* Guardados */
  const saved = () => StorageService.get(SAVED_KEY, {});
  const savedFor = (bookId) => saved()[bookId] || [];
  function save(bookId, ending) {
    const all = saved();
    const list = (all[bookId] || []).filter((e) => e.text !== ending.text);
    all[bookId] = [...list, { title: ending.title, text: ending.text, savedAt: new Date().toISOString() }].slice(-12);
    StorageService.set(SAVED_KEY, all);
    return all[bookId].length;
  }

  BookFun.services.StoryService = { generate, sequence, save, savedFor };
})(window.BookFun);
