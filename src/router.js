(function (BookFun) {
  'use strict';

  const { ROUTES, APP } = BookFun.config;
  const { render } = BookFun.utils.dom;

  let routes = {};
  let current = null;
  let currentParam = '';
  let root = null;

  const parse = (hash) => {
    const clean = (hash || '').replace(/^#\/?/, '').replace(/^\//, '').trim();
    const [name = '', ...rest] = clean.split('/');
    return { name: name.toLowerCase() || ROUTES.HOME, param: rest.join('/') };
  };

  function showRegisterMessage(route) {
    const messages = {
      [ROUTES.DASHBOARD]: 'Registrate para poder guardar y seguir tu racha de lectura.',
      [ROUTES.READING]: 'Registrate para poder guardar y continuar tus lecturas.',
      [ROUTES.PROFILE]: 'Registrate para poder crear y ver tu perfil.',
    };

    const message = messages[route] || 'Registrate para continuar.';

    const goRegister = window.confirm(
      `¡Registrate para continuar!\n\n${message}\n\n¿Querés registrarte ahora?`
    );

    if (goRegister) {
      try {
        window.sessionStorage.setItem(
          'bookfun.redirect',
          `${route}${parse(window.location.hash).param ? '/' + parse(window.location.hash).param : ''}`
        );
      } catch (error) {}

      window.location.hash = ROUTES.AUTH;
    }
  }

  function renderRoute() {
    const { name, param } = parse(window.location.hash);
    let screen = routes[name];

    if (!screen) {
      window.history.replaceState(null, '', `#${ROUTES.HOME}`);
      screen = routes[ROUTES.HOME];
    }

    if (screen.requiresAuth && !BookFun.services.AuthService.isAuthenticated()) {
      showRegisterMessage(name);

      window.location.hash = ROUTES.HOME;
      return;
    }

    if (current && typeof current.unmount === 'function') {
      current.unmount();
    }

    currentParam = param;

    render(root, screen.render());

    if (typeof screen.mount === 'function') {
      screen.mount(root);
    }

    BookFun.utils.gridOverlay.paint();

    current = screen;

    document.title =
      screen.id === 'home'
        ? APP.name
        : `${screen.title} · ${APP.name}`;

    window.scrollTo({
      top: 0,
      behavior: 'auto',
    });
  }

  function navigate(path) {
    const target = String(path || ROUTES.HOME).replace(/^#/, '');

    if (
      parse(window.location.hash).name === parse(target).name &&
      parse(window.location.hash).param === parse(target).param
    ) {
      renderRoute();
    } else {
      window.location.hash = target;
    }
  }

  const refresh = () => renderRoute();

  function init({ routes: routeMap, root: rootElement }) {
    routes = routeMap;
    root = rootElement;

    window.addEventListener('hashchange', renderRoute);

    renderRoute();
  }

  BookFun.router = {
    init,
    navigate,
    refresh,
    parse,
    param: () => currentParam,
    current: () => current,
  };
})(window.BookFun);