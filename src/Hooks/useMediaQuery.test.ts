// @vitest-environment jsdom
// ↑ Runs this file in "jsdom", a simulated browser inside Node.js, so React can render hooks.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import useMediaQuery from '@/Hooks/useMediaQuery';

// useMediaQuery asks the browser whether a CSS media query (such as a screen width) matches,
// and updates when the answer changes, e.g. when the window is resized.
//
// jsdom 29.1.1 does not implement `window.matchMedia`, so this file provides a small fake.
// It supports only what the hook uses:
// - `matches`: whether the query currently matches (one shared value the test controls);
// - `addEventListener` / `removeEventListener` for the 'change' event.
// The hook re-reads `matches` when it is notified, so the fake does not need an event object.

const MOBILE_QUERY = '(max-width: 767.99px)';

let queryMatches = false;
let changeListeners: Array<() => void> = [];

function fakeMatchMedia() {
  return {
    matches: queryMatches,
    addEventListener: (_type: string, listener: () => void) => {
      changeListeners.push(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      changeListeners = changeListeners.filter((l) => l !== listener);
    },
  };
}

beforeEach(() => {
  // Start every test from the same state, then install the fake as `window.matchMedia`.
  queryMatches = false;
  changeListeners = [];
  vi.stubGlobal('matchMedia', fakeMatchMedia);
});

afterEach(() => {
  // Unmount what the test rendered, then remove the fake so no other test sees it.
  cleanup();
  vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
  it('returns true when the media query matches', () => {
    // Arrange: the screen is narrow enough to match
    queryMatches = true;

    // Act
    const { result } = renderHook(() => useMediaQuery(MOBILE_QUERY));

    // Assert
    expect(result.current).toBe(true);
  });

  it('returns false when the media query does not match', () => {
    // Arrange: the screen is too wide to match
    queryMatches = false;

    // Act
    const { result } = renderHook(() => useMediaQuery(MOBILE_QUERY));

    // Assert
    expect(result.current).toBe(false);
  });

  it('updates to true when the media query starts matching', () => {
    // Arrange: a wide screen
    const { result } = renderHook(() => useMediaQuery(MOBILE_QUERY));
    expect(result.current).toBe(false);

    // Act: the window becomes narrow, so the browser would announce a 'change'
    act(() => {
      queryMatches = true;
      changeListeners.forEach((listener) => listener());
    });

    // Assert
    expect(result.current).toBe(true);
  });

  it('returns false (the desktop layout) when rendered on the server', () => {
    // Arrange: remove the fake, so calling `window.matchMedia` would throw
    vi.unstubAllGlobals();
    // A tiny component that prints the hook's value
    const ShowMatches = () => String(useMediaQuery(MOBILE_QUERY));

    // Act: render to HTML the way a server does (no effects, no browser APIs)
    const html = renderToString(createElement(ShowMatches));

    // Assert
    expect(html).toBe('false');
  });
});
