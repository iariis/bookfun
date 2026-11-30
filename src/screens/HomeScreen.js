/**
 * BOOKFUN · Pantalla 1: Inicio (acceso y bienvenida)
 *
 * Guía: propuesta de valor clara · navegación directa · equilibrio texto/imagen · CTA evidente.
 * Grilla: hero en 7 + 5 columnas; "cómo funciona" en 5 + 7; destacados en 4 × 3.
 * Una sola acción principal: "Comenzar a leer" (→ Acceso) o, si ya hay sesión,
 * "Continuar leyendo" (→ Dashboard). "Ingresar" en la barra lleva al mismo lugar.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { ROUTES, APP } = BookFun.config;
  const { Icon, Logo, BookCover, ThemeToggle, Flame, FlameDot } = BookFun.components;
  const { AuthService, ReadingService, LibraryService, StreakService } = BookFun.services;
  const { number } = BookFun.utils.format;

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

  function render() {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();
    const totals = LibraryService.totals();
    const streak = StreakService.getState();
    const featured = LibraryService.search({ sort: 'recommended' }).filter((b) => !b.web).slice(0, 4);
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
              <p class="how__lead">Las obras del catálogo son de dominio público y se leen completas dentro de la app. Y si buscás otro título, podés traerlo desde la web.</p>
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

          <section class="home__featured" aria-labelledby="featured-title">
            <div class="section-title">
              <h2 id="featured-title">Historias para empezar hoy</h2>
              <a href="${user ? '#' + ROUTES.CATALOG : '#' + ROUTES.AUTH}" class="text-sm">Ver todo el catálogo →</a>
            </div>
            <div class="grid">
              ${featured.map(
                (book) => html`
                  <a class="featured col-3 col-md-6 accent-${book.accent}" href="${user ? '#' + ROUTES.BOOK + '/' + book.id : '#' + ROUTES.AUTH}">
                    <div class="cover-stage">${BookCover(book, { size: 'md' })}</div>
                    <strong class="text-editorial">${book.title}</strong>
                    <span>${book.author} · ${book.year}</span>
                  </a>`
              )}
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

  BookFun.screens.HomeScreen = { id: 'home', title: 'Inicio', render };
})(window.BookFun);
