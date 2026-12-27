import { HEADER_TOP, partOf } from './daypart';

export type Theme = 'system' | 'light' | 'dark';
export function getTheme(): Theme {
  try { const t = localStorage.getItem('theme'); if (t === 'light' || t === 'dark') return t; } catch { /* ignore */ }
  return 'system';
}
export function isDark(t: Theme = getTheme()) {
  return t === 'dark' || (t === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}
export function setTheme(t: Theme) {
  try { if (t === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', t); } catch { /* ignore */ }
  applyTheme();
  window.dispatchEvent(new Event('themechange'));
}
export function applyTheme() {
  const t = getTheme(), root = document.documentElement;
  if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const part = partOf();
  root.setAttribute('data-part', part);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark(t) ? '#171b22' : HEADER_TOP[part]);
}
