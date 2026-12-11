import React, { createContext, useContext, useMemo } from 'react';
import { useBreathStore } from '../store/useBreathStore';
import type { AccentTheme, AppearanceMode } from '../types/breath';
import { BREATH_THEMES, type BreathThemeDefinition } from './tokens';

interface ThemeContextValue {
  activeTheme: AccentTheme;
  themeDef: BreathThemeDefinition;
  appearance: AppearanceMode;
  resolvedMode: 'light' | 'dark';
  highContrast: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const accentTheme = useBreathStore((s) => s.accentTheme);
  const appearance = useBreathStore((s) => s.appearance);
  const highContrast = useBreathStore((s) => s.highContrast);

  const value = useMemo<ThemeContextValue>(() => {
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const resolvedMode: 'light' | 'dark' =
      appearance === 'dark' || (appearance === 'system' && prefersDark) ? 'dark' : 'light';

    return {
      activeTheme: accentTheme,
      themeDef: BREATH_THEMES[accentTheme] ?? BREATH_THEMES.ocean,
      appearance,
      resolvedMode,
      highContrast,
    };
  }, [accentTheme, appearance, highContrast]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      activeTheme: 'ocean',
      themeDef: BREATH_THEMES.ocean,
      appearance: 'dark',
      resolvedMode: 'dark',
      highContrast: false,
    };
  }
  return ctx;
}
