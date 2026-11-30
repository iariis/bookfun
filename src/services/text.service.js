/**
 * BOOKFUN · TextService
 * Resuelve el contenido de una página de lectura. Tres proveedores, en orden:
 *
 *  1. wikisource  → obras de dominio público con TEXTO ÍNTEGRO (todo el catálogo).
 *                   - Índice dinámico: a partir de `source.work` (la página índice de la obra)
 *                     se leen los capítulos en el orden real del índice, se consulta la
 *                     extensión de cada uno y se reparten las páginas del libro en proporción.
 *                   - Índice estático: `source.chapters` (p. ej. Orgullo y prejuicio, cuyo HTML
 *                     trae marcadores de página impresa; o Cuentos de la selva, con páginas sueltas).
 *                   - El texto de cada capítulo se descarga al llegar a él y se cachea.
 *  2. wikipedia   → "vista previa" para libros agregados desde la web que no están en Wikisource:
 *                   el resumen del artículo en español (CC BY-SA 4.0), repartido en los capítulos.
 *  3. local       → capítulos ilustrativos cuando no hay conexión y nada está en caché.
 *
 * Todo lo descargado se guarda en caché (memoria + localStorage) para no repetir pedidos.
 */
(function (BookFun) {
  'use strict';

  const { StorageService } = BookFun.services;

  const CACHE_PREFIX = 'bookfun.text.v2.';
  const TIMEOUT_MS = 12000;
  const RETRY_MS = 45000;
  const memory = new Map();
  const inflight = new Map();
  const failures = new Map(); // key → timestamp del último fallo
  const indexListeners = new Set();

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  const cacheGet = (key) => {
    if (memory.has(key)) return memory.get(key);
    const stored = StorageService.get(CACHE_PREFIX + key, null);
    if (stored) memory.set(key, stored);
    return stored;
  };
  const cacheSet = (key, value) => {
    memory.set(key, value);
    StorageService.set(CACHE_PREFIX + key, value);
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

  /** Deduplica pedidos en vuelo y recuerda fallos recientes para no insistir en bucle. */
  function once(key, factory) {
    if (inflight.has(key)) return inflight.get(key);
    const failedAt = failures.get(key);
    if (failedAt && Date.now() - failedAt < RETRY_MS) return Promise.reject(new Error('Reintento pendiente'));
    const promise = factory()
      .then((value) => {
        failures.delete(key);
        return value;
      })
      .catch((error) => {
        failures.set(key, Date.now());
        throw error;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  }

  const BR = '\u0001'; // marcador interno de salto de línea (verso)

  const clean = (text) =>
    String(text)
      .replace(/ /g, ' ')
      .replace(/\[\d+\]/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/ ?\n ?/g, ' ')
      .replace(/\s*\u0001\s*/g, '\n')
      .replace(/\n{2,}/g, '\n')
      .trim();

  const api = (site) => `https://${site || 'es'}.wikisource.org/w/api.php`;
  const parseUrl = (site, page) =>
    `${api(site)}?action=parse&page=${encodeURIComponent(page)}&prop=text&format=json&formatversion=2&origin=*&disabletoc=1&disableeditsection=1`;
  const infoUrl = (site, titles) =>
    `${api(site)}?action=query&prop=info&titles=${encodeURIComponent(titles.join('|'))}&format=json&formatversion=2&origin=*`;
  const searchUrl = (site, query) =>
    `${api(site)}?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=0&srlimit=15&format=json&formatversion=2&origin=*`;

  const ROMAN = /^[IVXLCDM]+\.?$/i;
  const isNumeral = (text) => ROMAN.test(text) || /^\d+\.?$/.test(text);

  /** "EL VIEJO LOBO MARINO" → "El viejo lobo marino" (solo si está todo en mayúsculas). */
  const sentenceCase = (text) => {
    const letters = text.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
    if (letters.length < 4 || letters !== letters.toUpperCase()) return text;
    const lower = text.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const isStatic = (book) => Boolean(book.source && book.source.chapters);
  const isWikisource = (book) => Boolean(book.source && book.source.type === 'wikisource');
  const isDynamic = (book) => isWikisource(book) && !isStatic(book) && Boolean(book.source.work);

  /* ------------------------------------------------------------------ */
  /* Índice de capítulos                                                 */
  /* ------------------------------------------------------------------ */

  const indexKey = (book) => `${book.id}.index`;

  /** Capítulos provisionales (mientras se resuelve el índice real o sin conexión). */
  function provisionalChapters(book) {
    const generic = BookFun.data.GENERIC_CHAPTERS;
    const size = book.pages / generic.length;
    return generic.map((c, i) => ({
      number: i + 1,
      title: c.title,
      from: Math.floor(i * size) + 1,
      to: i === generic.length - 1 ? book.pages : Math.floor((i + 1) * size),
      paragraphs: c.paragraphs,
      provisional: true,
    }));
  }

  /**
   * Lee los enlaces a capítulos de la página índice de una obra, en el orden del documento.
   * Devuelve [{ page, label }] con el título de la página wiki y el rótulo del enlace.
   */
  function parseIndex(html, work) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.querySelector('.mw-parser-output') || doc.body;
    ['#headertemplate', '#ws-data', '.ws-noexport', '.interwiki-extra', 'style', 'script', '.mw-editsection', 'sup.reference'].forEach((sel) =>
      root.querySelectorAll(sel).forEach((el) => el.remove())
    );

    const norm = (t) => t.toLowerCase().replace(/_/g, ' ').trim();
    const workNorm = norm(work);
    const seen = new Set();
    const links = [];

    root.querySelectorAll('a[href]').forEach((a) => {
      if (a.classList.contains('new') || a.classList.contains('extiw')) return;
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('/wiki/')) return;
      let title;
      try {
        title = decodeURIComponent(href.slice(6).split('#')[0]).replace(/_/g, ' ').trim();
      } catch (error) {
        return;
      }
      if (!title || /^[^/]+:/.test(title)) return; // Autor:, Archivo:, Categoría:, Portal:, Índice:…
      if (norm(title) === workNorm) return;
      const key = norm(title);
      if (seen.has(key)) return;
      seen.add(key);

      let label = clean(a.textContent || '');
      // "CAPÍTULO III: [[.../III|EL DISCO NEGRO]]" → el número viene en el texto previo al enlace
      const prev = a.previousSibling && a.previousSibling.nodeType === 3 ? a.previousSibling.nodeValue : '';
      const match = /cap[ií]tulo\s+([IVXLCDM]+|\d+)\s*[:.\-–—]?\s*$/i.exec(prev || '');
      if (match && label && !/cap[ií]tulo/i.test(label)) label = `Capítulo ${match[1]} · ${sentenceCase(label)}`;
      links.push({ page: title, label });
    });

    const subpages = links.filter((l) => norm(l.page).startsWith(`${workNorm}/`));
    const chosen = subpages.length ? subpages : links;

    // Quita páginas "padre" (p. ej. "Obra/Primera Parte" si existe "Obra/Primera Parte/Capítulo I").
    return chosen.filter((l) => !chosen.some((other) => other !== l && norm(other.page).startsWith(`${norm(l.page)}/`)));
  }

  /** Longitud aproximada del texto visible de una página (para detectar obras de una sola página). */
  function textLength(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.querySelector('.mw-parser-output') || doc.body;
    ['#headertemplate', '#ws-data', '.ws-noexport', 'style', 'script', 'table'].forEach((sel) => root.querySelectorAll(sel).forEach((el) => el.remove()));
    return clean(root.textContent || '').length;
  }

  /** Extensión (bytes de wikitexto) de cada página, de a 50 por pedido. */
  function fetchLengths(site, titles) {
    const batches = [];
    for (let i = 0; i < titles.length; i += 50) batches.push(titles.slice(i, i + 50));
    return Promise.all(batches.map((batch) => fetchJson(infoUrl(site, batch)))).then((responses) => {
      const lengths = {};
      responses.forEach((json) => {
        const query = (json && json.query) || {};
        const alias = {};
        (query.normalized || []).forEach((n) => { alias[n.to] = n.from; });
        (query.redirects || []).forEach((r) => { alias[r.to] = alias[r.from] || r.from; });
        (query.pages || []).forEach((p) => {
          const original = alias[p.title] || p.title;
          lengths[original] = p.missing ? 0 : Number(p.length) || 0;
          lengths[p.title] = lengths[original];
        });
      });
      return titles.map((t) => lengths[t] || 0);
    });
  }

  /** Título de capítulo a partir del rótulo del índice y de la ruta de la página. */
  function chapterTitle(link, work, book) {
    const label = link.label || '';
    const path = link.page.slice(work.length + 1).split('/'); // segmentos después de "Obra/"
    const chapterLabel = (book.source && book.source.chapterLabel) || 'Capítulo';
    let title = label;
    if (!title) title = path[path.length - 1] || link.page;
    if (isNumeral(title)) title = `${chapterLabel} ${title.replace(/\.$/, '')}`;
    else title = sentenceCase(title);
    if (path.length >= 2) {
      const part = sentenceCase(path[0]);
      if (!title.toLowerCase().includes(part.toLowerCase())) title = `${part} · ${title}`;
    }
    return title;
  }

  /** Reparte las páginas del libro entre capítulos en proporción a su extensión (mínimo 1). */
  function allocatePages(links, lengths, totalPages) {
    const count = links.length;
    const pages = Math.max(totalPages, count);
    const weights = lengths.map((n) => Math.max(n, 200));
    const total = weights.reduce((a, b) => a + b, 0);
    const raw = weights.map((w) => (w / total) * pages);
    const floor = raw.map((r) => Math.max(1, Math.floor(r)));
    let remaining = pages - floor.reduce((a, b) => a + b, 0);
    const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac);
    let k = 0;
    while (remaining > 0 && order.length) {
      floor[order[k % order.length].i] += 1;
      remaining -= 1;
      k += 1;
    }
    while (remaining < 0) {
      // (solo si count > totalPages): quitamos de los más largos
      const idx = floor.indexOf(Math.max(...floor));
      if (floor[idx] <= 1) break;
      floor[idx] -= 1;
      remaining += 1;
    }
    let from = 1;
    return floor.map((n, i) => {
      const chapter = { from, to: from + n - 1, length: lengths[i] };
      from += n;
      return chapter;
    });
  }

  function resolveIndex(book) {
    const key = indexKey(book);
    const cached = cacheGet(key);
    if (cached && cached.chapters && cached.chapters.length) return Promise.resolve(cached.chapters);
    const site = book.source.site || 'es';
    const work = book.source.work;

    return once(key, () =>
      fetchJson(parseUrl(site, work)).then((json) => {
        const html = json && json.parse && json.parse.text;
        if (!html) throw new Error('Índice sin contenido');
        let links = parseIndex(html, work);
        if (!links.length) {
          if (textLength(html) > 1500) links = [{ page: work, label: book.title, single: true }];
          else throw new Error('La obra no tiene capítulos transcriptos');
        }
        return fetchLengths(site, links.map((l) => l.page)).then((lengths) => {
          const spans = allocatePages(links, lengths, book.pages);
          const chapters = links.map((link, i) => ({
            number: i + 1,
            title: link.single ? book.title : chapterTitle(link, work, book),
            page: link.page,
            from: spans[i].from,
            to: spans[i].to,
            length: spans[i].length,
          }));
          cacheSet(key, { chapters, resolvedAt: Date.now(), work });
          // Aviso diferido y sobre una copia: un oyente puede volver a pintar la pantalla
          // (y volver a suscribirse) sin que eso alargue esta misma iteración.
          const subscribers = Array.from(indexListeners);
          setTimeout(() => subscribers.forEach((fn) => fn(book, chapters)), 0);
          return chapters;
        });
      })
    );
  }

  /** Garantiza el índice de la obra (para pantallas que lo necesitan antes de leer). */
  function ensureIndex(book) {
    if (!isDynamic(book)) return Promise.resolve(chaptersOf(book));
    return resolveIndex(book);
  }

  /** Estructura de capítulos del libro (fuente real, índice resuelto o provisional). */
  function chaptersOf(book) {
    if (isStatic(book)) {
      return book.source.chapters.map((c, i) => ({ number: i + 1, title: c.title, from: c.from, to: c.to, page: c.page }));
    }
    if (isDynamic(book)) {
      const cached = cacheGet(indexKey(book));
      if (cached && cached.chapters && cached.chapters.length) return cached.chapters;
      resolveIndex(book).catch(() => {});
      return provisionalChapters(book);
    }
    if (book.chapters && book.chapters.length) {
      return book.chapters.map((c, i) => ({ number: i + 1, title: c.title, from: c.from, to: c.to, paragraphs: c.paragraphs }));
    }
    return provisionalChapters(book);
  }

  const chapterAt = (book, page) => {
    const list = chaptersOf(book);
    return list.find((c) => page >= c.from && page <= c.to) || list[list.length - 1];
  };

  const indexState = (book) => {
    if (!isDynamic(book)) return 'static';
    const cached = cacheGet(indexKey(book));
    if (cached && cached.chapters && cached.chapters.length) return 'ready';
    const failedAt = failures.get(indexKey(book));
    return failedAt && Date.now() - failedAt < RETRY_MS ? 'failed' : 'pending';
  };

  /* ------------------------------------------------------------------ */
  /* Proveedor 1: Wikisource (texto de un capítulo)                      */
  /* ------------------------------------------------------------------ */

  /** Convierte el HTML de un capítulo en páginas (con marcadores) o en párrafos repartidos. */
  function parseWikisource(html, book, chapter) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.querySelector('.prp-pages-output') || doc.querySelector('.mw-parser-output') || doc.body;
    ['#headertemplate', '#ws-data', '.ws-noexport', '.interwiki-extra', 'style', 'script', '.mw-editsection', 'sup.reference', '.references', '.mw-references-wrap', 'table', '.noprint', '.mw-empty-elt'].forEach((sel) =>
      root.querySelectorAll(sel).forEach((el) => el.remove())
    );

    const volumes = (book.source && book.source.volumes) || null;
    const pages = {}; // appPage → { paragraphs: [], continued: bool }
    const flat = []; // modo sin marcadores
    let current = null; // appPage actual
    let buffer = '';
    let continued = false;

    const appPageFromTitle = (title) => {
      const match = /Tomo ([IVX]+)[^/]*\.pdf\/(\d+)/.exec(title || '');
      if (!match || !volumes) return null;
      const vol = volumes.find((v) => v.label === match[1]);
      if (!vol) return null;
      const printed = Number(match[2]) - vol.pdfOffset;
      return vol.firstApp + (printed - vol.firstPrinted);
    };

    const flush = (isBreak) => {
      const text = clean(buffer);
      buffer = '';
      if (!text) return;
      if (isNumeral(text) || /^l[áa]m\.?$/i.test(text)) return; // numerales sueltos de encabezado
      if (volumes) {
        if (current === null) return;
        if (!pages[current]) pages[current] = { paragraphs: [], continued };
        pages[current].paragraphs.push(text);
      } else {
        flat.push(text);
      }
      continued = !isBreak;
    };

    const BLOCKS = new Set(['P', 'H2', 'H3', 'H4', 'H5', 'DIV', 'LI', 'TR', 'BLOCKQUOTE', 'CENTER', 'DD', 'DT', 'SECTION']);

    const walk = (node) => {
      if (node.nodeType === 3) {
        buffer += node.nodeValue;
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName;
      if (node.classList.contains('pagenum')) {
        const next = appPageFromTitle(node.getAttribute('title'));
        if (next !== null && next !== current) {
          const midParagraph = clean(buffer).length > 0;
          flush(!midParagraph);
          current = next;
          continued = midParagraph;
        }
        return;
      }
      if (tag === 'BR') {
        buffer += BR;
        return;
      }
      if (tag === 'H2' || tag === 'H3' || tag === 'H4') return; // títulos de obra/capítulo: ya los mostramos nosotros
      const isBlock = BLOCKS.has(tag);
      if (isBlock) flush(true);
      node.childNodes.forEach(walk);
      if (isBlock) flush(true);
    };

    walk(root);
    flush(true);

    if (volumes) return { mode: 'pages', pages };

    // Sin marcadores: repartir párrafos entre las páginas del capítulo por extensión.
    const count = Math.max(1, chapter.to - chapter.from + 1);
    const total = flat.reduce((sum, p) => sum + p.length, 0) || 1;
    const perPage = total / count;
    let acc = 0;
    flat.forEach((text) => {
      const idx = Math.min(count - 1, Math.floor(acc / perPage));
      const appPage = chapter.from + idx;
      if (!pages[appPage]) pages[appPage] = { paragraphs: [], continued: false };
      pages[appPage].paragraphs.push(text);
      acc += text.length;
    });
    // páginas sin párrafo propio (capítulo muy corto): repiten el último párrafo anterior
    for (let p = chapter.from; p <= chapter.to; p += 1) {
      if (!pages[p]) pages[p] = { paragraphs: pages[p - 1] ? pages[p - 1].paragraphs.slice(-1) : [], continued: true };
    }
    return { mode: 'pages', pages, paragraphs: flat.length };
  }

  function loadWikisourceChapter(book, chapter) {
    const key = `${book.id}.${chapter.page}`;
    const cached = cacheGet(key);
    if (cached) return Promise.resolve(cached);
    return once(key, () =>
      fetchJson(parseUrl(book.source.site || 'es', chapter.page)).then((json) => {
        const html = json && json.parse && json.parse.text;
        if (!html) throw new Error('Respuesta sin texto');
        const parsed = parseWikisource(html, book, chapter);
        cacheSet(key, parsed);
        return parsed;
      })
    );
  }

  /* ------------------------------------------------------------------ */
  /* Proveedor 2: Wikipedia (vista previa)                                */
  /* ------------------------------------------------------------------ */

  const wikipediaUrl = (title) =>
    `https://es.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&titles=${encodeURIComponent(title)}&format=json&formatversion=2&origin=*&redirects=1`;

  const WANTED_SECTIONS = /^(argumento|sinopsis|trama|resumen|historia|personajes|temas|análisis|contexto|estilo)/i;

  function parseWikipedia(extract) {
    const lines = extract.split('\n');
    const sections = [{ title: 'Introducción', text: [] }];
    lines.forEach((line) => {
      const heading = /^==+\s*(.+?)\s*==+$/.exec(line.trim());
      if (heading) sections.push({ title: heading[1], text: [] });
      else if (line.trim()) sections[sections.length - 1].text.push(line.trim());
    });
    const keep = sections.filter((s, i) => i === 0 || WANTED_SECTIONS.test(s.title));
    const paragraphs = [];
    keep.forEach((s) => {
      s.text.forEach((p) => {
        if (p.length > 80) paragraphs.push(p);
      });
    });
    return paragraphs;
  }

  function loadWikipedia(book) {
    const key = `${book.id}.wiki`;
    const cached = cacheGet(key);
    if (cached) return Promise.resolve(cached);
    return once(key, () =>
      fetchJson(wikipediaUrl(book.wikipedia)).then((json) => {
        const page = json && json.query && json.query.pages && json.query.pages[0];
        if (!page || !page.extract) throw new Error('Sin extracto');
        const paragraphs = parseWikipedia(page.extract);
        if (!paragraphs.length) throw new Error('Extracto vacío');
        const data = { paragraphs, title: page.title };
        cacheSet(key, data);
        return data;
      })
    );
  }

  /** Reparte los párrafos del resumen a lo largo del libro: cada página muestra una ventana distinta. */
  function wikipediaPage(data, book, chapter, appPage) {
    const chapters = chaptersOf(book);
    const per = Math.max(1, Math.floor(data.paragraphs.length / chapters.length));
    const start = (chapter.number - 1) * per;
    const slice = data.paragraphs.slice(start, chapter.number === chapters.length ? undefined : start + per);
    const list = slice.length ? slice : data.paragraphs;
    const span = chapter.to - chapter.from + 1;
    const idx = Math.min(list.length - 1, Math.floor(((appPage - chapter.from) / span) * list.length));
    return { paragraphs: list.slice(idx, idx + 2), continued: false };
  }

  /* ------------------------------------------------------------------ */
  /* Proveedor 3: local                                                  */
  /* ------------------------------------------------------------------ */

  function localPage(book, chapter, appPage) {
    const generic = BookFun.data.GENERIC_CHAPTERS;
    const base = chapter.paragraphs || generic[(chapter.number - 1) % generic.length].paragraphs;
    const offset = (appPage - chapter.from) % base.length;
    const paragraphs = base.slice(offset).concat(base.slice(0, offset));
    return { paragraphs, continued: false };
  }

  /* ------------------------------------------------------------------ */
  /* API pública                                                          */
  /* ------------------------------------------------------------------ */

  const workUrl = (book) => {
    const site = book.source.site || 'es';
    const work = book.source.work || ((book.source.chapters && book.source.chapters[0].page) || '').split('/')[0];
    return `https://${site}.wikisource.org/wiki/${encodeURIComponent(work.replace(/ /g, '_'))}`;
  };

  const SOURCES = {
    wikisource: (book) => ({
      kind: 'full',
      label: 'Texto íntegro · dominio público',
      attribution: book.source.attribution || 'Wikisource · dominio público',
      url: workUrl(book),
    }),
    wikipedia: (book) => ({
      kind: 'preview',
      label: 'Vista previa · resumen de Wikipedia',
      attribution: 'Texto del artículo de Wikipedia en español, CC BY-SA 4.0. El texto íntegro de esta obra no está disponible en dominio público.',
      url: `https://es.wikipedia.org/wiki/${encodeURIComponent(book.wikipedia || book.title)}`,
    }),
    local: () => ({
      kind: 'sample',
      label: 'Fragmento ilustrativo · sin conexión',
      attribution: 'Texto de demostración. Con conexión a internet se muestra la obra completa.',
      url: '',
    }),
  };

  const shape = (book, chapter, appPage, page, provider) => ({
    paragraphs: page.paragraphs,
    continued: Boolean(page.continued),
    chapter,
    page: appPage,
    source: SOURCES[provider](book),
  });

  /** Resultado inmediato si está en caché; si no, null (o fragmento local si no hay red). */
  function getPageSync(book, appPage) {
    if (isWikisource(book)) {
      if (isDynamic(book) && indexState(book) !== 'ready') {
        if (indexState(book) === 'failed') {
          const chapter = chapterAt(book, appPage);
          return shape(book, chapter, appPage, localPage(book, chapter, appPage), 'local');
        }
        return null;
      }
      const chapter = chapterAt(book, appPage);
      const cached = cacheGet(`${book.id}.${chapter.page}`);
      if (cached && cached.pages[appPage]) return shape(book, chapter, appPage, cached.pages[appPage], 'wikisource');
      return null;
    }
    const chapter = chapterAt(book, appPage);
    if (book.wikipedia) {
      const cached = cacheGet(`${book.id}.wiki`);
      if (cached) return shape(book, chapter, appPage, wikipediaPage(cached, book, chapter, appPage), 'wikipedia');
      return null;
    }
    return shape(book, chapter, appPage, localPage(book, chapter, appPage), 'local');
  }

  /** Resultado asíncrono con respaldo local garantizado. */
  function getPage(book, appPage) {
    const sync = getPageSync(book, appPage);
    if (sync) return Promise.resolve(sync);

    if (isWikisource(book)) {
      return ensureIndex(book)
        .then(() => {
          const chapter = chapterAt(book, appPage);
          return loadWikisourceChapter(book, chapter).then((parsed) => {
            const page = parsed.pages[appPage] || { paragraphs: ['(Página en blanco en la edición original)'], continued: false };
            return shape(book, chapter, appPage, page, 'wikisource');
          });
        })
        .catch(() => {
          const chapter = chapterAt(book, appPage);
          return shape(book, chapter, appPage, localPage(book, chapter, appPage), 'local');
        });
    }
    const chapter = chapterAt(book, appPage);
    if (book.wikipedia) {
      return loadWikipedia(book)
        .then((data) => shape(book, chapter, appPage, wikipediaPage(data, book, chapter, appPage), 'wikipedia'))
        .catch(() => shape(book, chapter, appPage, localPage(book, chapter, appPage), 'local'));
    }
    return Promise.resolve(shape(book, chapter, appPage, localPage(book, chapter, appPage), 'local'));
  }

  /** Precarga el capítulo de una página (p. ej. la siguiente) sin bloquear. */
  function prefetch(book, appPage) {
    if (!book || appPage < 1 || appPage > book.pages) return;
    if (isWikisource(book)) {
      if (isDynamic(book) && indexState(book) !== 'ready') return;
      const chapter = chapterAt(book, appPage);
      if (!cacheGet(`${book.id}.${chapter.page}`)) loadWikisourceChapter(book, chapter).catch(() => {});
    } else if (book.wikipedia && !cacheGet(`${book.id}.wiki`)) {
      loadWikipedia(book).catch(() => {});
    }
  }

  const sourceOf = (book) => {
    if (isWikisource(book)) return SOURCES.wikisource(book);
    if (book.wikipedia) return SOURCES.wikipedia(book);
    return SOURCES.local(book);
  };

  const onIndex = (fn) => {
    indexListeners.add(fn);
    return () => indexListeners.delete(fn);
  };

  /** Búsqueda de obras en Wikisource (para el buscador de la web). */
  function searchWorks(query, site = 'es') {
    return fetchJson(searchUrl(site, query)).then((json) => {
      const hits = (json && json.query && json.query.search) || [];
      return hits
        .filter((h) => !h.title.includes('/') && !/^[^/]+:/.test(h.title))
        .map((h) => ({ title: h.title, snippet: String(h.snippet || '').replace(/<[^>]+>/g, ''), size: h.size, words: h.wordcount }));
    });
  }

  /** Descripción breve desde Wikipedia (para libros agregados desde la web). */
  function summary(title) {
    const key = `summary.${title}`;
    const cached = cacheGet(key);
    if (cached) return Promise.resolve(cached);
    return once(key, () =>
      fetchJson(wikipediaUrl(title)).then((json) => {
        const page = json && json.query && json.query.pages && json.query.pages[0];
        if (!page || !page.extract) throw new Error('Sin extracto');
        const intro = page.extract.split('\n==')[0].trim();
        const text = intro.split('\n').filter(Boolean).slice(0, 2).join(' ');
        if (!text) throw new Error('Extracto vacío');
        cacheSet(key, text);
        return text;
      })
    );
  }

  BookFun.services.TextService = {
    getPage,
    getPageSync,
    prefetch,
    chaptersOf,
    chapterAt,
    ensureIndex,
    indexState,
    onIndex,
    sourceOf,
    searchWorks,
    summary,
    isDynamic,
    _parseWikisource: parseWikisource,
    _parseWikipedia: parseWikipedia,
    _parseIndex: parseIndex,
    _allocatePages: allocatePages,
  };
})(window.BookFun);
