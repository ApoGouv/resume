// @vitest-environment jsdom
// ↑ Runs this file in "jsdom", a simulated browser inside Node.js, so that `localStorage`
//   and React rendering are available. Other test files keep using plain Node.js.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import ThemeProvider from '@/Context/ThemeContextProvider';
import useDarkMode from '@/Hooks/useDarkMode';
import useExpandedView from '@/Hooks/useExpandedView';

// These tests protect the user's saved display preferences (dark mode and Expanded View).
//
// `renderHook` renders a hook inside a tiny test component. The `wrapper` option puts the
// real ThemeProvider around it, exactly like the app does. `result.current` always holds
// the hook's latest return value.
//
// `renderHook` and `act(...)` let React finish all updates (state changes and effects)
// before the test continues, so we check the final, settled result: the context values
// after the saved preferences have been restored.

// Reads both preferences from the context at once.
const usePreferences = () => ({ ...useDarkMode(), ...useExpandedView() });

beforeEach(() => {
  // Every test starts as a first-time visitor with nothing saved.
  localStorage.clear();
});

afterEach(() => {
  // Unmount what the test rendered, so nothing carries over into the next test.
  cleanup();
});

describe('ThemeProvider: start-up', () => {
  it('renders the first time with dark mode off, then applies the saved dark mode', () => {
    // Arrange: a returning visitor who chose dark mode last time
    localStorage.setItem('darkMode', 'true');
    const darkModeOnEachRender: boolean[] = [];

    // Act: record the value on every render
    renderHook(
      () => {
        const { darkMode } = useDarkMode();
        darkModeOnEachRender.push(darkMode);
      },
      { wrapper: ThemeProvider }
    );

    // Assert: the first render uses the default (so a server render and the browser's
    // first render produce the same page); the last render shows the saved choice.
    expect(darkModeOnEachRender[0]).toBe(false);
    expect(darkModeOnEachRender[darkModeOnEachRender.length - 1]).toBe(true);
  });

  it('does not overwrite saved preferences on start-up', () => {
    // Arrange
    localStorage.setItem('darkMode', 'true');
    localStorage.setItem('expandedView', 'false');

    // Act
    const { result } = renderHook(usePreferences, { wrapper: ThemeProvider });

    // Assert: the context shows the saved values, and they are still saved
    expect(result.current.darkMode).toBe(true);
    expect(result.current.expandedView).toBe(false);
    expect(localStorage.getItem('darkMode')).toBe('true');
    expect(localStorage.getItem('expandedView')).toBe('false');
  });

  it('removes the old saved locale', () => {
    // Arrange: older versions saved the language; it now comes from the URL only
    localStorage.setItem('appLocale', 'en-US');

    // Act
    renderHook(usePreferences, { wrapper: ThemeProvider });

    // Assert
    expect(localStorage.getItem('appLocale')).toBeNull();
  });
});

describe('ThemeProvider: dark mode', () => {
  it('starts with dark mode off when nothing is saved', () => {
    const { result } = renderHook(() => useDarkMode(), {
      wrapper: ThemeProvider,
    });

    expect(result.current.darkMode).toBe(false);
    expect(localStorage.getItem('darkMode')).toBe('false');
  });

  it('turns dark mode on when it was saved as on', () => {
    // Arrange: a returning visitor who chose dark mode last time
    localStorage.setItem('darkMode', 'true');

    // Act
    const { result } = renderHook(() => useDarkMode(), {
      wrapper: ThemeProvider,
    });

    // Assert
    expect(result.current.darkMode).toBe(true);
    expect(localStorage.getItem('darkMode')).toBe('true');
  });

  it('saves dark mode as on after it is toggled', () => {
    // Arrange
    const { result } = renderHook(() => useDarkMode(), {
      wrapper: ThemeProvider,
    });

    // Act
    act(() => {
      result.current.toggleDarkMode();
    });

    // Assert
    expect(result.current.darkMode).toBe(true);
    expect(localStorage.getItem('darkMode')).toBe('true');
  });
});

describe('ThemeProvider: Expanded View', () => {
  it('starts with Expanded View off when nothing is saved', () => {
    const { result } = renderHook(() => useExpandedView(), {
      wrapper: ThemeProvider,
    });

    expect(result.current.expandedView).toBe(false);
    expect(localStorage.getItem('expandedView')).toBe('false');
  });

  it('turns Expanded View on when it was saved as on', () => {
    // Arrange: a returning visitor who chose Expanded View last time
    localStorage.setItem('expandedView', 'true');

    // Act
    const { result } = renderHook(() => useExpandedView(), {
      wrapper: ThemeProvider,
    });

    // Assert
    expect(result.current.expandedView).toBe(true);
    expect(localStorage.getItem('expandedView')).toBe('true');
  });

  it('saves Expanded View as on after it is toggled', () => {
    // Arrange
    const { result } = renderHook(() => useExpandedView(), {
      wrapper: ThemeProvider,
    });

    // Act
    act(() => {
      result.current.toggleExpandedView();
    });

    // Assert
    expect(result.current.expandedView).toBe(true);
    expect(localStorage.getItem('expandedView')).toBe('true');
  });
});
