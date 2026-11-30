/**
 * BOOKFUN · StreakWeek
 * Semana de lectura (L→D): cada día completado muestra un fueguito; un día
 * salvado por el protector muestra el copo de hielo; el día en curso lleva un
 * anillo punteado; los días futuros quedan apagados.
 *
 * Uso: StreakWeek({ week: StreakService.getState().week })
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { Icon, FlameDot } = BookFun.components;

  const DAY_NAMES = { L: 'lunes', M: 'martes', X: 'miércoles', J: 'jueves', V: 'viernes', S: 'sábado', D: 'domingo' };

  function StreakWeek({ week = [] }) {
    return html`
      <ul class="streak-week" aria-label="Días de lectura de esta semana">
        ${week.map((day) => {
          const state = day.done ? 'done' : day.frozen ? 'frozen' : day.future ? 'future' : day.today ? 'today' : 'missed';
          return html`
            <li class="streak-day streak-day--${state} ${day.today ? 'streak-day--is-today' : ''}" title="${day.pages ? `${day.pages} páginas` : ''}">
              <span class="streak-day__dot" aria-hidden="true">
                ${day.done ? FlameDot({ mood: 'lit' }) : day.frozen ? raw(Icon('snowflake', { size: 14 })) : day.label}
              </span>
              <span class="streak-day__label" aria-hidden="true">${day.label}</span>
              <span class="sr-only">${DAY_NAMES[day.label] || day.label}: ${day.done ? `leíste ${day.pages || ''} páginas` : day.frozen ? 'congelado por el protector' : day.future ? 'todavía no' : day.today ? 'pendiente' : 'sin lectura'}</span>
            </li>`;
        })}
      </ul>`;
  }

  BookFun.components.StreakWeek = StreakWeek;
})(window.BookFun);
