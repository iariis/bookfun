/**
- BOOKFUN · Pantalla 1: Inicio (acceso, bienvenida y catálogo completo)
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES, APP } = BookFun.config;
  const { Icon, Logo, BookCover, ThemeToggle, Flame, FlameDot, BookCard } = BookFun.components;
  const { AuthService, ReadingService, LibraryService, StreakService } = BookFun.services;
  const { number } = BookFun.utils.format;

  // Estado local para los filtros del catálogo incrustado en el inicio
  const catalogState = { query: '', genre: 'all', sort: 'recommended' };

  const SORTS = [
    { id: 'recommended', label: 'Más recomendados' },
    { id: 'title', label: 'Título A–Z' },
    { id: 'author', label: 'Autor A–Z' },
    { id: 'pages', label: 'Más cortos primero' },
    { id: 'recent', label: 'Agregados recientemente' },
  ];

  function featureRows(totals) {
    return [
      {
        icon: 'library',
        accent: 'lavanda',
        title: 'El libro entero, página por página',
        text: `${totals.books} obras de dominio público transcriptas en Wikisource: Austen, Verne, Stevenson, Quiroga, Hernández. No un resumen, el texto.`,
        demo: html`
          <div class="how__page" aria-hidden="true">
            <i style="width:92%"></i><i style="width:100%"></i><i style="width:84%"></i>
            <span class="source-badge source-badge--full">${raw(Icon('library'))} Texto íntegro</span>
          </div>`,
      },
      {
        icon: 'flame',
        accent: 'durazno',
        title: 'Tu racha, con red',
        text: 'Cada día que leés suma. Si un día se te pasa, el protector de racha lo congela y seguís donde estabas.',
        demo: html`
          <div class="how__streak" aria-hidden="true">
            ${['lit', 'lit', 'lit', 'frozen', 'lit', 'pending', 'off'].map((mood) => html`<span class="how__streak-day">${FlameDot({ mood })}</span>`)}
            <span class="chip chip--primary">${raw(Icon('shield'))} 1 protector</span>
          </div>`,
      },
      {
        icon: 'sparkle',
        accent: 'menta',
        title: 'Herramientas al costado del texto',
        text: 'Quién es quién, finales alternativos que cambian cada vez y una playlist que suena mientras leés.',
        demo: html`
          <div class="how__chips" aria-hidden="true">
            <span class="chip">${raw(Icon('characters'))} Personajes</span>
            <span class="chip">${raw(Icon('branch'))} Finales</span>
            <span class="chip">${raw(Icon('headphones'))} Playlist</span>
          </div>`,
      },
    ];
  }

  function catalogResultsMarkup(user) {
    const books = LibraryService.search(catalogState);
    if (!books.length) {
      return html`
        <div class="col-12 empty">
          <span class="empty__icon">${raw(Icon('search'))}</span>
          <h3>No encontramos libros</h3>
          <p>Probá con otra palabra o limpiá los filtros seleccionados.</p>
          <div class="empty__actions">
            <button type="button" class="btn btn--secondary" data-clear-filters>Limpiar filtros</button>
          </div>
        </div>`;
    }
    return books.map(
      (book) => html`<div class="col-3 col-lg-4 col-md-6 col-sm-12">${BookCard(book, { favorite: LibraryService.isFavorite(book.id) })}</div>`
    );
  }

  function countLabel() {
    const n = LibraryService.search(catalogState).length;
    const total = LibraryService.all().length;
    return n === total ? `${total} libros` : `${n} de ${total} libros`;
  }

  function render() {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();
    const totals = LibraryService.totals();
    const streak = StreakService.getState();
    const hero = progress ? progress.book : LibraryService.byId(BookFun.data.DEFAULT_BOOK_ID);
    const behind = LibraryService.catalog().filter((b) => b.id !== hero.id).slice(0, 2);
    const ctaHref = user ? `#${ROUTES.DASHBOARD}` : `#${ROUTES.AUTH}`;
    const ctaLabel = user && progress ? 'Continuar leyendo' : 'Comenzar a leer';
    const demoPercent = progress ? progress.percent : 35;
    const demoPages = progress ? `${progress.page} de ${progress.totalPages}` : `${BookFun.data.DEFAULT_PAGE} de ${hero.pages}`;

    return html`
      <section class="screen home" aria-labelledby="home-title">
        <header class="home__topbar page-container">
          ${Logo()}
          <div class="home__topbar-actions">
            ${ThemeToggle()}
            <a class="btn btn--secondary" href="${ctaHref}">${user ? 'Mi panel' : 'Ingresar'} ${raw(Icon('arrow-right'))}</a>
          </div>
        </header>

        <div class="page-container">
          <div class="hero grid">
            <div class="hero__copy col-7 col-lg-12">
              <p class="hero__kicker">${totals.books} clásicos completos · en español · gratis</p>
              <h1 id="home-title">${APP.tagline}</h1>
              <p class="hero__lead">
                Elegí un libro, leelo entero y volvé siempre a la página exacta donde lo dejaste.
                Bookfun junta en un solo lugar el texto, tu racha y las herramientas para no soltarlo.
              </p>

              <div class="hero__actions">
                <a class="btn btn--primary btn--lg" href="${ctaHref}">${ctaLabel} ${raw(Icon('arrow-right'))}</a>
                <span class="hero__note">${raw(Icon('lock'))} Tus datos se guardan solo en este dispositivo.</span>
              </div>
            </div>

            <div class="hero__art col-5 col-lg-12" aria-hidden="true">
              <div class="hero__blob hero__blob--a"></div>
              <div class="hero__blob hero__blob--b"></div>

              <div class="hero__stack">
                ${behind[1] ? html`<div class="hero__book hero__book--back">${BookCover(behind[1], { size: 'lg' })}</div>` : ''}
                ${behind[0] ? html`<div class="hero__book hero__book--mid">${BookCover(behind[0], { size: 'lg' })}</div>` : ''}
                <div class="hero__book hero__book--front">${BookCover(hero, { size: 'lg' })}</div>
              </div>

              <div class="floating-card floating-card--streak">
                ${Flame({ mood: streak.current ? (streak.mood === 'off' ? 'pending' : streak.mood) : 'lit', size: 40, className: 'floating-card__flame' })}
                <div><strong>Racha de ${streak.current || 7} días</strong><span>${streak.freezes ? 'Protector listo' : 'Seguís construyendo el hábito'}</span></div>
              </div>

              <div class="floating-card floating-card--progress">
                <div class="floating-card__row">
                  <span class="floating-card__icon accent-lavanda">${raw(Icon('bookmark'))}</span>
                  <div><strong>${hero.title}</strong><span>Página ${demoPages} · ${demoPercent}%</span></div>
                </div>
                <div class="progress progress--thin"><div class="progress__track"><div class="progress__fill" style="width:${demoPercent}%"></div></div></div>
              </div>
            </div>
          </div>

          <section class="how grid" aria-labelledby="how-title">
            <div class="how__intro col-5 col-lg-12">
              <p class="eyebrow">Cómo funciona</p>
              <h2 id="how-title" class="how__title">Leer de verdad, <em>no un resumen.</em></h2>
              <p class="how__lead">Las obras del catálogo son de dominio público y se leen completas dentro de la app.</p>
              <dl class="how__totals">
                <div><dt>${totals.books}</dt><dd>obras completas</dd></div>
                <div><dt>${number(totals.pages)}</dt><dd>páginas para leer</dd></div>
                <div><dt>${totals.authors}</dt><dd>autores</dd></div>
                <div><dt>${totals.genres}</dt><dd>géneros</dd></div>
              </dl>
            </div>
            <div class="how__rows col-7 col-lg-12">
              ${featureRows(totals).map(
                (row) => html`
                  <article class="how__row accent-${row.accent}">
                    <span class="how__icon">${raw(Icon(row.icon))}</span>
                    <div class="how__body">
                      <h3>${row.title}</h3>
                      <p>${row.text}</p>
                    </div>
                    <div class="how__demo">${row.demo}</div>
                  </article>`
              )}
            </div>
          </section>

          <!-- Catálogo completo integrado en el Inicio -->
          <section class="home__catalog" aria-labelledby="catalog-section-title" style="margin-top: var(--space-16);">
            <div class="section-title" style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: var(--space-6);">
              <div>
                <p class="eyebrow">Biblioteca</p>
                <h2 id="catalog-section-title">Catálogo completo de libros</h2>
              </div>
              <span class="chip" data-catalog-count>${countLabel()}</span>
            </div>

            <form class="grid catalog-filters" data-home-filters role="search" aria-label="Filtros del catálogo" style="margin-bottom: var(--space-6);">
              <div class="field col-6 col-md-12">
                <label class="sr-only" for="home-catalog-search">Buscar</label>
                <div class="field__control">
                  ${raw(Icon('search'))}
                  <input class="input" id="home-catalog-search" type="search" placeholder="Buscar por título, autor o tema…" value="${catalogState.query}" autocomplete="off" />
                </div>
              </div>
              <div class="field col-3 col-md-6">
                <label class="sr-only" for="home-catalog-genre">Género</label>
                <div class="select-wrap">
                  <select class="input" id="home-catalog-genre">
                    ${BookFun.data.GENRES.map((g) => html`<option value="${g.id}" ${g.id === catalogState.genre ? raw('selected') : ''}>${g.label}</option>`)}
                  </select>
                </div>
              </div>
              <div class="field col-3 col-md-6">
                <label class="sr-only" for="home-catalog-sort">Ordenar</label>
                <div class="select-wrap">
                  <select class="input" id="home-catalog-sort">
                    ${SORTS.map((s) => html`<option value="${s.id}" ${s.id === catalogState.sort ? raw('selected') : ''}>${s.label}</option>`)}
                  </select>
                </div>
              </div>
            </form>

            <div class="grid catalog-grid" data-catalog-results aria-live="polite">
              ${catalogResultsMarkup(user)}
            </div>
          </section>
        </div>

        <footer class="home__footer page-container">
          <span>Prototipo académico · Diseño de Interfaces · IES 9-023</span>
          <span>Textos: Wikisource (dominio público) · Portadas: Open Library</span>
          <span>Tecla <kbd>G</kbd> muestra la grilla de 12 columnas</span>
        </footer>
      </section>`;
  }

  function repaintCatalog(root) {
    const resultsContainer = $('[data-catalog-results]', root);
    const countContainer = $('[data-catalog-count]', root);
    const user = AuthService.currentUser();
    if (resultsContainer) resultsContainer.innerHTML = String(catalogResultsMarkup(user));
    if (countContainer) countContainer.textContent = countLabel();
    bindCatalogEvents(root);
  }

  function bindCatalogEvents(root) {
    const clearBtn = $('[data-clear-filters]', root);
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        catalogState.query = '';
        catalogState.genre = 'all';
        catalogState.sort = 'recommended';
        const searchInput = $('#home-catalog-search', root);
        const genreSelect = $('#home-catalog-genre', root);
        const sortSelect = $('#home-catalog-sort', root);
        if (searchInput) searchInput.value = '';
        if (genreSelect) genreSelect.value = 'all';
        if (sortSelect) sortSelect.value = 'recommended';
        repaintCatalog(root);
      });
    }
  }

  function mount(root) {
    const searchInput = $('#home-catalog-search', root);
    const genreSelect = $('#home-catalog-genre', root);
    const sortSelect = $('#home-catalog-sort', root);
    const form = $('[data-home-filters]', root);

    if (form) {
      form.addEventListener('submit', (e) => e.preventDefault());
    }
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        catalogState.query = e.target.value;
        repaintCatalog(root);
      });
    }
    if (genreSelect) {
      genreSelect.addEventListener('change', (e) => {
        catalogState.genre = e.target.value;
        repaintCatalog(root);
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        catalogState.sort = e.target.value;
        repaintCatalog(root);
      });
    }
    bindCatalogEvents(root);
  }

  BookFun.screens.HomeScreen = { id: 'home', title: 'Inicio', render, mount };
})(window.BookFun);