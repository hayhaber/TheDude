import { useEffect, useState } from 'react';

const STORAGE_KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

// Appearance = 'light' | 'dark' | 'auto' (v1.0.326, as iOS Settings ›
// Display & Brightness: Light / Dark / Automatic). A stored Light / Dark
// choice stays as it was; a device with no choice yet follows the system
// (Automatic) — the way Apple's own apps behave.
function getInitialTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'auto') return stored;
  } catch {
    /* ignore */
  }
  return 'auto';
}

function systemDark() {
  try {
    return window.matchMedia?.(DARK_QUERY).matches ?? false;
  } catch {
    return false;
  }
}

// `theme` = the user's setting; <html data-theme> always gets the RESOLVED
// light / dark (index.css keys off it), and follows the system live while
// the setting is Automatic (evening -> dark, morning -> light).
export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [dark, setDark] = useState(systemDark);

  useEffect(() => {
    if (theme !== 'auto' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(DARK_QUERY);
    const on = () => setDark(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [theme]);

  const resolved = theme === 'auto' ? (dark ? 'dark' : 'light') : theme;

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  return { theme, setTheme, resolvedTheme: resolved };
}
