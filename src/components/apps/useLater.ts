import { useCallback, useEffect, useRef } from 'react'

/** setTimeout that is cleared when the app goes away. */
export function useLater() {
  const ids = useRef<number[]>([])
  useEffect(() => () => ids.current.forEach(clearTimeout), [])
  return useCallback((fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms))
  }, [])
}
