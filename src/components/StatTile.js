/**
 * BOOKFUN · StatTile
 * Bloque de indicador: icono con acento pastel + etiqueta + valor + detalle.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { Icon } = BookFun.components;
  const { number } = BookFun.utils.format;

  function StatTile({ icon = 'stats', accent = 'lavanda', label, value, detail = '', format = '' }) {
    const displayValue = format === 'number' ? number(value) : value;
    return html`
      <div class="stat-tile accent-${accent}">
        <span class="stat-tile__icon">${raw(Icon(icon))}</span>
        <span class="stat-tile__label">${label}</span>
        <strong class="stat-tile__value">${displayValue}</strong>
        ${detail ? html`<span class="stat-tile__detail">${detail}</span>` : ''}
      </div>`;
  }

  BookFun.components.StatTile = StatTile;
})(window.BookFun);
