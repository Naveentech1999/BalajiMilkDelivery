import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

import { autoUpdate } from './lib/autoUpdate';
import { applyTheme } from './lib/theme';
applyTheme();
// Colours follow the time of day, also when the app wakes up later.
setInterval(applyTheme, 60000);
document.addEventListener('visibilitychange', applyTheme);
// Animations rest while the app is in the background, to save battery.
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('asleep', document.hidden));
if (import.meta.env.PROD) autoUpdate();
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
if ('serviceWorker' in navigator && import.meta.env.PROD && !import.meta.env.VITE_DEMO) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(e => console.error('Service worker registration failed:', e));
  });
}
