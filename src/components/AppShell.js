/**
 * BOOKFUN · AppShell
 * Envoltorio de las pantallas internas: barra lateral (escritorio) o
 * barra de marca + pestañas (móvil), con el contenido en un contenedor de
 * 1200px alineado a la grilla de 12 columnas.
 */
(function (BookFun) {
  'use strict';

  const { html } = BookFun.utils.dom;
  const { Sidebar, MobileBar, TabBar } = BookFun.components;

  function AppShell({ active, className = '', content = '' }) {
    return html`
      <div class="screen app-shell ${className}">
        ${Sidebar({ active })}
        <div class="app-shell__content">
          ${MobileBar({ active })}
          <main class="app-shell__main" id="main" tabindex="-1">
            <div class="page-container">${content}</div>
          </main>
        </div>
        ${TabBar({ active })}
      </div>`;
  }

  BookFun.components.AppShell = AppShell;
})(window.BookFun);
