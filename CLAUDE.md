# CLAUDE.md

## Mandatory rules

- Before implementing a change, inspect the relevant current source code. Do not assume that this file,
  the README or previous reports are current; where they disagree with the code, the code is authoritative.
- Preserve existing application functionality unless a change is explicitly approved.
- Keep changes focused and independently reviewable; no unrelated refactoring or drive-by fixes.
- Never stage, commit, push, pull, switch branches, reset, rebase or otherwise modify Git history.
  The owner reviews, stages and commits all changes.
- Never deploy or run deployment scripts (`npm run deploy`, `npm run predeploy`, `gh-pages`) without explicit authorization.
- Do not modify production or deployment configuration (`vite.config.ts` base/build output, deploy scripts,
  `package.json` scripts) as part of unrelated tasks.
- Do not overwrite or revert existing user changes, including uncommitted ones. Check `git status` before editing.
- Run appropriate validation after implementation (see "Validation").
- Report precisely which files changed and which commands were executed.
- Never claim tests, lint or builds passed unless they were actually executed in this session.
- In findings and reports, distinguish **verified** facts, **potential** issues needing investigation, and **recommendations**.
- For dependency upgrades, read release notes / migration guides and security advisories; do not rely only on
  `npm update`, `npm audit fix` or similar automated commands. Upgrade incrementally, one logical group at a time.
- For every relevant `npm audit` finding, assess:
  - the affected package and its dependency path;
  - the vulnerable version range;
  - the available fixed version;
  - whether the vulnerable code is included in the production application;
  - the actual application exposure and practical risk.

  Do not equate every development-dependency vulnerability with a production security vulnerability.

## Project overview

Bilingual single-page resume (Greek `el-GR` is the default, English `en-US`), React 19 + TypeScript + Vite,
hosted on GitHub Pages at `https://apogouv.github.io/resume/`. The default layout fits one A4 page;
"Expanded View" reveals extra content online only. PDF and PNG versions are generated with Playwright
and served as static files.

Check `docs/` for any `*-roadmap.md` files when planning or starting work. These files contain optional,
potentially local-only development plans and should be treated as planning context, not as implemented
functionality or permanent project requirements.

## Stack (current)

- React 19, react-router-dom 7 using `HashRouter` (GitHub Pages has no SPA fallback)
- TypeScript (strict), Vite 8, `@vitejs/plugin-react`, `vite-plugin-svgr` (`*.svg?react` imports)
- Plain CSS per component + PostCSS (`postcss-preset-env` stage 0 (runs Autoprefixer internally),
  combine-duplicated-selectors, sort-media-queries) — see `postcss.config.cjs`
- react-icons, country-flag-icons, `@fontsource/lato` (self-hosted font)
- Playwright + Chromium for PDF/PNG generation; sharp for a manual image script
- jsPDF + DOMPurify for the dev-only LetterDraft page
- ESLint 10 flat config (`eslint.config.js`), Prettier (`.prettierrc.cjs`)
- Vitest 5 for unit tests; it reuses `vite.config.ts` (no separate Vitest config), default `node` environment

## Repository layout

- `index.html` — HTML shell (no static meta tags at present)
- `src/index.tsx` — entry: `ThemeProvider` > `HashRouter` > `ResumePage`; Lato font imports; dev-only web-vitals logging
- `src/Pages/ResumePage/` — routes (`/`, `/en`, dev-only `letter-draft`, `en/letter-draft`, `*` → 404) and
  SEO tags rendered in JSX (hoisted to `<head>` by React 19)
- `src/Pages/Error404Page/`, `src/Pages/LetterDraftPage/` (dev-only cover-letter drafter)
- `src/Components/<Name>/<Name>.tsx` + `<Name>.css` — one folder per resume section; `Resume.tsx` composes them
- `src/Context/` — `ThemeContext`: `appLocale`, `darkMode`, `expandedView`, persisted in `localStorage`
- `src/Hooks/` — context accessors (`useLocale`, `useDarkMode`, `useExpandedView`) and browser hooks
  (`usePrintStatus`, `useMediaQuery`, `useBodyClassManager`, `useVersion`)
- `src/Data/Data_el-GR.json`, `src/Data/Data_en-US.json` — all resume content
- `src/Utils/` — `dates.ts`, `strings.ts`, `isEmpty.ts`, `iconsLibrary.tsx`, `reportWebVitals.ts`
  (dev-only web-vitals logging), and `generatePDF.js` (a Node script, not application code)
