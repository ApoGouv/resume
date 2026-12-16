// Browser smoke test: loads the real app in Chromium and checks that each
// HashRouter route renders, uses the right locale, and loads without errors,
// and that printing with Expanded View or dark mode on still gives the compact, light résumé.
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
  // Unknown routes show the 404 page, in Greek because the path is not /en or /en/....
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

// Expanded View and dark mode are app-only: printing must show the compact, light résumé
// even while the `expanded-view` or `dark-mode` class is still on <body> (e.g. Ctrl+P
// before React has re-rendered). `emulateMedia({ media: 'print' })` applies the print CSS
// *without* firing 'beforeprint', so the app never removes those classes: only the print
// CSS can make the output compact and light.
//
// What this does NOT prove: emulateMedia keeps the browser window's size and does not
// split the page into sheets, so it cannot show that a real print or PDF is one page.
async function checkPrintIsCompact(browser, baseUrl, route) {
  // Opens the route with the given preferences saved, and returns what the résumé looks
  // like on screen and with the print CSS applied.
  async function readResume({ expandedView = false, darkMode = false }) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.addInitScript(
        ([expanded, dark]) => {
          localStorage.setItem('expandedView', expanded);
          localStorage.setItem('darkMode', dark);
        },
        [String(expandedView), String(darkMode)]
      );
      await page.goto(baseUrl + route.hash);
      // Wait until the saved preferences are applied as body classes.
      await page.waitForFunction(
        ([expanded, dark]) => document.querySelector('[data-rs-id="rs-resume"]') !== null &&
          document.body.classList.contains('expanded-view') === expanded &&
          document.body.classList.contains('dark-mode') === dark,
        [expandedView, darkMode]
      );
      const resume = page.locator(RESUME);
      // innerText leaves out hidden (display: none) elements, so it is the visible text.
      const screenText = await resume.innerText();

      await page.emulateMedia({ media: 'print' });
      return {
        screenText,
        bodyClasses: await page.evaluate(() => [...document.body.classList].sort().join(' ')),
        printText: await resume.innerText(),
        printBox: await resume.boundingBox(),
        // The résumé clips anything outside its A4 box (overflow: hidden), and innerText
        // still includes clipped text. So check that the content really fits: the content of
        // the résumé and of each column must end above the résumé's bottom edge, and left of
        // its own right edge (so the left column cannot spill into the right one).
        // scrollHeight/scrollWidth measure the content, including any part that is clipped.
        fit: await resume.evaluate((element) => {
          const resumeBottom = element.getBoundingClientRect().bottom;
          return [element, ...element.querySelectorAll(':scope > .resume__left, :scope > .resume__right')]
            .map((part) => {
              const partBox = part.getBoundingClientRect();
              return {
                name: part.className,
                contentBottom: partBox.top + part.scrollHeight,
                contentRight: partBox.left + part.scrollWidth,
                boxBottom: resumeBottom,
                boxRight: partBox.right,
              };
            });
        }),
        // The colours of the page and of every résumé element. CSS colour transitions are
        // finished first, so these are the final print colours, not values mid-transition.
        printColors: await page.evaluate((selector) => {
          document.getAnimations().forEach((animation) => animation.finish());
          const elements = [document.body, ...document.querySelectorAll(`${selector}, ${selector} *`)];
          return elements.map((el) => {
            const style = getComputedStyle(el);
            return `${style.color} ${style.backgroundColor} ${style.borderColor}`;
          });
        }, RESUME),
      };
    } finally {
      await context.close();
    }
  }

  const compact = await readResume({});
  const expanded = await readResume({ expandedView: true });
  const dark = await readResume({ darkMode: true });

  // The checks are only meaningful if Expanded View really shows more on screen, and the
  // body classes are still present while the print CSS applies.
  assert.notEqual(expanded.screenText, compact.screenText, 'Expanded View should show extra content on screen');
  assert.equal(expanded.bodyClasses, 'expanded-view', 'expected the expanded-view class to remain during emulated print');
  assert.equal(dark.bodyClasses, 'dark-mode', 'expected the dark-mode class to remain during emulated print');

  // Printing shows exactly the compact résumé shown on screen, whatever the preferences.
  assert.equal(compact.printText, compact.screenText, 'printed text should equal the compact résumé on screen');
  assert.equal(expanded.printText, compact.printText, 'printed text with Expanded View on should equal the compact print');
  assert.equal(dark.printText, compact.printText, 'printed text with dark mode on should equal the compact print');

  // With dark mode on, every printed colour equals the light print.
  assert.deepEqual(dark.printColors, compact.printColors, 'print colours with dark mode on should equal the light print');

  for (const [name, result] of [['compact', compact], ['expanded', expanded], ['dark', dark]]) {
    // The résumé box is 210 mm × 297 mm at 96 dpi (the size of an A4 sheet)…
    assert.ok(Math.abs(result.printBox.width - 793.7) < 1, `${name} print width ${result.printBox.width}`);
    assert.ok(Math.abs(result.printBox.height - 1122.52) < 1, `${name} print height ${result.printBox.height}`);
    // …and nothing in it is clipped (0.5 px allows for sub-pixel rounding).
    for (const part of result.fit) {
      assert.ok(part.contentBottom <= part.boxBottom + 0.5, `${name}: "${part.name}" content ends below the A4 box (${part.contentBottom} > ${part.boxBottom})`);
      assert.ok(part.contentRight <= part.boxRight + 0.5, `${name}: "${part.name}" content ends past its right edge (${part.contentRight} > ${part.boxRight})`);
    }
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

  for (const route of routes.filter((r) => r.showsResume)) {
    try {
      await checkPrintIsCompact(browser, baseUrl, route);
      console.log(`PASS  ${route.name} prints compact and light with Expanded View / dark mode on  (${baseUrl}${route.hash})`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL  ${route.name} prints compact and light with Expanded View / dark mode on  (${baseUrl}${route.hash})`);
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
