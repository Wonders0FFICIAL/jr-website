import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { Notice, Spinner, Toasts, useToasts } from './ui'
import { Pager, SearchBox, useDebounced } from './ListParts'
import { useQuiet } from './useQuiet'
import { ApiError, api } from './api'
import { ago } from './time'
import { fmt } from './levelMath'
import { CasesList } from './CasesList'
import { usePageMeta } from '../hooks/usePageMeta'

function DayChart({ days }: { days: { date: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count))
  const total = days.reduce((a, d) => a + d.count, 0)
  const W = 14 * 24
  return (
    <figure className="dz-bars">
      <svg viewBox={`0 0 ${W} 80`} role="img" aria-label={`${total} warnings in the last ${days.length} days`}>
        {days.map((d, i) => {
          const h = d.count ? Math.max(4, (d.count / max) * 72) : 2
          return <rect key={d.date} x={i * 24 + 3} y={76 - h} width="18" height={h} rx="3" className={d.count ? 'is-on' : ''}><title>{d.date}: {d.count}</title></rect>
        })}
      </svg>
      <figcaption><span>{days[0]?.date.slice(5)}</span><span>{total} in {days.length} days</span><span>{days[days.length - 1]?.date.slice(5)}</span></figcaption>
    </figure>
  )
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 300)
  const [member, setMember] = useState<{ id: string; name: string } | null>(null)
  const [page, setPage] = useState(1)
  const [rev, setRev] = useState(0)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const summary = useQuiet(() => api.moderation(id), [id, rev])
  const list = useQuiet(() => api.warnings(id, { page, q: dq, userId: member?.id }), [id, page, dq, member?.id, rev])
  useEffect(() => { setPage(1) }, [dq, member?.id])

  const remove = async (caseId: string) => {
    setBusy(true)
    try { await api.removeWarning(id, caseId); toast.ok(`Removed ${caseId}.`); setConfirm(null); setRev((r) => r + 1) }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not remove that warning.') }
    finally { setBusy(false) }
  }

  if (summary.error) return <Notice kind="err">{summary.error}</Notice>
  if (!summary.data) return <Spinner />
  const d = summary.data
  return (
    <>
      <dl className="dz-figures tone-rose">
        <div><dt>Active warnings</dt><dd>{fmt(d.total)}</dd></div>
        <div><dt>Warned members</dt><dd>{fmt(d.warnedMembers)}</dd></div>
        <div><dt>Last 14 days</dt><dd>{fmt(d.byDay.reduce((a, x) => a + x.count, 0))}</dd></div>
      </dl>
      <div className="dz-bento">
        <section className="dz-card tone-rose dz-span-7">
          <div className="dz-card__head"><h2>Warnings per day</h2></div>
          <DayChart days={d.byDay} />
        </section>
        <section className="dz-card tone-rose dz-span-5">
          <div className="dz-card__head"><h2>Most warning points</h2></div>
          {d.top.length === 0 ? <p className="dz-muted">Nobody has been warned yet.</p> : (
            <ol className="dz-list">
              {d.top.map((m, i) => (
                <li key={m.userId}>
                  <span className="dz-top__rank">{i + 1}</span>
                  <div className="dz-list__main"><strong>{m.username ?? 'Former member'}</strong></div>
                  <button type="button" className="dz-pillbtn" onClick={() => setMember({ id: m.userId, name: m.username ?? 'Former member' })} title="Show only this member’s warnings">{m.points} pt{m.points === 1 ? '' : 's'}<b>{m.count} warning{m.count === 1 ? '' : 's'}</b></button>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="dz-card tone-rose dz-span-12" aria-label="All warnings">
          <div className="dz-card__head"><h2>Warnings</h2></div>
          <div className="dz-toolbar">
            <SearchBox value={q} onChange={setQ} placeholder="Search case ID, reason or member" label="Search warnings" />
            {member && <button type="button" className="dz-filterchip" onClick={() => setMember(null)}>{member.name}<Ico name="x" size={14} /></button>}
          </div>
          {list.error && <Notice kind="err">{list.error}</Notice>}
          {!list.data && !list.error && <Spinner />}
          {list.data && list.data.rows.length === 0 && <p className="dz-muted dz-empty-pad">{dq || member ? 'No warnings match that.' : 'No warnings on record.'}</p>}
          {list.data && list.data.rows.length > 0 && (
            <>
              <ul className="dz-list dz-list--act">
                {list.data.rows.map((w) => (
                  <li key={w.caseId}>
                    <span className="dz-pill">{w.caseId}</span>
                    <div className="dz-list__main">
                      <strong><button type="button" className="dz-namebtn" onClick={() => setMember({ id: w.userId, name: w.username ?? 'Former member' })}>{w.username ?? 'Former member'}</button></strong>
                      <span title={w.reason}>{w.reason || 'No reason given'}{w.severity > 0 ? ` · severity ${w.severity}` : ''}</span>
                    </div>
                    <span className="dz-list__meta">{ago(w.createdAt)}{w.moderator ? ` · ${w.moderator}` : ''}</span>
                    {confirm === w.caseId ? (
                      <span className="dz-confirm">
                        <button type="button" className="btn btn-sm dz-danger" disabled={busy} onClick={() => remove(w.caseId)}>{busy ? 'Removing…' : 'Remove'}</button>
                        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirm(null)}>Keep</button>
                      </span>
                    ) : (
                      <button type="button" className="btn btn-ghost btn-sm dz-btn-ico" onClick={() => setConfirm(w.caseId)} aria-label={`Remove warning ${w.caseId}`}><Ico name="trash" size={15} />Remove</button>
                    )}
                  </li>
                ))}
              </ul>
              <Pager page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />
            </>
          )}
        </section>
        <CasesList id={id} />
      </div>
      <p className="dz-muted dz-foot">Removing a warning here is the same as removing it with Nook’s moderation commands. New warnings are still issued in Discord.</p>
      <Toasts toasts={toast.toasts} />
    </>
  )
}

export function DashboardModeration() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Moderation" sub={`Warnings in ${data.guild.name}.`} icon="shield" tone="rose" action={<Link to={`/nook/dashboard/${data.guild.id}/moderation/settings`} className="btn btn-ghost btn-sm dz-btn-ico"><Ico name="sliders" size={16} />Settings</Link>} />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
