/**
 * BOOKFUN · StreakService
 * Racha de lectura real (días consecutivos con lectura) con protector de racha.
 *
 *  - Cada vez que se pasa una página se registra el día (ReadingScreen → touch()).
 *  - La racha cuenta hacia atrás desde hoy; el día de hoy "no rompe" mientras no termine.
 *  - Protector de racha (1 disponible): si ayer no se leyó, se consume solo y ese día
 *    queda "congelado" (la llama se ve de hielo hasta que se lee hoy). Se recarga cada
 *    lunes. Misma idea que las apps de hábitos, pero transparente: se avisa cuándo se usó.
 *  - La primera vez se siembran 6 días de actividad de demostración para que el panel
 *    tenga algo que mostrar; todo lo demás es real y vive en localStorage.
 */
(function (BookFun) {
  'use strict';

  const { StorageService } = BookFun.services;

  const KEY = 'bookfun.streak.v1';
  const DEMO_BEST = 14;
  const LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const listeners = new Set();

  const iso = (date) => {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const shift = (isoDate, days) => {
    const [y, m, d] = isoDate.split('-').map(Number);
    return iso(new Date(y, m - 1, d + days));
  };
  const today = () => iso(new Date());

  /** Lunes de la semana de una fecha (semana L→D). */
  const weekStart = (isoDate) => {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const dow = (date.getDay() + 6) % 7; // 0 = lunes
    return iso(new Date(y, m - 1, d - dow));
  };

  const DEMO_PAGES = [18, 24, 9, 31, 14, 22];
  function seed() {
    const days = [];
    const pages = {};
    for (let i = 6; i >= 1; i -= 1) {
      const d = shift(today(), -i);
      days.push(d);
      pages[d] = DEMO_PAGES[6 - i];
    }
    return { days, pages, freezes: 1, frozen: [], grantedWeek: weekStart(today()), best: DEMO_BEST, seeded: true };
  }

  const read = () => {
    const stored = StorageService.get(KEY, null);
    if (stored && Array.isArray(stored.days)) return stored;
    const fresh = seed();
    StorageService.set(KEY, fresh);
    return fresh;
  };
  const write = (state) => {
    StorageService.set(KEY, state);
    Array.from(listeners).forEach((fn) => fn(getState()));
  };

  /** Recarga el protector cada lunes (si se usó). */
  function grantFreeze(state) {
    const thisWeek = weekStart(today());
    if (state.grantedWeek !== thisWeek) {
      state.grantedWeek = thisWeek;
      state.freezes = Math.max(state.freezes || 0, 1);
    }
    return state;
  }

  /** Registra lectura hoy (y cuántas páginas). */
  function touch(pages = 1) {
    const state = grantFreeze(read());
    const day = today();
    if (!state.days.includes(day)) {
      state.days.push(day);
      state.days = state.days.slice(-400);
    }
    state.pages = state.pages || {};
    state.pages[day] = (state.pages[day] || 0) + Math.max(0, Number(pages) || 0);
    const current = compute(state).current;
    state.best = Math.max(state.best || 0, current);
    write(state);
    return getState();
  }

  /**
   * Calcula la racha: días consecutivos hacia atrás desde ayer (hoy suma si ya se leyó).
   * Si falta ayer y hay protector, se consume automáticamente y ayer queda congelado.
   */
  function compute(state) {
    const set = new Set(state.days);
    const frozen = new Set(state.frozen || []);
    const t = today();
    let count = set.has(t) ? 1 : 0;
    let cursor = shift(t, -1);
    let usedFreezeNow = false;

    for (let i = 0; i < 400; i += 1) {
      if (set.has(cursor)) count += 1;
      else if (frozen.has(cursor)) { /* día congelado: no suma, no rompe */ }
      else if (cursor === shift(t, -1) && (state.freezes || 0) > 0 && count + hasHistoryBefore(set, cursor) > 0) {
        // ayer no se leyó: el protector salva la racha
        state.freezes -= 1;
        state.frozen = [...(state.frozen || []), cursor];
        state.freezeUsedAt = new Date().toISOString();
        frozen.add(cursor);
        usedFreezeNow = true;
      } else break;
      cursor = shift(cursor, -1);
    }
    return { current: count, usedFreezeNow };
  }

  const hasHistoryBefore = (set, isoDate) => (set.has(shift(isoDate, -1)) ? 1 : 0);

  function getState() {
    const state = grantFreeze(read());
    const before = JSON.stringify({ f: state.freezes, z: state.frozen });
    const { current } = compute(state);
    const after = JSON.stringify({ f: state.freezes, z: state.frozen });
    if (before !== after || state.best < current) {
      state.best = Math.max(state.best || 0, current);
      StorageService.set(KEY, state);
    }

    const t = today();
    const todayDone = state.days.includes(t);
    const yesterday = shift(t, -1);
    const frozenYesterday = (state.frozen || []).includes(yesterday);
    const start = weekStart(t);
    const pagesOf = (date) => (state.pages && state.pages[date]) || 0;
    const week = LABELS.map((label, i) => {
      const date = shift(start, i);
      return {
        label,
        date,
        done: state.days.includes(date),
        frozen: (state.frozen || []).includes(date),
        today: date === t,
        future: date > t,
        pages: pagesOf(date),
      };
    });
    // Últimos 7 días (para el gráfico de páginas), terminando hoy.
    const last7 = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = shift(t, -i);
      const [y, m, d] = date.split('-').map(Number);
      last7.push({ date, label: LABELS[(new Date(y, m - 1, d).getDay() + 6) % 7], pages: pagesOf(date), today: date === t });
    }
    const pagesInApp = Object.values(state.pages || {}).reduce((a, b) => a + b, 0);

    let mood = 'off';
    if (current > 0 && todayDone) mood = 'lit';
    else if (current > 0 && frozenYesterday) mood = 'frozen';
    else if (current > 0) mood = 'pending';

    return {
      current,
      best: Math.max(state.best || 0, current),
      todayDone,
      mood, // lit | pending | frozen | off
      freezes: state.freezes || 0,
      frozenYesterday,
      lastFreeze: state.frozen && state.frozen.length ? state.frozen[state.frozen.length - 1] : null,
      week,
      last7,
      pagesToday: pagesOf(t),
      pagesThisWeek: week.reduce((n, d) => n + d.pages, 0),
      pagesInApp,
      doneThisWeek: week.filter((d) => d.done).length,
      nextGrant: shift(start, 7),
    };
  }

  /** Mensaje humano para la tarjeta de racha. */
  function message(state) {
    if (state.mood === 'lit') return `Hoy ya leíste. Racha de ${state.current} ${state.current === 1 ? 'día' : 'días'}: mañana vale otra vez.`;
    if (state.mood === 'frozen') return 'Ayer no leíste y el protector salvó tu racha. Leé hoy para descongelarla.';
    if (state.mood === 'pending') return `Vas por ${state.current} ${state.current === 1 ? 'día' : 'días'}. Leé una página hoy para llegar a ${state.current + 1}.`;
    return 'Hoy es un buen día para empezar una racha: con una página alcanza.';
  }

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  BookFun.services.StreakService = { touch, getState, message, onChange, _iso: iso, _shift: shift };
})(window.BookFun);
