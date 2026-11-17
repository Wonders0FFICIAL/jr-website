import { useEffect, useMemo, useState } from 'react'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { MultiPicker, Notice, Panel, Spinner, Toasts, useToasts } from './ui'
import { ApiError, api } from './api'
import { usePageMeta } from '../hooks/usePageMeta'
import type { LogKind, LoggingData, LoggingPatch } from './types'

type Draft = { channels: Record<LogKind, string | null>; events: Record<string, boolean>; ignored: string[] }

const toDraft = (d: LoggingData): Draft => ({
  channels: Object.fromEntries(d.kinds.map((k) => [k.kind, k.channelId])) as Draft['channels'],
  events: Object.fromEntries(d.groups.flatMap((g) => g.events.map((e) => [e.key, e.on]))),
  ignored: d.ignored,
})

function diff(saved: Draft, now: Draft): LoggingPatch {
  const patch: LoggingPatch = {}
  const channels = Object.entries(now.channels).filter(([k, v]) => saved.channels[k as LogKind] !== v)
  if (channels.length) patch.channels = Object.fromEntries(channels) as LoggingPatch['channels']
  const events = Object.entries(now.events).filter(([k, v]) => saved.events[k] !== v)
  if (events.length) patch.events = Object.fromEntries(events)
  if (saved.ignored.length !== now.ignored.length || saved.ignored.some((id) => !now.ignored.includes(id))) patch.ignored = now.ignored
  return patch
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [data, setData] = useState<LoggingData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<Draft | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const apply = (d: LoggingData) => { setData(d); const dr = toDraft(d); setSaved(dr); setDraft(dr) }
  useEffect(() => { api.logging(id).then(apply).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load the logging settings.')) }, [id])

  const patch = useMemo(() => (saved && draft ? diff(saved, draft) : {}), [saved, draft])
  const dirty = Object.keys(patch).length > 0
  const textChannels = useMemo(() => data?.channels.filter((c) => c.kind === 'text') ?? [], [data])
  const pickItems = useMemo(() => (data?.channels ?? []).map((c) => ({ id: c.id, label: c.kind === 'category' ? c.name : `#${c.name}`, sub: c.kind === 'text' ? undefined : c.kind })), [data])

  if (error) return <Notice kind="err">{error}</Notice>
  if (!data || !draft || !saved) return <Spinner />

  const save = async () => {
    setSaving(true)
    try { apply(await api.saveLogging(id, patch)); toast.ok('Logging settings saved.') }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.') }
    finally { setSaving(false) }
  }
  const setEvent = (key: string, on: boolean) => setDraft({ ...draft, events: { ...draft.events, [key]: on } })

  return (
    <>
      <Panel title="Where logs go" icon="hash" tone="amber">
        <p className="dz-muted dz-lead">Leave a log on Automatic and Nook finds a channel by name, or falls back to the moderation log. Bans, kicks, mutes and warnings always go to the moderation log.</p>
        <div className="dz-logsel">
          {data.kinds.map((k) => {
            const chosen = textChannels.find((c) => c.id === draft.channels[k.kind])
            const sid = `dz-log-${k.kind}`
            return (
              <div className="dz-field" key={k.kind}>
                <label htmlFor={sid}>{k.label}</label>
                <select id={sid} className="dz-select" value={draft.channels[k.kind] ?? ''} onChange={(e) => setDraft({ ...draft, channels: { ...draft.channels, [k.kind]: e.target.value || null } })}>
                  <option value="">{k.effective ? `Automatic (#${k.effective.name})` : 'Automatic (no channel found)'}</option>
                  {textChannels.map((c) => <option key={c.id} value={c.id}>#{c.name}{c.canSend ? '' : '  (Nook can’t post here)'}</option>)}
                </select>
                <p className="dz-hint">{k.description}</p>
                {chosen && !chosen.canSend && <Notice kind="warn">Nook can’t post in #{chosen.name}. Give it <strong>View Channel</strong>, <strong>Send Messages</strong> and <strong>Embed Links</strong> there.</Notice>}
                {!k.effective && !draft.channels[k.kind] && <Notice kind="warn">No channel was found, so this log is off until you pick one.</Notice>}
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="dz-evgrid">
        {[data.groups.filter((g) => g.title !== 'Server events'), data.groups.filter((g) => g.title === 'Server events')].map((col, i) => (
          <div className="dz-evcol" key={i}>
            {col.map((g) => (
              <Panel key={g.title} title={g.title} icon="clock" tone="amber">
                <ul className="dz-evlist">
                  {g.events.map((e) => (
                    <li key={e.key}>
                      <label>
                        <input type="checkbox" checked={draft.events[e.key] ?? false} onChange={(ev) => setEvent(e.key, ev.target.checked)} />
                        <span>{e.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        ))}
      </div>

      <Panel title="Ignored channels" icon="ban" tone="rose">
        <p className="dz-muted dz-lead">Messages and voice activity in these channels, or in categories you pick, are never logged.</p>
        <MultiPicker title="Channels and categories" items={pickItems} value={draft.ignored} onChange={(ignored) => setDraft({ ...draft, ignored })} max={100} empty="This server has no channels." />
      </Panel>

      {dirty && (
        <div className="dz-savebar" role="region" aria-label="Unsaved changes">
          <div className="dz-savebar__in">
            <span>You have unsaved changes.</span>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(saved)} disabled={saving}>Discard</button>
              <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={save} disabled={saving}><Ico name="check" size={16} />{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </div>
      )}
      <Toasts toasts={toast.toasts} />
    </>
  )
}

export function DashboardLogging() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Logging" sub={`What Nook logs in ${data.guild.name}, and where.`} icon="clock" tone="amber" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
