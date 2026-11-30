/**
 * BOOKFUN · Acceso (registro / inicio de sesión + configuración inicial)
 *
 * Forma parte de "Inicio: acceso y bienvenida" (guía · pantalla 1).
 * Grilla: panel de bienvenida 5 col + formulario 7 col.
 * Flujo:
 *   Crear cuenta → "¿Ya estás leyendo algo?" (libro + página) → Dashboard
 *   Iniciar sesión → Dashboard (o la pantalla que se quiso visitar)
 * Demo: las cuentas viven en este navegador; no hay servidor real.
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES, APP } = BookFun.config;
  const { Icon, Logo, ThemeToggle, BookCover, Toast } = BookFun.components;
  const { AuthService, ReadingService, LibraryService } = BookFun.services;

  const REDIRECT_KEY = 'bookfun.redirect';
  const state = { mode: 'register', step: 'auth', choice: null, bookId: null };

  const takeRedirect = () => {
    try {
      const target = window.sessionStorage.getItem(REDIRECT_KEY);
      window.sessionStorage.removeItem(REDIRECT_KEY);
      return target || ROUTES.DASHBOARD;
    } catch (error) {
      return ROUTES.DASHBOARD;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  function panel() {
    const points = [
      { icon: 'bookmark', accent: 'lavanda', text: 'Guardamos tu página y tu capítulo.' },
      { icon: 'flame', accent: 'durazno', text: 'Tu racha y tus hábitos, en un panel.' },
      { icon: 'sparkle', accent: 'menta', text: 'Herramientas para entender y jugar con la historia.' },
    ];
    return html`
      <aside class="auth__panel col-5 col-lg-12">
        <div class="eyebrow">Tu cuenta Bookfun</div>
        <h2 class="auth__panel-title">Tu biblioteca, a tu ritmo.</h2>
        <p class="auth__panel-text">Con una cuenta, Bookfun recuerda qué estás leyendo, en qué página vas y cómo viene tu racha.</p>
        <ul class="auth__points">
          ${points.map((p) => html`<li class="accent-${p.accent}"><span class="auth__point-icon">${raw(Icon(p.icon))}</span>${p.text}</li>`)}
        </ul>
        <div class="auth__quote">
          ${raw(Icon('quote'))}
          <p>«Lo que uno cuida, de alguna manera, le pertenece.»</p>
          <span>Fragmento ilustrativo · El principito</span>
        </div>
      </aside>`;
  }

  function field({ id, label, type = 'text', icon, placeholder, autocomplete, hint }) {
    return html`
      <div class="field" data-field="${id}">
        <label class="field__label" for="auth-${id}">${label}</label>
        <div class="field__control">
          ${raw(Icon(icon))}
          <input class="input" id="auth-${id}" name="${id}" type="${type}" placeholder="${placeholder}" autocomplete="${autocomplete}" />
          ${type === 'password' ? html`<button type="button" class="field__eye" data-toggle-password aria-label="Mostrar contraseña">${raw(Icon('eye'))}</button>` : ''}
        </div>
        ${hint ? html`<span class="field__hint">${hint}</span>` : ''}
        <span class="field__error" data-error role="alert"></span>
      </div>`;
  }

  function authForm() {
    const isRegister = state.mode === 'register';
    return html`
      <div class="eyebrow">${isRegister ? 'Creá tu cuenta' : 'Bienvenida/o de nuevo'}</div>
      <h1 class="auth__title">${isRegister ? 'Empezá a leer con Bookfun' : 'Iniciá sesión para continuar'}</h1>
      <p class="auth__subtitle">${isRegister ? 'Registrate para guardar tus lecturas, tu progreso y tus favoritos.' : 'Retomá tu panel, tu lectura actual y tus favoritos.'}</p>

      <div class="segmented auth__tabs" role="tablist" aria-label="Modo de acceso">
        <button type="button" role="tab" class="segmented__opt" data-mode="register" aria-selected="${isRegister}">Crear cuenta</button>
        <button type="button" role="tab" class="segmented__opt" data-mode="login" aria-selected="${!isRegister}">Iniciar sesión</button>
      </div>

      <form class="auth__form" data-auth-form novalidate>
        ${isRegister ? field({ id: 'name', label: 'Nombre', icon: 'user', placeholder: 'Cómo querés que te llamemos', autocomplete: 'name' }) : ''}
        ${field({ id: 'email', label: 'Correo electrónico', type: 'email', icon: 'mail', placeholder: 'tu@email.com', autocomplete: 'email' })}
        ${field({ id: 'password', label: 'Contraseña', type: 'password', icon: 'lock', placeholder: isRegister ? `Mínimo ${APP.minPasswordLength} caracteres` : 'Tu contraseña', autocomplete: isRegister ? 'new-password' : 'current-password' })}
        <p class="field__error auth__form-error" data-form-error role="alert"></p>
        <button type="submit" class="btn btn--primary btn--lg btn--block">${isRegister ? 'Crear cuenta' : 'Iniciar sesión'} ${raw(Icon('arrow-right'))}</button>
      </form>

      <p class="auth__switch">
        ${isRegister ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?'}
        <button type="button" class="auth__link" data-mode="${isRegister ? 'login' : 'register'}">${isRegister ? 'Iniciá sesión' : 'Creá una'}</button>
      </p>

      <p class="auth__note">${raw(Icon('info'))} Prototipo: tu cuenta se guarda solo en este navegador. No se envía a ningún servidor.</p>`;
  }

  function onboarding() {
    const user = AuthService.currentUser();
    const books = LibraryService.all();
    const choice = state.choice;
    const selected = state.bookId ? LibraryService.byId(state.bookId) : null;

    return html`
      <div class="eyebrow">Antes de empezar</div>
      <h1 class="auth__title">Hola, ${user ? user.name.split(' ')[0] : 'lector'}. ¿Ya estás leyendo algo?</h1>
      <p class="auth__subtitle">Así tu panel muestra tu lectura desde el primer día. Podés cambiarlo cuando quieras.</p>

      <div class="auth__choices">
        <button type="button" class="choice accent-lavanda" data-choice="current" aria-pressed="${choice === 'current'}">
          <span class="choice__icon">${raw(Icon('reading'))}</span>
          <strong>Sí, estoy leyendo un libro</strong>
          <small>Elegí cuál y contanos en qué página estás.</small>
        </button>
        <button type="button" class="choice accent-menta" data-choice="new" aria-pressed="${choice === 'new'}">
          <span class="choice__icon">${raw(Icon('explore'))}</span>
          <strong>Quiero empezar uno nuevo</strong>
          <small>Te llevamos a explorar el catálogo.</small>
        </button>
      </div>

      ${choice === 'current'
        ? html`
          <div class="auth__setup">
            <p class="field__label">¿Qué libro estás leyendo?</p>
            <div class="book-picker" role="listbox" aria-label="Libros">
              ${books.map(
                (book) => html`
                  <button type="button" class="book-pick" role="option" data-pick="${book.id}" aria-pressed="${state.bookId === book.id}" aria-selected="${state.bookId === book.id}">
                    ${BookCover(book, { size: 'md' })}
                    <span>${book.title}</span>
                  </button>`
              )}
            </div>
            <div class="auth__setup-row">
              <div class="field">
                <label class="field__label" for="setup-page">¿En qué página estás?</label>
                <div class="field__control">
                  ${raw(Icon('pages'))}
                  <input class="input" id="setup-page" type="number" min="1" max="${selected ? selected.pages : 999}" placeholder="Ej.: 42" inputmode="numeric" />
                </div>
                <span class="field__hint" data-page-hint>${selected ? `${selected.title} tiene ${selected.pages} páginas.` : 'Elegí un libro para continuar.'}</span>
                <span class="field__error" data-error role="alert"></span>
              </div>
              <button type="button" class="btn btn--primary btn--lg" data-save-setup>Guardar mi lectura ${raw(Icon('check'))}</button>
            </div>
          </div>`
        : ''}

      ${choice === 'new'
        ? html`
          <div class="auth__setup">
            <div class="auth__confirm accent-menta">
              ${raw(Icon('check'))}
              <p>Perfecto. Desde <strong>Explorar libros</strong> elegís qué empezar y tu panel se arma solo.</p>
            </div>
            <div class="modal__actions">
              <a class="btn btn--primary btn--lg" href="#${ROUTES.CATALOG}">Ir a explorar ${raw(Icon('arrow-right'))}</a>
              <a class="btn btn--secondary btn--lg" href="#${ROUTES.DASHBOARD}">Ver mi panel</a>
            </div>
          </div>`
        : ''}`;
  }

  function render() {
    // Si ya hay cuentas y no se pidió explícitamente registrarse, mostramos iniciar sesión.
    const param = BookFun.router.param();
    if (param === 'registro') state.mode = 'register';
    else if (param === 'ingresar') state.mode = 'login';
    else state.mode = AuthService.hasAccounts() ? 'login' : 'register';
    state.step = 'auth';
    state.choice = null;
    state.bookId = null;

    return html`
      <section class="screen auth">
        <header class="home__topbar page-container">
          ${Logo()}
          <div class="home__topbar-actions">
            ${ThemeToggle()}
            <a class="btn-back" href="#${ROUTES.HOME}">${raw(Icon('arrow-left'))} Volver al inicio</a>
          </div>
        </header>
        <div class="page-container">
          <div class="grid auth__layout">
            ${panel()}
            <div class="col-7 col-lg-12">
              <div class="card auth__card" data-auth-card>${authForm()}</div>
            </div>
          </div>
        </div>
      </section>`;
  }

  /* ------------------------------------------------------------------ */
  /* Comportamiento                                                      */
  /* ------------------------------------------------------------------ */

  function paint(root) {
    const card = $('[data-auth-card]', root);
    card.innerHTML = String(state.step === 'auth' ? authForm() : onboarding());
    bind(root);
    const firstInput = $('input', card);
    if (firstInput && state.step === 'auth') firstInput.focus();
  }

  function showErrors(card, errors) {
    $$('[data-error]', card).forEach((el) => (el.textContent = ''));
    $$('.input', card).forEach((el) => el.removeAttribute('aria-invalid'));
    Object.entries(errors).forEach(([key, message]) => {
      if (key === 'form') {
        const formError = $('[data-form-error]', card);
        if (formError) formError.textContent = message;
        return;
      }
      const fieldEl = $(`[data-field="${key}"]`, card);
      if (fieldEl) {
        $('[data-error]', fieldEl).textContent = message;
        $('.input', fieldEl).setAttribute('aria-invalid', 'true');
      }
    });
    const firstInvalid = $('.input[aria-invalid="true"]', card);
    if (firstInvalid) firstInvalid.focus();
  }

  function bind(root) {
    const card = $('[data-auth-card]', root);

    $$('[data-mode]', card).forEach((btn) =>
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        paint(root);
      })
    );

    $$('[data-toggle-password]', card).forEach((btn) =>
      btn.addEventListener('click', () => {
        const input = btn.parentElement.querySelector('input');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
        btn.classList.toggle('field__eye--on', show);
      })
    );

    const form = $('[data-auth-form]', card);
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = {
          name: form.elements.name ? form.elements.name.value : '',
          email: form.elements.email.value,
          password: form.elements.password.value,
        };
        const result = state.mode === 'register' ? AuthService.register(data) : AuthService.login(data);
        if (!result.ok) {
          showErrors(card, result.errors);
          return;
        }
        if (result.isNew) {
          state.step = 'onboarding';
          paint(root);
          Toast.show(`¡Cuenta creada! Bienvenida/o, ${result.user.name.split(' ')[0]}.`);
          return;
        }
        Toast.show(`¡Hola de nuevo, ${result.user.name.split(' ')[0]}!`);
        BookFun.router.navigate(takeRedirect());
      });
    }

    $$('[data-choice]', card).forEach((btn) =>
      btn.addEventListener('click', () => {
        state.choice = btn.dataset.choice;
        paint(root);
      })
    );

    $$('[data-pick]', card).forEach((btn) =>
      btn.addEventListener('click', () => {
        state.bookId = btn.dataset.pick;
        $$('[data-pick]', card).forEach((el) => {
          const on = el.dataset.pick === state.bookId;
          el.setAttribute('aria-pressed', String(on));
          el.setAttribute('aria-selected', String(on));
        });
        const book = LibraryService.byId(state.bookId);
        const hint = $('[data-page-hint]', card);
        const pageInput = $('#setup-page', card);
        if (hint) hint.textContent = `${book.title} tiene ${book.pages} páginas.`;
        if (pageInput) {
          pageInput.max = book.pages;
          pageInput.focus();
        }
      })
    );

    const save = $('[data-save-setup]', card);
    if (save) {
      save.addEventListener('click', () => {
        const pageInput = $('#setup-page', card);
        const page = Number(pageInput.value);
        const errorEl = pageInput.closest('.field').querySelector('[data-error]');
        errorEl.textContent = '';
        if (!state.bookId) {
          errorEl.textContent = 'Elegí el libro que estás leyendo.';
          return;
        }
        const book = LibraryService.byId(state.bookId);
        if (!page || page < 1 || page > book.pages) {
          errorEl.textContent = `Indicá una página entre 1 y ${book.pages}.`;
          pageInput.focus();
          return;
        }
        ReadingService.start(state.bookId, page);
        Toast.show(`Listo: ${book.title}, página ${page}. ¡Seguimos desde ahí!`);
        BookFun.router.navigate(ROUTES.DASHBOARD);
      });
    }
  }

  function mount(root) {
    bind(root);
    const firstInput = $('input', root);
    if (firstInput) firstInput.focus();
  }

  BookFun.screens.AuthScreen = { id: 'auth', title: 'Acceso', render, mount, REDIRECT_KEY };
})(window.BookFun);
