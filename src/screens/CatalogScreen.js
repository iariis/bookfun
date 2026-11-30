/**
 * BOOKFUN · Explorar libros (pantalla de apoyo)
 * Tarea: buscar, filtrar y elegir qué leer. Si el título no está en el catálogo,
 * se busca en la web (Open Library + Wikisource) y se suma a la biblioteca.
 * Grilla 12 col: filtros 6 + 3 + 3 · tarjetas 4 × 3 (3 × 4 en notebook, 2 × 6 en tablet, 1 en móvil).
 * El estado de filtros se conserva mientras dura la sesión.
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, AppShell, BookCard, BookCover, Toast, Tour } = BookFun.components;
  const { LibraryService, WebService } = BookFun.services;

  const filters = { query: '', genre: 'all', sort: 'recommended' };
  const web = { query: '', status: 'idle', results: [], failed: [], adding: new Set() }; // idle | loading | done | error

  const SORTS = [
    { id: 'recommended', label: 'Más recomendados' },
    { id: 'title', label: 'Título A–Z' },
    { id: 'author', label: 'Autor A–Z' },
    { id: 'pages', label: 'Más cortos primero' },
    { id: 'recent', label: 'Agregados recientemente' },
  ];

  function results() {
    const books = LibraryService.search(filters);
    if (!books.length) {
      return html`
        <div class="col-12 empty">
          <span class="empty__icon">${raw(Icon('search'))}</span>
          <h3>No está en tu biblioteca</h3>
          <p>${web.status === 'done' ? 'Arriba están los resultados de la web.' : `Probá con otra palabra, quitá el filtro de género o buscá «${filters.query}» en la web.`}</p>
          <div class="empty__actions">
            ${filters.query.trim().length >= 2 && web.status === 'idle' ? html`<button type="button" class="btn btn--primary" data-web-search>${raw(Icon('globe'))} Buscar en la web</button>` : ''}
            <button type="button" class="btn btn--secondary" data-clear-filters>Limpiar filtros</button>
          </div>
        </div>`;
    }
    return books.map(
      (book) => html`<div class="col-3 col-lg-4 col-md-6 col-sm-12">${BookCard(book, { favorite: LibraryService.isFavorite(book.id) })}</div>`
    );
  }

  function countLabel() {
    const n = LibraryService.search(filters).length;
    const total = LibraryService.all().length;
    return n === total ? `${total} libros` : `${n} de ${total} libros`;
  }

  /* ---------- Buscador de la web ---------- */

  function webResultCard(result) {
    const added = LibraryService.byId(result.existingId || result.id);
    const adding = web.adding.has(result.id);
    const fake = { ...result, accent: 'lavanda', pages: result.pages || 0 };
    return html`
      <article class="web-result accent-${added ? added.accent : 'lavanda'}" data-web-result="${result.id}">
        <div class="web-result__cover">${BookCover(fake, { size: 'sm' })}</div>
        <div class="web-result__body">
          <h3 class="web-result__title">${result.title}</h3>
          <p class="web-result__meta">${[result.author, result.year, result.pages ? `${result.pages} págs.` : ''].filter(Boolean).join(' · ') || 'Obra en Wikisource'}</p>
          <p class="web-result__flags">
            ${result.wikisource
              ? html`<span class="source-badge source-badge--full">${raw(Icon('library'))} Texto íntegro en Wikisource</span>`
              : html`<span class="source-badge source-badge--preview">${raw(Icon('info'))} Vista previa (derechos vigentes)</span>`}
            ${(result.tags || []).slice(0, 2).map((t) => html`<span class="tag">${t}</span>`)}
          </p>
        </div>
        <div class="web-result__actions">
          ${added
            ? html`<a class="btn btn--soft btn--sm" href="#${ROUTES.BOOK}/${added.id}">${raw(Icon('check'))} ${added.web ? 'En tu biblioteca' : 'En el catálogo'}</a>`
            : html`<button type="button" class="btn btn--primary btn--sm" data-web-add="${result.id}" ${adding ? raw('disabled') : ''}>${raw(Icon('plus'))} ${adding ? 'Agregando…' : 'Agregar'}</button>`}
        </div>
      </article>`;
  }

  function webPanel() {
    const q = filters.query.trim();
    if (web.status === 'idle') {
      if (q.length < 2) return '';
      return html`
        <div class="web-panel web-panel--cta" data-tour="web">
          <div class="web-panel__lead">
            <span class="web-panel__icon">${raw(Icon('globe'))}</span>
            <div>
              <strong>¿Buscás otro libro?</strong>
              <span>Buscamos «${q}» en Open Library y Wikisource. Si la obra es de dominio público, la leés completa acá mismo.</span>
            </div>
          </div>
          <button type="button" class="btn btn--primary" data-web-search>${raw(Icon('search'))} Buscar en la web</button>
        </div>`;
    }
    if (web.status === 'loading') {
      return html`
        <div class="web-panel" aria-busy="true" data-tour="web">
          <div class="web-panel__lead">
            <span class="web-panel__icon web-panel__icon--spin">${raw(Icon('refresh'))}</span>
            <div><strong>Buscando «${web.query}» en la web…</strong><span>Open Library (portadas y datos) y Wikisource (texto completo).</span></div>
          </div>
        </div>`;
    }
    if (web.status === 'error') {
      return html`
        <div class="web-panel web-panel--error" data-tour="web">
          <div class="web-panel__lead">
            <span class="web-panel__icon">${raw(Icon('info'))}</span>
            <div><strong>No pudimos consultar la web</strong><span>Revisá la conexión e intentá otra vez.</span></div>
          </div>
          <button type="button" class="btn btn--secondary" data-web-search>${raw(Icon('refresh'))} Reintentar</button>
        </div>`;
    }
    const full = web.results.filter((r) => r.wikisource).length;
    return html`
      <section class="web-panel web-panel--results" aria-labelledby="web-title" data-tour="web">
        <div class="section-title">
          <h2 id="web-title">${raw(Icon('globe'))} En la web: «${web.query}» <span class="chip">${web.results.length}</span></h2>
          <span>${full ? `${full} con texto íntegro` : 'Sin texto íntegro: vista previa'}${web.failed.length ? ` · sin respuesta de ${web.failed.join(' y ')}` : ''}</span>
        </div>
        ${web.results.length
          ? html`<div class="web-results">${web.results.map(webResultCard)}</div>`
          : html`<p class="muted text-sm">No encontramos resultados en castellano para esa búsqueda.</p>`}
        <p class="web-panel__note">${raw(Icon('info'))} Datos y portadas: Open Library. Texto íntegro: Wikisource (dominio público). Las obras con derechos vigentes se muestran como vista previa.</p>
      </section>`;
  }

  function render() {
    const content = html`
      <header class="page-header">
        <div>
          <div class="eyebrow">Explorá Bookfun</div>
          <h1 class="page-header__title">Elegí tu próxima historia</h1>
          <p class="page-header__subtitle">Buscá por título, autor o tema, filtrá por género y empezá a leer. Si no está, lo traemos de la web.</p>
        </div>
        <span class="chip" data-count>${countLabel()}</span>
      </header>

      <form class="grid catalog-filters" data-filters role="search" aria-label="Filtros del catálogo">
        <div class="field col-6 col-md-12" data-tour="search">
          <label class="sr-only" for="catalog-search">Buscar</label>
          <div class="field__control">
            ${raw(Icon('search'))}
            <input class="input" id="catalog-search" type="search" placeholder="Buscar por título, autor o tema… (Enter busca en la web)" value="${filters.query}" autocomplete="off" />
          </div>
        </div>
        <div class="field col-3 col-md-6" data-tour="genre">
          <label class="sr-only" for="catalog-genre">Género</label>
          <div class="select-wrap">
            <select class="input" id="catalog-genre">
              ${BookFun.data.GENRES.map((g) => html`<option value="${g.id}" ${g.id === filters.genre ? raw('selected') : ''}>${g.label}</option>`)}
            </select>
          </div>
        </div>
        <div class="field col-3 col-md-6">
          <label class="sr-only" for="catalog-sort">Ordenar</label>
          <div class="select-wrap">
            <select class="input" id="catalog-sort">
              ${SORTS.map((s) => html`<option value="${s.id}" ${s.id === filters.sort ? raw('selected') : ''}>${s.label}</option>`)}
            </select>
          </div>
        </div>
      </form>

      <div data-web-panel>${webPanel()}</div>
      <div class="grid catalog-grid" data-results aria-live="polite">${results()}</div>`;

    return AppShell({ active: ROUTES.CATALOG, className: 'catalog', content });
  }

  function repaint(root) {
    $('[data-results]', root).innerHTML = String(results());
    $('[data-count]', root).textContent = countLabel();
    repaintWeb(root);
    bindResults(root);
  }

  function repaintWeb(root) {
    const panel = $('[data-web-panel]', root);
    if (!panel) return;
    panel.innerHTML = String(webPanel());
    $$('[data-web-search]', panel).forEach((b) => b.addEventListener('click', () => searchWeb(root)));
    $$('[data-web-add]', panel).forEach((b) => b.addEventListener('click', () => addFromWeb(root, b.dataset.webAdd)));
  }

  function searchWeb(root) {
    const q = filters.query.trim();
    if (q.length < 2) {
      Toast.show('Escribí al menos dos letras para buscar en la web.', { type: 'info' });
      return;
    }
    web.query = q;
    web.status = 'loading';
    repaintWeb(root);
    WebService.search(q)
      .then(({ results: list, failed }) => {
        if (web.query !== q) return;
        web.results = list;
        web.failed = failed;
        web.status = failed.length === 2 ? 'error' : 'done';
        repaintWeb(root);
      })
      .catch(() => {
        web.status = 'error';
        repaintWeb(root);
      });
  }

  function addFromWeb(root, id) {
    const result = web.results.find((r) => r.id === id);
    if (!result) return;
    web.adding.add(id);
    repaintWeb(root);
    WebService.add(result)
      .then((book) => {
        web.adding.delete(id);
        Toast.show(`${book.title} ya está en tu biblioteca.${book.source ? ' Se lee completo.' : ''}`);
        BookFun.router.navigate(`${ROUTES.BOOK}/${book.id}`);
      })
      .catch(() => {
        web.adding.delete(id);
        Toast.show('No pudimos agregar ese libro. Probá de nuevo.', { type: 'error' });
        repaintWeb(root);
      });
  }

  function bindResults(root) {
    const clear = $('[data-clear-filters]', root);
    if (clear) {
      clear.addEventListener('click', () => {
        filters.query = '';
        filters.genre = 'all';
        filters.sort = 'recommended';
        web.status = 'idle';
        $('#catalog-search', root).value = '';
        $('#catalog-genre', root).value = 'all';
        $('#catalog-sort', root).value = 'recommended';
        repaint(root);
      });
    }
    $$('[data-results] [data-web-search]', root).forEach((b) => b.addEventListener('click', () => searchWeb(root)));
  }

  function tourSteps() {
    return [
      { target: '[data-tour="search"]', title: 'Buscá lo que quieras', text: 'Título, autor o tema. Con Enter, la misma búsqueda sale a la web: Open Library para datos y portadas, Wikisource para el texto completo.', placement: 'bottom' },
      { target: '[data-tour="genre"]', title: 'Filtrá por género', text: 'Aventura, misterio, romance, clásicos… El contador de arriba te dice cuántos quedan.', placement: 'bottom' },
      { target: '[data-results] .book-card__fav', title: 'Guardá favoritos', text: 'El corazón guarda el libro en tu perfil y mejora las recomendaciones del panel.', placement: 'bottom' },
      { target: '[data-results] .book-card .btn', title: 'Entrá al detalle', text: 'Ahí está la sinopsis, los personajes y el botón para empezar a leer.', placement: 'top' },
    ];
  }

  function mount(root) {
    const form = $('[data-filters]', root);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      searchWeb(root);
    });
    $('#catalog-search', root).addEventListener('input', (e) => {
      filters.query = e.target.value;
      if (web.status !== 'idle' && filters.query.trim() !== web.query) web.status = 'idle';
      repaint(root);
    });
    $('#catalog-genre', root).addEventListener('change', (e) => {
      filters.genre = e.target.value;
      repaint(root);
    });
    $('#catalog-sort', root).addEventListener('change', (e) => {
      filters.sort = e.target.value;
      repaint(root);
    });
    repaintWeb(root);
    bindResults(root);
    Tour.maybeStart('catalog', tourSteps);
  }

  function unmount() {
    Tour.cancelPending();
  }

  BookFun.screens.CatalogScreen = { id: 'catalog', title: 'Explorar libros', requiresAuth: true, render, mount, unmount, tourSteps };
})(window.BookFun);
