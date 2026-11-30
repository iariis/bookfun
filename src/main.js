/**
 * BOOKFUN · Punto de entrada
 *
 * Recorrido principal (evaluado):  Inicio → Dashboard → Mi lectura
 * Pantallas de apoyo:              Acceso · Explorar libros · Libro · Perfil
 *
 * Acá se inicializa el tema, el overlay de grilla, el router y los
 * comportamientos globales (tema y favoritos por delegación), y se dispara
 * la intro la primera vez en la sesión.
 */
(function (BookFun) {
  'use strict';

  const { ROUTES } = BookFun.config;
  const { ThemeService, LibraryService } = BookFun.services;
  const { ThemeToggle, Toast, Intro } = BookFun.components;
  const { HomeScreen, AuthScreen, DashboardScreen, ReadingScreen, CatalogScreen, BookDetailScreen, ProfileScreen } = BookFun.screens;

  ThemeService.init();

  document.addEventListener('DOMContentLoaded', () => {
    BookFun.utils.gridOverlay.init();

    BookFun.router.init({
      root: document.getElementById('app'),
      routes: {
        [ROUTES.HOME]: HomeScreen,
        [ROUTES.AUTH]: AuthScreen,
        [ROUTES.DASHBOARD]: DashboardScreen,
        [ROUTES.READING]: ReadingScreen,
        [ROUTES.CATALOG]: CatalogScreen,
        [ROUTES.BOOK]: BookDetailScreen,
        [ROUTES.PROFILE]: ProfileScreen,
      },
    });

    // Tema: cualquier conmutador, en cualquier pantalla.
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-theme-set]');
      if (!btn) return;
      ThemeService.apply(btn.dataset.themeSet);
    });
    ThemeService.onChange(ThemeToggle.sync);

    // Favoritos: botones de corazón en tarjetas y detalle.
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-fav]');
      if (!btn) return;
      event.preventDefault();
      const id = btn.dataset.fav;
      const book = LibraryService.byId(id);
      const on = LibraryService.toggleFavorite(id);
      document.querySelectorAll(`[data-fav="${id}"]`).forEach((el) => {
        el.setAttribute('aria-pressed', String(on));
        el.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Guardar en favoritos');
        el.classList.toggle('icon-btn--active', on && el.classList.contains('icon-btn'));
        const label = el.querySelector('[data-fav-label]');
        if (label) label.textContent = on ? 'En favoritos' : 'Guardar en favoritos';
      });
      Toast.show(on ? `${book.title} guardado en favoritos.` : `${book.title} quitado de favoritos.`, { type: on ? 'success' : 'info' });
      // En Perfil, la lista de favoritos se actualiza al quitar.
      if (!on && BookFun.router.current() && BookFun.router.current().id === 'profile') BookFun.router.refresh();
    });

    if (Intro.shouldPlay()) Intro.play();
  });
})(window.BookFun);
