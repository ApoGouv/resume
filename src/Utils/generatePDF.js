// generatePDF.js
/**
 * Usage (from the project root):
 * - `node ./src/Utils/generatePDF.js [--port <n>]`
 *   Uses an already-running dev server (`npm run dev`) at `--port`, or at the
 *   port configured for Vite (Vite's default 5173) when `--port` is omitted.
 * - `node ./src/Utils/generatePDF.js --runDevServer [--port <n>]`
 *   Starts its own Vite dev server on that port (failing if the port is busy)
 *   and renders from that server.
 *
 * This will generate the CV images and PDFs in the
 * `/public/img` and `/public/pdf` respectively.
 */
import { chromium, selectors } from 'playwright';
import { createServer, resolveConfig } from 'vite';

async function extractFullNameAndLocaleFromTitle(page) {
  console.log(' 🚀 extractFullNameAndLocaleFromTitle > running...');
  let fullName = '';
  let locale = '';

  const title = await page.title();
  console.log('    👉 extractFullNameAndLocaleFromTitle > CV title: ', title);

  if (title) {
    const parts = title.split(' - ');
    fullName = parts[0].replace(/\s+/g, '-');

    // Regular expression to check for Greek characters
    const greekRegex = /[Α-ω]/;

    // Check if the name contains any Greek characters
    const isGreek = greekRegex.test(fullName);
    locale = isGreek ? 'el-GR' : 'en-US';
  }

  return { fullName, locale };
}

async function extractFullNameAndLocaleFromResume(page) {
  console.log(' 🚀 extractFullNameAndLocaleFromResume > running...');
  const resumeLocator = await page.getByTestId('rs-resume').first();

  if (!resumeLocator) {
    throw new Error('Resume element not found on the page.');
  }

  const locale = await resumeLocator.getAttribute('data-rs-locale');
  const name = await resumeLocator.getAttribute('data-rs-name');
  const fullName = name.trim().replace(/\s+/g, '-');

  if (!fullName || !locale) {
    throw new Error('Full name or locale not found in the resume element.');
  }

  return { fullName, locale };
}

async function extractFullNameAndLocale(page) {
  console.log(' 🚀 extractFullNameAndLocale > running...');
  try {
    return await extractFullNameAndLocaleFromResume(page);
  } catch (error) {
    console.error('Error extracting data from resume:', error);
    console.log('Falling back to extracting data from title...');
    return await extractFullNameAndLocaleFromTitle(page);
  }
}

async function getCvFileName(page) {
  console.log(' 🚀 getCvFileName > running...');

  // Default file name
  let cvFileName = 'Απόστολος-Γουβάλας-Βιογραφικό';

  try {
    // Validate input
    if (!page || typeof page !== 'object') {
      throw new Error('Invalid page object provided.');
    }

    // Extract fullName and locale
    const { fullName, locale } = await extractFullNameAndLocale(page);

    console.log('    👉 getCvFileName > extracted fullName:', fullName);
    console.log('    👉 getCvFileName > extracted locale:', locale);

    // Determine file name based on locale and fullName
    cvFileName = fullName
      ? `${fullName}-${locale === 'en-US' ? 'CV' : 'Βιογραφικό'}`
      : cvFileName;

    return cvFileName;
  } catch (error) {
    console.error(
      ' ⚠️ getCvFileName > Error occurred in getCvFileName:',
      error.message
    );
    // Handle error gracefully, by returning  the default file name as fallback
    return cvFileName;
  }
}

