import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import type { Theme } from '../types/index.type';
import { ThemeContext } from './ThemeContext';
import { setTag, trackEvent } from '../utils/analytics';

const STORAGE_KEY = 'portfolio-theme';

function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function getStoredOverride(): Theme | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
}

function syncDocumentTheme(override: Theme | null, resolved: Theme) {
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = override ?? 'light dark';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Theme | null>(getStoredOverride);
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);

  const theme: Theme = override ?? systemTheme;

  useEffect(() => {
    syncDocumentTheme(override, theme);
    setTag('theme', theme);
  }, [override, theme]);

  // Keep in sync with OS color-scheme changes without clearing an explicit user override
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'light' : 'dark');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  // Keep in sync when theme preference changes in another browser tab
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
      setOverride(next);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleTheme = () => {
    const target: Theme = theme === 'dark' ? 'light' : 'dark';
    const nextOverride: Theme | null = target === systemTheme ? null : target;
    trackEvent('theme_toggle');
    trackEvent(target === 'dark' ? 'theme_switch_dark' : 'theme_switch_light');

    const applyUpdate = () => {
      try {
        if (nextOverride) {
          window.localStorage.setItem(STORAGE_KEY, nextOverride);
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Apply theme in memory even if storage is unavailable
      }
      syncDocumentTheme(nextOverride, target);
      setOverride(nextOverride);
    };

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion && 'startViewTransition' in document) {
      document.startViewTransition(() => {
        flushSync(applyUpdate);
      });
    } else {
      // Disable transitions for one frame so colors never fade at mismatched speeds
      const root = document.documentElement;
      root.classList.add('theme-switching');
      flushSync(applyUpdate);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.classList.remove('theme-switching');
        });
      });
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
