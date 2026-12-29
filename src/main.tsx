import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from './utils/i18n.tsx';
import { RuntimeErrorBoundary } from './components/RuntimeErrorBoundary.tsx';
import { installGlobalOfflineFetchGuard, flushOfflineOutboxNow } from './utils/offlineContinuityEngine.ts';
import { installGlobalRuntimeAutoHealer } from './utils/runtimeAutoHealer.ts';
import { attemptOneTimeReloadForChunkError, purgeStaleServiceWorkerCaches } from './utils/lazyWithRetry.ts';

installGlobalOfflineFetchGuard();

if (typeof window !== 'undefined') {
  const scheduleHealer = () => {
    installGlobalRuntimeAutoHealer();
  };
  const win = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(scheduleHealer, { timeout: 600 });
  } else {
    window.setTimeout(scheduleHealer, 120);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    attemptOneTimeReloadForChunkError();
  });

  if ('serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/', updateViaCache: 'none' })
          .then(() => {
            if (navigator.onLine) {
              void flushOfflineOutboxNow();
            }
          })
          .catch(() => {});
      });
    } else {
      void purgeStaleServiceWorkerCaches();
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <RuntimeErrorBoundary>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </RuntimeErrorBoundary>
);
