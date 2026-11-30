/**
 * BOOKFUN · Modal
 * Panel compacto anclado arriba a la derecha (cerca del panel de herramientas).
 * Accesible: role="dialog", cierre con Escape, clic en el fondo o botón ×, y
 * devolución del foco al elemento que lo abrió.
 *
 * Uso:
 *   Modal.open({ eyebrow, title, content, note, className, onMount(box), onClose() })
 *   Modal.close()
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $ } = BookFun.utils.dom;
  const { Icon } = BookFun.components;

  const root = () => document.getElementById('modal-root');
  let lastFocused = null;
  let closeHandler = null;

  function close() {
    const container = root();
    if (!container || !container.firstChild) return;
    container.innerHTML = '';
    document.removeEventListener('keydown', onKeydown);
    if (typeof closeHandler === 'function') closeHandler();
    closeHandler = null;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    lastFocused = null;
  }

  function onKeydown(event) {
    if (event.key === 'Escape') close();
  }

  function open({ eyebrow = '', title, content = '', note = '', className = '', onMount, onClose } = {}) {
    close();
    lastFocused = document.activeElement;
    closeHandler = onClose || null;

    const markup = html`
      <div class="modal ${className.includes('finish') ? 'modal--center' : ''}" data-modal-backdrop>
        <div class="modal__box ${className}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal__header">
            <div>
              ${eyebrow ? html`<div class="eyebrow">${eyebrow}</div>` : ''}
              <h2 id="modal-title">${title}</h2>
            </div>
            <button type="button" class="modal__close" data-modal-close aria-label="Cerrar">${raw(Icon('close'))}</button>
          </div>
          <div class="modal__body">${content}</div>
          ${note ? html`<div class="modal__note">${raw(Icon('info'))}<span>${note}</span></div>` : ''}
        </div>
      </div>`;

    const container = root();
    container.innerHTML = String(markup);

    const backdrop = $('[data-modal-backdrop]', container);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });
    $('[data-modal-close]', container).addEventListener('click', close);
    document.addEventListener('keydown', onKeydown);

    const box = $('.modal__box', container);
    if (typeof onMount === 'function') onMount(box);
    $('[data-modal-close]', container).focus();
    return box;
  }

  const isOpen = () => Boolean(root() && root().firstChild);

  BookFun.components.Modal = { open, close, isOpen };
})(window.BookFun);
