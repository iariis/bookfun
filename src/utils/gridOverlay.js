/**
 * BOOKFUN · Overlay de grilla
 * Tecla G: muestra/oculta la retícula de 12 columnas sobre cada .page-container.
 * Herramienta de revisión de diseño: sirve para verificar que cada bloque
 * respeta la grilla y los canales (24px).
 */
(function (BookFun) {
  'use strict';

  let enabled = false;
  let badge = null;

  function paint() {
    document.querySelectorAll('.grid-overlay').forEach((el) => el.remove());
    if (badge) {
      badge.remove();
      badge = null;
    }
    if (!enabled) return;

    document.querySelectorAll('.page-container').forEach((container) => {
      const overlay = document.createElement('div');
      overlay.className = 'grid-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = '<span></span>'.repeat(12);
      container.appendChild(overlay);
    });

    badge = document.createElement('div');
    badge.className = 'grid-overlay__badge';
    badge.textContent = 'GRILLA 12 COL · CANAL 24PX · G PARA OCULTAR';
    document.body.appendChild(badge);
  }

  function toggle() {
    enabled = !enabled;
    paint();
    return enabled;
  }

  function init() {
    document.addEventListener('keydown', (event) => {
      const tag = (event.target && event.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'g' || event.key === 'G') toggle();
    });
  }

  BookFun.utils.gridOverlay = { init, toggle, paint, isEnabled: () => enabled };
})(window.BookFun);
