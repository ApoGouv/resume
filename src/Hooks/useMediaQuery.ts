import { useCallback, useSyncExternalStore } from 'react';

/**
 * Returns whether a CSS media query matches, and updates when that changes.
 *
 * It uses React's `useSyncExternalStore`, which reads a value that lives outside React
 * (here: the browser's media-query state) and re-renders when it changes. Unlike reading
 * `window.matchMedia` during render, this is safe on a server without `window`:
 * there React uses the server snapshot, `false`. For this app's `max-width` queries
 * `false` means the desktop layout; on a mobile browser the real value takes over after
 * the first client render (or after hydration).
 */
function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQueryList = window.matchMedia(query);
      try {
        mediaQueryList.addEventListener('change', onChange);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (e) {
        // Backwards compatibility for old browsers
        mediaQueryList.addListener(onChange);
      }

      return () => {
        try {
          mediaQueryList.removeEventListener('change', onChange);
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (e) {
          // Backwards compatibility for old browsers
          mediaQueryList.removeListener(onChange);
        }
      };
    },
    [query]
  );

  // Client snapshot: the current answer from the browser.
  const getSnapshot = () => window.matchMedia(query).matches;

  // Server snapshot: no browser, so assume the desktop layout.
  const getServerSnapshot = () => false;

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export default useMediaQuery;
