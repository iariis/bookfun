/**
 * BOOKFUN · Pantalla 3: Mi lectura (operación / detalle)
 *
 * Tarea concreta: continuar la lectura y registrar el avance (consulta + gestión),
 * con persistencia local y contenido real cuando la obra es de dominio público.
 * Guía: jerarquía tipográfica marcada · escalas adaptables · comunicación transparente
 * (fuente del texto siempre visible, estado de guardado, avisos).
 * Grilla 12 col: lector 8 + herramientas 4 (en móvil, herramientas debajo).
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, AppShell, BookCover, ProgressBar, ToolButton, Modal, Toast, BookCard, Tour } = BookFun.components;
  const { ReadingService, LibraryService, AuthService, TextService, AudioService, StreakService, StoryService } = BookFun.services;
  const { firstName, minutes } = BookFun.utils.format;

  let unsubscribeIndex = null;

  const TOOLS = [
    { id: 'ai', icon: 'sparkle', accent: 'lavanda', label: 'Preguntar a la IA', hint: 'Comprendé mejor la historia' },
    { id: 'characters', icon: 'characters', accent: 'durazno', label: 'Conocer personajes', hint: 'Explorá sus motivaciones' },
    { id: 'alternate', icon: 'branch', accent: 'menta', label: 'Crear final alternativo', hint: 'Imaginá otra posibilidad' },
    { id: 'playlist', icon: 'headphones', accent: 'cielo', label: 'Playlist del libro', hint: 'Ambientes que suenan de verdad' },
  ];

  const ASSISTANT_REPLIES = [
    'Buena pregunta. Mirá qué decisión tomó el personaje justo antes de este tramo: casi siempre explica lo que viene después.',
    'Podés pensarlo desde el contexto: quién está presente en la escena y qué sabe cada uno que los demás no saben.',
    'Una pista: compará lo que el personaje dice con lo que hace. La diferencia entre las dos cosas suele ser el tema del capítulo.',
  ];

  const SOURCE_ICON = { full: 'library', preview: 'info', sample: 'sparkle' };
  let unsubscribeAudio = null;
  let loadToken = 0;

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  function emptyState() {
    return html`
      <header class="page-header">
        <div>
          <div class="eyebrow">Mi lectura</div>
          <h1 class="page-header__title">Tu espacio de lectura</h1>
        </div>
      </header>
      <div class="card">
        <div class="empty">
          <span class="empty__icon">${raw(Icon('reading'))}</span>
          <h2>Todavía no elegiste un libro</h2>
          <p>Elegí uno del catálogo: acá vas a leer, avanzar y usar las herramientas.</p>
          <a class="btn btn--primary btn--lg" href="#${ROUTES.CATALOG}">Explorar libros ${raw(Icon('arrow-right'))}</a>
        </div>
      </div>`;
  }

  function header(progress) {
    const { book } = progress;
    return html`
      <header class="reading-header">
        <a class="btn-back" href="#${ROUTES.DASHBOARD}">${raw(Icon('arrow-left'))} <span>Volver al Dashboard</span></a>
        <div class="reading-header__book">
          ${BookCover(book, { size: 'sm' })}
          <div>
            <span class="reading-header__title text-editorial">${book.title}</span>
            <span class="reading-header__meta" data-reading-meta>${metaLabel(progress)}</span>
          </div>
        </div>
        <div class="reading-header__actions">
          <button type="button" class="btn btn--secondary btn--sm focus-toggle" data-focus-toggle data-tour="focus" aria-pressed="${isFocus()}" title="Atenúa todo lo que no es el libro (Esc para salir)">
            ${raw(Icon('eye'))} <span>Modo enfoque</span>
          </button>
          <span class="chip chip--primary" data-reading-chip>${progress.percent}% leído</span>
        </div>
      </header>`;
  }

  const metaLabel = (progress) =>
    progress.chapter.provisional ? `${progress.book.author} · preparando capítulos…` : `${progress.book.author} · Capítulo ${progress.chapterIndex} de ${progress.chapterCount}`;

  /* ---------- Modo enfoque ---------- */
  const FOCUS_KEY = 'bookfun.focus';
  const isFocus = () => BookFun.services.StorageService.get(FOCUS_KEY, false) === true;
  function applyFocus(on, { persist = true } = {}) {
    const screen = document.querySelector('.reading.screen');
    if (screen) screen.classList.toggle('reading--focus', on);
    document.querySelectorAll('[data-focus-toggle]').forEach((btn) => btn.setAttribute('aria-pressed', String(on)));
    if (persist) BookFun.services.StorageService.set(FOCUS_KEY, on);
  }

  function sourceBadge(source) {
    return html`
      <span class="source-badge source-badge--${source.kind}" title="${source.attribution}">
        ${raw(Icon(SOURCE_ICON[source.kind] || 'info'))} ${source.label}
      </span>`;
  }

  function skeleton() {
    return html`
      <div class="skeleton" aria-hidden="true">
        <i style="width:96%"></i><i style="width:100%"></i><i style="width:92%"></i><i style="width:88%"></i>
        <i style="width:0;height:8px"></i>
        <i style="width:98%"></i><i style="width:94%"></i><i style="width:60%"></i>
      </div>
      <span class="sr-only">Cargando el texto…</span>`;
  }

  function textBlock(content) {
    if (!content) return skeleton();
    return html`
      ${content.paragraphs.map((text, i) => {
        const verse = text.includes('\n');
        const cls = [i === 0 && content.continued ? 'is-continued' : '', verse ? 'is-verse' : ''].filter(Boolean).join(' ');
        return html`<p class="${cls}">${text}</p>`;
      })}`;
  }

  function readerContent(progress, content) {
    const { chapter } = progress;
    const source = content ? content.source : progress.source;
    const verse = Boolean(progress.book.source && progress.book.source.verse);
    return html`
      <div class="chapter ${verse ? 'chapter--verse' : ''}" data-tour="text">
        <div class="chapter__label">
          <span data-chapter-label>${chapter.provisional ? 'Preparando capítulos…' : `${verse ? 'Canto' : 'Capítulo'} ${chapter.number} de ${progress.chapterCount}`}</span>
          <span>Página ${progress.page}</span>
        </div>
        <h1 class="chapter__title" data-chapter-title>${chapter.provisional ? progress.book.title : chapter.title}</h1>
        <div class="chapter__text ${content && content.continued ? 'chapter__text--continued' : ''}" data-chapter-text aria-live="polite" aria-busy="${content ? 'false' : 'true'}">
          ${textBlock(content)}
        </div>
        <p class="chapter__caption" data-source-caption>
          ${sourceBadge(source)}
          ${source.url ? html`<a href="${source.url}" target="_blank" rel="noopener">Ver fuente ${raw(Icon('arrow-right'))}</a>` : ''}
        </p>
      </div>

      <div class="reader__footer">
        ${ProgressBar({ value: progress.percent, label: 'Progreso', detail: `${progress.page} de ${progress.totalPages} páginas` })}

        <div class="reader__controls" data-tour="controls">
          <button type="button" class="btn btn--secondary" data-action="prev" ${progress.isFirstPage ? raw('disabled') : ''}>
            ${raw(Icon('arrow-left'))} Anterior
          </button>
          <div class="reader__counter">
            <strong>${progress.page} / ${progress.totalPages}</strong>
            <span>${progress.isFinished ? '¡Libro terminado!' : `${progress.pagesLeft} páginas restantes · ${progress.remainingLabel}`}</span>
          </div>
          <button type="button" class="btn btn--primary" data-action="next" ${progress.isLastPage ? raw('disabled') : ''}>
            Siguiente ${raw(Icon('arrow-right'))}
          </button>
        </div>

        <div class="reader__status">
          <span class="reader__status-text">${raw(Icon('check'))} Progreso guardado en este dispositivo · <kbd>←</kbd> <kbd>→</kbd> para pasar de página</span>
          <form class="goto" data-goto data-tour="goto">
            <label class="sr-only" for="goto-page">Ir a la página</label>
            <input class="input goto__input" id="goto-page" type="number" min="1" max="${progress.totalPages}" placeholder="Ir a pág." inputmode="numeric" />
            <button type="submit" class="btn btn--soft btn--sm">Ir ${raw(Icon('arrow-right'))}</button>
          </form>
        </div>
      </div>`;
  }

  function miniPlayer(book) {
    const state = AudioService.getState();
    const mine = state.playlist && state.bookId === book.id;
    if (!mine || !state.track) return '';
    return html`
      <div class="mini-player ${state.playing ? 'player--playing' : ''}" data-mini-player>
        <button type="button" class="mini-player__btn" data-mini-toggle aria-label="${state.playing ? 'Pausar' : 'Reproducir'}">${raw(Icon(state.playing ? 'pause' : 'play'))}</button>
        <div class="mini-player__meta">
          <strong>${state.track.title}</strong>
          <span>${state.playlist.title}</span>
        </div>
        <span class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <button type="button" class="mini-player__btn mini-player__btn--ghost" data-mini-next aria-label="Siguiente pista">${raw(Icon('chevron'))}</button>
      </div>`;
  }

  function toolsPanel(book) {
    return html`
      <aside class="card tools-panel" aria-labelledby="tools-title" data-tour="tools">
        <div class="card__header">
          <h2 class="card__title" id="tools-title">${raw(Icon('sparkle'))} Herramientas Bookfun</h2>
        </div>
        <p class="muted text-sm tools-panel__lead">Interactuá con <em>${book.title}</em> sin salir de la lectura.</p>
        ${TOOLS.map((tool) => ToolButton(tool))}
        <div data-mini-player-slot>${miniPlayer(book)}</div>
        <label class="switch">
          <input type="checkbox" data-sfx-toggle ${AudioService.sfxEnabled() ? raw('checked') : ''} />
          <span class="switch__track"><span class="switch__thumb"></span></span>
          <span class="switch__label">Sonido al pasar de página</span>
        </label>
        <p class="tools-panel__hint">La IA es una demostración. Los finales alternativos se generan en el momento y cambian cada vez; la playlist y los sonidos se sintetizan en tu navegador.</p>
      </aside>`;
  }

  function render() {
    const progress = ReadingService.getProgress();
    const content = progress ? TextService.getPageSync(progress.book, progress.page) : null;
    const body = progress
      ? html`
        ${header(progress)}
        <div class="grid reading-layout">
          <article class="card reader col-8 col-lg-12 accent-${progress.book.accent}" aria-label="Área de lectura" data-reader>
            ${readerContent(progress, content)}
          </article>
          <div class="col-4 col-lg-12">${toolsPanel(progress.book)}</div>
        </div>`
      : emptyState();

    return AppShell({ active: ROUTES.READING, className: 'reading', content: body });
  }

  /* ------------------------------------------------------------------ */
  /* Comportamiento                                                      */
  /* ------------------------------------------------------------------ */

  function loadText(root, progress) {
    const token = ++loadToken;
    TextService.getPage(progress.book, progress.page).then((content) => {
      if (token !== loadToken) return; // ya se pasó a otra página
      const box = $('[data-chapter-text]', root);
      const caption = $('[data-source-caption]', root);
      if (!box) return;
      box.innerHTML = String(textBlock(content));
      box.classList.toggle('chapter__text--continued', content.continued);
      box.setAttribute('aria-busy', 'false');
      if (caption) {
        caption.innerHTML = String(html`
          ${sourceBadge(content.source)}
          ${content.source.url ? html`<a href="${content.source.url}" target="_blank" rel="noopener">Ver fuente ${raw(Icon('arrow-right'))}</a>` : ''}`);
      }
      // El índice real llegó mientras cargábamos: actualizamos capítulo, título y cabecera.
      const fresh = ReadingService.getProgress();
      if (fresh && !fresh.chapter.provisional && progress.chapter.provisional) paintChapterMeta(root, fresh);
      TextService.prefetch(progress.book, (fresh || progress).chapter.to + 1);
    });
    // Precargamos el capítulo siguiente para que el paso de página sea inmediato.
    TextService.prefetch(progress.book, progress.chapter.to + 1);
  }

  /** Actualiza rótulos de capítulo sin volver a pintar el texto. */
  function paintChapterMeta(root, progress) {
    const verse = Boolean(progress.book.source && progress.book.source.verse);
    const label = $('[data-chapter-label]', root);
    const title = $('[data-chapter-title]', root);
    const meta = $('[data-reading-meta]', root);
    if (label) label.textContent = progress.chapter.provisional ? 'Preparando capítulos…' : `${verse ? 'Canto' : 'Capítulo'} ${progress.chapter.number} de ${progress.chapterCount}`;
    if (title) title.textContent = progress.chapter.provisional ? progress.book.title : progress.chapter.title;
    if (meta) meta.textContent = metaLabel(progress);
  }

  function refresh(root, progress, { focusAction } = {}) {
    const reader = $('[data-reader]', root);
    if (!reader) {
      BookFun.router.refresh();
      return;
    }
    const content = TextService.getPageSync(progress.book, progress.page);
    reader.innerHTML = String(readerContent(progress, content));
    bindControls(root);
    if (!content) loadText(root, progress);
    else TextService.prefetch(progress.book, progress.chapter.to + 1);

    const meta = $('[data-reading-meta]', root);
    const chip = $('[data-reading-chip]', root);
    if (meta) meta.textContent = metaLabel(progress);
    if (chip) chip.textContent = `${progress.percent}% leído`;
    if (focusAction) {
      const target = $(`[data-action="${focusAction}"]`, root);
      if (target && !target.disabled) target.focus();
    }
    reader.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function goToPage(root, page, { focusAction } = {}) {
    const before = ReadingService.getProgress();
    if (!before) return;
    const target = Math.max(1, Math.min(before.totalPages, Math.round(page)));
    if (target === before.page) return;

    const progress = ReadingService.setPage(target);
    AudioService.pageTurn();
    const streakBefore = StreakService.getState();
    const streakAfter = StreakService.touch(Math.max(1, Math.min(5, Math.abs(target - before.page))));
    refresh(root, progress, { focusAction });

    if (progress.isFinished) {
      if (!progress.celebrated) celebrate(root, progress);
      else Toast.show(`¡Terminaste ${progress.book.title}!`);
    } else if (!streakBefore.todayDone && streakAfter.todayDone) {
      Toast.show(streakBefore.mood === 'frozen' ? `Racha descongelada: ${streakAfter.current} días seguidos` : `Racha de ${streakAfter.current} ${streakAfter.current === 1 ? 'día' : 'días'}: hoy ya cuenta`, { type: 'success' });
    } else if (progress.chapter.number !== before.chapter.number && !progress.chapter.provisional) {
      Toast.show(`${progress.book.source && progress.book.source.verse ? 'Canto' : 'Capítulo'} ${progress.chapter.number} · ${progress.chapter.title}`, { type: 'info' });
    } else {
      Toast.show(`Progreso guardado · Página ${progress.page} de ${progress.totalPages}`);
    }
  }

  const changePage = (root, direction) => {
    const p = ReadingService.getProgress();
    if (!p) return;
    goToPage(root, p.page + direction, { focusAction: direction > 0 ? 'next' : 'prev' });
  };

  function bindControls(root) {
    const prev = $('[data-action="prev"]', root);
    const next = $('[data-action="next"]', root);
    const form = $('[data-goto]', root);
    if (prev) prev.addEventListener('click', () => changePage(root, -1));
    if (next) next.addEventListener('click', () => changePage(root, 1));
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = $('#goto-page', form);
        const value = Number(input.value);
        const p = ReadingService.getProgress();
        if (!value || value < 1 || value > p.totalPages) {
          Toast.show(`Indicá una página entre 1 y ${p.totalPages}.`, { type: 'info' });
          input.focus();
          return;
        }
        goToPage(root, value);
      });
    }
  }

  function bindMiniPlayer(root) {
    const slot = $('[data-mini-player-slot]', root);
    if (!slot) return;
    const progress = ReadingService.getProgress();
    const paint = () => {
      slot.innerHTML = String(miniPlayer(progress.book));
      const toggle = $('[data-mini-toggle]', slot);
      const next = $('[data-mini-next]', slot);
      if (toggle) toggle.addEventListener('click', () => AudioService.toggle(LibraryService.playlistFor(progress.book), progress.book.id));
      if (next) next.addEventListener('click', () => AudioService.next());
    };
    paint();
    if (unsubscribeAudio) unsubscribeAudio();
    unsubscribeAudio = AudioService.onChange(paint);
  }

  function onKeydown(event) {
    const tag = (event.target && event.target.tagName) || '';
    if (Modal.isOpen() || BookFun.components.Tour.isOpen() || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const root = document.getElementById('app');
    if (event.key === 'ArrowRight') changePage(root, 1);
    if (event.key === 'ArrowLeft') changePage(root, -1);
    if (event.key === 'Escape' && isFocus()) applyFocus(false);
    if ((event.key === 'f' || event.key === 'F') && !event.metaKey && !event.ctrlKey) applyFocus(!isFocus());
  }

  function mount(root) {
    const progress = ReadingService.getProgress();
    bindControls(root);
    applyFocus(isFocus(), { persist: false });
    $$('[data-focus-toggle]', root).forEach((btn) =>
      btn.addEventListener('click', () => {
        const next = !isFocus();
        applyFocus(next);
        Toast.show(next ? 'Modo enfoque activado · Esc o F para salir' : 'Modo enfoque desactivado', { type: 'info' });
      })
    );
    $$('[data-tool]', root).forEach((button) => button.addEventListener('click', () => openTool(button.dataset.tool)));
    const sfx = $('[data-sfx-toggle]', root);
    if (sfx) sfx.addEventListener('change', () => AudioService.setSfxEnabled(sfx.checked));
    bindMiniPlayer(root);
    document.addEventListener('keydown', onKeydown);
    if (progress) {
      if (!TextService.getPageSync(progress.book, progress.page)) loadText(root, progress);
      else TextService.prefetch(progress.book, progress.chapter.to + 1);
      if (unsubscribeIndex) unsubscribeIndex();
      unsubscribeIndex = TextService.onIndex((book) => {
        const fresh = ReadingService.getProgress();
        if (fresh && fresh.book.id === book.id) paintChapterMeta(root, fresh);
      });
      Tour.maybeStart('reading', tourSteps, { delay: 900 });
    }
  }

  function tourSteps() {
    const mobile = window.matchMedia('(max-width: 960px)').matches;
    return [
      { target: '[data-tour="text"]', title: 'El libro, tal cual es', text: 'Texto íntegro de la obra, con el capítulo y la página arriba y la fuente abajo. Se descarga a medida que avanzás y queda guardado para la próxima.', placement: 'bottom' },
      { target: '[data-tour="controls"]', title: 'Pasar de página', text: 'Anterior y Siguiente, o las flechas ← → del teclado. El progreso se guarda solo en este dispositivo.', placement: 'top' },
      { target: '[data-tour="goto"]', title: 'Saltar a una página', text: 'Escribí el número y listo. Útil para retomar desde un señalador de papel.', placement: 'top' },
      { target: '[data-tour="focus"]', title: 'Modo enfoque', text: 'Atenúa todo lo que no es el libro. También con la tecla F; Esc para salir.', placement: 'bottom' },
      { target: '[data-tour="tools"]', title: 'Herramientas al costado', text: 'Preguntas, personajes, finales alternativos que cambian cada vez y una playlist que suena mientras leés.', placement: mobile ? 'top' : 'left' },
    ];
  }

  function unmount() {
    document.removeEventListener('keydown', onKeydown);
    if (unsubscribeAudio) unsubscribeAudio();
    unsubscribeAudio = null;
    if (unsubscribeIndex) unsubscribeIndex();
    unsubscribeIndex = null;
    Tour.cancelPending();
    Modal.close();
  }

  /* ------------------------------------------------------------------ */
  /* Celebración al terminar                                             */
  /* ------------------------------------------------------------------ */

  function celebrate(root, progress) {
    const { book } = progress;
    ReadingService.markFinished();
    AudioService.chime();
    const picks = LibraryService.recommendations(book.id, 3, { exclude: ReadingService.finished().map((f) => f.bookId) });
    const readingTime = minutes(Math.round(book.pages * 2.2));
    const favoriteGenres = LibraryService.favoriteBooks().flatMap((b) => b.genres);
    const basis = favoriteGenres.length ? 'tus favoritos y este libro' : `los géneros de ${book.title}`;

    const box = Modal.open({
      eyebrow: '¡Lo lograste!',
      title: `Terminaste ${book.title}`,
      className: 'modal__box--wide finish',
      content: html`
        <div class="finish__hero accent-${book.accent}">
          <div class="finish__badge" aria-hidden="true">
            ${raw(Icon('medal'))}
            <span class="finish__ring"></span>
          </div>
          <div>
            <p class="finish__lead">Leíste <strong>${book.pages} páginas</strong> de <em>${book.title}</em>, de ${book.author}. Cerca de <strong>${readingTime}</strong> de lectura. Sumaste un libro más a tu biblioteca.</p>
            <div class="finish__stats">
              <span class="chip chip--success">${raw(Icon('check'))} Libro n.º ${ReadingService.finished().length + BookFun.data.activity.finishedBooks}</span>
              <span class="chip">${raw(Icon('pages'))} ${book.pages} páginas</span>
              <span class="chip">${raw(Icon('flame'))} Racha intacta</span>
            </div>
          </div>
        </div>

        <div class="section-title finish__recs-title">
          <h3>Tu próxima historia</h3>
          <span>Según ${basis}</span>
        </div>
        <div class="finish__recs">
          ${picks.map(
            (pick) => html`
              <div class="finish__rec accent-${pick.accent}">
                ${BookCard(pick, { favorite: LibraryService.isFavorite(pick.id), compact: true })}
                <p class="rec__reason">${raw(Icon('sparkle'))} ${pick.reason}</p>
                <button type="button" class="btn btn--primary btn--sm btn--block" data-start-next="${pick.id}">Empezar ${raw(Icon('arrow-right'))}</button>
              </div>`
          )}
        </div>
        <div class="modal__actions">
          <a class="btn btn--secondary" href="#${ROUTES.CATALOG}">Ver todo el catálogo</a>
          <a class="btn btn--ghost" href="#${ROUTES.DASHBOARD}">Ir a mi panel</a>
        </div>`,
      onMount(node) {
        confetti(node);
        $$('[data-start-next]', node).forEach((btn) =>
          btn.addEventListener('click', () => {
            const next = LibraryService.byId(btn.dataset.startNext);
            ReadingService.start(next.id, 1);
            Modal.close();
            Toast.show(`Ahora estás leyendo ${next.title}. ¡Buena lectura!`);
            BookFun.router.refresh();
          })
        );
      },
    });
    return box;
  }

  /** Confeti en CSS: 48 piezas con colores pastel y tiempos aleatorios. */
  function confetti(container) {
    const colors = ['#C4B5FF', '#CFE6FF', '#CDF1E3', '#FFDCCB', '#FFF0BF', '#FFD6E6', '#8E78F0', '#5E9DF2'];
    const layer = document.createElement('div');
    layer.className = 'confetti';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 48; i += 1) {
      const piece = document.createElement('i');
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.8}s`;
      piece.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
      piece.style.setProperty('--r', Math.random().toFixed(2));
      piece.style.width = `${6 + Math.random() * 6}px`;
      piece.style.height = `${8 + Math.random() * 8}px`;
      layer.appendChild(piece);
    }
    container.prepend(layer);
    setTimeout(() => layer.remove(), 5000);
  }

  /* ------------------------------------------------------------------ */
  /* Herramientas                                                        */
  /* ------------------------------------------------------------------ */

  function openTool(id) {
    const progress = ReadingService.getProgress();
    if (!progress) return;
    const tools = { ai: openAssistant, characters: openCharacters, alternate: openAlternate, playlist: openPlaylist };
    if (tools[id]) tools[id](progress);
  }

  function openAssistant(progress) {
    const { book, chapter } = progress;
    const user = AuthService.currentUser();
    let replyIndex = 0;

    Modal.open({
      eyebrow: 'Asistente Bookfun',
      title: 'Preguntale a la IA',
      note: 'Respuestas de demostración. El prototipo no integra un servicio de IA real.',
      content: html`
        <div class="chat" data-chat>
          <div class="chat__message chat__message--ai">
            Hola, ${user ? firstName(user.name) : 'lector'}. Estás en el capítulo ${chapter.number} de <em>${book.title}</em>, «${chapter.title}». ¿Qué querés entender mejor?
          </div>
        </div>
        <form class="input-row" data-chat-form>
          <label class="sr-only" for="chat-input">Tu pregunta</label>
          <input class="input" id="chat-input" type="text" placeholder="Ej.: ¿por qué toma esa decisión?" autocomplete="off" />
          <button type="submit" class="btn btn--primary btn--icon" aria-label="Enviar pregunta">${raw(Icon('send'))}</button>
        </form>`,
      onMount(box) {
        const form = $('[data-chat-form]', box);
        const input = $('#chat-input', box);
        const chat = $('[data-chat]', box);
        input.focus();
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const question = input.value.trim();
          if (!question) {
            Toast.show('Escribí una pregunta para la IA.', { type: 'info' });
            return;
          }
          const reply = ASSISTANT_REPLIES[replyIndex % ASSISTANT_REPLIES.length];
          replyIndex += 1;
          chat.insertAdjacentHTML('beforeend', String(html`
            <div class="chat__message chat__message--user">${question}</div>
            <div class="chat__message chat__message--ai">${reply}</div>`));
          input.value = '';
          box.scrollTop = box.scrollHeight;
        });
      },
    });
  }

  function openCharacters({ book }) {
    const characters = book.characters || [];
    Modal.open({
      eyebrow: 'Exploración',
      title: `Personajes de ${book.title}`,
      content: characters.length
        ? html`
          <div class="character-list accent-${book.accent}">
            ${characters.map(
              (c) => html`
                <div class="character">
                  <span class="character__avatar" aria-hidden="true">${c.name.charAt(0)}</span>
                  <div>
                    <span class="character__name">${c.name}</span>
                    <span class="character__role">${c.role}</span>
                    <p>${c.description}</p>
                  </div>
                </div>`
            )}
          </div>`
        : html`
          <div class="empty empty--compact">
            <span class="empty__icon">${raw(Icon('characters'))}</span>
            <h3>Sin fichas todavía</h3>
            <p>${book.web ? 'Este libro lo agregaste desde la web: las fichas de personajes se escriben para los títulos del catálogo.' : 'Todavía no cargamos los personajes de este libro.'}</p>
          </div>`,
    });
  }

  function openAlternate({ book, chapter }) {
    const sequence = StoryService.sequence(book);
    let ending = sequence.next();
    let count = 1;
    const endingMarkup = (e) => html`
      <span class="alternate__title">${e.generated ? 'Generado ahora' : 'Propuesta'} · ${e.title}</span>
      ${e.text}`;
    const savedLabel = () => {
      const n = StoryService.savedFor(book.id).length;
      return n ? `${n} guardado${n === 1 ? '' : 's'}` : 'Ninguno guardado';
    };

    Modal.open({
      eyebrow: 'Imaginá otro final',
      title: `Y si ${book.title} terminara distinto…`,
      note: 'Los finales se arman con los personajes y motivos del libro y cambian cada vez. Son ficción sobre ficción: la obra real termina como la escribió su autor.',
      content: html`
        <p class="muted text-sm alternate__context">Vas por «${chapter.title}». Cada propuesta es distinta de la anterior.</p>
        <div class="alternate accent-${book.accent}" data-alternate aria-live="polite">${endingMarkup(ending)}</div>
        <div class="modal__actions">
          <button type="button" class="btn btn--primary" data-alternate-next>${raw(Icon('refresh'))} Otro final</button>
          <button type="button" class="btn btn--secondary" data-alternate-save>${raw(Icon('bookmark'))} Guardar este</button>
          <span class="chip" data-alternate-count>${savedLabel()}</span>
        </div>`,
      onMount(box) {
        const panel = $('[data-alternate]', box);
        const counter = $('[data-alternate-count]', box);
        $('[data-alternate-next]', box).addEventListener('click', () => {
          ending = sequence.next();
          count += 1;
          panel.classList.remove('alternate--in');
          void panel.offsetWidth; // reinicia la animación
          panel.classList.add('alternate--in');
          panel.innerHTML = String(endingMarkup(ending));
        });
        $('[data-alternate-save]', box).addEventListener('click', () => {
          StoryService.save(book.id, ending);
          counter.textContent = savedLabel();
          Toast.show(`Final guardado: «${ending.title}».`);
        });
      },
    });
  }

  function openPlaylist({ book }) {
    const playlist = LibraryService.playlistFor(book);
    let unsubscribe = null;

    Modal.open({
      eyebrow: 'Banda sonora',
      title: 'Playlist inspirada en este libro',
      note: 'Los ambientes se sintetizan en tu navegador (Web Audio): no dependen de internet ni de licencias. Podés sumar tus propios .mp3 en assets/audio.',
      content: html`
        <div class="player" data-player>
          <button type="button" class="player__play" data-play aria-label="Reproducir" aria-pressed="false">${raw(Icon('play'))}</button>
          <div class="player__info">
            <span class="player__title">${playlist.title}</span>
            <span class="player__meta" data-player-meta>${playlist.description}</span>
          </div>
          <span class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </div>
        <label class="volume">
          ${raw(Icon('headphones'))}
          <input type="range" min="0" max="1" step="0.05" value="${AudioService.volume()}" data-volume aria-label="Volumen" />
        </label>
        <ul class="track-list" aria-label="Pistas">
          ${playlist.tracks.map(
            (track, i) => html`
              <li>
                <button type="button" class="track" data-track="${i}">
                  <span class="track__index">${i + 1}</span>
                  <span class="track__title">${track.title}<small>${presetLabel(track)}</small></span>
                  <span class="track__duration" data-track-time="${i}">${track.duration}</span>
                </button>
              </li>`
          )}
        </ul>`,
      onMount(box) {
        const player = $('[data-player]', box);
        const playBtn = $('[data-play]', box);
        const meta = $('[data-player-meta]', box);
        const volumeInput = $('[data-volume]', box);

        const paint = () => {
          const state = AudioService.getState();
          const mine = state.playlist && state.bookId === book.id;
          const playing = mine && state.playing;
          player.classList.toggle('player--playing', playing);
          playBtn.innerHTML = Icon(playing ? 'pause' : 'play');
          playBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
          playBtn.setAttribute('aria-pressed', String(playing));
          meta.textContent = playing ? `Sonando · ${state.track.title}` : playlist.description;
          $$('[data-track]', box).forEach((el) => el.classList.toggle('track--active', mine && Number(el.dataset.track) === state.index));
          $$('[data-track-time]', box).forEach((el) => {
            const i = Number(el.dataset.trackTime);
            el.textContent = mine && i === state.index && playing ? `${formatTime(state.elapsed)} / ${playlist.tracks[i].duration}` : playlist.tracks[i].duration;
          });
        };

        playBtn.addEventListener('click', () => AudioService.toggle(playlist, book.id));
        volumeInput.addEventListener('input', () => AudioService.setVolume(volumeInput.value));
        $$('[data-track]', box).forEach((el) => el.addEventListener('click', () => AudioService.select(Number(el.dataset.track), playlist, book.id)));
        paint();
        unsubscribe = AudioService.onChange(paint);
      },
      onClose() {
        if (unsubscribe) unsubscribe();
      },
    });
  }

  const PRESET_LABEL = { rain: 'Lluvia', wind: 'Viento', fire: 'Fuego', pad: 'Atmósfera', night: 'Noche', piano: 'Piano' };
  const presetLabel = (track) => (track.src ? 'Archivo' : PRESET_LABEL[track.preset] || 'Atmósfera');
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  BookFun.screens.ReadingScreen = { id: 'reading', title: 'Mi lectura', requiresAuth: true, render, mount, unmount };
})(window.BookFun);
