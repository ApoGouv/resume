// Context/ThemeContextProvider.tsx
import {
  useState,
  ReactNode,
  useMemo,
  useCallback,
  useEffect,
  useLayoutEffect,
  JSX,
} from 'react';
import { ThemeContext, ThemeContextType } from '@/Context/ThemeContext';

// Define the type for the props of ThemeProvider
type ThemeProviderProps = {
  children: ReactNode;
};

// Storage access can fail (storage disabled, private mode, or no `localStorage` at all on a
// server). These helpers are only called from effects, never during render, and fall back
// to "nothing saved" / "not saved" when storage is unavailable.
const readSavedFlag = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
};

const saveFlag = (key: string, value: boolean) => {
  try {
    localStorage.setItem(key, value.toString());
  } catch {
    // Storage unavailable: the preference simply is not remembered.
  }
};

const removeSavedKey = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage unavailable: nothing to remove.
  }
};

// Create the ThemeProvider component
function ThemeProvider({ children }: ThemeProviderProps): JSX.Element {
  // The first render always uses the defaults, on the server and in the browser, so both
  // produce the same markup. Saved preferences are applied right after (see below).
  const [darkMode, setDarkMode] = useState(false);
  const [expandedView, setExpandedView] = useState(false);

  // Becomes true once the saved preferences have been read. Until then nothing is saved,
  // so the defaults of the first render can never overwrite what the visitor saved.
  const [preferencesRestored, setPreferencesRestored] = useState(false);

  // Restore saved preferences once, after the first render. A layout effect runs before
  // the browser paints, so a returning visitor does not see the defaults flash.
  useLayoutEffect(() => {
    setDarkMode(readSavedFlag('darkMode'));
    setExpandedView(readSavedFlag('expandedView'));
    setPreferencesRestored(true);

    // The locale now comes only from the URL; delete the obsolete saved value.
    removeSavedKey('appLocale');
  }, []);

  // Function to toggle the darkMode
  const toggleDarkMode = useCallback(() => {
    setDarkMode((prevDarkMode) => !prevDarkMode);
  }, []); // Empty dependency array as setDarkMode is a stable function

  // Function to toggle the expandedView
  const toggleExpandedView = useCallback(() => {
    setExpandedView((prevExpandedView) => !prevExpandedView);
  }, []); // Empty dependency array as setExpandedView is a stable function

  // Update local storage on darkMode change (only after the saved value was restored)
  useEffect(() => {
    if (preferencesRestored) {
      saveFlag('darkMode', darkMode);
    }
  }, [darkMode, preferencesRestored]);

  // Update local storage on expandedView change (only after the saved value was restored)
  useEffect(() => {
    if (preferencesRestored) {
      saveFlag('expandedView', expandedView);
    }
  }, [expandedView, preferencesRestored]);

  // Provide the context values to the children
  const contextValues: ThemeContextType = useMemo(() => {
    return {
      darkMode,
      toggleDarkMode,
      expandedView,
      toggleExpandedView,
    };
  }, [darkMode, toggleDarkMode, expandedView, toggleExpandedView]);

  return (
    <ThemeContext.Provider value={contextValues}>
      {children}
    </ThemeContext.Provider>
  );
}

export default ThemeProvider;
