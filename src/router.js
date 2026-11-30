/**
 * BOOKFUN · Router
 * Enrutador por hash: #inicio, #acceso, #dashboard, #explorar, #libro/<id>, #lectura, #perfil.
 * Funciona abriendo el archivo desde el disco y conserva el botón "atrás".
 *
 * Cada pantalla expone { id, title, requiresAuth?, render(): markup, mount?(root), unmount?() }.
 * Si una pantalla requiere sesión y no la hay, se redirige a Acceso y se
 * recuerda el destino para volver después de entrar.
 */
(function (BookFun) {
  'use strict';

  const { ROUTES, APP } = BookFun.config;
  const { render } = BookFun.utils.dom;

  let routes = {};
  let current = null;
  let currentParam = '';
  let root = null;

  /** "#libro/el-hobbit" → { name: 'libro', param: 'el-hobbit' } */
  const parse = (hash) => {
    const clean = (hash || '').replace(/^#\/?/, '').replace(/^\//, '').trim();
    const [name = '', ...rest] = clean.split('/');
    return { name: name.toLowerCase() || ROUTES.HOME, param: rest.join('/') };
  };

  function renderRoute() {
    const { name, param } = parse(window.location.hash);
    let screen = routes[name];

    if (!screen) {
      window.history.replaceState(null, '', `#${ROUTES.HOME}`);
      screen = routes[ROUTES.HOME];
    }

    if (screen.requiresAuth && !BookFun.services.AuthService.isAuthenticated()) {
      try {
        window.sessionStorage.setItem('bookfun.redirect', `${name}${param ? '/' + param : ''}`);
      } catch (error) {
        /* sin sessionStorage simplemente volvemos al dashboard tras entrar */
      }
      window.location.hash = ROUTES.AUTH;
      BookFun.components.Toast.show('Iniciá sesión para continuar.', { type: 'info' });
      return;
    }

    if (current && typeof current.unmount === 'function') current.unmount();

    currentParam = param;
    render(root, screen.render());
    if (typeof screen.mount === 'function') screen.mount(root);
    BookFun.utils.gridOverlay.paint();

    current = screen;
    document.title = screen.id === 'home' ? APP.name : `${screen.title} · ${APP.name}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function navigate(path) {
    const target = String(path || ROUTES.HOME).replace(/^#/, '');
    if (parse(window.location.hash).name === parse(target).name && parse(window.location.hash).param === parse(target).param) renderRoute();
    else window.location.hash = target;
  }

  /** Vuelve a renderizar la pantalla actual (tras un cambio de estado). */
  const refresh = () => renderRoute();

  function init({ routes: routeMap, root: rootElement }) {
    routes = routeMap;
    root = rootElement;
    window.addEventListener('hashchange', renderRoute);
    renderRoute();
  }

  BookFun.router = { init, navigate, refresh, parse, param: () => currentParam, current: () => current };
})(window.BookFun);
