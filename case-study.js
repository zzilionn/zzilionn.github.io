// Shared behaviour for every case study page.
// Nav title, table of contents, image lightbox, video controls.

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ——— NAV TITLE: appears once the page title has scrolled under the nav ———
  const nav = document.querySelector('.site-nav');
  const navTitle = document.querySelector('.nav-title');
  const pageTitle = document.querySelector('.hero h1');

  if (nav && pageTitle) {
    const update = () => {
      const past = pageTitle.getBoundingClientRect().bottom < nav.offsetHeight;
      nav.classList.toggle('scrolled', past);
      if (navTitle) navTitle.classList.toggle('visible', past);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // ——— TABLE OF CONTENTS: highlight the section in view ———
  const tocLinks = [...document.querySelectorAll('.toc a')];
  if (tocLinks.length) {
    const byId = new Map(tocLinks.map(a => [a.hash.slice(1), a]));
    const setActive = id => {
      tocLinks.forEach(a => a.removeAttribute('aria-current'));
      const link = byId.get(id);
      if (link) link.setAttribute('aria-current', 'true');
    };
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    byId.forEach((_, id) => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  // ——— LIGHTBOX ———
  const zoomables = document.querySelectorAll('img[data-zoom]');
  if (zoomables.length) {
    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', 'Enlarged image');
    dialog.innerHTML = '<button class="lightbox-close" type="button">Close</button><img alt="">';
    document.body.appendChild(dialog);

    const big = dialog.querySelector('img');
    const close = () => dialog.close();
    let lastFocus = null;

    zoomables.forEach(img => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'Enlarge image: ' + img.alt);
      const open = () => {
        lastFocus = img;
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        dialog.showModal();
      };
      img.addEventListener('click', open);
      img.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    });

    dialog.querySelector('.lightbox-close').addEventListener('click', close);
    // A click on the backdrop lands on the dialog element itself
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('close', () => { if (lastFocus) lastFocus.focus(); });
  }

  // ——— VIDEOS: pause button, reduced motion, pause when off screen ———
  const PLAY = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 0l9 5-9 5z"/></svg>';
  const PAUSE = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 0h3v10H1zM6 0h3v10H6z"/></svg>';

  document.querySelectorAll('.video-frame').forEach(frame => {
    const video = frame.querySelector('video');
    if (!video) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'video-toggle';
    frame.appendChild(btn);

    const render = () => {
      btn.innerHTML = video.paused ? PLAY + 'Play' : PAUSE + 'Pause';
      btn.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + ' video');
    };

    if (reduceMotion) {
      video.removeAttribute('autoplay');
      video.pause();
    }

    btn.addEventListener('click', () => {
      if (video.paused) {
        video.dataset.userPaused = '';
        video.play();
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
    });

    video.addEventListener('play', render);
    video.addEventListener('pause', render);
    render();
  });

  // Save battery: autoplay videos only run while visible
  if (!reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (v.dataset.userPaused === 'true') return;
        if (isIntersecting) v.play().catch(() => {});
        else v.pause();
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('video[autoplay]').forEach(v => io.observe(v));
  }
})();
