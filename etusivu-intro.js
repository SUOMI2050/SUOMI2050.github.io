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
    brand.classList.remove('is-arriving');
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('focusin', onFocus);
    window.removeEventListener('pagehide', finish);
    window.removeEventListener('hashchange', finish);
    motion.removeEventListener?.('change', finish);
  }
  function onKey(event) {
    // Do not swallow normal keyboard navigation or trap focus.
    if (event.key === 'Escape' || event.key === 'Tab') finish();
  }
  function onFocus(event) {
    if (!backdrop.contains(event.target)) finish();
  }
  backdrop.addEventListener('click', finish, {once:true});
  brand.addEventListener('animationend', finish, {once:true});
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', onFocus);
  window.addEventListener('pagehide', finish);
  window.addEventListener('hashchange', finish);
  motion.addEventListener?.('change', finish);
  backdrop.hidden = false;
  brand.classList.add('is-arriving');
  // Also releases the screen when CSS or animation events are unavailable.
  timeout = setTimeout(finish, 2900);
})();
