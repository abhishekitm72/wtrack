type UpdateReadyListener = (applyUpdate: () => void) => void;

const listeners = new Set<UpdateReadyListener>();
let pendingApplyUpdate: (() => void) | null = null;

function notifyUpdateReady(registration: ServiceWorkerRegistration): void {
  const applyUpdate = () => {
    const waiting = registration.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  };
  pendingApplyUpdate = applyUpdate;
  listeners.forEach((listener) => listener(applyUpdate));
}

/**
 * Subscribe to service worker update notifications so the UI can prompt the
 * user to reload when a new version of the app has finished installing.
 */
export function subscribeToServiceWorkerUpdate(listener: UpdateReadyListener): () => void {
  listeners.add(listener);
  if (pendingApplyUpdate) {
    listener(pendingApplyUpdate);
  }
  return () => {
    listeners.delete(listener);
  };
}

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

  let isRefreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (isRefreshing) return;
    isRefreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          notifyUpdateReady(registration);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;

          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdateReady(registration);
            }
          });
        });
      })
      .catch(() => {
        // Service worker registration failure should never block app usage
      });
  });
}
