/**
 * BOOKFUN · Mi perfil (pantalla de apoyo)
 * Grilla 12 col: cuenta 5 + hábitos 7 · terminados 12 · favoritos 12 (4 × 3).
 * Foto de perfil, tema, tutorial (en todas las pantallas), protector de racha,
 * libros terminados en Bookfun, agregados desde la web y favoritos.
 */
(function (BookFun) {
  'use strict';

  const { html, raw, $, $$ } = BookFun.utils.dom;
  const { ROUTES } = BookFun.config;
  const { Icon, AppShell, BookCard, ThemeToggle, Toast, Tour, Avatar, Flame } = BookFun.components;
  const { AuthService, ReadingService, LibraryService, StreakService } = BookFun.services;
  const { number } = BookFun.utils.format;

  function render() {
    const user = AuthService.currentUser();
    const progress = ReadingService.getProgress();
    const favorites = LibraryService.favoriteBooks();
    const finishedList = ReadingService.finishedBooks();
    const webBooks = LibraryService.webBooks();
    const streak = StreakService.getState();
    const { activity } = BookFun.data;
    const totalFinished = activity.finishedBooks + finishedList.length;
    const since = user && user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }) : '';
    const toursSeen = Tour.seenCount();

    const content = html`
      <header class="page-header">
        <div>
          <h1 class="page-header__title">Mi perfil</h1>
          <p class="page-header__subtitle">Tu cuenta, tus preferencias y tu biblioteca.</p>
        </div>
        <button type="button" class="btn btn--secondary" data-logout>${raw(Icon('logout'))} Cerrar sesión</button>
      </header>

      <div class="grid">
        <article class="card col-5 col-lg-12 profile-card">
          <div class="profile-card__head" data-tour="photo">
            <div class="profile-photo">
              ${Avatar(user, { size: 'xl', className: 'profile-photo__avatar' })}
              <button type="button" class="profile-photo__btn" data-photo-pick aria-label="Cambiar foto de perfil" title="Cambiar foto">${raw(Icon('camera'))}</button>
              <input type="file" accept="image/*" class="sr-only" data-photo-input tabindex="-1" />
            </div>
            <div>
              <h2 class="profile-card__name">${user.name}</h2>
              <p class="text-sm">${user.email}</p>
              ${since ? html`<p class="text-xs muted">En Bookfun desde ${since}</p>` : ''}
              <div class="profile-photo__actions">
                <button type="button" class="btn btn--soft btn--sm" data-photo-pick>${raw(Icon('camera'))} ${user.photo ? 'Cambiar foto' : 'Subir foto'}</button>
                ${user.photo ? html`<button type="button" class="btn btn--ghost btn--sm" data-photo-remove>Quitar</button>` : ''}
              </div>
            </div>
          </div>

          <div class="profile-card__summary">
            <div><strong>${streak.current}</strong><span>días de racha</span></div>
            <div><strong>${totalFinished}</strong><span>libros terminados</span></div>
            <div><strong>${progress ? progress.percent + '%' : '—'}</strong><span>lectura actual</span></div>
          </div>

          <div class="profile-card__pref profile-card__pref--stack" data-tour="theme">
            <div>
              <strong>Tema de la interfaz</strong>
              <p class="text-xs">Claro u oscuro. Se guarda en este dispositivo.</p>
            </div>
            ${ThemeToggle({ wide: true })}
          </div>

          <div class="profile-card__pref profile-card__pref--streak">
            <div class="profile-streak">
              ${Flame({ mood: streak.mood, size: 44 })}
              <div>
                <strong>Protector de racha</strong>
                <p class="text-xs">${streak.freezes ? 'Tenés 1 disponible. Si un día no leés, congela la racha en vez de romperla.' : `Lo usaste el ${streak.lastFreeze ? streak.lastFreeze.split('-').reverse().slice(0, 2).join('/') : 'último día sin lectura'}. Se recarga el lunes.`}</p>
              </div>
            </div>
            <span class="streak-shield ${streak.freezes ? 'is-ready' : 'is-used'}">${raw(Icon(streak.freezes ? 'shield' : 'snowflake'))}<span>${streak.freezes ? 'Listo' : 'Usado'}</span></span>
          </div>

          <div class="profile-card__pref">
            <div>
              <strong>Lectura en curso</strong>
              <p class="text-xs">${progress ? `${progress.book.title} · página ${progress.page} de ${progress.totalPages}` : 'Sin lectura en curso'}</p>
            </div>
            <a class="btn btn--soft btn--sm" href="#${progress ? ROUTES.READING : ROUTES.CATALOG}">${progress ? 'Continuar' : 'Explorar'}</a>
          </div>

          <div class="profile-card__pref" data-tour="tour">
            <div>
              <strong>Tutorial guiado</strong>
              <p class="text-xs">Un recorrido corto en cada pantalla, la primera vez que entrás. ${toursSeen ? `Viste ${toursSeen} de 5.` : ''}</p>
            </div>
            <button type="button" class="btn btn--soft btn--sm" data-tour-replay>${raw(Icon('play'))} Repetir</button>
          </div>
        </article>

        <article class="card col-7 col-lg-12" aria-labelledby="habits-title">
          <div class="card__header">
            <h2 class="card__title" id="habits-title">${raw(Icon('stats'))} Hábitos de lectura</h2>
            <span class="card__hint">Resumen</span>
          </div>
          <div class="habits">
            <div class="habit"><span class="habit__label">Páginas esta semana</span><strong>${number(streak.pagesThisWeek)}</strong><span class="habit__detail">${streak.doneThisWeek} de 7 días con lectura</span></div>
            <div class="habit"><span class="habit__label">Mejor racha</span><strong>${streak.best} <small>días</small></strong><span class="habit__detail">Actual: ${streak.current}</span></div>
            <div class="habit"><span class="habit__label">Páginas en la app</span><strong>${number(streak.pagesInApp)}</strong><span class="habit__detail">Desde que empezaste</span></div>
            <div class="habit"><span class="habit__label">Horario habitual</span><strong>21–22 h</strong><span class="habit__detail">Cuando más leés</span></div>
          </div>

          <div class="profile-finished" data-tour="finished">
            <div class="section-title">
              <h3>Terminados en Bookfun <span class="chip">${finishedList.length}</span></h3>
            </div>
            ${finishedList.length
              ? html`
                <ul class="finished-list">
                  ${finishedList.map(
                    (f) => html`
                      <li class="finished-item accent-${f.book.accent}">
                        <span class="finished-item__medal">${raw(Icon('medal'))}</span>
                        <div>
                          <strong class="text-editorial">${f.book.title}</strong>
                          <span>${f.book.author} · ${f.pages} páginas · ${new Date(f.finishedAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}</span>
                        </div>
                        <a class="btn btn--ghost btn--sm" href="#${ROUTES.BOOK}/${f.book.id}">Ver</a>
                      </li>`
                  )}
                </ul>`
              : html`<p class="text-sm muted">Cuando llegues al 100 % de un libro, aparece acá con su insignia.</p>`}
          </div>

          ${webBooks.length
            ? html`
              <div class="profile-finished">
                <div class="section-title">
                  <h3>Agregados desde la web <span class="chip">${webBooks.length}</span></h3>
                  <a href="#${ROUTES.CATALOG}" class="text-sm">Buscar más →</a>
                </div>
                <ul class="finished-list">
                  ${webBooks.map(
                    (b) => html`
                      <li class="finished-item accent-${b.accent}">
                        <span class="finished-item__medal">${raw(Icon(b.source ? 'library' : 'globe'))}</span>
                        <div>
                          <strong class="text-editorial">${b.title}</strong>
                          <span>${b.author} · ${b.source ? 'texto íntegro' : 'vista previa'}</span>
                        </div>
                        <a class="btn btn--ghost btn--sm" href="#${ROUTES.BOOK}/${b.id}">Ver</a>
                      </li>`
                  )}
                </ul>
              </div>`
            : ''}
        </article>

        <section class="col-12" aria-labelledby="favs-title">
          <div class="section-title">
            <h2 id="favs-title">Mis favoritos <span class="chip">${favorites.length}</span></h2>
            ${favorites.length ? html`<a href="#${ROUTES.CATALOG}" class="text-sm">Seguir explorando →</a>` : ''}
          </div>
          ${favorites.length
            ? html`<div class="grid">${favorites.map((b) => html`<div class="col-3 col-lg-4 col-md-6 col-sm-12">${BookCard(b, { favorite: true })}</div>`)}</div>`
            : html`
              <div class="empty">
                <span class="empty__icon">${raw(Icon('heart'))}</span>
                <h3>Guardá los libros que te interesan</h3>
                <p>Tocá el corazón en cualquier tarjeta del catálogo y aparecen acá.</p>
                <a class="btn btn--primary" href="#${ROUTES.CATALOG}">Explorar libros ${raw(Icon('arrow-right'))}</a>
              </div>`}
        </section>
      </div>`;

    return AppShell({ active: ROUTES.PROFILE, className: 'profile', content });
  }

  function tourSteps() {
    return [
      { target: '[data-tour="photo"]', title: 'Tu foto', text: 'Subí una imagen desde tu dispositivo: se recorta en cuadrado, se achica y se guarda solo en este navegador.', placement: 'bottom' },
      { target: '[data-tour="theme"]', title: 'Claro u oscuro', text: 'Los dos temas usan la misma paleta pastel; cambia el fondo, no la identidad.', placement: 'bottom' },
      { target: '[data-tour="tour"]', title: 'Volver a ver esto', text: 'Si querés repasar los tutoriales, desde acá se reinician en todas las pantallas.', placement: 'top' },
      { target: '[data-tour="finished"]', title: 'Tus libros terminados', text: 'Cada libro que llega al 100 % suma su insignia acá y a las estadísticas del panel.', placement: 'top' },
    ];
  }

  function mount(root) {
    $('[data-logout]', root).addEventListener('click', () => {
      AuthService.logout();
      Toast.show('Sesión cerrada. ¡Hasta la próxima lectura!', { type: 'info' });
      BookFun.router.navigate(ROUTES.HOME);
    });

    $('[data-tour-replay]', root).addEventListener('click', () => {
      Tour.reset();
      Toast.show('Tutoriales reiniciados: cada pantalla te vuelve a guiar la primera vez que entres.', { type: 'info' });
      BookFun.router.navigate(ROUTES.DASHBOARD);
    });

    const input = $('[data-photo-input]', root);
    $$('[data-photo-pick]', root).forEach((b) => b.addEventListener('click', () => input.click()));
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      BookFun.utils
        .fileToSquareDataUrl(file, 192)
        .then((dataUrl) => {
          AuthService.updateProfile({ photo: dataUrl });
          Toast.show('Foto de perfil actualizada.');
          BookFun.router.refresh();
        })
        .catch((error) => Toast.show(error.message || 'No pudimos usar esa imagen.', { type: 'error' }));
    });
    const remove = $('[data-photo-remove]', root);
    if (remove) {
      remove.addEventListener('click', () => {
        AuthService.updateProfile({ photo: null });
        Toast.show('Foto quitada. Volvés a tus iniciales.', { type: 'info' });
        BookFun.router.refresh();
      });
    }

    Tour.maybeStart('profile', tourSteps);
  }

  function unmount() {
    Tour.cancelPending();
  }

  BookFun.screens.ProfileScreen = { id: 'profile', title: 'Mi perfil', requiresAuth: true, render, mount, unmount, tourSteps };
})(window.BookFun);
