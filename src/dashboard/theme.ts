import { useCallback, useEffect, useState } from 'react'

export type Theme = 'lounge' | 'pro'
export const THEMES: { id: Theme; label: string }[] = [
  { id: 'lounge', label: 'Lounge' },
  { id: 'pro', label: 'Pro' },
]
const KEY = 'nook.dashboard.theme'
const EVENT = 'nook-theme-change'

function read(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'pro' || v === 'lounge' ? v : 'lounge'
  } catch { return 'lounge' }
}

/** The chosen dashboard theme. Kept in this browser only; shared across every dashboard page. */
export function useTheme(): [Theme, (t: Theme) => void] {
  // Start on the default so the server-rendered page and first client render match, then adopt the saved choice.
  const [theme, setTheme] = useState<Theme>('lounge')
  useEffect(() => {
    setTheme(read())
    const on = () => setTheme(read())
    window.addEventListener(EVENT, on)
    window.addEventListener('storage', on)
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on) }
  }, [])
  const choose = useCallback((t: Theme) => {
    try { localStorage.setItem(KEY, t) } catch { /* private mode: the choice lasts until reload */ }
    setTheme(t)
    window.dispatchEvent(new Event(EVENT))
  }, [])
  return [theme, choose]
}
