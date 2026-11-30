/**
 * BOOKFUN · ThemeService
 * Modo claro / oscuro. Respeta la preferencia del sistema hasta que la
 * persona elige una; la elección se guarda en el navegador.
 */
(function (BookFun) {
  'use strict';

  const { STORAGE_KEYS } = BookFun.config;
  const { StorageService } = BookFun.services;

  const THEMES = ['light', 'dark'];
  const listeners = new Set();

  const systemTheme = () =>
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

  const current = () => document.documentElement.getAttribute('data-theme') || 'light';

  function apply(theme, { persist = true } = {}) {
    const next = THEMES.includes(theme) ? theme : 'light';
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#191630' : '#F7F5FD');
    if (persist) StorageService.set(STORAGE_KEYS.THEME, next);
    listeners.forEach((fn) => fn(next));
    return next;
  }

  const toggle = () => apply(current() === 'dark' ? 'light' : 'dark');

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  function init() {
    const saved = StorageService.get(STORAGE_KEYS.THEME, null);
    apply(saved || systemTheme(), { persist: false });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
        // Solo seguimos al sistema si la persona no eligió un tema.
        if (!StorageService.get(STORAGE_KEYS.THEME, null)) apply(event.matches ? 'dark' : 'light', { persist: false });
      });
    }
  }

  BookFun.services.ThemeService = { init, apply, toggle, current, onChange, THEMES };
})(window.BookFun);
