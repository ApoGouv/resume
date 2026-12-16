// Context/RenderDateContext.ts
import { createContext } from 'react';

/**
 * The date ("today") used for one render of the app, as an ISO calendar date `YYYY-MM-DD`.
 * Everything that depends on today's date (years of experience, the current year) reads
 * this one value, so a server render and the browser can be given exactly the same date.
 * It is provided once by the entry point.
 */
export const RenderDateContext = createContext<string | null>(null);
