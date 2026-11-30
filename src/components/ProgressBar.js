/**
 * BOOKFUN · ProgressBar
 * Indicador de progreso accesible (role="progressbar").
 *
 * Uso: ProgressBar({ value: 68, label: 'Progreso', detail: '96 de 142 páginas', thin: false })
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;

  function ProgressBar({ value = 0, label = 'Progreso', detail = '', thin = false, id = '' } = {}) {
    const safe = Math.min(100, Math.max(0, Math.round(value)));
    const idAttr = id ? raw(`data-progress="${id}"`) : '';
    return html`
      <div class="progress ${thin ? 'progress--thin' : ''}" ${idAttr}>
        <div class="progress__label">
          <span>${label}${detail ? ` · ${detail}` : ''}</span>
          <span class="progress__value" data-progress-value>${safe}%</span>
        </div>
        <div class="progress__track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${safe}">
          <div class="progress__fill" data-progress-fill style="width: ${safe}%"></div>
        </div>
      </div>`;
  }

  BookFun.components.ProgressBar = ProgressBar;
})(window.BookFun);
