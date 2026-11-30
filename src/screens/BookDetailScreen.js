/**
 * BOOKFUN · Detalle del libro (pantalla de apoyo)
 * Ruta: #libro/<id>. Grilla 12 col: portada 5 + información 7 · capítulos 12 · personajes 12.
 * La portada se apoya sobre un "aura" suave del color del libro (brillo, no neón).
 * Acción principal: "Comenzar a leer" (o "Continuar" si ya es la lectura actual).
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, AppShell, BookCover, Toast, Modal, Tour } = BookFun.components;
  const { LibraryService, ReadingService, TextService } = BookFun.services;
  const { minutes } = BookFun.utils.format;

  let unsubscribeIndex = null;

  function notFound() {
    return html`
      <header class="page-header"><a class="btn-back" href="#${ROUTES.CATALOG}">${raw(Icon('arrow-left'))} Volver al catálogo</a></header>
      <div class="card"><div class="empty">
        <span class="empty__icon">${raw(Icon('search'))}</span>
        <h2>No encontramos ese libro</h2>
        <p>Puede que el enlace esté incompleto o que lo hayas quitado de tu biblioteca.</p>
        <a class="btn btn--primary" href="#${ROUTES.CATALOG}">Ir al catálogo</a>
      </div></div>`;
  }

  function sourceNote(book) {
    const source = TextService.sourceOf(book);
    const state = TextService.indexState(book);
    const chapters = TextService.chaptersOf(book);
    let title;
    if (source.kind === 'full') title = state === 'pending' ? 'Texto íntegro · leyendo el índice…' : state === 'failed' ? 'Texto íntegro · sin conexión ahora' : `Texto íntegro · ${chapters.length} ${chapters.length === 1 ? 'parte' : 'capítulos'}`;
    else if (source.kind === 'preview') title = 'Vista previa · la obra tiene derechos vigentes';
    else title = 'Fragmento ilustrativo';
    return html`
      <div class="detail__source source-note source-note--${source.kind}" data-source-note data-tour="source">
        ${raw(Icon(source.kind === 'full' ? 'library' : 'info'))}
        <div>
          <strong>${title}</strong>
          <span>${source.attribution}</span>
        </div>
      </div>`;
  }

  function chapterList(book) {
    if (TextService.indexState(book) === 'pending') return '';
    const chapters = TextService.chaptersOf(book);
    if (!chapters.length || chapters[0].provisional) return '';
    const progress = ReadingService.getProgress();
    const currentPage = progress && progress.book.id === book.id ? progress.page : 0;
    return html`
      <section class="col-12 card" aria-labelledby="toc-title">
        <div class="card__header">
          <h2 class="card__title" id="toc-title">${raw(Icon('bookmark'))} Índice</h2>
          <span class="card__hint">${chapters.length} ${chapters.length === 1 ? 'parte' : 'capítulos'} · ${book.pages} páginas</span>
        </div>
        <ol class="toc">
          ${chapters.map(
            (c) => html`
              <li class="toc__item ${currentPage >= c.from && currentPage <= c.to ? 'is-current' : ''} ${currentPage > c.to ? 'is-read' : ''}">
                <button type="button" class="toc__btn" data-goto-chapter="${c.from}">
                  <span class="toc__num">${c.number}</span>
                  <span class="toc__title">${c.title}</span>
                  <span class="toc__pages">pág. ${c.from}${c.to > c.from ? `–${c.to}` : ''}</span>
                </button>
              </li>`
          )}
        </ol>
      </section>`;
  }

  function render() {
    const id = BookFun.router.param();
    const book = LibraryService.byId(id);
    if (!book) return AppShell({ active: ROUTES.CATALOG, className: 'book-detail', content: notFound() });

    const progress = ReadingService.getProgress();
    const isCurrent = progress && progress.book.id === book.id;
    const favorite = LibraryService.isFavorite(book.id);
    const estimated = minutes(Math.round(book.pages * 2.2));
    const finished = ReadingService.isFinished(book.id);

    const content = html`
      <header class="page-header">
        <a class="btn-back" href="#${ROUTES.CATALOG}">${raw(Icon('arrow-left'))} Volver al catálogo</a>
        <button type="button" class="icon-btn ${favorite ? 'icon-btn--active' : ''}" data-fav="${book.id}" aria-pressed="${favorite}" aria-label="${favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${raw(Icon('heart'))}</button>
      </header>

      <article class="grid detail accent-${book.accent}" aria-labelledby="detail-title">
        <div class="col-5 col-md-12">
          <div class="detail__stage" data-tour="cover">
            ${book.coverUrl ? html`<img class="detail__ambient" src="${book.coverUrl}" alt="" aria-hidden="true" referrerpolicy="no-referrer" onerror="this.remove()" />` : ''}
            <span class="detail__aura" aria-hidden="true"></span>
            ${BookCover(book, { size: 'xl', className: 'detail__cover' })}
            <div class="detail__stage-foot">
              <span class="chip ${book.source ? 'chip--success' : ''}">${raw(Icon(book.source ? 'library' : 'info'))} ${book.source ? 'Dominio público · texto completo' : 'Vista previa'}</span>
              ${finished ? html`<span class="chip chip--primary">${raw(Icon('medal'))} Terminado</span>` : ''}
            </div>
          </div>
        </div>

        <div class="col-7 col-md-12 card detail__info">
          <div class="eyebrow">${book.web ? 'Agregado desde la web' : 'Detalle del libro'}</div>
          <h1 class="detail__title text-editorial" id="detail-title">${book.title}</h1>
          <p class="detail__author">${book.author}${book.year ? ` · ${book.year}` : ''}</p>
          <div class="book-card__tags detail__tags">${(book.tags || []).map((t) => html`<span class="tag">${t}</span>`)}</div>
          <p class="detail__description" data-description>${book.description}</p>
          ${sourceNote(book)}

          <div class="detail__stats">
            ${book.rating
              ? html`<div class="stat-tile accent-limon"><span class="stat-tile__icon">${raw(Icon('star'))}</span><span class="stat-tile__label">Valoración</span><strong class="stat-tile__value">${book.rating.toFixed(1)}</strong></div>`
              : html`<div class="stat-tile accent-limon"><span class="stat-tile__icon">${raw(Icon('globe'))}</span><span class="stat-tile__label">Origen</span><strong class="stat-tile__value stat-tile__value--sm">Open Library</strong></div>`}
            <div class="stat-tile accent-cielo"><span class="stat-tile__icon">${raw(Icon('pages'))}</span><span class="stat-tile__label">Páginas</span><strong class="stat-tile__value">${book.pages}</strong></div>
            <div class="stat-tile accent-menta"><span class="stat-tile__icon">${raw(Icon('clock'))}</span><span class="stat-tile__label">Tiempo estimado</span><strong class="stat-tile__value">${estimated}</strong></div>
          </div>

          ${isCurrent
            ? html`
              <div class="detail__current">
                <span class="chip chip--primary"><span class="chip__dot"></span>Tu lectura actual · ${progress.percent}%</span>
                <span class="muted text-sm">Página ${progress.page} de ${progress.totalPages}</span>
              </div>`
            : ''}

          <div class="detail__actions">
            <button type="button" class="btn btn--primary btn--lg" data-start="${book.id}" data-tour="start">
              ${isCurrent ? 'Continuar leyendo' : finished ? 'Releer' : 'Comenzar a leer'} ${raw(Icon('arrow-right'))}
            </button>
            <button type="button" class="btn btn--secondary btn--lg" data-fav="${book.id}" aria-pressed="${favorite}" data-tour="fav">
              ${raw(Icon('heart'))} <span data-fav-label>${favorite ? 'En favoritos' : 'Guardar en favoritos'}</span>
            </button>
            ${book.web ? html`<button type="button" class="btn btn--ghost" data-remove-web="${book.id}">${raw(Icon('trash'))} Quitar de mi biblioteca</button>` : ''}
          </div>
        </div>

        <div class="col-12" data-toc>${chapterList(book)}</div>

        ${book.characters && book.characters.length
          ? html`
            <section class="col-12 card" aria-labelledby="who-title" data-tour="characters">
              <div class="card__header">
                <h2 class="card__title" id="who-title">${raw(Icon('characters'))} Quién es quién</h2>
                <span class="card__hint">Personajes</span>
              </div>
              <div class="grid detail__characters">
                ${book.characters.map(
                  (c) => html`
                    <div class="character col-4 col-md-6 col-sm-12">
                      <span class="character__avatar" aria-hidden="true">${c.name.charAt(0)}</span>
                      <div>
                        <span class="character__name">${c.name}</span>
                        <span class="character__role">${c.role}</span>
                        <p>${c.description}</p>
                      </div>
                    </div>`
                )}
              </div>
            </section>`
          : ''}
      </article>`;

    return AppShell({ active: ROUTES.BOOK, className: 'book-detail', content });
  }

  function startReading(book, page) {
    const progress = ReadingService.getProgress();
    const go = () => {
      ReadingService.start(book.id, page);
      Toast.show(`Ahora estás leyendo ${book.title}.`);
      BookFun.router.navigate(ROUTES.READING);
    };

    if (progress && progress.book.id !== book.id && !progress.isFinished) {
      Modal.open({
        eyebrow: 'Cambiar de lectura',
        title: `¿Dejar ${progress.book.title} en pausa?`,
        content: html`
          <p>Estás en la página ${progress.page} de ${progress.totalPages}. Si empezás <strong>${book.title}</strong>, tu lectura actual pasa a ser esta. Podés volver a la otra desde el catálogo: la página queda guardada.</p>
          <div class="modal__actions">
            <button type="button" class="btn btn--primary" data-confirm-start>Sí, empezar ${raw(Icon('arrow-right'))}</button>
            <button type="button" class="btn btn--secondary" data-cancel-start>Seguir con la actual</button>
          </div>`,
        onMount(box) {
          $('[data-confirm-start]', box).addEventListener('click', () => {
            Modal.close();
            go();
          });
          $('[data-cancel-start]', box).addEventListener('click', () => Modal.close());
        },
      });
      return;
    }
    go();
  }

  function tourSteps() {
    return [
      { target: '[data-tour="source"]', title: 'De dónde sale el texto', text: 'Acá siempre se indica la fuente: texto íntegro de dominio público (Wikisource) o vista previa cuando la obra tiene derechos.', placement: 'bottom' },
      { target: '[data-tour="start"]', title: 'Empezar a leer', text: 'Un solo botón. Si ya venías leyendo otro libro, te avisamos antes de cambiar: la página del anterior queda guardada.', placement: 'top' },
      { target: '[data-tour="fav"]', title: 'Favoritos', text: 'Los favoritos alimentan las recomendaciones de “Para vos” en el panel.', placement: 'top' },
      { target: '[data-tour="characters"]', title: 'Quién es quién', text: 'Las fichas de personajes también están a mano mientras leés, en las herramientas del lector.', placement: 'top' },
    ];
  }

  function mount(root) {
    const id = BookFun.router.param();
    const book = LibraryService.byId(id);
    if (!book) return;

    const start = $('[data-start]', root);
    if (start) start.addEventListener('click', () => startReading(book));

    const bindToc = () => $$('[data-goto-chapter]', root).forEach((b) => b.addEventListener('click', () => startReading(book, Number(b.dataset.gotoChapter))));
    bindToc();

    const remove = $('[data-remove-web]', root);
    if (remove) {
      remove.addEventListener('click', () => {
        Modal.open({
          eyebrow: 'Mi biblioteca',
          title: `¿Quitar ${book.title}?`,
          content: html`
            <p>Se quita de tu biblioteca y de tus favoritos. Podés volver a agregarlo buscándolo en la web.</p>
            <div class="modal__actions">
              <button type="button" class="btn btn--primary" data-confirm-remove>${raw(Icon('trash'))} Quitar</button>
              <button type="button" class="btn btn--secondary" data-cancel-remove>Cancelar</button>
            </div>`,
          onMount(box) {
            $('[data-confirm-remove]', box).addEventListener('click', () => {
              const progress = ReadingService.getProgress();
              if (progress && progress.book.id === book.id) ReadingService.clear();
              LibraryService.removeWebBook(book.id);
              Modal.close();
              Toast.show(`${book.title} se quitó de tu biblioteca.`, { type: 'info' });
              BookFun.router.navigate(ROUTES.CATALOG);
            });
            $('[data-cancel-remove]', box).addEventListener('click', () => Modal.close());
          },
        });
      });
    }

    // Índice real: si todavía no está, lo pedimos y pintamos cuando llega.
    if (TextService.isDynamic(book) && TextService.indexState(book) !== 'ready') {
      TextService.ensureIndex(book).catch(() => {
        const note = $('[data-source-note]', root);
        if (note) note.outerHTML = String(sourceNote(book));
      });
    }
    if (unsubscribeIndex) unsubscribeIndex();
    unsubscribeIndex = TextService.onIndex((resolved) => {
      if (resolved.id !== book.id) return;
      const note = $('[data-source-note]', root);
      const toc = $('[data-toc]', root);
      if (note) note.outerHTML = String(sourceNote(book));
      if (toc) {
        toc.innerHTML = String(chapterList(book));
        bindToc();
      }
    });

    // Libros de la web sin sinopsis propia: la completamos con Wikipedia cuando llega.
    if (book.web && /^Agregado desde la web/.test(book.description || '')) {
      TextService.summary(book.wikipedia || book.title)
        .then((text) => {
          const p = $('[data-description]', root);
          if (p && text) p.textContent = text;
        })
        .catch(() => {});
    }

    Tour.maybeStart('book', tourSteps);
  }

  function unmount() {
    Tour.cancelPending();
    if (unsubscribeIndex) unsubscribeIndex();
    unsubscribeIndex = null;
  }

  BookFun.screens.BookDetailScreen = { id: 'book', title: 'Libro', requiresAuth: true, render, mount, unmount, tourSteps };
})(window.BookFun);
