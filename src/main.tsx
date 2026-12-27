import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

import { autoUpdate } from './lib/autoUpdate';
import { applyTheme } from './lib/theme';
applyTheme();
if (import.meta.env.PROD) autoUpdate();
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
if ('serviceWorker' in navigator && import.meta.env.PROD && !import.meta.env.VITE_DEMO) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(e => console.error('Service worker registration failed:', e));
  });
}
