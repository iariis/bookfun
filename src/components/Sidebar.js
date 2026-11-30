
/**
 * BOOKFUN · Navegación
 * Barra superior unificada para toda la aplicación.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, ThemeToggle, Avatar } = BookFun.components;
  const { AuthService } = BookFun.services;

  const NAV_ITEMS = [
    {
      route: ROUTES.READING,
      icon: 'reading',
      label: 'Mi lectura',
      short: 'Lectura',
    },
    {
      route: ROUTES.DASHBOARD,
      icon: 'flame',
      label: 'Racha',
      short: 'Racha',
    },
  ];

  const isActive = (route, active) => route === active;

  function Logo({ compact = false } = {}) {
    return html`
      <a
        class="logo"
        href="#${ROUTES.HOME}"
        aria-label="BOOKFUN, ir al inicio"
      >
        <span class="logo__mark">
          ${raw(Icon('reading'))}
        </span>

        ${
          compact
            ? ''
            : html`
                <span class="logo__text">
                  Book<em>fun</em>
                </span>
              `
        }
      </a>
    `;
  }

  function Sidebar({ active } = {}) {
    const user = AuthService.currentUser();

    return html`
      <header
        class="home__topbar page-container"
        aria-label="Navegación principal"
      >

        <!-- LOGO -->

        ${Logo()}


        <!-- NAVEGACIÓN -->

        <nav
          class="topbar__nav"
          aria-label="Navegación principal"
        >

          ${NAV_ITEMS.map(
            (item) => html`
              <a
                class="nav-link ${
                  isActive(item.route, active)
                    ? 'nav-link--active'
                    : ''
                }"
                href="#${item.route}"
                data-tour="nav-${item.route}"
                ${
                  isActive(item.route, active)
                    ? raw('aria-current="page"')
                    : ''
                }
              >
                ${raw(Icon(item.icon))}

                <span class="nav-link__label">
                  ${item.label}
                </span>
              </a>
            `
          )}

        </nav>


        <!-- BUSCADOR -->

        <form
          class="home__topbar-search"
          role="search"
          onsubmit="return false;"
        >
          <div class="home__search-input">

            ${raw(Icon('search'))}

            <input
              class="input"
              type="search"
              placeholder="Buscá por título, autor o temática…"
              autocomplete="off"
              aria-label="Buscar libros"
            />

          </div>
        </form>


        <!-- ACCIONES -->

        <div class="home__topbar-actions">

          ${ThemeToggle()}

          ${
            user
              ? html`
                  <a
                    class="user-chip ${
                      active === ROUTES.PROFILE
                        ? 'user-chip--active'
                        : ''
                    }"
                    href="#${ROUTES.PROFILE}"
                    aria-label="Ir a mi perfil"
                    data-tour="nav-${ROUTES.PROFILE}"
                  >
                    ${Avatar(user)}
                  </a>
                `
              : html`
                  <a
                    class="btn btn--secondary"
                    href="#${ROUTES.AUTH}"
                  >
                    Ingresar
                  </a>
                `
          }

        </div>

      </header>
    `;
  }


  function MobileBar({ active } = {}) {
    return Sidebar({ active });
  }


  function TabBar({ active } = {}) {
    return html`
      <nav
        class="tabbar"
        aria-label="Pantallas"
      >

        ${NAV_ITEMS.map(
          (item) => html`
            <a
              class="tab"
              href="#${item.route}"
              data-tour-tab="nav-${item.route}"
              ${
                isActive(item.route, active)
                  ? raw('aria-current="page"')
                  : ''
              }
            >

              <span class="tab__pill">
                ${raw(Icon(item.icon))}
              </span>

              <span>
                ${item.short}
              </span>

            </a>
          `
        )}

      </nav>
    `;
  }


  BookFun.components.Logo = Logo;
  BookFun.components.Sidebar = Sidebar;
  BookFun.components.MobileBar = MobileBar;
  BookFun.components.TabBar = TabBar;
  BookFun.components.NAV_ITEMS = NAV_ITEMS;

})(window.BookFun);
