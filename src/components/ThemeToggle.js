/**
 * BOOKFUN · ThemeToggle
 * Conmutador claro / oscuro (segmentado, con ambos estados visibles).
 * Se enlaza una sola vez por delegación en main.js.
 *
 * Uso: ThemeToggle({ compact: false })
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { Icon } = BookFun.components;
  const { ThemeService } = BookFun.services;

  function ThemeToggle({ className = '', wide = false } = {}) {
    const current = ThemeService.current();
    const opt = (theme, icon, label, short) => html`
      <button type="button" class="theme-toggle__opt" data-theme-set="${theme}" aria-pressed="${current === theme}" aria-label="${label}" title="${label}">
        ${raw(Icon(icon))}<span>${short}</span>
      </button>`;

    return html`
      <div class="theme-toggle ${wide ? 'theme-toggle--wide' : ''} ${className}" role="group" aria-label="Tema de la interfaz">
        ${opt('light', 'sun', 'Modo claro', 'Claro')}
        ${opt('dark', 'moon', 'Modo oscuro', 'Oscuro')}
      </div>`;
  }

  /** Mantiene sincronizados todos los conmutadores visibles. */
  function sync(theme) {
    document.querySelectorAll('[data-theme-set]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.themeSet === theme));
    });
  }

  BookFun.components.ThemeToggle = Object.assign(ThemeToggle, { sync });
})(window.BookFun);
