import { GuildGate, PageHead } from './DashboardGuild'
import { Notice, Spinner } from './ui'
import { useQuiet } from './useQuiet'
import { api } from './api'
import { ago } from './time'
import { fmt } from './levelMath'
import { usePageMeta } from '../hooks/usePageMeta'
import type { TicketsData } from './types'

function Body({ id }: { id: string }) {
  const { data, error } = useQuiet<TicketsData>(() => api.tickets(id), [id])
  if (error) return <Notice kind="err">{error}</Notice>
  if (!data) return <Spinner />
  return (
    <>
      <dl className="dz-figures tone-cyan">
        <div><dt>Open</dt><dd>{fmt(data.stats.open)}</dd></div>
        <div><dt>Closed</dt><dd>{fmt(data.stats.closed)}</dd></div>
        <div><dt>All time</dt><dd>{fmt(data.stats.total)}</dd></div>
      </dl>
      <section className="dz-card tone-cyan">
        <div className="dz-card__head"><h2>Recent tickets</h2></div>
        {data.recent.length === 0 ? <p className="dz-muted">No tickets yet. They show up here as members open them.</p> : (
          <ul className="dz-list">
            {data.recent.map((t) => (
              <li key={t.channelId}>
                <span className="dz-pill">{t.type}</span>
                <div className="dz-list__main"><strong>{t.username ?? 'Former member'}</strong><span>{t.status === 'closed' ? 'Closed' : 'Open'}</span></div>
                <span className="dz-list__meta">{ago(t.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="dz-muted dz-foot">Tickets are opened and closed from the ticket panel in Discord. This page is a read-only view.</p>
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
