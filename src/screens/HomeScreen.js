/**
- BOOKFUN · Pantalla 1: Inicio (Alineado con requisitos IES 9-023 y estética Booknet)
 */
(function (BookFun) {
  "use strict";

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES, APP } = BookFun.config;
  const { Icon, Logo, BookCover, ThemeToggle, Flame, FlameDot, BookCard } =
    BookFun.components;
  const { AuthService, ReadingService, LibraryService, StreakService } =
    BookFun.services;
  const { number } = BookFun.utils.format;

  // Estado local para los filtros del catálogo incrustado en el inicio
  const catalogState = { query: "", genre: "all", sort: "recommended" };

  const SORTS = [
    { id: "recommended", label: "Más recomendados" },
    { id: "title", label: "Título A–Z" },
    { id: "author", label: "Autor A–Z" },
    { id: "pages", label: "Más cortos primero" },
    { id: "recent", label: "Agregados recientemente" },
  ];

  function catalogResultsMarkup(user) {
    const books = LibraryService.search(catalogState);
    if (!books.length) {
      return html` <div class="col-12 empty">
        <span class="empty__icon">${raw(Icon("search"))}</span>
        <h3>No encontramos obras en esta búsqueda</h3>
        <p>
          Probá cambiando las palabras clave o restablecé los filtros de género.
        </p>
        <div class="empty__actions">
          <button type="button" class="btn btn--secondary" data-clear-filters>
            Limpiar filtros
          </button>
        </div>
      </div>`;
    }
    return books.map(
      (book) =>
        html`<div class="col-3 col-lg-4 col-md-6 col-sm-12">
          ${BookCard(book, { favorite: LibraryService.isFavorite(book.id) })}
        </div>`,
    );
  }

  function countLabel() {
    const n = LibraryService.search(catalogState).length;
    const total = LibraryService.all().length;
    return n === total ? `${total} obras completas` : `${n} de ${total} obras`;
  }

  function render() {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();
    const totals = LibraryService.totals();
    const streak = StreakService.getState();
    const hero = progress
      ? progress.book
      : LibraryService.byId(BookFun.data.DEFAULT_BOOK_ID);
    const behind = LibraryService.catalog()
      .filter((b) => b.id !== hero.id)
      .slice(0, 2);
    const ctaHref = user ? `#${ROUTES.DASHBOARD}` : `#${ROUTES.AUTH}`;
    const ctaLabel = user && progress ? "Continuar leyendo" : "Comenzar a leer";
    const demoPercent = progress ? progress.percent : 35;
    const demoPages = progress
      ? `${progress.page} de ${progress.totalPages}`
      : `${BookFun.data.DEFAULT_PAGE} de ${hero.pages}`;

    return html` <section class="screen home" aria-labelledby="home-title">
      <header class="home__topbar page-container">
        ${Logo()}
        <div class="home__topbar-actions">
          ${ThemeToggle()}
          <a class="btn btn--secondary" href="${ctaHref}"
            >${user ? "Mi panel" : "Ingresar"} ${raw(Icon("arrow-right"))}</a
          >
        </div>
      </header>

      <div class="page-container">
        <!-- HERO PRINCIPAL: Propuesta de valor clara y pila de libros flotantes -->
        <div class="hero grid">
          <div class="hero__copy col-7 col-lg-12">
            <div class="hero__kicker">
              ${totals.books} clásicos completos · en español · sin fricción
            </div>
            <h1 id="home-title">${APP.tagline}</h1>
            <p class="hero__lead">
              Convertimos la lectura en entretenimiento. Sumergite en obras
              maestras completas, protegé tu racha diaria y accedé a
              herramientas interactivas únicas en cada capítulo.
            </p>

            <div class="hero__actions">
              <a class="btn btn--primary btn--lg" href="${ctaHref}"
                >${ctaLabel} ${raw(Icon("arrow-right"))}</a
              >
              <span class="hero__note"
                >${raw(Icon("lock"))} Persistencia local segura en tu
                dispositivo.</span
              >
            </div>
          </div>

          <div class="hero__art col-5 col-lg-12" aria-hidden="true">
            <div class="hero__blob hero__blob--a"></div>
            <div class="hero__blob hero__blob--b"></div>

            <div class="hero__stack">
              ${behind[1]
                ? html`<div class="hero__book hero__book--back">
                    ${BookCover(behind[1], { size: "lg" })}
                  </div>`
                : ""}
              ${behind[0]
                ? html`<div class="hero__book hero__book--mid">
                    ${BookCover(behind[0], { size: "lg" })}
                  </div>`
                : ""}
              <div class="hero__book hero__book--front">
                ${BookCover(hero, { size: "lg" })}
              </div>
            </div>

            <div class="floating-card floating-card--streak">
              ${Flame({
                mood: streak.current
                  ? streak.mood === "off"
                    ? "pending"
                    : streak.mood
                  : "lit",
                size: 40,
                className: "floating-card__flame",
              })}
              <div>
                <strong>Racha de ${streak.current || 7} días</strong
                ><span
                  >${streak.freezes
                    ? "Protector activo"
                    : "Construyendo el hábito"}</span
                >
              </div>
            </div>

            <div class="floating-card floating-card--progress">
              <div class="floating-card__row">
                <span class="floating-card__icon accent-lavanda"
                  >${raw(Icon("bookmark"))}</span
                >
                <div>
                  <strong>${hero.title}</strong
                  ><span>Pág. ${demoPages} · ${demoPercent}%</span>
                </div>
              </div>
              <div class="progress progress--thin">
                <div class="progress__track">
                  <div
                    class="progress__fill"
                    style="width:${demoPercent}%"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- SECCIÓN CATÁLOGO / BIBLIOTECA GENERAL (Diseño pulido tipo plataforma) -->
        <section
          class="home__catalog-section"
          aria-labelledby="catalog-section-title"
          style="margin-top: var(--space-16);"
        >
          <div
            class="section-header-box"
            style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: var(--space-4); margin-bottom: var(--space-6); border-bottom: 2px solid var(--color-border); padding-bottom: var(--space-4);"
          >
            <div>
              <p
                class="eyebrow"
                style="color: var(--color-primary-strong); font-weight: 700; text-transform: uppercase; font-size: var(--text-xs); letter-spacing: 0.05em;"
              >
                Exploración interactiva
              </p>
              <h2
                id="catalog-section-title"
                style="font-size: clamp(1.75rem, 2.5vw, 2.25rem); font-weight: 800; letter-spacing: -0.02em; margin-top: 4px;"
              >
                Catálogo general de obras
              </h2>
            </div>
            <span class="chip" data-catalog-count style="font-weight: 600;"
              >${countLabel()}</span
            >
          </div>

          <!-- Controles de búsqueda y filtrado -->
          <form
            class="grid catalog-filters"
            data-home-filters
            role="search"
            aria-label="Filtros del catálogo"
            style="margin-bottom: var(--space-8); background: var(--color-surface); padding: var(--space-5); border-radius: var(--radius-xl); border: 1px solid var(--color-border); box-shadow: var(--shadow-card);"
          >
            <div class="field col-6 col-md-12">
              <label class="sr-only" for="home-catalog-search"
                >Buscar obra</label
              >
              <div class="field__control">
                ${raw(Icon("search"))}
                <input
                  class="input"
                  id="home-catalog-search"
                  type="search"
                  placeholder="Buscá por título, autor o temática clave…"
                  value="${catalogState.query}"
                  autocomplete="off"
                />
              </div>
            </div>
            <div class="field col-3 col-md-6">
              <label class="sr-only" for="home-catalog-genre"
                >Género literario</label
              >
              <div class="select-wrap">
                <select class="input" id="home-catalog-genre">
                  ${BookFun.data.GENRES.map(
                    (g) =>
                      html`<option
                        value="${g.id}"
                        ${g.id === catalogState.genre ? raw("selected") : ""}
                      >
                        ${g.label}
                      </option>`,
                  )}
                </select>
              </div>
            </div>
            <div class="field col-3 col-md-6">
              <label class="sr-only" for="home-catalog-sort"
                >Criterio de orden</label
              >
              <div class="select-wrap">
                <select class="input" id="home-catalog-sort">
                  ${SORTS.map(
                    (s) =>
                      html`<option
                        value="${s.id}"
                        ${s.id === catalogState.sort ? raw("selected") : ""}
                      >
                        ${s.label}
                      </option>`,
                  )}
                </select>
              </div>
            </div>
          </form>

          <!-- Grilla de resultados -->
          <div
            class="grid catalog-grid"
            data-catalog-results
            aria-live="polite"
          >
            ${catalogResultsMarkup(user)}
          </div>
        </section>
      </div>

      <!-- PIE INSTITUCIONAL (Requisito Académico IES 9-023 / Prof. Romina Abel) -->
      <footer
        class="home__footer page-container"
        style="margin-top: var(--space-20); padding: var(--space-8) 0; border-top: 1px solid var(--color-border); display: flex; flex-direction: column; gap: var(--space-2); text-align: center;"
      >
        <div
          style="font-weight: 700; color: var(--color-text); font-size: var(--text-sm);"
        >
          IES 9-023 · Tecnicatura Superior en Análisis y Programación de
          Sistemas
        </div>
        <div style="color: var(--color-text-muted); font-size: var(--text-xs);">
          Diseño y Arquitectura de Software · Trabajo Práctico / Examen Final ·
          Docente: Prof. Romina Abel
        </div>
        <div
          style="color: var(--color-text-muted); font-size: var(--text-xs); opacity: 0.8; margin-top: 4px;"
        >
          Textos extraídos de Wikisource (dominio público) · Portadas
          gestionadas vía Open Library
        </div>
      </footer>
    </section>`;
  }

  function repaintCatalog(root) {
    const resultsContainer = $("[data-catalog-results]", root);
    const countContainer = $("[data-catalog-count]", root);
    const user = AuthService.currentUser();
    if (resultsContainer)
      resultsContainer.innerHTML = String(catalogResultsMarkup(user));
    if (countContainer) countContainer.textContent = countLabel();
    bindCatalogEvents(root);
  }

  function bindCatalogEvents(root) {
    const clearBtn = $("[data-clear-filters]", root);
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        catalogState.query = "";
        catalogState.genre = "all";
        catalogState.sort = "recommended";
        const searchInput = $("#home-catalog-search", root);
        const genreSelect = $("#home-catalog-genre", root);
        const sortSelect = $("#home-catalog-sort", root);
        if (searchInput) searchInput.value = "";
        if (genreSelect) genreSelect.value = "all";
        if (sortSelect) sortSelect.value = "recommended";
        repaintCatalog(root);
      });
    }
  }

  function mount(root) {
    const searchInput = $("#home-catalog-search", root);
    const genreSelect = $("#home-catalog-genre", root);
    const sortSelect = $("#home-catalog-sort", root);
    const form = $("[data-home-filters]", root);

    if (form) {
      form.addEventListener("submit", (e) => e.preventDefault());
    }
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        catalogState.query = e.target.value;
        repaintCatalog(root);
      });
    }
    if (genreSelect) {
      genreSelect.addEventListener("change", (e) => {
        catalogState.genre = e.target.value;
        repaintCatalog(root);
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        catalogState.sort = e.target.value;
        repaintCatalog(root);
      });
    }
    bindCatalogEvents(root);
  }

  BookFun.screens.HomeScreen = { id: "home", title: "Inicio", render, mount };
})(window.BookFun);
