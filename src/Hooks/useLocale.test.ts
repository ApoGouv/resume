import { describe, expect, it } from 'vitest';
import { getLocaleFromPathname } from '@/Hooks/useLocale';

// The route decides the language: "/en" and "/en/..." are English,
// everything else (including unknown routes) is Greek.

describe('getLocaleFromPathname', () => {
  it.each([
    ['/en', 'en-US'],
    ['/en/', 'en-US'],
    ['/en/letter-draft', 'en-US'],
    ['/en/no-such-route', 'en-US'],
  ])('returns English for "%s"', (pathname, expectedLocale) => {
    expect(getLocaleFromPathname(pathname)).toBe(expectedLocale);
  });

  it.each([
    ['/', 'el-GR'],
    ['/letter-draft', 'el-GR'],
    ['/no-such-route', 'el-GR'],
    // Paths that only begin with the letters "en" are not the English route
    ['/enx', 'el-GR'],
    ['/english', 'el-GR'],
    ['/en-letter-draft', 'el-GR'],
  ])('returns Greek for "%s"', (pathname, expectedLocale) => {
    expect(getLocaleFromPathname(pathname)).toBe(expectedLocale);
  });
});
