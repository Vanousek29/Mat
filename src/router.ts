import { useSyncExternalStore } from 'react';

// Jednoduchý hash router: #/game/abc => ['game', 'abc']. Funguje na jakémkoli statickém hostingu i offline.
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const getHash = () => window.location.hash.replace(/^#\/?/, '');

export function useRoute(): string[] {
  const h = useSyncExternalStore(subscribe, getHash, getHash);
  return h ? h.split('/') : [];
}

export function navigate(path: string, replace = false) {
  const url = '#/' + path.replace(/^\//, '');
  if (replace) window.location.replace(url);
  else window.location.hash = url;
}

export function back(fallback = '') {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback, true);
}
