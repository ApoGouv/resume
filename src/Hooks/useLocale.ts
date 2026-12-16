// Hooks\useLocale.ts
import { useLocation } from 'react-router-dom';
import { EL_LOCALE, EN_LOCALE } from '@/constants';

/**
 * The route is the only source of the locale: `/en` and `/en/...` are English,
 * everything else (including unknown routes such as `/enx` or `/english`) is Greek.
 */
export const getLocaleFromPathname = (pathname: string): string =>
  pathname === '/en' || pathname.startsWith('/en/') ? EN_LOCALE : EL_LOCALE;

/**
 * Returns the locale of the current route. It is derived during render, so the very first
 * render (on the server too) already uses the right language.
 * Must be used inside a router.
 */
const useLocale = (): { appLocale: string } => {
  const { pathname } = useLocation();
  return { appLocale: getLocaleFromPathname(pathname) };
};

export default useLocale;