async function saveCurrentPageToPDF(page) {
  console.log(' 🚀 saveCurrentPageToPDF > running...');
  if (!page) {
    return false;
  }
  // Change the CSS media type to screen.
  // @see https://playwright.dev/docs/api/class-page#page-emulate-media
  await page.emulateMedia({ media: 'screen' });

  const cvFileName = await getCvFileName(page);

  const screenshotFilePath = `./public/img/${cvFileName}.png`;

  // Get menu, so we can mask it during screenshot.
  await page.$eval('[data-rs-id="rs-menu"]', (menuEl) => {
    menuEl.style.display = 'none';
  });

  // const rsMenuMaskLocator = await page.getByTestId('rs-menu');

  // Take a screenshot of current page.
  // @see 👉 https://playwright.dev/docs/api/class-locator#locator-screenshot
  const resumeContainerLocator = await page.getByTestId('rs-resume-container');
  await resumeContainerLocator.screenshot({
    path: screenshotFilePath,
    // type: 'png', // "png"|"jpeg" - defaults to png.
    // fullPage: true, // When true, takes a screenshot of the full scrollable page, instead of the currently visible viewport. Defaults to false.
    // mask: [rsMenuMaskLocator],
    // maskColor: '#f2f4f8',
  });

  console.log(
    '    👉 saveCurrentPageToPDF > took screenshot of it and saved at: ',
    screenshotFilePath
  );

  // Pdf file name and save colored version
  const pdfFilePath = `./public/pdf/${cvFileName}.pdf`;

  // Remove top and bottom margins in order to fit resume in one pdf page.
  await page.addStyleTag({ content: '#resume-container{margin: 0px auto;}' });

  // Save colored version to pdf.
  // @see https://playwright.dev/docs/api/class-page#page-pdf
  await page.pdf({
    path: pdfFilePath,
    format: 'A4',
    pageRanges: '1',
    printBackground: true, // Print background graphics. Defaults to false.
    /**
     * preferCSSPageSize boolean (optional):
     * Give any CSS @page size declared in the page priority over what is
     * declared in width and height or format options. Defaults to false,
     * which will scale the content to fit the paper size.
     */
    // preferCSSPageSize: true,
  });

  console.log(
    '    👉 saveCurrentPageToPDF > convert it to pdf and saved at: ',
    pdfFilePath
  );

  // Change the CSS media type to print.
  await page.emulateMedia({ media: 'print' });

  // Pdf file name and save print (monochrome) version
  const pdfFilePathMono = `./public/pdf/${cvFileName}-print.pdf`;

  // Save print version to pdf.
  await page.pdf({
    path: pdfFilePathMono,
    format: 'A4',
  });

  console.log(
    '    👉 saveCurrentPageToPDF > convert it to Print pdf and saved at: ',
    pdfFilePathMono
  );

  // Change the CSS media type to screen.
  await page.emulateMedia({ media: 'screen' });

  return true;
}

/**
 * Resolves the URL of the dev server to render from. The Vite config is the single
 * source of truth for the default port and the base path.
 * - runDevServer: starts our own Vite server on `port` (or the configured port) with
 *   `strictPort`, so it fails instead of moving to another port, and returns the URL
 *   that server actually listens on.
 * - otherwise: targets an already-running server at `port` (or the configured port).
 * @param {object} options
 * @param {boolean} options.runDevServer - Whether to start our own Vite dev server.
 * @param {number} [options.port] - Port override from `--port`.
 * @returns {Promise<{ url: string, viteServer: import('vite').ViteDevServer | null }>}
 */
async function resolveTargetServer({ runDevServer, port }) {
  if (runDevServer) {
    const viteServer = await createServer({
      server: { port, strictPort: true },
    });
    try {
      await viteServer.listen();
    } catch (error) {
      // e.g. the port is already in use: close the server so the process can exit.
      await viteServer.close();
      throw error;
    }
    viteServer.printUrls();

    const url = viteServer.resolvedUrls?.local?.[0];
    if (!url) {
      await viteServer.close();
      throw new Error(
        'Could not determine the URL of the started Vite dev server.'
      );
    }
    return { url, viteServer };
  }

  const config = await resolveConfig({}, 'serve');
  return {
    url: `http://localhost:${port ?? config.server.port}${config.base}`,
    viteServer: null,
  };
}

/**
 * Generates the resume PNGs and PDFs, optionally running a development server.
 * @param {object} options - Options for generating the PDF.
 * @param {boolean} [options.runDevServer=false] - Whether to run a development server.
 * @param {number} [options.port] - The dev server port; defaults to the port configured for Vite.
 * @returns {Promise<number>} A promise that resolves to 0 when the PDF generation is complete.
 */
