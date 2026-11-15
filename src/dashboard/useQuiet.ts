import { useEffect, useState } from 'react'
import { ApiError } from './api'

/** Loads something once per dependency change and keeps the error as text. */
export function useQuiet<T>(load: () => Promise<T>, deps: unknown[]): { data: T | null; error: string | null } {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null })
  useEffect(() => {
    let live = true
    setState({ data: null, error: null })
    load().then((data) => live && setState({ data, error: null }))
      .catch((e) => live && setState({ data: null, error: e instanceof ApiError ? e.message : 'Could not load this right now.' }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}
