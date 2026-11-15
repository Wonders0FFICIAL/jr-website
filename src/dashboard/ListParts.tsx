import { useEffect, useState } from 'react'
import { Ico } from './Icons'

/** A value that follows `value` after the user stops typing. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

export function SearchBox({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="dz-searchbox dz-toolbar__search">
      <Ico name="search" size={16} />
      <input className="dz-search" type="search" placeholder={placeholder} value={value} maxLength={60} onChange={(e) => onChange(e.target.value)} aria-label={label} />
    </div>
  )
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return <p className="dz-count dz-pager--solo">{total} total</p>
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="dz-pager">
      <span>{from}–{to} of {total}</span>
      <span className="dz-pager__btns">
        <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </span>
    </div>
  )
}
