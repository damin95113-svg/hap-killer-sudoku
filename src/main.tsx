import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { I18nProvider } from './i18n';
import { ToastProvider } from './ui/Toast';
import { isNative } from './platform';
import { trackView } from './cloud/track';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </I18nProvider>
  </StrictMode>,
);

// Offline support when running as a standalone site (skipped inside sandboxed frames).
try {
  if (!isNative && 'serviceWorker' in navigator && window.top === window.self && location.protocol === 'https:' && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
} catch { /* sandboxed */ }

// count the visit for the owner's /stats/ page (no-op without Supabase)
try { if (window.top === window.self || isNative) setTimeout(trackView, 1200); } catch { /* sandboxed */ }
