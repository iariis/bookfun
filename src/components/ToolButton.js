/**
 * BOOKFUN · ToolButton
 * Acceso a una herramienta complementaria del panel de Mi lectura.
 * Icono con acento pastel + etiqueta + descripción breve.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { Icon } = BookFun.components;

  function ToolButton({ id, icon, accent = 'lavanda', label, hint }) {
    return html`
      <button type="button" class="tool-button accent-${accent}" data-tool="${id}" aria-haspopup="dialog">
        <span class="tool-button__icon">${raw(Icon(icon))}</span>
        <span>
          <span class="tool-button__label">${label}</span>
          <span class="tool-button__hint">${hint}</span>
        </span>
        <span class="tool-button__chevron">${raw(Icon('chevron'))}</span>
      </button>`;
  }

  BookFun.components.ToolButton = ToolButton;
})(window.BookFun);
