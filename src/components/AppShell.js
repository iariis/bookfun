
/**
 * BOOKFUN · AppShell
 * Envoltorio de las pantallas internas.
 *
 * Todas las pantallas utilizan la misma navegación superior
 * que la pantalla de Inicio.
 */
(function (BookFun) {
  'use strict';

  const { html } = BookFun.utils.dom;
  const { Sidebar } = BookFun.components;

  function AppShell({
    active,
    className = '',
    content = '',
  }) {
    return html`
      <div class="screen app-shell ${className}">

        <!-- Barra superior única -->
        ${Sidebar({ active })}

        <!-- Contenido principal -->
        <main
          class="app-shell__main"
          id="main"
          tabindex="-1"
        >
          <div class="page-container">
            ${content}
          </div>
        </main>

      </div>
    `;
  }

  BookFun.components.AppShell = AppShell;

})(window.BookFun);
