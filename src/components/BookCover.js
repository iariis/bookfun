/**
 * BOOKFUN · BookCover
 * Portada: imagen real (`coverUrl`) sobre un respaldo generado en SVG con el
 * acento pastel del libro y tipografía editorial. Si la imagen falla, se
 * retira y queda el respaldo: la interfaz nunca muestra un hueco.
 *
 * Uso: BookCover(book, { size: 'sm' | 'md' | 'lg' | 'xl', withImage: true })
 */
(function (BookFun) {
  'use strict';

  const { html, raw, escapeHtml } = BookFun.utils.dom;

  const PALETTES = {
    lavanda: ['#C4B5FF', '#8E78F0', '#5B48C4'],
    menta: ['#CDF1E3', '#4FB894', '#2C7A5F'],
    durazno: ['#FFDCCB', '#EF9468', '#B85A33'],
    cielo: ['#CFE6FF', '#5E9DF2', '#2E63B8'],
    limon: ['#FFF0BF', '#D9A82E', '#8F6A0E'],
    rosa: ['#FFD6E6', '#EC7AA5', '#A8406C'],
  };

  let uid = 0;

  function fallbackArt(book) {
    const [light, mid, deep] = PALETTES[book.accent] || PALETTES.lavanda;
    const id = `bc-${++uid}`;
    const title = escapeHtml(book.title);
    const author = escapeHtml(book.author);
    // Título en hasta 3 líneas de ~14 caracteres
    const words = book.title.split(' ');
    const lines = [];
    let line = '';
    words.forEach((w) => {
      if ((line + ' ' + w).trim().length > 14 && line) {
        lines.push(line);
        line = w;
      } else line = (line + ' ' + w).trim();
    });
    if (line) lines.push(line);
    const titleLines = lines
      .slice(0, 3)
      .map((l, i) => `<tspan x="28" dy="${i === 0 ? 0 : 34}">${escapeHtml(l)}</tspan>`)
      .join('');

    return `
      <svg class="book-cover__art" viewBox="0 0 240 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="${light}"/>
            <stop offset="1" stop-color="${mid}"/>
          </linearGradient>
        </defs>
        <rect width="240" height="360" fill="url(#${id}-bg)"/>
        <circle cx="178" cy="92" r="44" fill="#FFFFFF" opacity=".55"/>
        <circle cx="178" cy="92" r="26" fill="${light}" opacity=".9"/>
        <path d="M0 262c48-34 92-40 140-18s72 30 100 10v106H0z" fill="${deep}" opacity=".32"/>
        <path d="M0 292c56-30 104-28 150-6s62 22 90 6v68H0z" fill="${deep}" opacity=".5"/>
        <text x="28" y="196" fill="#231E3A" font-family="Georgia, serif" font-size="30" font-weight="700" opacity=".92">${titleLines}</text>
        <text x="28" y="${196 + Math.min(lines.length, 3) * 34 + 2}" fill="#231E3A" font-family="Inter, Arial, sans-serif" font-size="13" opacity=".7">${author}</text>
        <rect x="28" y="330" width="40" height="4" rx="2" fill="#231E3A" opacity=".45"/>
        <title>${title}</title>
      </svg>`;
  }

  /**
   * Cadena de respaldo de portadas: coverUrl → coverFallbackUrl → ilustración SVG.
   * Se llama desde el atributo onerror de la imagen.
   */
  function coverError(img) {
    const next = img.getAttribute('data-fallback');
    if (next) {
      img.removeAttribute('data-fallback');
      img.src = next;
      return;
    }
    img.remove();
  }
  BookFun.utils.coverError = coverError;

  function BookCover(book, options = {}) {
    const { size = 'md', className = '', withImage = true } = options;
    const fallbackAttr = book.coverFallbackUrl ? raw(`data-fallback="${escapeHtml(book.coverFallbackUrl)}"`) : '';
    const image = withImage && book.coverUrl
      ? html`<img class="book-cover__img" src="${book.coverUrl}" ${fallbackAttr} alt="" loading="lazy" referrerpolicy="no-referrer" onerror="BookFun.utils.coverError(this)" />`
      : '';

    return html`
      <div class="book-cover book-cover--${size} accent-${book.accent} ${className}" role="img" aria-label="Portada de ${book.title}">
        ${raw(fallbackArt(book))}
        ${image}
      </div>`;
  }

  BookFun.components.BookCover = BookCover;
})(window.BookFun);
