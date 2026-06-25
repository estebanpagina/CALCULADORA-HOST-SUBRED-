/**
 * Sistemas de Davinson — Página de inicio
 * Intro GIF + transición al home
 */

(function () {
  'use strict';

  const INTRO_MIN_MS = 2800;
  const INTRO_MAX_MS = 12000;
  const INTRO_FALLBACK_MS = 3500;

  const splash = document.getElementById('splash');
  const splashGif = document.getElementById('splashGif');
  const splashLoader = document.getElementById('splashLoader');
  const splashProgressBar = document.getElementById('splashProgressBar');
  const splashProgress = document.getElementById('splashProgress');
  const btnSkipIntro = document.getElementById('btnSkipIntro');
  const homeApp = document.getElementById('homeApp');
  const btnHomeTheme = document.getElementById('btnHomeTheme');

  let dismissed = false;
  let splashHandled = false;
  let progressTimer = null;
  let maxTimer = null;
  let startTime = 0;

  function initTheme() {
    const saved = localStorage.getItem('sistemas-davinson-theme');
    const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('sistemas-davinson-theme', next);
  }

  function setProgress(percent) {
    const p = Math.min(100, Math.max(0, percent));
    if (splashProgressBar) splashProgressBar.style.width = `${p}%`;
    if (splashProgress) splashProgress.setAttribute('aria-valuenow', String(Math.round(p)));
  }

  function startProgressAnimation(durationMs) {
    startTime = Date.now();
    clearInterval(progressTimer);
    progressTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = (elapsed / durationMs) * 100;
      setProgress(pct);
      if (pct >= 100) clearInterval(progressTimer);
    }, 50);
  }

  function dismissIntro() {
    if (dismissed) return;
    dismissed = true;

    clearInterval(progressTimer);
    clearTimeout(maxTimer);
    setProgress(100);

    splash.classList.add('splash--hidden');
    splash.setAttribute('aria-hidden', 'true');

    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');

    if (homeApp) {
      homeApp.removeAttribute('inert');
      homeApp.setAttribute('aria-hidden', 'false');
    }

    setTimeout(() => {
      if (splash.parentNode) splash.remove();
    }, 800);
  }

  function scheduleDismiss(delayMs) {
    startProgressAnimation(delayMs);
    maxTimer = setTimeout(dismissIntro, delayMs);
  }

  function getIntroDuration() {
    const custom = parseInt(splash?.dataset?.introDuration, 10);
    if (Number.isFinite(custom) && custom > 0) {
      return Math.min(INTRO_MAX_MS, Math.max(INTRO_MIN_MS, custom));
    }
    return Math.min(INTRO_MAX_MS, Math.max(INTRO_MIN_MS, INTRO_FALLBACK_MS));
  }

  function onGifReady() {
    if (splashHandled) return;
    splashHandled = true;
    clearTimeout(maxTimer);
    clearInterval(progressTimer);

    if (splashLoader) splashLoader.hidden = true;
    scheduleDismiss(getIntroDuration());
  }

  function onGifError() {
    if (splashHandled) return;
    splashHandled = true;
    clearTimeout(maxTimer);
    clearInterval(progressTimer);

    if (splashGif) splashGif.hidden = true;
    if (splashLoader) splashLoader.hidden = false;
    scheduleDismiss(INTRO_FALLBACK_MS);
  }

  function initSplash() {
    const customSrc = splash?.dataset?.introSrc;
    if (customSrc && splashGif) {
      splashGif.src = customSrc;
    }

    btnSkipIntro?.addEventListener('click', dismissIntro);

    if (!splashGif) {
      scheduleDismiss(INTRO_FALLBACK_MS);
      return;
    }

    splashGif.addEventListener('load', onGifReady);
    splashGif.addEventListener('error', onGifError);

    if (splashGif.complete) {
      if (splashGif.naturalWidth > 0) onGifReady();
      else onGifError();
    } else {
      startProgressAnimation(INTRO_MAX_MS);
      maxTimer = setTimeout(dismissIntro, INTRO_MAX_MS);
    }
  }

  initTheme();
  btnHomeTheme?.addEventListener('click', toggleTheme);
  initSplash();
})();
