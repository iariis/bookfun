/**
 * BOOKFUN · BookCard
 * Tarjeta de catálogo: portada real "apoyada" sobre un escenario pastel,
 * título editorial, autor, etiquetas y acceso al detalle. Incluye el botón
 * de favorito (estado persistido). Los libros agregados desde la web llevan
 * un indicador discreto en el pie (no sobre la portada).
 *
 * Uso: BookCard(book, { favorite: true })
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, BookCover } = BookFun.components;

  function BookCard(book, { favorite = false, compact = false } = {}) {
    const fullText = Boolean(book.source && book.source.type === 'wikisource');
    return html`
      <article class="book-card accent-${book.accent}" data-book-card="${book.id}">
        <button type="button" class="book-card__fav" data-fav="${book.id}" aria-pressed="${favorite}" aria-label="${favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}">
          ${raw(Icon('heart'))}
        </button>
        <a class="cover-stage" href="#${ROUTES.BOOK}/${book.id}" aria-label="Ver ${book.title}">
          ${BookCover(book, { size: 'md' })}
        </a>
        <div class="book-card__body">
          <h3 class="book-card__title">${book.title}</h3>
          <p class="book-card__author">${book.author}</p>
          ${compact
            ? ''
            : html`
              <div class="book-card__tags">
                ${(book.tags || []).slice(0, 3).map((tag) => html`<span class="tag">${tag}</span>`)}
              </div>
              <div class="book-card__footer">
                <span title="${fullText ? 'Texto íntegro' : 'Vista previa'}">${raw(Icon('pages'))} ${book.pages} págs.${book.web ? html` · ${raw(Icon('globe'))} web` : ''}</span>
                <a class="btn btn--soft btn--sm" href="#${ROUTES.BOOK}/${book.id}">Ver libro ${raw(Icon('arrow-right'))}</a>
              </div>`}
        </div>
      </article>`;
  }

  BookFun.components.BookCard = BookCard;
})(window.BookFun);
