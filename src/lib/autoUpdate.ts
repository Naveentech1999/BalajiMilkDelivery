/** Phones keep the app asleep and wake up an old copy. Whenever the app comes to the
 *  front, ask the server which version is live and reload once if this one is older. */
const TRIED = 'updated-to';

/** Never reload while something is being typed, a sheet is open or a login code is awaited. */
function busy() {
  if (document.querySelector('.backdrop, .otp')) return true;
  if (document.activeElement?.matches('input, textarea, select')) return true;
  return [...document.querySelectorAll<HTMLInputElement>('input, textarea')]
    .some(i => !['date', 'month', 'checkbox', 'radio', 'search'].includes(i.type) && i.value !== '');
}

export function autoUpdate() {
  const own = document.querySelector<HTMLScriptElement>('script[type=module][src*="/assets/index-"]')?.getAttribute('src');
  if (!own) return;
  let waiting = '', checking = false;
  const apply = () => {
    if (!waiting || busy() || !navigator.onLine) return;
    try {
      if (sessionStorage.getItem(TRIED) === waiting) return; // one try per version, so it can never loop
      sessionStorage.setItem(TRIED, waiting);
    } catch { return; }
    location.reload();
  };
  const check = async () => {
    if (document.visibilityState !== 'visible' || checking) return;
    checking = true;
    try {
      const res = await fetch(`/?check=${Date.now()}`, { cache: 'no-store' });
      const live = res.ok ? (await res.text()).match(/\/assets\/index-[\w-]+\.js/)?.[0] : undefined;
      waiting = live && live !== own ? live : '';
      apply();
    } catch { /* offline: check again next time */ } finally { checking = false; }
  };
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('online', check);
  setInterval(check, 30 * 60000);
  setInterval(apply, 5000);
  void check();
}
