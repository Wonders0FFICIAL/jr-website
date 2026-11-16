import { useEffect, useState } from 'react'
import { Notice, Segmented, Spinner } from './ui'
import { Pager, SearchBox, useDebounced } from './ListParts'
import { useQuiet } from './useQuiet'
import { api } from './api'
import { ago } from './time'
import type { CaseType } from './types'

type Filter = 'all' | 'ban' | 'kick' | 'mute' | 'warn'
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'ban', label: 'Bans' }, { value: 'kick', label: 'Kicks' },
  { value: 'mute', label: 'Mutes' }, { value: 'warn', label: 'Warns' }
]
const LABEL: Record<CaseType, string> = { ban: 'Ban', softban: 'Soft ban', unban: 'Unban', kick: 'Kick', mute: 'Mute', unmute: 'Unmute', warn: 'Warn', warn_remove: 'Warn removed' }

export function CasesList({ id }: { id: string }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 300)
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [dq, filter])
  const list = useQuiet(() => api.cases(id, { page, q: dq, type: filter }), [id, page, dq, filter])
  return (
    <section className="dz-card tone-rose dz-span-12" aria-label="Case history">
      <div className="dz-card__head"><h2>Case history</h2></div>
      <div className="dz-toolbar">
        <Segmented<Filter> label="Case type" value={filter} onChange={setFilter} options={FILTERS} />
        <SearchBox value={q} onChange={setQ} placeholder="Search case ID, reason or member" label="Search cases" />
      </div>
      {list.error && <Notice kind="err">{list.error}</Notice>}
      {!list.data && !list.error && <Spinner />}
      {list.data && list.data.rows.length === 0 && <p className="dz-muted dz-empty-pad">{dq || filter !== 'all' ? 'No cases match that.' : 'No cases recorded yet. Bans, kicks, mutes and warnings appear here once they are issued.'}</p>}
      {list.data && list.data.rows.length > 0 && (
        <>
          <ul className="dz-list dz-list--cases">
            {list.data.rows.map((c) => (
              <li key={c.caseId}>
                <span className="dz-pill">{c.caseId}</span>
                <div className="dz-list__main">
                  <strong>{LABEL[c.type] ?? c.type} · {c.username ?? 'Former member'}{c.active ? ' · active' : ''}</strong>
                  <span title={c.reason}>{c.reason || 'No reason given'}{c.duration ? ` (${c.duration})` : ''}</span>
                </div>
                <span className="dz-list__meta">{ago(c.createdAt)}{c.moderator ? ` · ${c.moderator}` : ''}</span>
              </li>
            ))}
          </ul>
          <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />
        </>
      )}
    </section>
  )
}
