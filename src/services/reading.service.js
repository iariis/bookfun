/**
 * BOOKFUN · ReadingService
 * Única fuente de verdad del progreso de lectura (1.8 → Persistencia local).
 * - Lectura actual: { bookId, page, startedAt, updatedAt }
 * - Libros terminados: [{ bookId, finishedAt, pages }]
 * - Calcula porcentaje, capítulo y tiempo restante para Dashboard y Mi lectura.
 */
(function (BookFun) {
  'use strict';

  const { STORAGE_KEYS } = BookFun.config;
  const { StorageService, LibraryService, TextService } = BookFun.services;
  const { percent, clamp, minutes } = BookFun.utils.format;

  const MINUTES_PER_PAGE = 2.2;
  const FINISHED_KEY = 'bookfun.finished';
  const listeners = new Set();

  const read = () => StorageService.get(STORAGE_KEYS.READING, null);
  const write = (state) => {
    StorageService.set(STORAGE_KEYS.READING, state);
    listeners.forEach((fn) => fn(state));
  };

  const hasCurrent = () => {
    const state = read();
    return Boolean(state && LibraryService.byId(state.bookId));
  };

  /** Empieza (o retoma) un libro. Si ya era la lectura actual, conserva la página. */
  function start(bookId, page) {
    const book = LibraryService.byId(bookId);
    if (!book) return null;
    const state = read();
    const same = state && state.bookId === bookId;
    const keepPage = same ? state.page : 1;
    const next = clamp(Math.round(Number(page) || keepPage || 1), 1, book.pages);
    write({ bookId, page: next, startedAt: same ? state.startedAt : new Date().toISOString(), updatedAt: new Date().toISOString(), celebrated: same ? state.celebrated : false });
    return getProgress();
  }

  function setPage(page) {
    const state = read();
    if (!state) return null;
    const book = LibraryService.byId(state.bookId);
    const next = clamp(Math.round(Number(page) || 1), 1, book.pages);
    write({ ...state, page: next, updatedAt: new Date().toISOString() });
    return getProgress();
  }

  const nextPage = () => {
    const p = getProgress();
    return p ? setPage(p.page + 1) : null;
  };
  const prevPage = () => {
    const p = getProgress();
    return p ? setPage(p.page - 1) : null;
  };

  /* ---------- Terminados ---------- */
  const finished = () => StorageService.get(FINISHED_KEY, []);
  const isFinished = (bookId) => finished().some((f) => f.bookId === bookId);

  /** Registra el libro actual como terminado (una sola vez) y marca la celebración. */
  function markFinished() {
    const state = read();
    if (!state) return null;
    const book = LibraryService.byId(state.bookId);
    if (!isFinished(book.id)) {
      StorageService.set(FINISHED_KEY, [...finished(), { bookId: book.id, finishedAt: new Date().toISOString(), pages: book.pages }]);
    }
    write({ ...state, celebrated: true });
    return getProgress();
  }

  const finishedBooks = () => finished().map((f) => ({ ...f, book: LibraryService.byId(f.bookId) })).filter((f) => f.book);

  const clear = () => StorageService.remove(STORAGE_KEYS.READING);

  function getProgress() {
    const state = read();
    if (!state) return null;
    const book = LibraryService.byId(state.bookId);
    if (!book) return null;

    const page = clamp(Number(state.page) || 1, 1, book.pages);
    const chapters = TextService.chaptersOf(book);
    const chapter = chapters.find((c) => page >= c.from && page <= c.to) || chapters[chapters.length - 1];
    const value = percent(page, book.pages);
    const remaining = Math.max(0, Math.round((book.pages - page) * MINUTES_PER_PAGE));

    return {
      book,
      page,
      totalPages: book.pages,
      percent: value,
      chapter,
      chapterIndex: chapter.number,
      chapterCount: chapters.length,
      pagesLeft: book.pages - page,
      remainingLabel: minutes(remaining),
      isFirstPage: page <= 1,
      isLastPage: page >= book.pages,
      isFinished: page >= book.pages,
      celebrated: Boolean(state.celebrated),
      status: page >= book.pages ? 'Terminado' : 'En curso',
      source: TextService.sourceOf(book),
    };
  }

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  BookFun.services.ReadingService = {
    hasCurrent,
    start,
    setPage,
    nextPage,
    prevPage,
    clear,
    getProgress,
    markFinished,
    isFinished,
    finished,
    finishedBooks,
    chaptersOf: TextService.chaptersOf,
    onChange,
  };
})(window.BookFun);
