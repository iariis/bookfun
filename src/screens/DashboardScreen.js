
/**
 * BOOKFUN · Pantalla 2: Dashboard (control y monitoreo)
 * Alineado a segunda persona, sin recomendaciones duplicadas y estructura intacta.
 */
(function (BookFun) {
  "use strict";

  const { html, raw } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { greeting, longDate, firstName, number } = BookFun.utils.format;

  const {
    Icon,
    AppShell,
    BookCover,
    ProgressBar,
    StreakWeek,
    Tour,
    Flame,
    FlameDot,
    Avatar,
  } = BookFun.components;

  const {
    AuthService,
    ReadingService,
    StreakService,
    TextService,
  } = BookFun.services;

  let unsubscribeIndex = null;

  function header(user) {
    return html` <header class="page-header">
      <div class="dashboard__greeting">
        ${Avatar(user)}
        <div>
          <p>${greeting()} · ${longDate()}</p>
          <h1>Hola, ${firstName(user.name)}</h1>
        </div>
      </div>
    </header>`;
  }

  function currentReadingCard(progress) {
    if (!progress) {
      return html` <article
        class="card col-8 col-lg-12"
        aria-labelledby="current-title"
        data-tour="current"
      >
        <div class="card__header">
          <h2 class="card__title" id="current-title">
            ${raw(Icon("reading"))} Continuá leyendo
          </h2>

          <span class="chip">Sin lectura</span>
        </div>

        <div class="empty">
          <span class="empty__icon">${raw(Icon("library"))}</span>
          <h3>Todavía no elegiste un libro</h3>
          <p>Elegí uno del catálogo y tu progreso aparece acá.</p>

          <a class="btn btn--primary btn--lg" href="#${ROUTES.CATALOG}">
            Ir al catálogo ${raw(Icon("arrow-right"))}
          </a>
        </div>
      </article>`;
    }

    const { book } = progress;

    const chapterLabel = progress.chapter.provisional
      ? "Preparando capítulos…"
      : `Capítulo ${progress.chapterIndex} de ${progress.chapterCount}`;

    return html` <article
      class="card card--pastel col-8 col-lg-12 accent-${book.accent}"
      aria-labelledby="current-title"
      data-tour="current"
    >
      <div class="card__header">
        <h2 class="card__title" id="current-title">
          ${raw(Icon("reading"))}
          ${progress.isFinished ? "Último libro" : "Continuá leyendo"}
        </h2>

        <span
          class="chip ${progress.isFinished
            ? "chip--success"
            : "chip--primary"}"
        >
          <span class="chip__dot"></span>
          ${progress.status}
        </span>
      </div>

      <div class="current-reading">
        <a
          href="#${ROUTES.BOOK}/${book.id}"
          aria-label="Ver detalle de ${book.title}"
        >
          ${BookCover(book, { size: "md" })}
        </a>

        <div>
          <div class="eyebrow">Lectura actual</div>

          <h3 class="current-reading__title text-editorial">
            ${book.title}
          </h3>

          <p class="current-reading__author">${book.author}</p>

          <div class="current-reading__chapter">
            <span class="chip chip--accent" data-chapter-chip>
              ${chapterLabel}
            </span>

            <span class="chip">
              ${raw(Icon("clock"))}
              ${progress.isFinished
                ? "Completado"
                : `${progress.remainingLabel} restantes`}
            </span>
          </div>

          ${ProgressBar({ value: progress.percent, label: "Progreso" })}

          <p class="current-reading__pages">
            <strong>${progress.page}</strong>
            de ${progress.totalPages} páginas leídas
          </p>

          <div class="current-reading__cta">
            ${progress.isFinished
              ? html`<a
                  class="btn btn--primary btn--lg"
                  href="#${ROUTES.CATALOG}"
                >
                  Elegir el próximo ${raw(Icon("arrow-right"))}
                </a>

                <a class="btn btn--secondary" href="#${ROUTES.READING}">
                  Releer
                </a>`
              : html`<a
                  class="btn btn--primary btn--lg"
                  href="#${ROUTES.READING}"
                  data-tour="continue"
                >
                  Continuar leyendo ${raw(Icon("arrow-right"))}
                </a>

                <span class="muted text-sm">
                  Vas por:
                  ${progress.chapter.provisional
                    ? "el comienzo"
                    : progress.chapter.title}
                </span>`}
          </div>
        </div>
      </div>
    </article>`;
  }

  function streakCard() {
    const streak = StreakService.getState();

    const status = {
      lit: "Al día",
      pending: "Pendiente hoy",
      frozen: "Congelada",
      off: "Sin racha",
    }[streak.mood];

    const statusClass = {
      lit: "chip--success",
      pending: "chip--warning",
      frozen: "chip--frozen",
      off: "",
    }[streak.mood];

    return html` <article
      class="card streak-card streak-card--${streak.mood} col-4 col-lg-12 accent-durazno"
      aria-labelledby="streak-title"
      data-tour="streak"
    >
      <div class="card__header">
        <h2 class="card__title" id="streak-title">
          ${raw(Icon("flame"))} Racha de lectura
        </h2>

        <span class="chip ${statusClass}">
          <span class="chip__dot"></span>
          ${status}
        </span>
      </div>

      <div class="streak-hero">
        ${Flame({ mood: streak.mood, size: 104 })}

        <div class="streak-hero__copy">
          <div class="streak-card__number">
            ${streak.current}

            <small>
              ${streak.current === 1 ? "día" : "días"}<br />
              seguidos
            </small>
          </div>

          <p class="streak-card__message">
            ${StreakService.message(streak)}
          </p>
        </div>
      </div>

      ${StreakWeek({ week: streak.week })}

      <div class="streak-card__footer">
        <span
          class="streak-shield ${streak.freezes ? "is-ready" : "is-used"}"
          title="${streak.freezes
            ? "Si un día no leés, el protector congela la racha en vez de romperla."
            : `Protector usado. Se recarga el lunes ${streak.nextGrant.slice(8)}/${streak.nextGrant.slice(5, 7)}.`}"
        >
          ${raw(Icon(streak.freezes ? "shield" : "snowflake"))}

          <span>
            ${streak.freezes
              ? `${streak.freezes} protector de racha`
              : "Protector usado · vuelve el lunes"}
          </span>
        </span>

        <span>
          Mejor racha: <strong>${streak.best}</strong> días
        </span>
      </div>
    </article>`;
  }

  function weekChart(last7) {
    const max = Math.max(8, ...last7.map((d) => Number(d.pages) || 0));
    const w = 240;
    const h = 92;
    const gap = 8;
    const bw = (w - gap * (last7.length - 1)) / last7.length;

    const bars = last7
      .map((d, i) => {
        const pages = Number(d.pages) || 0;

        const bh = Math.max(
          pages ? 6 : 3,
          (pages / max) * (h - 38),
        );

        const x = i * (bw + gap);
        const y = h - 18 - bh;

        return `
          <g class="bars__bar ${d.today ? "is-today" : ""} ${
          pages ? "" : "is-empty"
        }">
            <rect
              x="${x}"
              y="${y}"
              width="${bw}"
              height="${bh}"
              rx="6"
            />

            ${
              pages
                ? `<text
                    x="${x + bw / 2}"
                    y="${y - 6}"
                    text-anchor="middle"
                    class="bars__value"
                  >${pages}</text>`
                : ""
            }

            <text
              x="${x + bw / 2}"
              y="${h - 2}"
              text-anchor="middle"
              class="bars__label"
            >${d.label}</text>
          </g>`;
      })
      .join("");

    return raw(
      `<div class="bars__caption">Páginas leídas por día</div>
       <svg
         class="bars"
         viewBox="0 0 ${w} ${h}"
         aria-hidden="true"
       >${bars}</svg>`,
    );
  }

  function statsCard() {
    const finished = ReadingService.finished().length;
    const streak = StreakService.getState();
    const { activity } = BookFun.data;

    const books = activity.finishedBooks + finished;
    const goal = 15;
    const pages = 2480 + streak.pagesInApp;

    const weekPages = streak.last7.reduce(
      (total, day) => total + (Number(day.pages) || 0),
      0,
    );

    const todayLabel = streak.pagesToday
      ? `+${streak.pagesToday} hoy`
      : "Nada todavía hoy";

    const booksPercent = Math.min(100, Math.round((books / goal) * 100));

    return html` <article
      class="card col-12"
      aria-labelledby="stats-title"
      data-tour="stats"
    >
      <div class="card__header">
        <h2 class="card__title" id="stats-title">
          ${raw(Icon("stats"))} Tus estadísticas
        </h2>

        <span class="card__hint">Últimos 7 días y acumulado</span>
      </div>

      <div class="stats-bento">
        <div class="stat-tile stat-tile--chart accent-lavanda">
          <div class="stat-tile__row">
            <span class="stat-tile__icon">
              ${raw(Icon("pages"))}
            </span>

            <div>
              <span class="stat-tile__label">
                Páginas esta semana
              </span>

              <strong class="stat-tile__value">
                ${number(weekPages)}
              </strong>
            </div>

            <span class="stat-tile__chip stat-tile__status">
              ${todayLabel}
            </span>
          </div>

          ${weekChart(streak.last7)}
        </div>

        <div class="stat-tile stat-tile--ring accent-menta">
          <span class="stat-tile__label">Libros leídos</span>

          <div class="stat-tile__row">
            <strong class="stat-tile__value">${books}</strong>

            <span class="stat-tile__ring-value">
              ${booksPercent}%
            </span>
          </div>

          <span class="stat-tile__detail">
            ${finished
              ? `${finished} en Bookfun · meta ${goal} este año`
              : `Meta: ${goal} este año`}
          </span>
        </div>

        <div class="stat-tile accent-cielo">
          <span class="stat-tile__icon">
            ${raw(Icon("library"))}
          </span>

          <span class="stat-tile__label">
            Páginas leídas
          </span>

          <strong class="stat-tile__value">
            ${number(pages)}
          </strong>

          <span class="stat-tile__detail">
            Acumuladas · ${number(streak.pagesInApp)} en la app
          </span>
        </div>

        <div class="stat-tile stat-tile--flame accent-durazno">
          <span class="stat-tile__flame">
            ${FlameDot({ mood: "lit" })}
          </span>

          <span class="stat-tile__label">
            Mejor racha
          </span>

          <strong class="stat-tile__value">
            ${streak.best} <small>días</small>
          </strong>

          <span class="stat-tile__detail">
            ${streak.current >= streak.best && streak.current > 0
              ? "¡La estás superando!"
              : `Hoy vas por ${streak.current}`}
          </span>
        </div>

        <div class="stat-tile stat-tile--ring accent-limon">
          <span class="stat-tile__label">
            Horario habitual
          </span>

          <div class="stat-tile__row">
            <strong class="stat-tile__value">
              21–22 h
            </strong>

            <span
              class="stat-tile__time-indicator"
              aria-hidden="true"
            ></span>
          </div>

          <span class="stat-tile__detail">
            Cuando más leés
          </span>
        </div>

        <div class="stat-tile accent-rosa">
          <span class="stat-tile__icon">
            ${raw(Icon("clock"))}
          </span>

          <span class="stat-tile__label">
            Sesión más larga
          </span>

          <strong class="stat-tile__value">
            1 h 42 min
          </strong>

          <span class="stat-tile__detail">
            Un domingo
          </span>
        </div>

        <div class="stat-tile stat-tile--days accent-lavanda">
          <span class="stat-tile__icon">
            ${raw(Icon("calendar"))}
          </span>

          <span class="stat-tile__label">
            Días con lectura
          </span>

          <strong class="stat-tile__value">
            ${streak.doneThisWeek} <small>de 7</small>
          </strong>

          <span class="stat-tile__days" aria-hidden="true">
            ${streak.week.map(
              (d) =>
                html`<i
                  class="${d.done
                    ? "is-done"
                    : d.frozen
                      ? "is-frozen"
                      : d.today
                        ? "is-today"
                        : ""}"
                ></i>`,
            )}
          </span>

          <span class="stat-tile__detail">
            Esta semana
          </span>
        </div>
      </div>
    </article>`;
  }

  function render() {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();

    const content = html`
      ${header(user)}

      <section aria-labelledby="activity-title">
        <div class="section-title">
          <h2 id="activity-title">Tu actividad de lectura</h2>
          <span>Resumen de hoy</span>
        </div>

        <div class="grid dashboard-grid">
          ${currentReadingCard(progress)}
          ${streakCard()}
          ${statsCard()}
        </div>
      </section>
    `;

    return AppShell({
      active: ROUTES.DASHBOARD,
      className: "dashboard",
      content,
    });
  }

  function tourSteps() {
    const mobile = window.matchMedia("(max-width: 960px)").matches;

    const nav = (route) =>
      mobile
        ? `[data-tour-tab="nav-${route}"]`
        : `[data-tour="nav-${route}"]`;

    return [
      {
        target: '[data-tour="current"]',
        title: "Tu lectura, siempre a mano",
        text: "Acá ves el libro que estás leyendo, en qué capítulo vas y cuánto te falta. El botón grande te lleva a la página exacta donde dejaste.",
        placement: "bottom",
      },
      {
        target: '[data-tour="streak"]',
        title: "La racha y su protector",
        text: "Cada día que leés, la llama sigue encendida. Si un día se te pasa, el protector la congela en vez de apagarla: la ves de hielo hasta que volvés a leer.",
        placement: "bottom",
      },
      {
        target: '[data-tour="stats"]',
        title: "Tus hábitos en números",
        text: "Páginas por día, libros del año, tu horario habitual. Lo justo para entenderte de un vistazo, sin planillas.",
        placement: "top",
      },
      {
        target: nav(ROUTES.HOME),
        title: "Inicio y catálogo",
        text: "Tu punto de partida para explorar el catálogo completo de obras y buscar títulos nuevos.",
        placement: mobile ? "top" : "right",
      },
      {
        target: nav(ROUTES.READING),
        title: "Mi lectura",
        text: "Tu espacio para leer: avanzás con las flechas, el progreso se guarda solo y tenés herramientas al costado.",
        placement: mobile ? "top" : "right",
      },
      {
        target: nav(ROUTES.PROFILE),
        title: "Tu perfil",
        text: "Tocando tu nombre entrás al perfil: foto, tema claro u oscuro, libros terminados y favoritos.",
        placement: mobile ? "bottom" : "top",
      },
    ];
  }

  function mount() {
    Tour.maybeStart("dashboard", tourSteps);

    if (unsubscribeIndex) unsubscribeIndex();

    unsubscribeIndex = TextService.onIndex((book) => {
      const progress = ReadingService.getProgress();

      if (
        progress &&
        progress.book.id === book.id &&
        BookFun.router.current() &&
        BookFun.router.current().id === "dashboard"
      ) {
        BookFun.router.refresh();
      }
    });
  }

  function unmount() {
    Tour.cancelPending();

    if (unsubscribeIndex) unsubscribeIndex();

    unsubscribeIndex = null;
  }

  BookFun.screens.DashboardScreen = {
    id: "dashboard",
    title: "Dashboard",
    requiresAuth: true,
    render,
    mount,
    unmount,
    tourSteps,
  };
})(window.BookFun);
