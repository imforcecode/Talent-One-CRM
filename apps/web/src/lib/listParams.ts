import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'

// The search and filters last used on each list, so "back" returns to the same results.
const lastSearch = new Map<string, string>()

/** Address of a list page with the search and filters it was last left on. */
export const listUrl = (path: string) => path + (lastSearch.get(path) ?? '')

/** Remembers this list's address. Parameters that open a dialog are left out. */
export function useRememberList() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const p = new URLSearchParams(search)
    for (const k of ['add', 'new', 'schedule']) p.delete(k)
    lastSearch.set(pathname, p.size ? `?${p}` : '')
  }, [pathname, search])
}

/** A search box or filter kept in the page address, so going back brings it back. */
export function useListParam<T extends string>(key: string, fallback: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [params, setParams] = useSearchParams()
  const [value, setValue] = useState<T>(() => {
    const v = params.get(key) as T | null
    return v !== null && (!allowed || allowed.includes(v)) ? v : fallback
  })
  return [value, (v) => {
    setValue(v)
    setParams((p) => { if (v === fallback) p.delete(key); else p.set(key, v); return p }, { replace: true })
  }]
}
