import { GuildGate, PageHead } from './DashboardGuild'
import { Notice, Spinner } from './ui'
import { useQuiet } from './useQuiet'
import { api } from './api'
import { ago } from './time'
import { fmt } from './levelMath'
import { usePageMeta } from '../hooks/usePageMeta'
import type { ModerationData } from './types'

function Body({ id }: { id: string }) {
  const { data, error } = useQuiet<ModerationData>(() => api.moderation(id), [id])
  if (error) return <Notice kind="err">{error}</Notice>
  if (!data) return <Spinner />
  return (
    <>
      <dl className="dz-figures tone-rose">
        <div><dt>Active warnings</dt><dd>{fmt(data.total)}</dd></div>
        <div><dt>Warned members</dt><dd>{fmt(data.warnedMembers)}</dd></div>
        <div><dt>Latest case</dt><dd>{data.recent[0]?.caseId ?? '–'}</dd></div>
      </dl>
      <div className="dz-bento">
        <section className="dz-card tone-rose dz-span-5">
          <div className="dz-card__head"><h2>Most warned</h2></div>
          {data.top.length === 0 ? <p className="dz-muted">Nobody has been warned yet. That’s a good sign.</p> : (
            <ol className="dz-list">
              {data.top.map((m, i) => (
                <li key={m.userId}>
                  <span className="dz-top__rank">{i + 1}</span>
                  <div className="dz-list__main"><strong>{m.username ?? 'Former member'}</strong></div>
                  <span className="dz-pill">{m.count} warning{m.count === 1 ? '' : 's'}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="dz-card tone-rose dz-span-7">
          <div className="dz-card__head"><h2>Recent warnings</h2></div>
          {data.recent.length === 0 ? <p className="dz-muted">No warnings on record.</p> : (
            <ul className="dz-list">
              {data.recent.map((w) => (
                <li key={w.caseId}>
                  <span className="dz-pill">{w.caseId}</span>
                  <div className="dz-list__main">
                    <strong>{w.username ?? 'Former member'}</strong>
                    <span title={w.reason}>{w.reason || 'No reason given'}</span>
                  </div>
                  <span className="dz-list__meta">{ago(w.createdAt)}{w.moderator ? ` · ${w.moderator}` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="dz-muted dz-foot">Warnings are issued and removed with Nook’s moderation commands in Discord. This page is a read-only view.</p>
    </>
  )
}

export function DashboardModeration() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Moderation" sub={`Warnings in ${data.guild.name}.`} icon="shield" tone="rose" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}

