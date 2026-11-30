/**
 * BOOKFUN · Tour (tutorial de bienvenida)
 * Recorrido guiado con foco sobre elementos reales de la interfaz ("coach marks"):
 * un recorte luminoso sobre el objetivo + una tarjeta con el paso, su número y
 * los controles Anterior / Siguiente / Omitir. Se muestra una vez (primer Dashboard)
 * y se puede repetir desde Perfil. Accesible: role="dialog", Escape para salir,
 * flechas para avanzar, foco en el botón principal.
 *
 * Uso: Tour.start([{ target: '[data-tour="current"]', title, text, placement: 'bottom' }])
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $ } = BookFun.utils.dom;
  const { Icon } = BookFun.components;
  const { StorageService } = BookFun.services;

  const SEEN_KEY = 'bookfun.tour.seen.v2'; // { dashboard: true, catalog: true, ... }
  const PAD = 10;

  let steps = [];
  let index = 0;
  let root = null;
  let onDone = null;
  let lastFocused = null;
  let currentId = null;
  let pendingTimer = null;

  const seenMap = () => StorageService.get(SEEN_KEY, {}) || {};
  /** ¿Ya se vio el tutorial de esa pantalla? Sin argumento: ¿se vio el del Dashboard? */
  const seen = (id = 'dashboard') => seenMap()[id] === true;
  const markSeen = (id) => {
    if (!id) return;
    StorageService.set(SEEN_KEY, { ...seenMap(), [id]: true });
  };
  /** Olvida todos los tutoriales (para volver a verlos pantalla por pantalla). */
  const reset = () => StorageService.set(SEEN_KEY, {});
  const seenCount = () => Object.keys(seenMap()).length;

  function targetRect(step) {
    const el = step.target ? document.querySelector(step.target) : null;
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const r = el.getBoundingClientRect();
    return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
  }

  function position(card, spot, rect, placement) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const gap = 16;

    if (!rect) {
      spot.style.display = 'none';
      card.style.top = `${Math.max(16, vh / 2 - ch / 2)}px`;
      card.style.left = `${Math.max(16, vw / 2 - cw / 2)}px`;
      return;
    }
    spot.style.display = 'block';
    spot.style.top = `${rect.top}px`;
    spot.style.left = `${rect.left}px`;
    spot.style.width = `${rect.width}px`;
    spot.style.height = `${rect.height}px`;

    let top;
    let left = rect.left;
    const fitsBelow = rect.top + rect.height + gap + ch < vh;
    const fitsAbove = rect.top - gap - ch > 0;
    const where = placement === 'top' && fitsAbove ? 'top' : fitsBelow ? 'bottom' : fitsAbove ? 'top' : 'bottom';
    top = where === 'bottom' ? rect.top + rect.height + gap : rect.top - gap - ch;
    if (placement === 'right' && rect.left + rect.width + gap + cw < vw) {
      left = rect.left + rect.width + gap;
      top = Math.max(16, Math.min(vh - ch - 16, rect.top));
    }
    left = Math.max(16, Math.min(vw - cw - 16, left));
    top = Math.max(16, Math.min(vh - ch - 16, top));
    card.style.top = `${top}px`;
    card.style.left = `${left}px`;
  }

  function renderStep() {
    const step = steps[index];
    const card = $('[data-tour-card]', root);
    const spot = $('[data-tour-spot]', root);
    const last = index === steps.length - 1;

    card.innerHTML = String(html`
      <div class="tour__head">
        <span class="chip chip--primary">Paso ${index + 1} de ${steps.length}</span>
        <button type="button" class="tour__close" data-tour-skip aria-label="Omitir tutorial">${raw(Icon('close'))}</button>
      </div>
      <h2 class="tour__title" id="tour-title">${step.title}</h2>
      <p class="tour__text">${step.text}</p>
      <div class="tour__dots" aria-hidden="true">${steps.map((_, i) => html`<i class="${i === index ? 'is-on' : ''}"></i>`)}</div>
      <div class="tour__actions">
        <button type="button" class="btn btn--ghost btn--sm" data-tour-skip>Omitir</button>
        <span class="tour__spacer"></span>
        ${index > 0 ? html`<button type="button" class="btn btn--secondary btn--sm" data-tour-prev>${raw(Icon('arrow-left'))} Anterior</button>` : ''}
        <button type="button" class="btn btn--primary btn--sm" data-tour-next>${last ? '¡Listo!' : 'Siguiente'} ${raw(Icon(last ? 'check' : 'arrow-right'))}</button>
      </div>`);

    $('[data-tour-next]', card).addEventListener('click', () => (last ? finish() : go(index + 1)));
    const prev = $('[data-tour-prev]', card);
    if (prev) prev.addEventListener('click', () => go(index - 1));
    card.querySelectorAll('[data-tour-skip]').forEach((b) => b.addEventListener('click', finish));

    // Dos pasadas: la primera para medir la tarjeta, la segunda tras el scroll suave.
    const place = () => position(card, spot, targetRect(step), step.placement);
    place();
    setTimeout(place, 320);
    $('[data-tour-next]', card).focus();
  }

  function go(i) {
    index = Math.max(0, Math.min(steps.length - 1, i));
    renderStep();
  }

  function onKey(event) {
    if (event.key === 'Escape') finish();
    if (event.key === 'ArrowRight') (index === steps.length - 1 ? finish() : go(index + 1));
    if (event.key === 'ArrowLeft') go(index - 1);
  }

  const reposition = () => {
    if (root) position($('[data-tour-card]', root), $('[data-tour-spot]', root), targetRect(steps[index]), steps[index].placement);
  };

  function finish() {
    if (!root) return;
    markSeen(currentId);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', reposition);
    window.removeEventListener('scroll', reposition, true);
    root.classList.add('tour--leave');
    const node = root;
    root = null;
    setTimeout(() => node.remove(), 260);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
    if (typeof onDone === 'function') onDone();
  }

  function start(list, { onFinish, id = 'dashboard' } = {}) {
    if (!list || !list.length) return;
    if (root) finish();
    // Solo pasos cuyo objetivo existe en la pantalla (los demás se omiten en silencio).
    steps = list.filter((s) => !s.target || document.querySelector(s.target));
    if (!steps.length) return;
    index = 0;
    currentId = id;
    onDone = onFinish || null;
    lastFocused = document.activeElement;

    root = document.createElement('div');
    root.className = 'tour';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'tour-title');
    root.innerHTML = '<div class="tour__spot" data-tour-spot></div><div class="tour__card" data-tour-card></div>';
    document.body.appendChild(root);

    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    renderStep();
  }

  const isOpen = () => Boolean(root);

  /**
   * Arranca el tutorial de una pantalla la primera vez que se la visita (con una pausa
   * para que termine de pintarse). Si la pantalla cambia antes, se cancela.
   */
  function maybeStart(id, stepsFactory, { delay = 650 } = {}) {
    clearTimeout(pendingTimer);
    if (seen(id) || isOpen()) return;
    if (BookFun.components.Modal && BookFun.components.Modal.isOpen()) return;
    pendingTimer = setTimeout(() => {
      const screen = BookFun.router.current();
      if (!screen || screen.id !== id) return;
      if (document.querySelector('.intro')) {
        pendingTimer = setTimeout(() => maybeStart(id, stepsFactory, { delay: 400 }), 1200);
        return;
      }
      start(typeof stepsFactory === 'function' ? stepsFactory() : stepsFactory, { id });
    }, delay);
  }

  const cancelPending = () => clearTimeout(pendingTimer);

  BookFun.components.Tour = { start, finish, seen, seenCount, reset, maybeStart, cancelPending, isOpen, SEEN_KEY };
})(window.BookFun);