- `src/constants.ts` — locales, base URL, production host, placeholders, shared class names
- `public/` — static assets; `public/img/*.png` and all `*.pdf` are generated and gitignored
- `util-scripts/optimizeImages.cjs` — manual sharp image optimizer (no npm script):
  `node util-scripts/optimizeImages.cjs <dir|file> [width] [height] [format]`

## Commands

Node 24 is required (`.nvmrc` = `24`, `package.json` `engines` = `^24.0.0`). On the owner's machine Node is managed
by fnm: run Node/npm/npx as `fnm exec --using=24 -- <command>`, without changing the default Node, PATH or global
config. In Git Bash use `npm.cmd` / `npx.cmd` under `fnm exec`, because bare `npm` / `npx` are not found there.

| Command | Purpose |
|---|---|
| `npm ci` | Install the locked dependencies (also downloads Playwright's Chromium). Not in the real repo unless asked |
| `npm run dev` | Vite dev server — `http://localhost:5173/resume/` |
| `npm run lint` | ESLint, `--max-warnings 0` |
| `npm test` | Run all Vitest tests once, via `scripts/run-vitest.mjs` (see note below) |
| `npm run test:browser` | Browser smoke test (`tests/browser-smoke.mjs`): starts its own Vite server on 127.0.0.1:4599 (strict port), opens `/`, `#/en` and an unknown route in Playwright's Chromium, and fails on wrong content/locale, page errors or broken assets |
| `npx tsc -p tsconfig.app.json --noEmit` | Type-check the app without build artefacts (`-p tsconfig.node.json` for `vite.config.ts`) |
| `npm run build` | `tsc -b && vite build` → `dist/` |
| `npm run preview` | Serve the production build |
| `npm run gen-pdfs [-- --port <n>]` | Generate PNG + PDFs into `public/img`, `public/pdf` from an **already-running** dev server on `<n>`, or on Vite's configured port (5173) |
| `npm run dev:gen-pdfs` | Start its own Vite server on :3333 (strict port: fails if busy), generate from it, then stop it |
| `npm run deploy` / `predeploy` | **Owner only — do not run** (`predeploy` = `dev:gen-pdfs` + `build`) |

`npm test` runs Vitest through `scripts/run-vitest.mjs`, which canonicalises the working directory on Windows
(e.g. `c:\` → `C:\`) to avoid a known Vitest drive-letter casing bug that fails every suite with
"Vitest failed to find the runner" (vitest-dev/vitest#11872). Prefer `npm test` (extra Vitest arguments go after
`--`, e.g. `npm test -- --reporter=verbose`) over running `npx vitest` directly.

The dev-only LetterDraft page is at `http://localhost:5173/resume/#/en/letter-draft`.

## Conventions (existing)

- Function components with default exports; section prop types exported as `<Name>Props` and composed in `Resume.tsx`.
- Import through the `@/` alias (maps to `src/`).
- Component CSS is co-located and imported by its component.
- Global modes are body classes `dark-mode`, `expanded-view`, `printing-mode`, managed only by `useBodyClassManager`.
- Content shown only in Expanded View uses the `HIDE_UNLESS_EXPANDED` class constant (`only-on-expanded`).
- Use the existing locale constants (`EL_LOCALE`, `EN_LOCALE`, `DEFAULT_LOCALE`) where applicable rather than
  duplicating locale identifiers as string literals.
- Respect the Vite base `/resume/`: build URLs from `APP_BASE_URL` / `import.meta.env.BASE_URL`.
- Prettier: single quotes, semicolons, 2-space indent, `trailingComma: "es5"` (no format script exists).
- `data-rs-id`, `data-rs-name`, `data-rs-locale` attributes are hooks used by `generatePDF.js`; do not rename or remove them.

## Multilingual data

- Content changes must be made in **both** JSON files, keeping identical structure and entry order
  (entries correspond by position; the two files currently have matching shapes).
- Visibility is data-driven: `isHidden`, `showBio`, `showDesc`, `showLink`, `showRole`, `showResponsibilities`,
  `onlyOnExpanded`, `displayAsSection`, `truncateTechnologies`, `image.showImage`. Prefer flags over deleting entries.
- `{{__YEARS_OF_EXPERIENCE__}}` in `profile.bio` is replaced at runtime from `profile.overallExperienceStartDate`.
- Non-content UI strings (menu tooltips, 404 text, "Present", year words) live in locale-keyed dictionaries
  inside components and `Utils/dates.ts`; update both locales there too.
- The route sets the locale (`/` = el-GR, `/en` = en-US); it overrides the value stored in `localStorage`.

## PDF generation

- `generatePDF.js` loads the app in Chromium, hides the menu, then per locale writes:
  `public/img/<Name>-<Suffix>.png`, `public/pdf/<Name>-<Suffix>.pdf` (screen media, page 1 only) and
  `public/pdf/<Name>-<Suffix>-print.pdf` (print media). `<Name>` is the profile name with spaces → `-`;
  `<Suffix>` is `CV` (en-US) or `Βιογραφικό` (el-GR).
- These names must stay in sync with `Menu.handlePdfButtonClick`, which links to them with `?v=<package version>`.
- The default state (light mode, Expanded View off) must fit on one A4 page in both locales.
- Dark mode and Expanded View must never affect print or PDF output.
- Generated files are gitignored; they reach production only through the deploy build.
- Server selection: with `--runDevServer`, the URL comes from the Vite server the script started
  (`viteServer.resolvedUrls`); otherwise it is `http://localhost:<--port or Vite's configured port><Vite base>`.
  The Vite config is the only source of the default port and base, so do not hardcode them in the script.
  Before rendering, the script checks that the page contains `[data-rs-id="rs-resume"]`. It exits with code 1
  and a clear message if no server is reachable, if the page is not this app, or if the `--runDevServer` port
  is busy.
- Both PDF scripts write into the working copy's `public/`. To validate generation, run it in a scratch copy
  of the repo on a free, isolated port, never against the real `public/`, and do not touch other projects'
  servers (port 5173 is often in use).

### PDF validation

After content, CSS, font or dependency changes that affect rendering, regenerate locally. Validate the
screen-media PDFs (`*.pdf`) and the print-media PDFs (`*-print.pdf`) **independently**. The two are produced
differently: the print variant uses print CSS (grayscale) and has no page-range limit. For each locale and
each variant, check:

- successful generation;
- correct locale and content;
- expected A4 dimensions;
- single-page output;
- no missing content, clipping or rendering regressions.

## Testing Principles

The owner is learning automated testing and must be able to read, understand and maintain every test.

- Write the simplest test that adequately proves the behaviour; prefer readable and explicit over clever.
- Name tests by the expected behaviour (e.g. `shows "Nov 2017" for "2017-11" when the visitor is in New York`).
- Use a plain Arrange–Act–Assert structure; test observable behaviour and outcomes, not implementation details.
- Avoid mocks, wrappers, fixtures, factories, helpers and abstractions unless real repetition or a missing
  browser API requires them; keep any necessary fake small, local to the test file and commented.
- No coverage targets; never add tests just to raise the count.
- Add a regression test alongside meaningful bug fixes and behaviour changes where practical.
- If a test becomes complicated, first consider whether the test or the application code can be simpler.
- Explain unfamiliar concepts or non-obvious setup in short comments.
- Tests live next to the file they test (`*.test.ts` / `*.test.tsx`) and are discovered automatically.
  Import test APIs explicitly from `vitest` (globals are off). Test files are type-checked by `tsc -b`
  under `tsconfig.app.json`, which declares no Node globals: use Vitest helpers such as `vi.stubEnv`
  instead of `process`.

## Validation

There is no CI. After a change, run as applicable:

1. `npm test`
2. `npm run lint`
3. `npx tsc -p tsconfig.app.json --noEmit` (and `-p tsconfig.node.json` if `vite.config.ts` changed)
4. `npm run build` for dependency, config or bundling changes
5. For rendering changes: check both locales in dev (light/dark, Expanded View on/off, mobile width < 768px)
   and, where relevant, regenerate PDFs locally and validate them as described in "PDF validation".

Report which of these were run and their actual results.

## Deployment (reference only)

`predeploy` runs `dev:gen-pdfs` then `build`; `deploy` publishes `dist/` to the `gh-pages` branch with `gh-pages`.
All app routes are hash routes. Deployment is performed by the owner only.
