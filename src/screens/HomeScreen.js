
/**
 * BOOKFUN · Pantalla 1: Inicio
 */
(function (BookFun) {
  "use strict";

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES, APP } = BookFun.config;
  const {
    Icon,
    Logo,
    BookCover,
    ThemeToggle,
    Flame,
    BookCard,
  } = BookFun.components;

  const {
    AuthService,
    ReadingService,
    LibraryService,
    StreakService,
  } = BookFun.services;

  // Estado local de los filtros del catálogo
  const catalogState = {
    query: "",
    genre: "all",
    sort: "recommended",
  };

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
      return html`
        <div class="col-12 empty">
          <span class="empty__icon">${raw(Icon("search"))}</span>

          <h3>No encontramos obras en esta búsqueda</h3>

          <p>
            Probá cambiando las palabras clave o restablecé los filtros de
            género.
          </p>

          <div class="empty__actions">
            <button
              type="button"
              class="btn btn--secondary"
              data-clear-filters
            >
              Limpiar filtros
            </button>
          </div>
        </div>
      `;
    }

    return books.map(
      (book) => html`
        <div class="col-3 col-lg-4 col-md-6 col-sm-12">
          ${BookCard(book, {
            favorite: LibraryService.isFavorite(book.id),
          })}
        </div>
      `
    );
  }

  function countLabel() {
    const n = LibraryService.search(catalogState).length;
    const total = LibraryService.all().length;

    return n === total
      ? `${total} obras completas`
      : `${n} de ${total} obras`;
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

    const ctaHref = user
      ? `#${ROUTES.DASHBOARD}`
      : `#${ROUTES.AUTH}`;

    const ctaLabel =
      user && progress
        ? "Continuar leyendo"
        : "Comenzar a leer";

    const demoPercent = progress
      ? progress.percent
      : 35;

    const demoPages = progress
      ? `${progress.page} de ${progress.totalPages}`
      : `${BookFun.data.DEFAULT_PAGE} de ${hero.pages}`;

    return html`
      <section
        class="screen home"
        aria-labelledby="home-title"
      >

        <!-- =========================
             MENÚ SUPERIOR
        ========================== -->

        <header
          class="home__topbar page-container"
          aria-label="Navegación principal"
        >
          ${Logo()}

          <nav
            class="topbar__nav"
            aria-label="Navegación principal"
          >
            <a
              class="nav-link"
              href="#${ROUTES.READING}"
            >
              ${raw(Icon("reading"))}
              <span class="nav-link__label">
                Mi lectura
              </span>
            </a>

            <a
              class="nav-link"
              href="#${ROUTES.DASHBOARD}"
            >
              ${raw(Icon("flame"))}
              <span class="nav-link__label">
                Racha
              </span>
            </a>
          </nav>

          <!-- BUSCADOR -->

          <form
            class="home__topbar-search"
            data-home-filters
            role="search"
          >
            <div class="home__search-input">
              ${raw(Icon("search"))}

              <input
                class="input"
                id="home-catalog-search"
                type="search"
                placeholder="Buscá por título, autor o temática…"
                value="${catalogState.query}"
                autocomplete="off"
                aria-label="Buscar libros"
              />
            </div>
          </form>

          <!-- ACCIONES -->

          <div class="home__topbar-actions">

            ${ThemeToggle()}

            ${
              user
                ? html`
                    <a
                      class="nav-link"
                      href="#${ROUTES.PROFILE}"
                    >
                      ${raw(Icon("profile"))}

                      <span class="nav-link__label">
                        Perfil
                      </span>
                    </a>
                  `
                : html`
                    <a
                      class="btn btn--secondary"
                      href="#${ROUTES.AUTH}"
                    >
                      Ingresar
                      ${raw(Icon("arrow-right"))}
                    </a>
                  `
            }

          </div>
        </header>


        <!-- =========================
             FILTROS EN BURBUJAS
        ========================== -->

        <div
          class="home__filter-pills page-container"
          aria-label="Filtros del catálogo"
        >

          <button
            type="button"
            class="filter-pill ${
              catalogState.genre === "all" &&
              catalogState.sort === "recommended"
                ? "filter-pill--active"
                : ""
            }"
            data-genre="all"
          >
            Todos
          </button>

          ${BookFun.data.GENRES.map(
            (genre) => html`
              <button
                type="button"
                class="filter-pill ${
                  catalogState.genre === genre.id
                    ? "filter-pill--active"
                    : ""
                }"
                data-genre="${genre.id}"
              >
                ${genre.label}
              </button>
            `
          )}

          <button
            type="button"
            class="filter-pill ${
              catalogState.sort === "recommended"
                ? "filter-pill--active"
                : ""
            }"
            data-sort="recommended"
          >
            Más recomendados
          </button>

          <button
            type="button"
            class="filter-pill ${
              catalogState.sort === "title"
                ? "filter-pill--active"
                : ""
            }"
            data-sort="title"
          >
            Título A–Z
          </button>

          <button
            type="button"
            class="filter-pill ${
              catalogState.sort === "recent"
                ? "filter-pill--active"
                : ""
            }"
            data-sort="recent"
          >
            Más recientes
          </button>

        </div>


        <!-- =========================
             CONTENIDO PRINCIPAL
        ========================== -->

        <div class="page-container">

          <!-- HERO -->

          <div class="hero grid">

            <div class="hero__copy col-7 col-lg-12">

              <div class="hero__kicker">
                ${totals.books} clásicos completos · en español · sin fricción
              </div>

              <h1 id="home-title">
                ${APP.tagline}
              </h1>

              <p class="hero__lead">
                Convertimos la lectura en entretenimiento. Sumergite en obras
                maestras completas, protegé tu racha diaria y accedé a
                herramientas interactivas únicas en cada capítulo.
              </p>

              <div class="hero__actions">

                <a
                  class="btn btn--primary btn--lg"
                  href="${ctaHref}"
                >
                  ${ctaLabel}
                  ${raw(Icon("arrow-right"))}
                </a>

                <span class="hero__note">
                  ${raw(Icon("lock"))}
                  Persistencia local segura en tu dispositivo.
                </span>

              </div>

            </div>


            <!-- ILUSTRACIÓN DEL HERO -->

            <div
              class="hero__art col-5 col-lg-12"
              aria-hidden="true"
            >

              <div class="hero__blob hero__blob--a"></div>
              <div class="hero__blob hero__blob--b"></div>

              <div class="hero__stack">

                ${
                  behind[1]
                    ? html`
                        <div class="hero__book hero__book--back">
                          ${BookCover(behind[1], {
                            size: "lg",
                          })}
                        </div>
                      `
                    : ""
                }

                ${
                  behind[0]
                    ? html`
                        <div class="hero__book hero__book--mid">
                          ${BookCover(behind[0], {
                            size: "lg",
                          })}
                        </div>
                      `
                    : ""
                }

                <div class="hero__book hero__book--front">
                  ${BookCover(hero, {
                    size: "lg",
                  })}
                </div>

              </div>


              <!-- TARJETA RACHA -->

              <div class="floating-card floating-card--streak">

                ${Flame({
                  mood: streak.current
                    ? streak.mood === "off"
                      ? "pending"
                      : streak.mood
                    : "lit",

                  size: 40,

                  className:
                    "floating-card__flame",
                })}

                <div>
                  <strong>
                    Racha de ${streak.current || 7} días
                  </strong>

                  <span>
                    ${
                      streak.freezes
                        ? "Protector activo"
                        : "Construyendo el hábito"
                    }
                  </span>
                </div>

              </div>


              <!-- TARJETA PROGRESO -->

              <div class="floating-card floating-card--progress">

                <div class="floating-card__row">

                  <span class="floating-card__icon accent-lavanda">
                    ${raw(Icon("bookmark"))}
                  </span>

                  <div>
                    <strong>
                      ${hero.title}
                    </strong>

                    <span>
                      Pág. ${demoPages} · ${demoPercent}%
                    </span>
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


          <!-- =========================
               CATÁLOGO
          ========================== -->

          <section
            class="home__catalog-section"
            aria-labelledby="catalog-section-title"
            style="margin-top: var(--space-16);"
          >

            <div
              class="section-header-box"
              style="
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                align-items: flex-end;
                gap: var(--space-4);
                margin-bottom: var(--space-6);
                border-bottom: 2px solid var(--color-border);
                padding-bottom: var(--space-4);
              "
            >

              <div>

                <p
                  class="eyebrow"
                  style="
                    color: var(--color-primary-strong);
                    font-weight: 700;
                    text-transform: uppercase;
                    font-size: var(--text-xs);
                    letter-spacing: 0.05em;
                  "
                >
                  Exploración interactiva
                </p>

                <h2
                  id="catalog-section-title"
                  style="
                    font-size: clamp(1.75rem, 2.5vw, 2.25rem);
                    font-weight: 800;
                    letter-spacing: -0.02em;
                    margin-top: 4px;
                  "
                >
                  Catálogo general de obras
                </h2>

              </div>

              <span
                class="chip"
                data-catalog-count
                style="font-weight: 600;"
              >
                ${countLabel()}
              </span>

            </div>


            <!-- RESULTADOS -->

            <div
              class="grid catalog-grid"
              data-catalog-results
              aria-live="polite"
            >
              ${catalogResultsMarkup(user)}
            </div>

          </section>

        </div>


        <!-- =========================
             FOOTER
        ========================== -->

        <footer
          class="home__footer page-container"
          style="
            margin-top: var(--space-20);
            padding: var(--space-8) 0;
            border-top: 1px solid var(--color-border);
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
            text-align: center;
          "
        >

          <div
            style="
              font-weight: 700;
              color: var(--color-text);
              font-size: var(--text-sm);
            "
          >
            IES 9-023 · Tecnicatura Superior en Análisis y Programación de
            Sistemas
          </div>

          <div
            style="
              color: var(--color-text-muted);
              font-size: var(--text-xs);
            "
          >
            Diseño y Arquitectura de Software · Trabajo Práctico / Examen Final
            · Docente: Prof. Romina Abel
          </div>

          <div
            style="
              color: var(--color-text-muted);
              font-size: var(--text-xs);
              opacity: 0.8;
              margin-top: 4px;
            "
          >
            Textos extraídos de Wikisource (dominio público) · Portadas
            gestionadas vía Open Library
          </div>

        </footer>

      </section>
    `;
  }


  // ==========================================
  // ACTUALIZAR CATÁLOGO
  // ==========================================

  function repaintCatalog(root) {
    const resultsContainer =
      $("[data-catalog-results]", root);

    const countContainer =
      $("[data-catalog-count]", root);

    const user =
      AuthService.currentUser();

    if (resultsContainer) {
      resultsContainer.innerHTML =
        String(catalogResultsMarkup(user));
    }

    if (countContainer) {
      countContainer.textContent =
        countLabel();
    }

    bindCatalogEvents(root);
  }


  // ==========================================
  // EVENTOS DE FILTROS
  // ==========================================

  function bindCatalogEvents(root) {

    const clearBtn =
      $("[data-clear-filters]", root);

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {

        catalogState.query = "";
        catalogState.genre = "all";
        catalogState.sort = "recommended";

        const searchInput =
          $("#home-catalog-search", root);

        if (searchInput) {
          searchInput.value = "";
        }

        repaintCatalog(root);
      });
    }


    // Géneros

    const genrePills =
      $$("[data-genre]", root);

    genrePills.forEach((pill) => {

      pill.addEventListener("click", () => {

        catalogState.genre =
          pill.dataset.genre;

        repaintCatalog(root);
      });

    });


    // Orden

    const sortPills =
      $$("[data-sort]", root);

    sortPills.forEach((pill) => {

      pill.addEventListener("click", () => {

        catalogState.sort =
          pill.dataset.sort;

        repaintCatalog(root);
      });

    });

  }


  // ==========================================
  // MOUNT
  // ==========================================

  function mount(root) {

    const searchInput =
      $("#home-catalog-search", root);

    const form =
      $("[data-home-filters]", root);


    if (form) {

      form.addEventListener(
        "submit",
        (e) => {
          e.preventDefault();
        }
      );

    }


    if (searchInput) {

      searchInput.addEventListener(
        "input",
        (e) => {

          catalogState.query =
            e.target.value;

          repaintCatalog(root);
        }
      );

    }


    bindCatalogEvents(root);
  }


  BookFun.screens.HomeScreen = {
    id: "home",
    title: "Inicio",
    render,
    mount,
  };

})(window.BookFun);