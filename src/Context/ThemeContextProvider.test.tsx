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
// `act(...)` tells React to finish all updates (state changes and effects) before the test
// continues, so we only check the final, settled result.

beforeEach(() => {
  // Every test starts as a first-time visitor with nothing saved.
  localStorage.clear();
});

afterEach(() => {
  // Unmount what the test rendered, so nothing carries over into the next test.
  cleanup();
});

describe('ThemeProvider: dark mode', () => {
  it('starts with dark mode off when nothing is saved', () => {
    const { result } = renderHook(() => useDarkMode(), {
      wrapper: ThemeProvider,
    });

    expect(result.current.darkMode).toBe(false);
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
    expect(localStorage.getItem('darkMode')).toBe('true');
  });
});

describe('ThemeProvider: Expanded View', () => {
  it('starts with Expanded View off when nothing is saved', () => {
    const { result } = renderHook(() => useExpandedView(), {
      wrapper: ThemeProvider,
    });

    expect(result.current.expandedView).toBe(false);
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
    expect(localStorage.getItem('expandedView')).toBe('true');
  });
});
