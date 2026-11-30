/**
 * BOOKFUN · Flame
 * Fueguito de la racha, dibujado en SVG y animado con CSS (sin imágenes):
 *   - lit      → llama encendida, con parpadeo y brillo (hoy ya leíste)
 *   - pending  → llama encendida pero baja (la racha sigue viva, falta leer hoy)
 *   - frozen   → llama de hielo, quieta, con escarcha (el protector salvó la racha)
 *   - off      → llama apagada (sin racha)
 *
 * Uso: Flame({ mood: 'lit', size: 96 }) · FlameDot({ mood }) para la semana.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;

  let uid = 0;

  function Flame({ mood = 'lit', size = 96, className = '' } = {}) {
    const id = `fl-${++uid}`;
    return html`
      <span class="flame flame--${mood} ${className}" style="--flame-size:${size}px" aria-hidden="true">
        <span class="flame__glow"></span>
        ${raw(`
        <svg class="flame__svg" viewBox="0 0 96 112" fill="none">
          <defs>
            <linearGradient id="${id}-outer" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--flame-outer-top)"/>
              <stop offset="1" stop-color="var(--flame-outer-bottom)"/>
            </linearGradient>
            <linearGradient id="${id}-inner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--flame-inner-top)"/>
              <stop offset="1" stop-color="var(--flame-inner-bottom)"/>
            </linearGradient>
          </defs>
          <g class="flame__outer">
            <path fill="url(#${id}-outer)" d="M48 6c3 14 15 20 21 33 7 15 2 36-9 48-5 6-10 10-12 19-3-9-8-13-13-19C24 75 19 54 26 39c3-7 9-12 12-18 2 5 6 8 10 11 2-9-3-18 0-26z"/>
          </g>
          <g class="flame__mid">
            <path fill="var(--flame-mid)" opacity=".85" d="M48 34c3 9 11 13 14 22 4 11 0 24-7 31-3 3-6 6-7 11-2-5-5-8-8-11-7-7-10-20-6-31 2-5 6-8 8-12 1 3 3 5 6 7 1-6-2-11 0-17z"/>
          </g>
          <g class="flame__inner">
            <path fill="url(#${id}-inner)" d="M48 58c2 6 7 9 9 15 2 7-1 15-5 19-2 2-3 4-4 7-1-3-2-5-4-7-4-4-7-12-5-19 1-3 3-5 5-7 1 2 2 3 4 4 0-4-1-8 0-12z"/>
          </g>
          <g class="flame__frost">
            <path stroke="var(--flame-frost)" stroke-width="2.4" stroke-linecap="round" d="M30 44l-8-4M30 44l-2-8M30 44l-8 3"/>
            <path stroke="var(--flame-frost)" stroke-width="2.4" stroke-linecap="round" d="M70 56l8-5M70 56l1-9M70 56l8 2"/>
            <path stroke="var(--flame-frost)" stroke-width="2.2" stroke-linecap="round" d="M40 20l-5-6M40 20l-7 1"/>
            <circle cx="24" cy="70" r="2.4" fill="var(--flame-frost)"/>
            <circle cx="74" cy="34" r="2" fill="var(--flame-frost)"/>
            <circle cx="56" cy="14" r="1.8" fill="var(--flame-frost)"/>
          </g>
          <g class="flame__sparks">
            <circle cx="22" cy="40" r="2"/>
            <circle cx="76" cy="52" r="1.6"/>
            <circle cx="64" cy="18" r="1.7"/>
          </g>
        </svg>`)}
      </span>`;
  }

  /** Versión mínima para la semana (18px). */
  function FlameDot({ mood = 'lit' } = {}) {
    return raw(`
      <svg class="flame-dot flame-dot--${mood}" viewBox="0 0 24 28" aria-hidden="true" focusable="false">
        <path class="flame-dot__outer" d="M12 2c1 4 4 5.5 5.5 9 1.8 4-0.2 9.5-3 12.5-1.2 1.3-2 2.3-2.5 4.5-.6-2.2-1.5-3.2-2.7-4.5C6.3 20.5 4.5 15 6.3 11 7 9 8.6 7.7 9.4 6.1c.5 1.3 1.4 2.2 2.4 3 .5-2.5-.7-4.8.2-7.1z"/>
        <path class="flame-dot__inner" d="M12 14c.6 1.7 2 2.6 2.4 4.4.5 2-.3 4.2-1.3 5.3-.5.5-.8 1-1.1 1.9-.3-.9-.6-1.4-1.1-1.9-1-1.1-1.9-3.3-1.3-5.3.3-1 .9-1.6 1.3-2.2.3.6.6.9 1.1 1.2 0-1.1-.3-2.1 0-3.4z"/>
      </svg>`);
  }

  BookFun.components.Flame = Flame;
  BookFun.components.FlameDot = FlameDot;
})(window.BookFun);
