/**
 * Registers the generated offline service worker in production builds so the
 * installed iPhone Home Screen Web App boots and functions 100% offline.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) {
    return;
  }
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Service worker registration failure should never block app usage
    });
  });
}
