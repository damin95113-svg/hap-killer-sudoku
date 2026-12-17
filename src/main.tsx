import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support when running as a standalone site (skipped inside sandboxed frames).
try {
  if ('serviceWorker' in navigator && window.top === window.self && location.protocol === 'https:' && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
} catch { /* sandboxed */ }
