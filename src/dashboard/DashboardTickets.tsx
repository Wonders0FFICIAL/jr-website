import { useEffect, useState } from 'react'
import { GuildGate, PageHead } from './DashboardGuild'
import { Notice, Segmented, Spinner } from './ui'
import { Pager, SearchBox, useDebounced } from './ListParts'
import { useQuiet } from './useQuiet'
import { api } from './api'
import { ago } from './time'
import { fmt } from './levelMath'
import { usePageMeta } from '../hooks/usePageMeta'

type Status = 'open' | 'closed' | 'all'

function Body({ id }: { id: string }) {
  const [status, setStatus] = useState<Status>('open')
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 300)
  const [page, setPage] = useState(1)
  const summary = useQuiet(() => api.tickets(id), [id])
  const list = useQuiet(() => api.ticketList(id, { page, q: dq, status, type }), [id, page, dq, status, type])
  useEffect(() => { setPage(1) }, [dq, status, type])

  if (summary.error) return <Notice kind="err">{summary.error}</Notice>
  if (!summary.data) return <Spinner />
  const d = summary.data
  return (
    <>
      <dl className="dz-figures tone-cyan">
        <div><dt>Open</dt><dd>{fmt(d.stats.open)}</dd></div>
        <div><dt>Closed</dt><dd>{fmt(d.stats.closed)}</dd></div>
        <div><dt>All time</dt><dd>{fmt(d.stats.total)}</dd></div>
      </dl>
      {d.byType.length > 0 && (
        <section className="dz-card tone-cyan dz-bytype" aria-label="Tickets by type">
          <h2>By type</h2>
          <ul>
            {d.byType.map((t) => (
              <li key={t.type}><button type="button" className={`dz-pillbtn ${type === t.type ? 'is-on' : ''}`} onClick={() => setType(type === t.type ? '' : t.type)} aria-pressed={type === t.type}>{t.type}<b>{fmt(t.count)}</b></button></li>
            ))}
          </ul>
        </section>
      )}
      <section className="dz-card tone-cyan dz-ticketlist" aria-label="Tickets">
        <div className="dz-toolbar">
          <Segmented<Status> label="Ticket status" value={status} onChange={setStatus} options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'all', label: 'All' }]} />
          <SearchBox value={q} onChange={setQ} placeholder="Search member, channel ID or type" label="Search tickets" />
        </div>
        {list.error && <Notice kind="err">{list.error}</Notice>}
        {!list.data && !list.error && <Spinner />}
        {list.data && list.data.rows.length === 0 && <p className="dz-muted dz-empty-pad">{dq || type || status !== 'all' ? 'No tickets match that.' : 'No tickets yet. They show up here as members open them.'}</p>}
        {list.data && list.data.rows.length > 0 && (
          <>
            <ul className="dz-list">
              {list.data.rows.map((t) => (
                <li key={t.channelId}>
                  <span className="dz-pill">{t.type}</span>
                  <div className="dz-list__main">
                    <strong>{t.username ?? 'Former member'}</strong>
                    <span>{t.channelName ? `#${t.channelName}` : 'Channel deleted'} · {t.status === 'closed' ? `Closed ${t.closedAt ? ago(t.closedAt) : ''}` : 'Open'}</span>
                  </div>
                  <span className="dz-list__meta">Opened {ago(t.createdAt)}</span>
                </li>
              ))}
            </ul>
            <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />
          </>
        )}
      </section>
      <p className="dz-muted dz-foot">Tickets are closed from the ticket channel in Discord, where staff can save the transcript first. Closing from the dashboard isn’t available yet.</p>
    </>
  )
}

export function DashboardTickets() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Tickets" sub={`Support tickets in ${data.guild.name}.`} icon="forum" tone="cyan" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
