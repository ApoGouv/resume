// @vitest-environment jsdom
// ↑ Runs this file in "jsdom", a simulated browser inside Node.js.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { HashRouter, StaticRouter } from 'react-router-dom';
import ThemeProvider from '@/Context/ThemeContextProvider';
import { RenderDateContext } from '@/Context/RenderDateContext';
import ResumePage from '@/Pages/ResumePage/ResumePage';

// These tests run the real app in a simulated browser to check two things:
// 1. Hydration: React can take over HTML rendered on a server without any mismatch,
//    even for a returning visitor with saved preferences.
// 2. Printing: Expanded View is app-only. Printing shows the compact résumé, and
//    afterwards the visitor gets back the Expanded View state they had before printing.
//    Printing never changes the saved preference.

const RENDER_DATE = '2026-12-14';

// jsdom does not implement `window.matchMedia`. This small fake answers every query as a
// screen of the width the test chooses (desktop by default), and ignores change listeners.
// The app only asks "max-width: 767.99px" (mobile) and "min-width: 768px" (not mobile).
let mobileScreen = false;

function fakeMatchMedia(query: string) {
  return {
    matches: query.includes('max-width') ? mobileScreen : !mobileScreen,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

beforeEach(() => {
  mobileScreen = false;
  localStorage.clear();
  window.location.hash = '';
  vi.stubGlobal('matchMedia', fakeMatchMedia);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// The app as the browser entry point (src/index.tsx) renders it.
function App() {
  return (
    <RenderDateContext.Provider value={RENDER_DATE}>
      <ThemeProvider>
        <HashRouter useTransitions={false}>
          <ResumePage />
        </HashRouter>
      </ThemeProvider>
    </RenderDateContext.Provider>
  );
}

describe('ResumePage hydration', () => {
  it.each([
    { route: '/', hash: '', locale: 'el-GR', screen: 'desktop' },
    { route: '/en', hash: '#/en', locale: 'en-US', screen: 'desktop' },
    { route: '/', hash: '', locale: 'el-GR', screen: 'mobile' },
  ])(
    'hydrates the server HTML for "$route" on a $screen screen without mismatches when dark mode and Expanded View were saved',
    async ({ route, hash, locale, screen }) => {
      // Arrange: the HTML a server would produce for the route (with default preferences
      // and the desktop layout, because a server cannot know the screen size)…
      const serverHtml = renderToString(
        <RenderDateContext.Provider value={RENDER_DATE}>
          <ThemeProvider>
            <StaticRouter location={route}>
              <ResumePage />
            </StaticRouter>
          </ThemeProvider>
        </RenderDateContext.Provider>
      );
      const container = document.createElement('div');
      container.innerHTML = serverHtml;
      document.body.appendChild(container);

      // …and a returning visitor on that page and screen who saved both preferences.
      window.location.hash = hash;
      mobileScreen = screen === 'mobile';
      localStorage.setItem('darkMode', 'true');
      localStorage.setItem('expandedView', 'true');

      // React reports hydration mismatches through `onRecoverableError` and console errors.
      const recoverableErrors: unknown[] = [];
      const consoleError = vi.spyOn(console, 'error');

      // Act: let React take over the server HTML
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(container, <App />, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        });
      });

      // Assert: no mismatch, the right language, the saved preferences are applied and still saved
      expect(recoverableErrors).toEqual([]);
      expect(consoleError).not.toHaveBeenCalled();
      expect(container.querySelector('[data-rs-locale]')?.getAttribute('data-rs-locale')).toBe(locale);
      expect(document.body.classList.contains('dark-mode')).toBe(true);
      expect(document.body.classList.contains('expanded-view')).toBe(true);
      expect(localStorage.getItem('darkMode')).toBe('true');
      expect(localStorage.getItem('expandedView')).toBe('true');

      // The mobile layout moves Work Experience into the first (left) column after hydration.
      const workExperienceColumn = container.querySelector('#workExperience')?.parentElement;
      expect(workExperienceColumn?.classList.contains('resume__left')).toBe(screen === 'mobile');

      // Clean up
      act(() => root?.unmount());
      container.remove();
    }
  );
});

describe('ResumePage printing', () => {
  // The browser fires 'beforeprint' before printing and 'afterprint' after it.
  function printWithBrowser() {
    act(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });
  }

  it('turns Expanded View off for printing and back on afterwards, without changing the saved preference', () => {
    // Arrange: Expanded View is on and saved as on
    localStorage.setItem('expandedView', 'true');
    render(<App />);
    expect(document.body.classList.contains('expanded-view')).toBe(true);

    // Act + Assert: compact while printing, but the saved preference stays on…
    act(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    expect(document.body.classList.contains('expanded-view')).toBe(false);
    expect(localStorage.getItem('expandedView')).toBe('true');

    // …and Expanded View is back afterwards, still saved as on
    act(() => {
      window.dispatchEvent(new Event('afterprint'));
    });
    expect(document.body.classList.contains('expanded-view')).toBe(true);
    expect(localStorage.getItem('expandedView')).toBe('true');
  });

  it('still saves an Expanded View change the visitor makes after printing', () => {
    // Arrange: Expanded View saved as on, and one complete print
    localStorage.setItem('expandedView', 'true');
    const { container } = render(<App />);
    printWithBrowser();

    // Act: the visitor turns Expanded View off with the menu
    fireEvent.click(
      container.querySelector('[data-rs-id="rs-menu-toggle-expanded-view"]')!
    );

    // Assert: a real change is saved as usual
    expect(document.body.classList.contains('expanded-view')).toBe(false);
    expect(localStorage.getItem('expandedView')).toBe('false');
  });

  it('leaves Expanded View off after printing when the visitor had turned it off', () => {
    // Arrange: saved as on, then turned off by the visitor before printing
    localStorage.setItem('expandedView', 'true');
    const { container } = render(<App />);
    fireEvent.click(
      container.querySelector('[data-rs-id="rs-menu-toggle-expanded-view"]')!
    );
    expect(localStorage.getItem('expandedView')).toBe('false');

    // Act
    printWithBrowser();

    // Assert
    expect(localStorage.getItem('expandedView')).toBe('false');
    expect(document.body.classList.contains('expanded-view')).toBe(false);
  });

  it.each([true, false])(
    'restores Expanded View = %s after printing with the menu Print button',
    (expandedViewBefore) => {
      // Arrange
      localStorage.setItem('expandedView', String(expandedViewBefore));
      const { container } = render(<App />);

      // jsdom cannot print. This fake `window.print` fires the browser's print events,
      // and it records whether Expanded View was off at the moment of printing.
      let expandedViewWhilePrinting: boolean | undefined;
      vi.stubGlobal('print', () => {
        window.dispatchEvent(new Event('beforeprint'));
        expandedViewWhilePrinting = document.body.classList.contains('expanded-view');
        window.dispatchEvent(new Event('afterprint'));
      });

      // Act
      fireEvent.click(container.querySelector('[data-rs-id="rs-menu-print"]')!);

      // Assert: compact while printing, and the previous state afterwards
      expect(expandedViewWhilePrinting).toBe(false);
      expect(localStorage.getItem('expandedView')).toBe(String(expandedViewBefore));
      expect(document.body.classList.contains('expanded-view')).toBe(expandedViewBefore);
    }
  );

  it('keeps the saved Expanded View preference when a print never finishes, and shows it again after the next print', () => {
    // Arrange: Expanded View is on, and a print starts but the browser never fires
    // 'afterprint' (a known limitation: the page stays in printing mode until then).
    localStorage.setItem('expandedView', 'true');
    render(<App />);
    act(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    expect(document.body.classList.contains('expanded-view')).toBe(false);
    expect(localStorage.getItem('expandedView')).toBe('true');

    // Act: a later, complete print
    printWithBrowser();

    // Assert: the preference was never lost, and Expanded View is shown again
    expect(localStorage.getItem('expandedView')).toBe('true');
    expect(document.body.classList.contains('expanded-view')).toBe(true);
  });
});
