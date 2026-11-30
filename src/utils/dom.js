/**
 * BOOKFUN · Utilidades de DOM.
 * Helpers mínimos para renderizar plantillas de texto y enlazar eventos.
 */
(function (BookFun) {
  'use strict';

  /** Atajo para querySelector. */
  const $ = (selector, scope = document) => scope.querySelector(selector);

  /** Atajo para querySelectorAll como array. */
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /** Escapa texto para insertarlo en HTML de forma segura. */
  const escapeHtml = (value) =>
    String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  /**
   * Marca una cadena como HTML seguro (no se vuelve a escapar).
   * Devuelve un objeto String para que siga funcionando en innerHTML y
   * en concatenaciones comunes.
   */
  const markSafe = (str) => {
    const safe = new String(str); // eslint-disable-line no-new-wrappers
    safe.__raw = true;
    safe.value = str;
    return safe;
  };

  const raw = (value) => markSafe(String(value));

  const toPiece = (value) => {
    if (value === null || value === undefined || value === false) return '';
    if (Array.isArray(value)) return value.map(toPiece).join('');
    if (value && value.__raw) return value.value;
    return escapeHtml(value);
  };

  /**
   * Template tag: `html\`...\`` escapa automáticamente las interpolaciones
   * salvo que sean resultado de otro `html\`...\`` o estén marcadas con `raw()`.
   */
  const html = (strings, ...values) =>
    markSafe(strings.reduce((out, str, i) => out + toPiece(values[i - 1]) + str));

  /** Reemplaza el contenido de un contenedor. */
  const render = (container, markup) => {
    container.innerHTML = String(markup);
    return container;
  };

  /** Enlaza un evento a todos los elementos que coinciden con el selector. */
  const on = (scope, selector, eventName, handler) => {
    $$(selector, scope).forEach((el) => el.addEventListener(eventName, handler));
  };

  BookFun.utils.dom = { $, $$, html, raw, render, on, escapeHtml };
})(window.BookFun);
