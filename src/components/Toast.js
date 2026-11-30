/**
 * BOOKFUN · Toast
 * Aviso breve y no bloqueante para confirmar acciones
 * ("comunicación transparente", guía · Sección).
 *
 * Uso: Toast.show('Progreso guardado · Página 97 de 142', { type: 'success' | 'info' })
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { Icon } = BookFun.components;

  let timer = null;

  function show(message, { type = 'success', duration = 2600 } = {}) {
    const root = document.getElementById('toast-root');
    if (!root) return;

    clearTimeout(timer);
    root.innerHTML = String(html`
      <div class="toast toast--${type}" role="status">
        ${raw(Icon(type === 'success' ? 'check' : 'info'))}
        <span>${message}</span>
      </div>`);

    timer = setTimeout(() => {
      root.innerHTML = '';
    }, duration);
  }

  BookFun.components.Toast = { show };
})(window.BookFun);
