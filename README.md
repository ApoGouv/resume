# My Personal Resume

Build with React + TypeScript + Vite and fueled by lots of ☕ (or even 🍺 sometimes).

Data are loaded from `.json` files, with one for each language to support multilingual resume content.

The app features a responsive design, providing a one-page layout with dimensions similar to an A4 paper, ensuring compatibility on both desktop and PDF files.

## Key Features 🎛️

- [x] **Light and Dark Mode** 🌞/🌕: Seamlessly switch between light and dark themes for optimal readability.
- [x] **Multilingual Support** 🇬🇷/🇺🇸: Available in Greek and English languages.
- [x] **PDF Downloads** 📄: Easily download resume in pdf format in two variations (colored and grayscale) for each supported language.
- [x] **Quick Print** 🖨️: Conveniently print the resume with a single click.
- [x] **Mobile Tweaks** 🎛️ : Conditionally change render order of components on mobile devices.
- [x] **Local Google Fonts** ℹ️ : We load Google Fonts locally to improve page loading times and avoid flashes of unstyled text (FOUT).
- [x] **Expanded View** ℹ️ : Menu button that enable or disable the Expanded View (EV). During EV, we reveal more information regarding projects in a particular work and also for personal projects. We also reveal Hobbies section. Furthermore, we make the profile as sticky when EV is enabled and we are on desktop. Finally, EV is not available when printing.
- [x] **Routing** 🔖 Added second locale (en-US) to it's own route `/en` and introduced 404 error documents for non specified routes. With separate routes by locale we can now share and/or bookmark the resume to specific locale. As a side note here, we are using react-router's HashRouter because the default Router is not working on github pages where we host the app.
- [x] **SEO & Meta Tags** 🔍: The page title, description, **canonical**/**hreflang** links and Open Graph/Twitter tags are rendered by React (React 19 hoists them into `<head>`). They exist only after JavaScript runs, so crawlers that do not execute JavaScript (most social-media link previews) do not see them. The preview image they reference (`img/resume-preview.png`) is not generated yet, so social preview images do not work at present.


## Todo 📝

- [ ] Make it offline ready (PWA).
- [ ] Add test coverage by implementing Vitest for comprehensive testing of the application.


## Getting Started 🏁


### Build with 🧰

#### Frameworks and Libraries

- [React](https://github.com/facebook/react#readme): A JavaScript library for building user interfaces.
- [React Icons](https://react-icons.github.io/react-icons/): A library for including popular icons in React projects.
- [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons#readme): A set of SVG country flag icons for use in web projects.
- [Fontsource](https://github.com/fontsource/fontsource#readme): An updating monorepo full of self-hostable Open Source fonts bundled into individual NPM packages!
- [React Router DOM](https://github.com/remix-run/react-router#readme): React Router is a lightweight, fully-featured routing library for the React JavaScript library.


#### Automation

- [Playwright](https://playwright.dev/docs/library): A Node library for automating browsers.
- [@playwright/browser-chromium](https://playwright.dev/docs/library#key-differences): Chromium-specific Playwright library for browser automation.


#### Build Tools and Utilities

- [Vite](https://github.com/vitejs/vite#readme): A fast build tool for modern web development.
- [TypeScript](https://github.com/microsoft/TypeScript/#readme): A superset of JavaScript that adds static types to the language.
- [ESLint](https://github.com/eslint/eslint#readme): A tool for identifying and reporting on patterns found in ECMAScript/JavaScript code.
- [PostCSS](https://github.com/postcss/postcss#readme): A tool for transforming CSS with JavaScript plugins. Configured in `postcss.config.cjs` with [postcss-preset-env](https://github.com/csstools/postcss-plugins/tree/main/plugin-packs/postcss-preset-env#readme) (stage 0, which runs Autoprefixer internally using the targets in `.browserslistrc`), `postcss-combine-duplicated-selectors` and `postcss-sort-media-queries`.
- [Prettier](https://github.com/prettier/prettier#readme): A tool for automatically formatting code to ensure consistent style and formatting.
- [gh-pages](https://github.com/tschaub/gh-pages#readme): A convenient tool for deploying your project to GitHub Pages with minimal configuration. With `gh-pages`, you can seamlessly publish your static websites, React applications, or any other web projects directly from your GitHub repository to a dedicated GitHub Pages branch, making it accessible to the world with just a few simple commands.
- [vite-plugin-svgr](https://github.com/pd4d10/vite-plugin-svgr#readme): Vite plugin to transform SVGs into React components (`*.svg?react` imports). Uses [svgr](https://github.com/gregberge/svgr) under the hood.
- [sharp](https://sharp.pixelplumbing.com/): Used only by the manual image-optimization utility (see below).


### Requirements 📋

- **Node.js 24** (see `.nvmrc` and the `engines` field in `package.json`). With a version manager such as fnm or nvm, run `fnm use` / `nvm use` in the project directory.
- npm (bundled with Node.js).


### Installation 🚧

1. Clone this repo.
2. Navigate to the project directory and install the locked dependencies:
  ```shell
  cd ./resume
  npm ci
  ```
  `npm ci` also downloads the Chromium browser that Playwright uses for PDF generation.
3. Modify the `.json` files located in `./src/Data` with your personal information. Keep both language files in the same structure and entry order.

> Some sections/entries in the data files are omitted from rendering. **This is by design as I wanted to fit the basic information on one page**. However, we can display all `non-hidden` entries upon request, via the Expanded-View, for online view*. The PDFs remain in the one-page version.


### Running the app 🚀

To run the app locally, use the following command:

```shell
npm run dev

```

The app will be accessible at `http://localhost:5173/resume/` by default (Vite's default port and the `/resume/` base path). The English version is at `http://localhost:5173/resume/#/en`.



#### Available scripts 🔧

- **npm run dev**: Starts the Vite development server.

- **npm run gen-pdfs**: Generates the PNG and PDF versions of the resume for both locales, using an **already running** dev server (`npm run dev`). By default it uses the port configured for Vite (5173); for a server on another port, pass it explicitly, e.g. `npm run gen-pdfs -- --port 5180`. It stops with an error if no server is reachable or if the page there is not this resume app.

- **npm run dev:gen-pdfs**: Starts its own Vite dev server on port 3333, generates the PNGs and PDFs from that server, then stops it. It fails if port 3333 is already in use.

- **npm run lint**: Runs ESLint (with `--max-warnings 0`).

- **npm run build**: Type-checks (`tsc -b`) and builds the project for production into `dist/`.

- **npm run preview**: Locally previews the production build using Vite.

- **npm run predeploy**: Runs `dev:gen-pdfs` and then `build`. npm runs it automatically before `deploy`.

- **npm run deploy**: Publishes the contents of `dist/` to the `gh-pages` branch with the `gh-pages` package; the site is served by GitHub Pages at `https://apogouv.github.io/resume/`.

To type-check without building: `npx tsc -p tsconfig.app.json --noEmit` (and `-p tsconfig.node.json` for `vite.config.ts`).


### PDF and PNG generation 📄

`src/Utils/generatePDF.js` opens the app in headless Chromium with Playwright and, for each locale (Greek first, then English), writes:

- `public/img/<Name>-<Suffix>.png`: screenshot of the resume;
- `public/pdf/<Name>-<Suffix>.pdf`: colored A4 PDF (screen styles, first page only);
- `public/pdf/<Name>-<Suffix>-print.pdf`: grayscale A4 PDF (print styles).

`<Name>` is the profile name with spaces replaced by `-`; `<Suffix>` is `CV` (English) or `Βιογραφικό` (Greek). The menu's PDF buttons link to these files, so the names must stay in sync. The generated files are git-ignored and reach the live site through the deploy build.


### Development-only LetterDraft page ✉️

A small cover-letter drafting tool is available **only in development**, at `http://localhost:5173/resume/#/en/letter-draft` (the Greek route `#/letter-draft` is incomplete). It is lazy-loaded behind `import.meta.env.DEV`, so it and its dependencies (jsPDF, DOMPurify and an embedded font) are not part of the production build.


### Image optimization utility 🖼️

`util-scripts/optimizeImages.cjs` is a manual helper (there is no npm script for it) that resizes and converts images with sharp:

```shell
node util-scripts/optimizeImages.cjs <directory|file> [width] [height] [format]
```

It writes `<name>-<width>x<height>.opt.<format>` next to each input (default format `webp`, cropped to cover the size) and skips outputs that already exist. Without width and height the image is only converted, and the file name contains `NaNxNaN`. Given a directory, it processes every file in that directory, including earlier `.opt` outputs. Prefer running it on a single file or on copies, and review the results before committing them. The profile pictures in `src/Assets/Images/Profile/` were produced this way.



## Kudos (in alphabetical order) 🫡

During my research for other resume apps built with React, I came across two standout projects that served as great inspiration for my own:

So, **kudos** to these talented developers!

| Real Name       | GitHub Name | GitHub Resume Repo                                            |
|-----------------|-------------|---------------------------------------------------------------|
| Matias Lagos    | @Maaato     | [Maaato/react-resume](https://github.com/Maaato/react-resume) |
| Shashank Sharma | @geekyorion | [geekyorion/resume](https://github.com/geekyorion/resume)     |


## Acknowledgements ✨

Special thanks to the following individuals for their inspiring designs and resources used in this project:

- **Vinod Jangid**: Thanks to [Vinod Jangid](https://github.com/vinodjangid07) for the [amazing button design](https://uiverse.io/vinodjangid07/evil-chicken-13) that I used on the 404 not found page. Check out his GitHub profile for more fantastic work!
