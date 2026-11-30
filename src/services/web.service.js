/**
 * BOOKFUN · WebService
 * Buscar cualquier libro de la web y sumarlo a la biblioteca.
 *
 *  - Open Library (openlibrary.org): metadatos y portadas de ediciones en castellano.
 *  - Wikisource en español: si la obra está transcripta allí, el libro se lee ÍNTEGRO
 *    con el mismo lector que el catálogo (TextService resuelve el índice de la obra).
 *  - Si no está en Wikisource (obras con derechos vigentes), el lector muestra una
 *    vista previa (resumen de Wikipedia) y lo indica con claridad.
 *
 * Los libros agregados se guardan en el navegador (LibraryService.addWebBook).
 */
(function (BookFun) {
  'use strict';

  const { LibraryService, TextService } = BookFun.services;
  const { normalizeText } = BookFun.utils.format;

  const ACCENTS = ['lavanda', 'menta', 'durazno', 'cielo', 'limon', 'rosa'];
  const TIMEOUT_MS = 12000;

  const GENRE_RULES = [
    [/fantas|magic|magia|fairy|hadas|dragon|wizard|myth|mitolog/i, 'fantasia'],
    [/adventure|aventura|sea stories|pirat|voyage|viaje|exploration|survival|western/i, 'aventura'],
    [/mystery|misterio|detective|crime|crimen|suspense|thriller|horror|terror|gothic|gótic|ghost|fantasma/i, 'misterio'],
    [/romance|love|amor|courtship|matrimonio|marriage/i, 'romance'],
    [/drama|tragedy|tragedia|psychological|social|guerra|war|poverty|familia|family/i, 'drama'],
    [/classic|clásic|literature|literatura|19th century|siglo xix|18th century|poetry|poesía|epic/i, 'clasico'],
    [/science fiction|ciencia ficción|dystopia|distopía|fiction|ficción|novel/i, 'ficcion'],
  ];

  const TAG_TRANSLATIONS = {
    fiction: 'Ficción', 'science fiction': 'Ciencia ficción', fantasy: 'Fantasía', adventure: 'Aventura', romance: 'Romance',
    mystery: 'Misterio', 'detective and mystery stories': 'Detectives', horror: 'Terror', classics: 'Clásico', 'classic literature': 'Clásico',
    'juvenile fiction': 'Juvenil', "children's fiction": 'Infantil', poetry: 'Poesía', drama: 'Drama', history: 'Historia', war: 'Guerra',
    friendship: 'Amistad', love: 'Amor', magic: 'Magia', pirates: 'Piratas', 'sea stories': 'Mar', family: 'Familia', dystopias: 'Distopía',
    philosophy: 'Filosofía', humor: 'Humor', 'ghost stories': 'Fantasmas', orphans: 'Huérfanos', 'coming of age': 'Crecer', spain: 'España',
    'latin america': 'Latinoamérica', argentina: 'Argentina', london: 'Londres', paris: 'París',
  };

  function fetchJson(url) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
    return fetch(url, { signal: controller ? controller.signal : undefined })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .finally(() => clearTimeout(timer));
  }

  const slug = (text) =>
    normalizeText(text)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'libro';

  const accentFor = (text) => {
    let h = 0;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) | 0;
    return ACCENTS[Math.abs(h) % ACCENTS.length];
  };

  /** Clave de comparación de títulos: sin acentos, artículos ni puntuación. */
  const titleKey = (title) =>
    normalizeText(title)
      .replace(/\(.*?\)/g, ' ')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\b(el|la|los|las|un|una|unos|unas|the|a|an|de|del|y|e|o)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const genresFrom = (subjects, title) => {
    const text = `${(subjects || []).slice(0, 40).join(' | ')} | ${title}`;
    const genres = GENRE_RULES.filter(([re]) => re.test(text)).map(([, g]) => g).slice(0, 3);
    return genres.length ? genres : ['ficcion'];
  };

  const tagsFrom = (subjects, genres) => {
    const tags = [];
    (subjects || []).forEach((s) => {
      const key = String(s).toLowerCase().trim();
      const label = TAG_TRANSLATIONS[key];
      if (label && !tags.includes(label)) tags.push(label);
    });
    genres.forEach((g) => {
      const label = BookFun.data.GENRE_LABEL[g];
      if (tags.length < 3 && label && !tags.includes(label)) tags.push(label);
    });
    return tags.slice(0, 3);
  };

  /* ------------------------------------------------------------------ */
  /* Búsqueda                                                            */
  /* ------------------------------------------------------------------ */

  const olUrl = (query) =>
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&language=spa&fields=key,title,author_name,first_publish_year,number_of_pages_median,subject,cover_i,editions,editions.title,editions.cover_i,editions.number_of_pages&limit=12`;

  function searchOpenLibrary(query) {
    return fetchJson(olUrl(query)).then((json) => {
      const docs = (json && json.docs) || [];
      return docs
        .filter((d) => d.title)
        .map((d) => {
          const edition = d.editions && d.editions.docs && d.editions.docs[0];
          const title = (edition && edition.title) || d.title;
          const coverId = (edition && edition.cover_i) || d.cover_i || null;
          return {
            kind: 'openlibrary',
            key: d.key,
            title: title.replace(/\s+/g, ' ').trim(),
            author: (d.author_name && d.author_name[0]) || 'Autor desconocido',
            year: d.first_publish_year || null,
            pages: (edition && edition.number_of_pages) || d.number_of_pages_median || null,
            subjects: d.subject || [],
            coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : '',
          };
        });
    });
  }

  /**
   * Busca en Open Library y Wikisource a la vez y fusiona los resultados.
   * Cada resultado: { id, title, author, year, pages, coverUrl, genres, tags, wikisource, source }
   */
  function search(query) {
    const q = String(query || '').trim();
    if (q.length < 2) return Promise.resolve({ results: [], failed: [] });

    return Promise.allSettled([searchOpenLibrary(q), TextService.searchWorks(q)]).then(([ol, ws]) => {
      const failed = [];
      const olHits = ol.status === 'fulfilled' ? ol.value : (failed.push('Open Library'), []);
      const wsHits = ws.status === 'fulfilled' ? ws.value : (failed.push('Wikisource'), []);
      const wsByKey = new Map(wsHits.map((h) => [titleKey(h.title), h]));
      const used = new Set();

      const results = olHits.map((hit) => {
        const key = titleKey(hit.title);
        const match = wsByKey.get(key) || wsHits.find((h) => key && (titleKey(h.title) === key || key.includes(titleKey(h.title)) && titleKey(h.title).length > 6));
        if (match) used.add(match.title);
        const genres = genresFrom(hit.subjects, hit.title);
        return {
          id: `web-${slug(hit.title)}-${slug(hit.author).slice(0, 20)}`,
          title: hit.title,
          author: hit.author,
          year: hit.year,
          pages: hit.pages,
          coverUrl: hit.coverUrl,
          genres,
          tags: tagsFrom(hit.subjects, genres),
          wikisource: match ? match.title : null,
          olKey: hit.key,
        };
      });

      // Obras que están en Wikisource pero no aparecieron en Open Library.
      wsHits
        .filter((h) => !used.has(h.title))
        .slice(0, 6)
        .forEach((h) => {
          results.push({
            id: `web-ws-${slug(h.title)}`,
            title: h.title,
            author: '',
            year: null,
            pages: null,
            coverUrl: '',
            genres: ['clasico'],
            tags: ['Dominio público'],
            wikisource: h.title,
            snippet: h.snippet,
          });
        });

      // Si el título ya está en la biblioteca (catálogo o agregado antes), lo enlazamos en vez de duplicarlo.
      const library = LibraryService.all();
      results.forEach((r) => {
        const key = titleKey(r.title);
        const existing = library.find((b) => b.id === r.id || (titleKey(b.title) === key && (!r.author || !b.author || titleKey(b.author) === titleKey(r.author) || titleKey(r.author).includes(titleKey(b.author).split(' ').pop()))));
        if (existing) r.existingId = existing.id;
      });

      // Primero los que se pueden leer completos.
      results.sort((a, b) => Number(Boolean(b.wikisource)) - Number(Boolean(a.wikisource)));
      return { results, failed };
    });
  }

  /* ------------------------------------------------------------------ */
  /* Agregar a la biblioteca                                             */
  /* ------------------------------------------------------------------ */

  const wsParseUrl = (page) =>
    `https://es.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=text&format=json&formatversion=2&origin=*&disabletoc=1`;

  /** Autor y año desde el bloque #ws-data de la página índice en Wikisource. */
  function wikisourceMeta(work) {
    return fetchJson(wsParseUrl(work))
      .then((json) => {
        const html = json && json.parse && json.parse.text;
        if (!html) return {};
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const get = (sel) => {
          const el = doc.querySelector(sel);
          return el ? el.textContent.replace(/^Autor:/, '').trim() : '';
        };
        const year = parseInt(get('#ws-data .ws-year'), 10);
        return { author: get('#ws-data .ws-author'), year: Number.isFinite(year) ? year : null, translator: get('#ws-data .ws-translator') };
      })
      .catch(() => ({}));
  }

  /** Construye el libro y lo guarda. Devuelve una promesa con el libro ya en la biblioteca. */
  function add(result) {
    const existing = LibraryService.byId(result.id);
    if (existing) return Promise.resolve(existing);

    const metaPromise = result.wikisource ? wikisourceMeta(result.wikisource) : Promise.resolve({});
    const summaryPromise = TextService.summary(result.title).catch(() => '');

    return Promise.all([metaPromise, summaryPromise]).then(([meta, summary]) => {
      const author = result.author || meta.author || 'Autor desconocido';
      const year = result.year || meta.year || null;
      const pages = Math.max(48, Math.min(1200, Number(result.pages) || 240));
      const translator = meta.translator && !/desconocido/i.test(meta.translator) && !/^(Anónimo|valor desconocido)$/i.test(meta.translator) ? ` · traducción de ${meta.translator}` : '';

      const book = {
        id: result.id,
        web: true,
        title: result.title,
        author,
        year,
        genres: result.genres,
        tags: result.tags,
        description: summary || `Agregado desde la web. ${result.wikisource ? 'La obra está en Wikisource, así que se lee completa dentro de Bookfun.' : 'Esta obra tiene derechos vigentes: el lector muestra una vista previa con el resumen de Wikipedia.'}`,
        pages,
        rating: null,
        accent: accentFor(result.title),
        coverUrl: result.coverUrl || '',
        wikipedia: result.title,
        olKey: result.olKey || null,
        source: result.wikisource
          ? { type: 'wikisource', site: 'es', work: result.wikisource, attribution: `Wikisource · dominio público${translator}` }
          : undefined,
        characters: [],
        alternateEndings: [],
      };
      return LibraryService.addWebBook(book);
    });
  }

  BookFun.services.WebService = { search, add, _titleKey: titleKey, _genresFrom: genresFrom };
})(window.BookFun);
