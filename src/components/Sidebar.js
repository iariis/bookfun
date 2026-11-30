/**
 * BOOKFUN · Navegación
 * - Logo
 * - Sidebar (escritorio): marca, 4 destinos, tema y la tarjeta de cuenta (que lleva al perfil).
 * - MobileBar (móvil): marca + tema + avatar (→ perfil) arriba.
 * - TabBar (móvil): 4 pestañas abajo, patrón nativo de apps.
 * La ruta activa lleva aria-current="page". "Perfil" no va en el menú: se entra
 * tocando el nombre/avatar, como en la mayoría de las apps.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, ThemeToggle, Avatar } = BookFun.components;
  const { AuthService, ReadingService } = BookFun.services;

  const NAV_ITEMS = [
    { route: ROUTES.HOME, icon: 'home', label: 'Inicio', short: 'Inicio' },
    { route: ROUTES.DASHBOARD, icon: 'dashboard', label: 'Dashboard', short: 'Panel' },
    { route: ROUTES.CATALOG, icon: 'explore', label: 'Explorar libros', short: 'Explorar' },
    { route: ROUTES.READING, icon: 'reading', label: 'Mi lectura', short: 'Lectura' },
  ];

  const isActive = (route, active) => route === active || (route === ROUTES.CATALOG && active === ROUTES.BOOK);

  function Logo({ compact = false } = {}) {
    return html`
      <a class="logo" href="#${ROUTES.HOME}" aria-label="BOOKFUN, ir al inicio">
        <span class="logo__mark">${raw(Icon('reading'))}</span>
        ${compact ? '' : html`<span class="logo__text">Book<em>fun</em></span>`}
      </a>`;
  }

  function Sidebar({ active } = {}) {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();

    return html`
      <aside class="sidebar" aria-label="Navegación principal">
        <div class="sidebar__brand">${Logo()}</div>

        <nav class="sidebar__nav" aria-label="Pantallas">
          <p class="sidebar__nav-title">Menú</p>
          ${NAV_ITEMS.map(
            (item) => html`
              <a class="nav-link" href="#${item.route}" data-tour="nav-${item.route}" ${isActive(item.route, active) ? raw('aria-current="page"') : ''}>
                ${raw(Icon(item.icon))}
                <span class="nav-link__label">${item.label}</span>
              </a>`
          )}
        </nav>

        <div class="sidebar__footer">
          ${ThemeToggle({ wide: true })}
          ${user
            ? html`
              <a class="user-chip ${active === ROUTES.PROFILE ? 'user-chip--active' : ''}" href="#${ROUTES.PROFILE}" aria-label="Ir a mi perfil" data-tour="nav-${ROUTES.PROFILE}" ${active === ROUTES.PROFILE ? raw('aria-current="page"') : ''}>
                ${Avatar(user)}
                <span>
                  <span class="user-chip__name">${user.name}</span>
                  <span class="user-chip__meta">${progress ? `${progress.percent}% de ${progress.book.title}` : 'Sin lectura en curso'}</span>
                </span>
                <span class="user-chip__go">${raw(Icon('chevron'))}</span>
              </a>`
            : ''}
        </div>
      </aside>`;
  }

  function MobileBar({ active } = {}) {
    const user = AuthService.currentUser();
    return html`
      <header class="mobile-bar">
        ${Logo()}
        <div class="mobile-bar__actions">
          ${ThemeToggle()}
          ${user
            ? html`<a class="mobile-bar__user ${active === ROUTES.PROFILE ? 'is-active' : ''}" href="#${ROUTES.PROFILE}" aria-label="Mi perfil" data-tour-tab="nav-${ROUTES.PROFILE}">${Avatar(user, { size: 'sm' })}</a>`
            : ''}
        </div>
      </header>`;
  }

  function TabBar({ active } = {}) {
    return html`
      <nav class="tabbar" aria-label="Pantallas">
        ${NAV_ITEMS.map(
          (item) => html`
            <a class="tab" href="#${item.route}" data-tour-tab="nav-${item.route}" ${isActive(item.route, active) ? raw('aria-current="page"') : ''}>
              <span class="tab__pill">${raw(Icon(item.icon))}</span>
              <span>${item.short}</span>
            </a>`
        )}
      </nav>`;
  }

  BookFun.components.Logo = Logo;
  BookFun.components.Sidebar = Sidebar;
  BookFun.components.MobileBar = MobileBar;
  BookFun.components.TabBar = TabBar;
  BookFun.components.NAV_ITEMS = NAV_ITEMS;
})(window.BookFun);
