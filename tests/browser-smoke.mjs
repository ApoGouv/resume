// Browser smoke test: loads the real app in Chromium and checks that each
// HashRouter route renders, uses the right locale, and loads without errors.
//
// It starts its own Vite dev server on PORT (failing if the port is busy),
// so it never uses or stops another server. Run with: npm run test:browser
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

// An unusual port, away from Vite's 5173 (often used by other projects),
// `vite preview` (4173) and `npm run dev:gen-pdfs` (3333).
const HOST = '127.0.0.1';
const PORT = 4599;

// Each route, and what the page should show there.
const routes = [
  { name: 'Greek résumé', hash: '', showsResume: true, locale: 'el-GR', lang: 'el' },
  { name: 'English résumé', hash: '#/en', showsResume: true, locale: 'en-US', lang: 'en' },
  // Unknown routes show the 404 page, in Greek because the path does not start with /en.
  { name: 'Unknown route', hash: '#/no-such-route', showsResume: false, lang: 'el' },
];

const RESUME = '[data-rs-id="rs-resume"]';
const NOT_FOUND_PAGE = '#error-404-container';

async function checkRoute(browser, baseUrl, route) {
  // A new context per route gives each one a fresh localStorage, so a locale
  // saved by an earlier route cannot affect the next one.
  const context = await browser.newContext();
  const page = await context.newPage();

  // Collect browser problems while the page loads.
  const problems = [];
  page.on('pageerror', (error) => problems.push(`Uncaught error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`Console error: ${message.text()}`);
  });
  page.on('requestfailed', (request) => {
    problems.push(`Request failed: ${request.url()} (${request.failure()?.errorText})`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      problems.push(`HTTP ${response.status()}: ${response.url()}`);
    }
    // The Vite dev server answers a missing file with index.html and status 200,
    // so an image, font, stylesheet or script that comes back as HTML is missing.
    const type = response.request().resourceType();
    const contentType = response.headers()['content-type'] ?? '';
    if (['image', 'font', 'stylesheet', 'script'].includes(type) && contentType.startsWith('text/html')) {
      problems.push(`Missing ${type} (served as HTML): ${response.url()}`);
    }
  });

  try {
    await page.goto(baseUrl + route.hash);
    // Wait for the app to render either the résumé or the 404 page,
    // then for its effects (such as setting the locale) to finish.
    await page.waitForSelector(`${RESUME}, ${NOT_FOUND_PAGE}`, { timeout: 15000 });
    await page.waitForLoadState('networkidle');

    const resumeCount = await page.locator(RESUME).count();
    const notFoundCount = await page.locator(NOT_FOUND_PAGE).count();
    const htmlLang = await page.locator('html').getAttribute('lang');

    if (route.showsResume) {
      assert.equal(resumeCount, 1, 'expected exactly one résumé element');
      assert.equal(notFoundCount, 0, 'expected no 404 page');
      const resumeLocale = await page.locator(RESUME).getAttribute('data-rs-locale');
      assert.equal(resumeLocale, route.locale, 'résumé data-rs-locale');
    } else {
      assert.equal(resumeCount, 0, 'expected no résumé element');
      assert.equal(notFoundCount, 1, 'expected the 404 page');
    }
    assert.equal(htmlLang, route.lang, '<html lang>');
    assert.equal(
      problems.length,
      0,
      `expected no browser errors or failed requests, got:\n  ${problems.join('\n  ')}`
    );
  } finally {
    await context.close();
  }
}

let server;
let browser;
let failures = 0;
try {
  server = await createServer({
    server: { host: HOST, port: PORT, strictPort: true },
    // A separate dependency cache, so this test never shares or locks the
    // cache used by a normal `npm run dev`.
    cacheDir: 'node_modules/.vite-browser-smoke',
    clearScreen: false,
  });
  await server.listen();
  const baseUrl = `http://${HOST}:${PORT}${server.config.base}`;

  browser = await chromium.launch();

  for (const route of routes) {
    try {
      await checkRoute(browser, baseUrl, route);
      console.log(`PASS  ${route.name}  (${baseUrl}${route.hash})`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL  ${route.name}  (${baseUrl}${route.hash})`);
      console.error(error);
    }
  }
} catch (error) {
  // The server or browser could not start.
  failures += 1;
  console.error('Browser smoke test could not run:');
  console.error(error);
} finally {
  // Close the browser, then the server we started, even if closing the browser fails.
  try {
    await browser?.close();
  } catch (error) {
    failures += 1;
    console.error('Could not close the browser:', error);
  } finally {
    await server?.close();
  }
}

console.log(failures === 0 ? 'Browser smoke test passed.' : `Browser smoke test failed (${failures}).`);
process.exitCode = failures === 0 ? 0 : 1;
