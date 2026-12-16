// Context/ThemeContext.ts
import { createContext } from 'react';

// Define the type for the theme context
export type ThemeContextType = {
  darkMode: boolean;
  toggleDarkMode: () => void;
  expandedView: boolean;
  toggleExpandedView: () => void;
};

// Create the context
export const ThemeContext = createContext<ThemeContextType | null>(null);
