/**
 * BOOKFUN · StorageService
 * Capa fina sobre localStorage. Si el navegador bloquea el almacenamiento
 * (modo privado, file:// en algunos navegadores), la app sigue funcionando
 * con un respaldo en memoria.
 */
(function (BookFun) {
  'use strict';

  const memoryFallback = new Map();

  const isAvailable = (() => {
    try {
      const probe = '__bookfun_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (error) {
      return false;
    }
  })();

  const get = (key, fallback = null) => {
    try {
      const rawValue = isAvailable ? window.localStorage.getItem(key) : memoryFallback.get(key);
      return rawValue ? JSON.parse(rawValue) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const set = (key, value) => {
    const serialized = JSON.stringify(value);
    try {
      if (isAvailable) window.localStorage.setItem(key, serialized);
      else memoryFallback.set(key, serialized);
      return true;
    } catch (error) {
      memoryFallback.set(key, serialized);
      return false;
    }
  };

  const remove = (key) => {
    try {
      if (isAvailable) window.localStorage.removeItem(key);
    } finally {
      memoryFallback.delete(key);
    }
  };

  BookFun.services.StorageService = { get, set, remove, isAvailable };
})(window.BookFun);
