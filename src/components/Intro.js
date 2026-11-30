/**
 * BOOKFUN · Intro
 * Apertura cinematográfica (≈6 s) la primera vez en la sesión: video de fondo
 * (libro abierto, assets/video/intro.mp4), isotipo que se dibuja, logotipo letra
 * por letra, claim y línea de avance. Omitible con "Saltar", Escape o Enter.
 * No bloquea la navegación: la pantalla de destino ya está renderizada debajo.
 * Si el video no carga (o prefers-reduced-motion), queda el fondo con manchas pastel.
 */
(function (BookFun) {
  'use strict';

  const { html, raw } = BookFun.utils.dom;
  const { STORAGE_KEYS, APP } = BookFun.config;
  const { Icon } = BookFun.components;

  const DURATION = 6200;
  const VIDEO_SRC = 'assets/video/intro.mp4';
  let timer = null;

  const seen = () => {
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.INTRO_SEEN) === '1';
    } catch (error) {
      return true;
    }
  };

  const markSeen = () => {
    try {
      window.sessionStorage.setItem(STORAGE_KEYS.INTRO_SEEN, '1');
    } catch (error) {
      /* sin sessionStorage la intro simplemente no se repite en esta carga */
    }
  };

  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldPlay = () => !seen() && !reducedMotion();

  function finish(node) {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    if (!node || !node.isConnected) return;
    const video = node.querySelector('video');
    node.classList.add('intro--leave');
    setTimeout(() => {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      node.remove();
    }, 620);
  }

  function onKey(event) {
    if (event.key === 'Escape' || event.key === 'Enter') finish(document.querySelector('.intro'));
  }

  function play() {
    const existing = document.querySelector('.intro');
    if (existing) existing.remove();
    markSeen();

    const node = document.createElement('div');
    node.className = 'intro';
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-label', 'Introducción');
    node.innerHTML = String(html`
      ${reducedMotion() ? '' : html`<video class="intro__video" autoplay muted playsinline preload="auto" aria-hidden="true"><source src="${VIDEO_SRC}" type="video/mp4" /></video>`}
      <div class="intro__blob intro__blob--a"></div>
      <div class="intro__blob intro__blob--b"></div>
      <div class="intro__blob intro__blob--c"></div>
      <div class="intro__veil"></div>
      <div class="intro__content">
        <div class="intro__mark" aria-hidden="true">
          <svg viewBox="0 0 120 120" class="intro__mark-svg">
            <path class="intro__mark-stroke" d="M60 40c-9-6-19-9-32-9v48c13 0 23 3 32 9 9-6 19-9 32-9V31c-13 0-23 3-32 9z"/>
            <path class="intro__mark-stroke intro__mark-stroke--2" d="M60 40v48"/>
            <path class="intro__mark-stroke intro__mark-stroke--3" d="M74 34v22l6-4.5 6 4.5V33"/>
          </svg>
        </div>
        <h1 class="intro__wordmark">Book<em>fun</em></h1>
        <p class="intro__tagline">${APP.tagline}</p>
        <div class="intro__bar"><i></i></div>
      </div>
      <button type="button" class="intro__skip" data-intro-skip>Saltar intro ${raw(Icon('arrow-right'))}</button>`);

    document.body.appendChild(node);
    const video = node.querySelector('video');
    if (video) {
      node.classList.add('intro--video');
      video.addEventListener('canplay', () => node.classList.add('intro--video-ready'), { once: true });
      video.addEventListener('error', () => node.classList.remove('intro--video', 'intro--video-ready'), { once: true });
      video.addEventListener('ended', () => finish(node), { once: true });
      const attempt = video.play();
      if (attempt && attempt.catch) attempt.catch(() => node.classList.remove('intro--video', 'intro--video-ready'));
    }
    node.querySelector('[data-intro-skip]').addEventListener('click', () => finish(node));
    document.addEventListener('keydown', onKey);
    timer = setTimeout(() => finish(node), DURATION);
    return node;
  }

  BookFun.components.Intro = { play, shouldPlay, DURATION };
})(window.BookFun);
