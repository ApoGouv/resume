import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import ThemeProvider from '@/Context/ThemeContextProvider';
import { RenderDateContext } from '@/Context/RenderDateContext';
import ResumePage from '@/Pages/ResumePage/ResumePage';

import { APP_IN_DEV_MODE } from '@/constants';
import reportWebVitals from '@/Utils/reportWebVitals';
import { toIsoDateString } from '@/Utils/dates';

import '@fontsource/lato/400.css';
import '@fontsource/lato/400-italic.css';
import '@fontsource/lato/700.css';
import '@fontsource/lato/900.css';

import '@/index.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
// The render date ("today") is read once, here, and shared with the whole app.
// For now it is the visitor's local calendar date at load time.
const renderDate = toIsoDateString(new Date());

root.render(
  <React.StrictMode>
    <RenderDateContext.Provider value={renderDate}>
      <ThemeProvider>
        {/* Route changes render immediately (not as a React transition), so the locale,
            which comes from the route, switches as soon as the language is toggled.
            The PDF generator relies on this: it reads the new locale right after its click. */}
        <HashRouter useTransitions={false}>
          <ResumePage />
        </HashRouter>
      </ThemeProvider>
    </RenderDateContext.Provider>
  </React.StrictMode>
);

if (APP_IN_DEV_MODE) {
  // If you want to start measuring performance in your app, pass a function
  // to log results (for example: reportWebVitals(console.log))
  // or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
  reportWebVitals(console.log);
}
