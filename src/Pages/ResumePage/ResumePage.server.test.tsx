import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import ThemeProvider from '@/Context/ThemeContextProvider';
import { RenderDateContext } from '@/Context/RenderDateContext';
import ResumePage from '@/Pages/ResumePage/ResumePage';

// These tests render the whole résumé to HTML the way a server (or a build-time
// prerender) would: in plain Node.js, with no `window`, `document` or `localStorage`,
// and without running any effects. They fail if rendering touches a browser-only API.
//
// `StaticRouter` is React Router's router for server rendering: it renders one fixed
// location instead of reading the browser's address bar.

const RENDER_DATE = '2026-12-14';

function renderRoute(location: string) {
  return renderToString(
    <RenderDateContext.Provider value={RENDER_DATE}>
      <ThemeProvider>
        <StaticRouter location={location}>
          <ResumePage />
        </StaticRouter>
      </ThemeProvider>
    </RenderDateContext.Provider>
  );
}

describe('ResumePage rendered on the server', () => {
  it('renders the Greek résumé for "/"', () => {
    const html = renderRoute('/');

    expect(html).toContain('data-rs-locale="el-GR"');
    // 2017-08-01 to 2026-12-14 is 9 full years
    expect(html).toContain('με 9 χρόνια επαγγελματικής εμπειρίας');
    // …and nothing of the English résumé
    expect(html).not.toContain('data-rs-locale="en-US"');
    expect(html).not.toContain('with 9 years of professional experience');
  });

  it('renders the English résumé for "/en"', () => {
    const html = renderRoute('/en');

    expect(html).toContain('data-rs-locale="en-US"');
    expect(html).toContain('with 9 years of professional experience');
    // …and nothing of the Greek résumé
    expect(html).not.toContain('data-rs-locale="el-GR"');
    expect(html).not.toContain('με 9 χρόνια επαγγελματικής εμπειρίας');
  });
});
