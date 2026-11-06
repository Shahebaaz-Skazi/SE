import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import { ErrorBoundary } from './components/UI/ErrorBoundary.jsx'
import { generateThemeVariables, applyThemeToDocument, BRAND_THEME_VERSION, DEFAULT_CREAM, DEFAULT_COLOUR1 } from './lib/theme'

// Pre-apply persisted theme so first paint matches chosen theme immediately
try {
  const savedThemeVersion = localStorage.getItem('theme-version');
  if (savedThemeVersion !== BRAND_THEME_VERSION) {
    localStorage.setItem('theme-version', BRAND_THEME_VERSION);
    localStorage.setItem('theme-color', DEFAULT_COLOUR1);
    localStorage.removeItem('theme-vars');
  }
  applyThemeToDocument(generateThemeVariables(DEFAULT_COLOUR1, DEFAULT_CREAM));
} catch (e) {
  console.warn('Failed to pre-apply theme:', e);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  if (process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.log('SW registration failed: ', err);
      });
    });
  } else {
    // Proactively clean up any stale service workers or caches during development
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister();
      }
    });
    if ('caches' in window) {
      caches.keys().then((names) => {
        for (const name of names) {
          caches.delete(name);
        }
      });
    }
  }
}
