/**
 * BOOKFUN · Configuración y espacio de nombres global.
 *
 * Como el prototipo se abre directamente desde el disco (file://),
 * no usamos módulos ES. Cada archivo registra lo suyo dentro de
 * `window.BookFun`, siguiendo la misma separación de carpetas de un
 * proyecto con bundler: config, utils, data, services, components, screens.
 */
(function (global) {
  'use strict';

  const BookFun = {
    config: {},
    utils: {},
    data: {},
    services: {},
    components: {},
    screens: {},
  };

  /**
   * Rutas (hash routing → funciona sin servidor).
   * Recorrido principal evaluado: INICIO → DASHBOARD → READING.
   * Pantallas de apoyo: AUTH (acceso, parte de "Inicio: acceso y bienvenida"),
   * CATALOG + BOOK (elegir qué leer) y PROFILE (cuenta).
   */
  BookFun.config.ROUTES = Object.freeze({
    HOME: 'inicio',
    AUTH: 'acceso',
    DASHBOARD: 'dashboard',
    READING: 'lectura',
    CATALOG: 'explorar',
    BOOK: 'libro',
    PROFILE: 'perfil',
  });

  /** Claves de persistencia local (datos de demostración, solo en este navegador). */
  BookFun.config.STORAGE_KEYS = Object.freeze({
    USERS: 'bookfun.users',
    SESSION: 'bookfun.session',
    READING: 'bookfun.reading',
    FAVORITES: 'bookfun.favorites',
    THEME: 'bookfun.theme',
    INTRO_SEEN: 'bookfun.intro.seen',
  });

  BookFun.config.APP = Object.freeze({
    name: 'BOOKFUN',
    tagline: 'Convertimos la lectura en entretenimiento.',
    minPasswordLength: 6,
  });

  global.BookFun = BookFun;
})(window);
