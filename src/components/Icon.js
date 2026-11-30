/**
 * BOOKFUN · Icon
 * Set de iconos propio, estilo duotono: un trazo de 1.75px con terminaciones
 * redondeadas + una forma de relleno al 22% (clase .ico-fill) que da
 * volumen y color sin perder legibilidad a 20px.
 *
 * Todos están dibujados en una retícula de 24×24 y comparten el mismo peso
 * óptico. Se acompañan siempre de una etiqueta textual.
 *
 * Uso: Icon('reading') → string SVG
 */
(function (BookFun) {
  'use strict';

  /**
   * fill: formas de relleno (duotono)   stroke: trazos
   * solid: icono completamente relleno (play/pause)
   */
  const ICONS = {
    /* --- Navegación --- */
    home: {
      fill: '<path d="M5.5 11.2 12 5.5l6.5 5.7V20h-13z"/>',
      stroke: '<path d="M3.5 12.4 12 5l8.5 7.4"/><path d="M5.5 11v9h13v-9"/><path d="M10 20v-5.5h4V20"/>',
    },
    dashboard: {
      fill: '<rect x="3.5" y="3.5" width="9" height="17" rx="2.5"/>',
      stroke: '<rect x="3.5" y="3.5" width="9" height="17" rx="2.5"/><rect x="14.5" y="3.5" width="6" height="7" rx="2"/><rect x="14.5" y="13.5" width="6" height="7" rx="2"/>',
    },
    reading: {
      fill: '<path d="M12 7.2c2.2-1.6 4.8-2.3 8-2.3v13.3c-3.2 0-5.8.7-8 2.3z"/>',
      stroke: '<path d="M12 7.2C9.8 5.6 7.2 4.9 4 4.9v13.3c3.2 0 5.8.7 8 2.3 2.2-1.6 4.8-2.3 8-2.3V4.9c-3.2 0-5.8.7-8 2.3z"/><path d="M12 7.2v13.3"/><path d="M15.5 5.6v6l1.75-1.3L19 11.6V5.2"/>',
    },
    explore: {
      fill: '<path d="M15.2 8.8 13 13.2 8.8 15.2 11 10.8z"/>',
      stroke: '<circle cx="12" cy="12" r="8.5"/><path d="M15.2 8.8 13 13.2 8.8 15.2 11 10.8z"/>',
    },
    profile: {
      fill: '<path d="M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5z"/>',
      stroke: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5"/>',
    },
    library: {
      fill: '<path d="M4 4h4v16H4z"/><path d="M13.2 5.4l3.5-1 4.1 15.2-3.5 1z"/>',
      stroke: '<path d="M4 4h4v16H4z"/><path d="M8.5 4h4v16h-4z"/><path d="M13.2 5.4l3.5-1 4.1 15.2-3.5 1z"/><path d="M4 8h4"/><path d="M8.5 16h4"/>',
    },

    /* --- Herramientas de lectura --- */
    sparkle: {
      fill: '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 10.9 10.1 9z"/>',
      stroke: '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 10.9 10.1 9z"/><path d="M19 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    },
    characters: {
      fill: '<circle cx="9" cy="9" r="3.5"/><circle cx="16.5" cy="10" r="2.75"/>',
      stroke: '<circle cx="9" cy="9" r="3.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="16.5" cy="10" r="2.75"/><path d="M16.2 14.7c2.8.2 4.8 2.2 4.8 5.3"/>',
    },
    branch: {
      fill: '<circle cx="7" cy="19" r="2.5"/><circle cx="17" cy="7" r="2.5"/>',
      stroke: '<circle cx="7" cy="5" r="2.5"/><circle cx="7" cy="19" r="2.5"/><circle cx="17" cy="7" r="2.5"/><path d="M7 7.5v9"/><path d="M17 9.5c0 4.6-10 3.4-10 7"/>',
    },
    headphones: {
      fill: '<rect x="3" y="13" width="4.5" height="7" rx="2"/><rect x="16.5" y="13" width="4.5" height="7" rx="2"/>',
      stroke: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4.5" height="7" rx="2"/><rect x="16.5" y="13" width="4.5" height="7" rx="2"/>',
    },

    /* --- Indicadores --- */
    flame: {
      fill: '<path d="M12 21.5c4.2 0 7-2.9 7-6.6 0-3.1-1.9-5-3.2-7.1-.9 2.6-2 3.7-3.1 3.7.3-3-1-6.1-3.9-8.8.2 4.1-3.8 6.7-3.8 11.4 0 3.9 2.9 7.4 7 7.4z"/>',
      stroke: '<path d="M12 21.5c4.2 0 7-2.9 7-6.6 0-3.1-1.9-5-3.2-7.1-.9 2.6-2 3.7-3.1 3.7.3-3-1-6.1-3.9-8.8.2 4.1-3.8 6.7-3.8 11.4 0 3.9 2.9 7.4 7 7.4z"/><path d="M12 21.5c-1.9 0-3.2-1.4-3.2-3.1 0-1.9 1.7-2.7 2.3-4.6.9 1 1.9 1.9 1.9 3.6"/>',
    },
    stats: {
      fill: '<rect x="10" y="5" width="4" height="14.5" rx="1.2"/>',
      stroke: '<rect x="4" y="10" width="4" height="9.5" rx="1.2"/><rect x="10" y="5" width="4" height="14.5" rx="1.2"/><rect x="16" y="13" width="4" height="6.5" rx="1.2"/><path d="M3 20.5h18"/>',
    },
    clock: {
      fill: '<circle cx="12" cy="12" r="8.5"/>',
      stroke: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    },
    pages: {
      fill: '<path d="M7 3.5h7l4 4V20H7z"/>',
      stroke: '<path d="M7 3.5h7l4 4V20H7z"/><path d="M14 3.5v4h4"/><path d="M10 12.5h5"/><path d="M10 16h5"/>',
    },
    medal: {
      fill: '<circle cx="12" cy="9" r="5"/>',
      stroke: '<circle cx="12" cy="9" r="5"/><path d="m8.6 13.2-1.6 7.3 5-2.5 5 2.5-1.6-7.3"/>',
    },
    calendar: {
      fill: '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17z"/>',
      stroke: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/>',
    },
    target: {
      fill: '<circle cx="12" cy="12" r="4.5"/>',
      stroke: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    },
    bookmark: {
      fill: '<path d="M6.5 3.5h11v17l-5.5-3.5-5.5 3.5z"/>',
      stroke: '<path d="M6.5 3.5h11v17l-5.5-3.5-5.5 3.5z"/>',
    },
    heart: {
      fill: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>',
      stroke: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>',
    },
    star: {
      fill: '<path d="m12 3.5 2.6 5.4 5.9.9-4.3 4.2 1 5.9L12 17l-5.2 2.9 1-5.9-4.3-4.2 5.9-.9z"/>',
      stroke: '<path d="m12 3.5 2.6 5.4 5.9.9-4.3 4.2 1 5.9L12 17l-5.2 2.9 1-5.9-4.3-4.2 5.9-.9z"/>',
    },

    /* --- Tema --- */
    sun: {
      fill: '<circle cx="12" cy="12" r="4"/>',
      stroke: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2"/><path d="M12 19.5v2"/><path d="M2.5 12h2"/><path d="M19.5 12h2"/><path d="m5.3 5.3 1.4 1.4"/><path d="m17.3 17.3 1.4 1.4"/><path d="m5.3 18.7 1.4-1.4"/><path d="m17.3 6.7 1.4-1.4"/>',
    },
    moon: {
      fill: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
      stroke: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    },

    /* --- Formularios y acciones --- */
    search: {
      fill: '<circle cx="11" cy="11" r="6.5"/>',
      stroke: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
    },
    filter: {
      fill: '<circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="17" r="2"/>',
      stroke: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="17" r="2"/>',
    },
    mail: {
      fill: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/>',
      stroke: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
    },
    lock: {
      fill: '<rect x="5" y="11" width="14" height="10" rx="2.5"/>',
      stroke: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>',
    },
    user: {
      fill: '<circle cx="12" cy="8" r="4"/>',
      stroke: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5"/>',
    },
    eye: {
      fill: '<circle cx="12" cy="12" r="3"/>',
      stroke: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    },
    logout: {
      fill: '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H14v16H6.5A1.5 1.5 0 0 1 5 18.5z"/>',
      stroke: '<path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14"/><path d="M10 12h10.5"/><path d="m17.5 9 3 3-3 3"/>',
    },
    send: {
      fill: '<path d="m3.5 11.5 17-8-8 17-2-7.5z"/>',
      stroke: '<path d="m3.5 11.5 17-8-8 17-2-7.5z"/><path d="M10.5 13 20.5 3.5"/>',
    },
    refresh: {
      stroke: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3.5 8.5"/><path d="M3.5 3.5v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4.5l2-2"/><path d="M20.5 20.5v-5h-5"/>',
    },
    grid: {
      fill: '<rect x="3.5" y="3.5" width="4" height="17" rx="1"/><rect x="16.5" y="3.5" width="4" height="17" rx="1"/>',
      stroke: '<rect x="3.5" y="3.5" width="4" height="17" rx="1"/><rect x="10" y="3.5" width="4" height="17" rx="1"/><rect x="16.5" y="3.5" width="4" height="17" rx="1"/>',
    },
    info: {
      fill: '<circle cx="12" cy="12" r="8.5"/>',
      stroke: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    },
    check: { stroke: '<path d="m5 12.5 4.5 4.5L19 7.5"/>' },
    close: { stroke: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>' },
    'arrow-left': { stroke: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>' },
    'arrow-right': { stroke: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' },
    chevron: { stroke: '<path d="m9 6 6 6-6 6"/>' },
    'chevron-down': { stroke: '<path d="m6 9 6 6 6-6"/>' },
    play: { solid: '<path d="M8 5.5v13l11-6.5z"/>' },
    pause: { solid: '<rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/>' },
    quote: {
      fill: '<path d="M4 13a4 4 0 0 1 4-4h1v4H6v3h3v3H6a2 2 0 0 1-2-2z"/><path d="M14 13a4 4 0 0 1 4-4h1v4h-3v3h3v3h-3a2 2 0 0 1-2-2z"/>',
      stroke: '<path d="M4 13a4 4 0 0 1 4-4h1v4H6v3h3v3H6a2 2 0 0 1-2-2z"/><path d="M14 13a4 4 0 0 1 4-4h1v4h-3v3h3v3h-3a2 2 0 0 1-2-2z"/>',
    },

    /* --- Racha, web y perfil --- */
    snowflake: {
      stroke: '<path d="M12 3v18"/><path d="m4.2 7.5 15.6 9"/><path d="m4.2 16.5 15.6-9"/><path d="m9.5 4.5 2.5 2 2.5-2"/><path d="m9.5 19.5 2.5-2 2.5 2"/><path d="m4.6 11.1 2.9 1-1 3"/><path d="m19.4 12.9-2.9-1 1-3"/>',
    },
    shield: {
      fill: '<path d="M12 3.5 5 6.3v5.2c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6.3z"/>',
      stroke: '<path d="M12 3.5 5 6.3v5.2c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6.3z"/><path d="m9 12 2 2 4-4.5"/>',
    },
    camera: {
      fill: '<circle cx="12" cy="13" r="3.5"/>',
      stroke: '<path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10.5H4z"/><circle cx="12" cy="13" r="3.5"/>',
    },
    globe: {
      fill: '<ellipse cx="12" cy="12" rx="3.5" ry="8.5"/>',
      stroke: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.5" ry="8.5"/><path d="M3.5 12h17"/><path d="M5 7.5h14"/><path d="M5 16.5h14"/>',
    },
    plus: { stroke: '<path d="M12 5v14"/><path d="M5 12h14"/>' },
    trash: {
      fill: '<path d="M6.5 7.5h11l-.9 12h-9.2z"/>',
      stroke: '<path d="M4 7.5h16"/><path d="M9.5 7.5V5h5v2.5"/><path d="M6.5 7.5h11l-.9 12h-9.2z"/><path d="M10 11v5"/><path d="M14 11v5"/>',
    },
    minus: { stroke: '<path d="M5 12h14"/>' },
  };

  /**
   * @param {string} name
   * @param {{ className?: string, size?: number }} [options]
   */
  function Icon(name, options = {}) {
    const { className = '', size } = options;
    const def = ICONS[name] || ICONS.info;
    const sizeAttr = size ? ` width="${size}" height="${size}"` : '';
    const classes = `icon icon--${name}${className ? ' ' + className : ''}`;

    if (def.solid) {
      return `<svg class="${classes}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${sizeAttr}><g class="ico-solid">${def.solid}</g></svg>`;
    }

    const fill = def.fill ? `<g class="ico-fill">${def.fill}</g>` : '';
    return `<svg class="${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${sizeAttr}>${fill}${def.stroke}</svg>`;
  }

  Icon.names = Object.keys(ICONS);
  BookFun.components.Icon = Icon;
})(window.BookFun);
