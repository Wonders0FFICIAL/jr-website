import { useCallback, useEffect, useState } from 'react'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { Notice, NumberField, Panel, Segmented, Spinner, Toasts, Toggle, useToasts } from './ui'
import { ApiError, api } from './api'
import { usePageMeta } from '../hooks/usePageMeta'
import { APPEAL_TEXT } from './appealText'
import type { AppealRow, AppealSettings, AppealStatus, AppealType, AppealsData } from './types'

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function Answer({ q, a }: { q: string; a: string }) {
  return <div className="dz-ap-answer"><strong>{q}</strong><p>{a}</p></div>
}

function Item({ row, guildId, onDone }: { row: AppealRow; guildId: string; onDone: () => void }) {
  const toast = useToasts()
  const [mode, setMode] = useState<null | 'accept' | 'deny'>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    if (!mode) return
    setBusy(true)
    try { await api.decideAppeal(guildId, row.id, mode, note); onDone() }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.'); setBusy(false) }
  }
  const T = APPEAL_TEXT[row.type ?? 'ban']
  return (
    <li className="dz-ap-item">
      <header>
        <div><strong>{row.username}</strong><span className="dz-chip"> {T.noun}</span><span className="dz-muted"> · {row.userId} · {when(row.createdAt)}</span></div>
        <span className={`dz-chip dz-ap-${row.status}`}>{row.status}</span>
      </header>
      {row.reason && <Answer q={`${T.noun} reason${row.ref ? ` (${row.ref})` : ''}`} a={row.reason} />}
      <Answer q={T.staffWhy} a={row.answers.why} />
      <Answer q={T.staffUnban} a={row.answers.unban} />
      {row.answers.extra && <Answer q="Anything else" a={row.answers.extra} />}
      {row.status !== 'pending' && <p className="dz-muted">{row.status === 'accepted' ? 'Accepted' : 'Denied'} by {row.decidedByTag}{row.decidedAt ? ` · ${when(row.decidedAt)}` : ''}{row.note ? ` · “${row.note}”` : ''}</p>}
      {row.status === 'pending' && !mode && (
        <div className="dz-ap-actions">
          <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={() => setMode('accept')}><Ico name="check" size={16} />{T.accept}</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode('deny')}>Deny</button>
        </div>
      )}
      {row.status === 'pending' && mode && (
        <div className="dz-ap-confirm">
          <label htmlFor={`n-${row.id}`}>{mode === 'accept' ? 'Note for the record (optional)' : 'Reason for the denial (optional, shown to them)'}</label>
          <textarea id={`n-${row.id}`} className="dz-textarea" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="dz-ap-actions">
            <button type="button" className="btn btn-primary btn-sm dz-btn-ico" disabled={busy} onClick={go}>{busy ? 'Saving…' : mode === 'accept' ? T.confirm : 'Deny appeal'}</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}
      <Toasts toasts={toast.toasts} />
    </li>
  )
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [data, setData] = useState<AppealsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<AppealStatus>('pending')
  const [page, setPage] = useState(0)
  const [draft, setDraft] = useState<AppealSettings | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try { const d = await api.appeals(id, status, page); setData(d); setDraft((cur) => cur ?? d.settings) }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load appeals.') }
  }, [id, status, page])
  useEffect(() => { void load() }, [load])
  // Pick up new appeals and decisions made in Discord without a refresh.
  useEffect(() => {
    const t = window.setInterval(() => { if (!document.hidden) void load() }, 15000)
    const vis = () => { if (!document.hidden) void load() }
    document.addEventListener('visibilitychange', vis)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [load])

  if (error) return <Notice kind="err">{error}</Notice>
  if (!data || !draft) return <Spinner />
  const dirty = JSON.stringify(draft) !== JSON.stringify(data.settings)
  const chosen = data.channels.find((c) => c.id === draft.channelId)

  const save = async () => {
    setSaving(true)
    try { const d = await api.saveAppealSettings(id, draft); setData({ ...data, ...d, items: data.items }); setDraft(d.settings); toast.ok('Appeal settings saved.') }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <>
      <Panel title="Appeals" icon="mail" tone="amber">
        <Toggle checked={draft.enabled} onChange={(enabled) => setDraft({ ...draft, enabled })} label="Accept appeals on the website" hint="People log in with Discord at jrofficial.org/nook/appeal and fill in a short form. You review it here or with the buttons in Discord." />
        <div className="dz-field">
          <span className="dz-label">What people can appeal</span>
          {(['ban', 'mute', 'warn'] as AppealType[]).map((t) => (
            <Toggle key={t} checked={draft.types.includes(t)} label={t === 'ban' ? 'Bans' : t === 'mute' ? 'Mutes' : 'Warnings'}
              onChange={(on) => setDraft({ ...draft, types: on ? [...draft.types, t] : draft.types.filter((x) => x !== t) })} />
          ))}
        </div>
        <div className="dz-field">
          <label htmlFor="ap-ch">Channel for new appeals</label>
          <select id="ap-ch" className="dz-select" value={draft.channelId ?? ''} onChange={(e) => setDraft({ ...draft, channelId: e.target.value || null })}>
            <option value="">Pick a channel</option>
            {data.channels.map((c) => <option key={c.id} value={c.id}>#{c.name}{c.canSend ? '' : '  (Nook can’t post here)'}</option>)}
          </select>
          <p className="dz-hint">Use a private staff channel. Each appeal is posted with Accept and Deny buttons.</p>
          {chosen && !chosen.canSend && <Notice kind="warn">Nook can’t post in #{chosen.name}. Give it <strong>View Channel</strong>, <strong>Send Messages</strong> and <strong>Embed Links</strong> there.</Notice>}
        </div>
        <NumberField label="Wait before appealing again" value={draft.cooldownDays} onChange={(cooldownDays) => setDraft({ ...draft, cooldownDays })} min={0} max={90} suffix="days" hint="After a denial, or any appeal, they must wait this long. 0 means no wait." />
        <div className="dz-field">
          <label htmlFor="ap-intro">Message on the appeal page <span className="dz-muted">Optional</span></label>
          <textarea id="ap-intro" className="dz-textarea" rows={3} maxLength={500} value={draft.intro} onChange={(e) => setDraft({ ...draft, intro: e.target.value })} />
          <p className="dz-hint">Shown above the form, for example what you look for in an appeal.</p>
        </div>
        <Notice>Reviewing ban appeals needs <strong>Ban Members</strong>; mute and warning appeals need <strong>Moderate Members</strong>. Nook needs the same permissions to undo them.</Notice>
      </Panel>

      <Panel title="Appeals" icon="clock" tone="amber">
        <div className="dz-ap-bar">
          <Segmented<AppealStatus> label="Status" value={status} onChange={(s) => { setPage(0); setStatus(s) }}
            options={[{ value: 'pending', label: `Pending (${data.counts.pending})` }, { value: 'accepted', label: `Accepted (${data.counts.accepted})` }, { value: 'denied', label: `Denied (${data.counts.denied})` }]} />
        </div>
        {data.items.length === 0 ? <Notice>{status === 'pending' ? 'No appeals are waiting.' : `No ${status} appeals.`}</Notice> : (
          <ul className="dz-ap-list">{data.items.map((r) => <Item key={r.id} row={r} guildId={id} onDone={() => { toast.ok('Saved.'); void load() }} />)}</ul>
        )}
        {data.total > 20 && (
          <div className="dz-ap-actions">
            <button type="button" className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={(page + 1) * 20 >= data.total} onClick={() => setPage(page + 1)}>Older</button>
          </div>
        )}
      </Panel>

      {dirty && (
        <div className="dz-savebar" role="region" aria-label="Unsaved changes">
          <div className="dz-savebar__in">
            <span>You have unsaved changes.</span>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(data.settings)} disabled={saving}>Discard</button>
              <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={save} disabled={saving}><Ico name="check" size={16} />{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </div>
      )}
      <Toasts toasts={toast.toasts} />
    </>
  )
}

export function DashboardAppeals() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Appeals" sub={`Ban, mute and warning appeals for ${data.guild.name}, sent from jrofficial.org/nook/appeal.`} icon="mail" tone="amber" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
