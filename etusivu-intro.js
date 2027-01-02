/* The public arrival is separate from authentication and page navigation. */
(() => {
  const backdrop = document.getElementById('homeIntro');
  const brand = document.getElementById('homeEdgeBrand');
  if (!backdrop || !brand) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'suomi2050.home-intro.v1';
  brand.hidden = false;
  // Deep links must go directly to the intended section.
  if (motion.matches || location.hash || new URLSearchParams(location.search).has('no-intro')) return;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    // When storage is unavailable, do not replay on every page load.
    return;
  }
  let ended = false;
  let timeout;
  function finish() {
    if (ended) return;
    ended = true;
    clearTimeout(timeout);
    backdrop.hidden = true;
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('focusin', onFocus);
    window.removeEventListener('pagehide', finish);
    window.removeEventListener('hashchange', finish);
    motion.removeEventListener?.('change', finish);
    document.removeEventListener('DOMContentLoaded', build);
    backdrop.classList?.remove('is-playing');
    document.documentElement?.classList.remove('hi-on');
  }
  // The scene borrows the region shapes of the atlas map further down the page.
  function build() {
    if (ended || !backdrop.querySelector) return;
    const layer = backdrop.querySelector('.hi-mk');
    const lit = {MK08:'#c47a52', MK10:'#4f9a78', MK17:'#9a7fc2'};
    if (layer && document.createElementNS) {
      document.querySelectorAll('#fin path.mk').forEach((src, i) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', src.getAttribute('d'));
        path.setAttribute('pathLength', '1');
        path.style.setProperty('--i', i);
        const color = lit[src.dataset.k];
        if (color) { path.classList.add('lit'); path.style.setProperty('--c', color); }
        layer.appendChild(path);
      });
    }
    placeLogo();
    backdrop.classList.add('is-playing');
    const year = document.getElementById('homeIntroYear');
    if (!year || typeof requestAnimationFrame !== 'function') return;
    const start = performance.now();
    const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
    (function tick(now) {
      if (ended) return;
      const t = (now - start) / 1000;
      const value = t < 2.2 ? 1850 + 175 * ease((t - .3) / 1.8) : 2025 + 25 * ease((t - 2.2) / .8);
      year.textContent = Math.round(value);
      year.classList.toggle('is-future', t >= 2.2);
      if (t < 3.1) requestAnimationFrame(tick);
    })(start);
  }
  // Start large in the middle and end exactly on the navigation logo.
  function placeLogo() {
    const logo = document.getElementById('homeIntroLogo');
    const nav = document.querySelector('#nav .brand');
    if (!logo || !nav || !window.innerWidth) return;
    const r = nav.getBoundingClientRect();
    const base = parseFloat(getComputedStyle(nav).fontSize) || 15.2;
    const vw = window.innerWidth, vh = window.innerHeight;
    const natural = nav.scrollWidth || 140;
    const s = Math.max(1.6, Math.min(4.2, vw * .72 / natural));
    logo.style.setProperty('--fs', base * s + 'px');
    const w = logo.offsetWidth, h = logo.offsetHeight;
    const x0 = (vw - w) / 2, y0 = (vh - h) / 2 - vh * .02;
    const onNav = r.width > 0 && r.bottom > 0;
    logo.style.setProperty('--x0', x0 + 'px');
    logo.style.setProperty('--y0', y0 + 'px');
    logo.style.setProperty('--x1', (onNav ? r.left : x0) + 'px');
    logo.style.setProperty('--y1', (onNav ? r.top + (r.height - h / s) / 2 : y0) + 'px');
    logo.style.setProperty('--k', onNav ? 1 / s : 1);
  }
  function onKey(event) {
    // Do not swallow normal keyboard navigation or trap focus.
    if (event.key === 'Escape' || event.key === 'Tab') finish();
  }
  function onFocus(event) {
    if (!backdrop.contains(event.target)) finish();
  }
  backdrop.addEventListener('click', finish, {once:true});
  // The logo lives inside the backdrop, so only the backdrop's own fade ends the scene.
  backdrop.addEventListener('animationend', event => { if (event.target === backdrop) finish(); });
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', onFocus);
  window.addEventListener('pagehide', finish);
  window.addEventListener('hashchange', finish);
  motion.addEventListener?.('change', finish);
  backdrop.hidden = false;
  document.documentElement?.classList.add('hi-on');
  if (document.readyState && document.readyState !== 'loading') build();
  else document.addEventListener('DOMContentLoaded', build, {once:true});
  // Also releases the screen when CSS or animation events are unavailable.
  timeout = setTimeout(finish, 7200);
})();
