/**
 * BOOKFUN · LibraryService
 * Catálogo (18 obras de dominio público) + libros agregados desde la web (Open Library /
 * Wikisource), búsqueda, filtros, orden, favoritos y recomendaciones.
 */
(function (BookFun) {
  'use strict';

  const { STORAGE_KEYS } = BookFun.config;
  const { StorageService } = BookFun.services;
  const { normalizeText } = BookFun.utils.format;

  const WEB_KEY = 'bookfun.library.web';
  const listeners = new Set();
  const notify = () => Array.from(listeners).forEach((fn) => fn());

  const webBooks = () => StorageService.get(WEB_KEY, []);
  const saveWeb = (list) => {
    StorageService.set(WEB_KEY, list);
    notify();
  };

  const all = () => BookFun.data.books.concat(webBooks());
  const catalog = () => BookFun.data.books;
  const byId = (id) => all().find((book) => book.id === id) || null;
  const isWeb = (id) => webBooks().some((b) => b.id === id);

  const SORTERS = {
    recommended: (a, b) => (b.rating || 0) - (a.rating || 0),
    title: (a, b) => a.title.localeCompare(b.title, 'es'),
    author: (a, b) => a.author.localeCompare(b.author, 'es'),
    pages: (a, b) => a.pages - b.pages,
    recent: (a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''),
  };

  function search({ query = '', genre = 'all', sort = 'recommended' } = {}) {
    const q = normalizeText(query.trim());
    return all()
      .filter((book) => {
        const haystack = normalizeText(`${book.title} ${book.author} ${(book.tags || []).join(' ')}`);
        const matchesQuery = !q || haystack.includes(q);
        const matchesGenre = genre === 'all' || (book.genres || []).includes(genre);
        return matchesQuery && matchesGenre;
      })
      .sort(SORTERS[sort] || SORTERS.recommended);
  }

  /* Libros agregados desde la web */
  function addWebBook(book) {
    const list = webBooks().filter((b) => b.id !== book.id);
    saveWeb([...list, { ...book, web: true, addedAt: new Date().toISOString() }]);
    return byId(book.id);
  }

  function removeWebBook(id) {
    saveWeb(webBooks().filter((b) => b.id !== id));
    const favs = favorites();
    if (favs.includes(id)) StorageService.set(STORAGE_KEYS.FAVORITES, favs.filter((f) => f !== id));
  }

  /* Favoritos */
  const favorites = () => StorageService.get(STORAGE_KEYS.FAVORITES, []);
  const isFavorite = (id) => favorites().includes(id);

  function toggleFavorite(id) {
    const list = favorites();
    const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
    StorageService.set(STORAGE_KEYS.FAVORITES, next);
    return next.includes(id);
  }

  const favoriteBooks = () => favorites().map(byId).filter(Boolean);

  /**
   * Recomendaciones por afinidad: géneros del libro en curso (peso 10), géneros de los
   * favoritos (peso 4 por coincidencia), mismo autor (6), valoración como desempate.
   * Excluye el libro actual, los favoritos y los terminados (ya los conoce).
   */
  function recommendations(currentId, limit = 3, { exclude = [] } = {}) {
    const current = byId(currentId);
    const favs = favoriteBooks();
    const favGenres = favs.flatMap((b) => b.genres || []);
    const excluded = new Set([currentId, ...favs.map((b) => b.id), ...exclude]);

    const scored = all()
      .filter((book) => !excluded.has(book.id))
      .map((book) => {
        const genres = book.genres || [];
        const sharedCurrent = current ? genres.filter((g) => (current.genres || []).includes(g)) : [];
        const sharedFavs = genres.filter((g) => favGenres.includes(g));
        const sameAuthor = current && book.author === current.author ? 6 : 0;
        return { book, sharedCurrent, sharedFavs, score: sharedCurrent.length * 10 + sharedFavs.length * 4 + sameAuthor + (book.rating || 4) };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, limit).map(({ book, sharedCurrent, sharedFavs }) => {
      let reason = 'Elegido por lectores similares';
      if (current && book.author === current.author) reason = `Del mismo autor que ${current.title}`;
      else if (sharedCurrent.length) reason = `Por tu interés en ${BookFun.data.GENRE_LABEL[sharedCurrent[0]].toLowerCase()}`;
      else if (sharedFavs.length) reason = `Porque tus favoritos tienen ${BookFun.data.GENRE_LABEL[sharedFavs[0]].toLowerCase()}`;
      return { ...book, reason };
    });
  }

  const playlistFor = (book) => {
    const key = (book.genres || []).find((g) => BookFun.data.PLAYLISTS[g]) || 'ficcion';
    return BookFun.data.PLAYLISTS[key];
  };

  /** Totales del catálogo para la portada. */
  const totals = () => {
    const books = catalog();
    const genres = new Set(books.flatMap((b) => b.genres));
    return { books: books.length, pages: books.reduce((n, b) => n + b.pages, 0), genres: genres.size, authors: new Set(books.map((b) => b.author)).size };
  };

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  BookFun.services.LibraryService = {
    all,
    catalog,
    byId,
    isWeb,
    webBooks,
    addWebBook,
    removeWebBook,
    search,
    favorites,
    isFavorite,
    toggleFavorite,
    favoriteBooks,
    recommendations,
    playlistFor,
    totals,
    onChange,
  };
})(window.BookFun);