const generatePDF = async ({ runDevServer = false, port }) => {
  console.log(' 🏁 generatePDF > running...');

  const { url, viteServer } = await resolveTargetServer({ runDevServer, port });

  let browser = null;
  let completed = false;
  try {
    // Set custom attribute name to be used in page.getByTestId(testId). data-testid is used by default.
    selectors.setTestIdAttribute('data-rs-id');

    // Launch a Chromium browser
    browser = await chromium.launch();
    const page = await browser.newPage();

    // Navigate to our resume page
    console.log(`    👉 generatePDF > navigating to page URL: ${url}`);
    try {
      await page.goto(url);
    } catch (error) {
      throw new Error(
        `No dev server reachable at ${url} (${error.message.split('\n')[0]}). ` +
          'Start it with `npm run dev` (or pass `--port <n>` for a server on another port), ' +
          'or use `--runDevServer` to let this script start its own server.'
      );
    }

    // Make sure the server is serving this resume app, not an unrelated project on the same port.
    try {
      await page
        .getByTestId('rs-resume')
        .first()
        .waitFor({ state: 'attached', timeout: 10000 });
    } catch {
      throw new Error(
        `The page at ${url} does not contain the resume app (no [data-rs-id="rs-resume"] element). ` +
          'Another server may be using that port; pass `--port <n>` for the resume dev server, ' +
          'or use `--runDevServer`.'
      );
    }

    // Set a timeout for page methods
    const methodsTimeout = 3000; // ms = 3 sec.
    page.setDefaultTimeout(methodsTimeout);

    // Save current page to pdf.
    await saveCurrentPageToPDF(page);

    // Change locale by clicking the relative menu btn.
    const menuLocator = page.getByTestId('rs-menu-toggle-locale');
    if (menuLocator) {
      // @see https://playwright.dev/docs/api/class-locator#locator-dispatch-event
      await menuLocator.dispatchEvent('click');
    } else {
      // @see https://playwright.dev/docs/api/class-page#page-eval-on-selector
      // This method does not wait for the element to pass actionability checks.
      // Thus is working.
      await page.$eval('[data-rs-id="rs-menu-toggle-locale"]', (localeBtnEl) =>
        localeBtnEl.click()
      );
    }

    // Save the page to PDF after changing the locale
    await saveCurrentPageToPDF(page);

    console.log('🎆🎆🎆🎆 generatePDF > Finished 🎆🎆🎆🎆');
    completed = true;
  } finally {
    // Close the browser and, if we started one, the dev server, even when generation
    // or closing the browser fails. If generation already failed, a cleanup error is
    // only logged, so that it does not replace the original error.
    const handleCleanupError = (what, error) => {
      if (completed) {
        throw error;
      }
      console.error(
        ` 🔴 generatePDF > Failed to close the ${what}: ${error.message}`
      );
    };
    try {
      if (browser) {
        await browser
          .close()
          .catch((error) => handleCleanupError('browser', error));
      }
    } finally {
      if (viteServer) {
        await viteServer
          .close()
          .catch((error) => handleCleanupError('Vite dev server', error));
      }
    }
  }

  /**
   * Since we call this utility (generatePDF) via CLI, we are simply
   * returning 0 to indicate that the PDF generation process has completed successfully.
   */
  return 0;
};

// Default options for generating PDF
const generatePDFOptions = {
  runDevServer: false, // Default to not running the development server
  port: undefined, // Default to the port configured for Vite
};

// Extract any arguments passed via the command line
// The first two elements are node and the script file name
// e.g. node ./src/Utils/generatePDF.js --runDevServer --port 3333
const args = process?.argv?.slice(2) ?? [];

if (args.length > 0) {
  // Check if the arguments include flags for runDevServer and port
  const runDevIndex = args.indexOf('--runDevServer');
  const portIndex = args.indexOf('--port');

  // If --runDevServer flag is present
  if (runDevIndex !== -1) {
    // Set runDevServer option to true
    generatePDFOptions.runDevServer = true;
  }

  // If --port flag is present and the next argument is a valid port number
  if (portIndex !== -1 && portIndex < args.length - 1) {
    // Parse the port number
    const port = parseInt(args[portIndex + 1], 10);
    if (!Number.isNaN(port) && port > 0 && port < 65536) {
      // Set port option to the provided value
      generatePDFOptions.port = port;
    }
  }
}

// Call the function with optional parameters
generatePDF(generatePDFOptions).catch((error) => {
  console.error(` 🔴 generatePDF > ${error.message}`);
  process.exitCode = 1;
});
