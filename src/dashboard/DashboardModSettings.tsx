import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { MultiPicker, Notice, NumberField, Panel, Spinner, Toasts, Toggle, useToasts } from './ui'
import { ApiError, api } from './api'
import { usePageMeta } from '../hooks/usePageMeta'
import type { EscalationTier, ModSettings, ModSettingsData } from './types'

const same = (a: ModSettings, b: ModSettings) => JSON.stringify(a) === JSON.stringify(b)
const ACTION_LABEL = { mute: 'Mute', kick: 'Kick', ban: 'Ban' } as const
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : null)

function tierProblem(t: EscalationTier, all: EscalationTier[]): string | null {
  if (all.filter((x) => x.points === t.points).length > 1) return 'Two steps use the same points.'
  if (t.action === 'mute' && !/^(\d+[smhdwMy])+$/.test((t.duration ?? '').trim())) return 'Mute length like 30m, 2h or 1d.'
  if (t.action === 'ban' && t.duration && t.duration.toLowerCase() !== 'permanent' && !/^(\d+[smhdwMy])+$/.test(t.duration.trim())) return 'Ban length like 7d, or permanent.'
  return null
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [data, setData] = useState<ModSettingsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<ModSettings | null>(null)
  const [draft, setDraft] = useState<ModSettings | null>(null)
  const [saving, setSaving] = useState(false)

  const apply = (d: ModSettingsData) => { setData(d); setSaved(d.settings); setDraft(d.settings) }
  useEffect(() => { api.modSettings(id).then(apply).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load the moderation settings.')) }, [id])

  const roleItems = useMemo(() => (data?.roles ?? []).map((r) => ({ id: r.id, label: r.name, color: r.color })), [data])
  if (error) return <Notice kind="err">{error}</Notice>
  if (!data || !draft || !saved) return <Spinner />

  const dirty = !same(saved, draft)
  const tiers = draft.escalation.tiers
  const problems = tiers.map((t) => tierProblem(t, tiers)).filter(Boolean) as string[]
  const blocked = problems.length > 0 || (draft.escalation.enabled && tiers.length === 0)
  const setTier = (i: number, patch: Partial<EscalationTier>) => setDraft({ ...draft, escalation: { ...draft.escalation, tiers: tiers.map((t, k) => (k === i ? { ...t, ...patch } : t)) } })
  const setTiers = (next: EscalationTier[]) => setDraft({ ...draft, escalation: { ...draft.escalation, tiers: next } })

  const save = async () => {
    setSaving(true)
    try {
      const sorted = [...tiers].sort((a, b) => a.points - b.points)
      apply(await api.saveModSettings(id, { ...draft, escalation: { ...draft.escalation, tiers: sorted } }))
      toast.ok('Moderation settings saved.')
    } catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <>
      <Panel title="Warning points" icon="shield" tone="rose">
        <p className="dz-muted dz-lead">Every warning has a severity from 0 to 3. A member’s points are the severity of all their active warnings added up.</p>
        <div className="dz-pair">
          <NumberField label="Alert staff at" value={draft.warnAlertPoints} min={0} max={data.limits.MAX_POINTS} suffix="points" hint="Posts an alert in the moderation log when a member reaches this. 0 turns it off." onChange={(v) => setDraft({ ...draft, warnAlertPoints: v })} />
          <NumberField label="Warnings expire after" value={draft.decayDays} min={0} max={data.limits.MAX_DECAY_DAYS} suffix="days" hint="Older warnings stop counting towards points. 0 means never." onChange={(v) => setDraft({ ...draft, decayDays: v })} />
        </div>
      </Panel>

      <Panel title="Automatic escalation" icon="alert" tone="amber">
        <Toggle checked={draft.escalation.enabled} onChange={(enabled) => setDraft({ ...draft, escalation: { ...draft.escalation, enabled } })} label="Punish automatically" hint="When a warning takes a member to a step’s points, Nook mutes, kicks or bans them. Only the highest step reached is applied." />
        {draft.escalation.enabled && <Notice kind="warn">Nook will act on members without asking a moderator. It never acts on the server owner or anyone whose top role is not below Nook’s role. Every action is saved as a case and posted in the moderation log.</Notice>}
        <ul className="dz-tiers">
          {tiers.map((t, i) => {
            const problem = tierProblem(t, tiers)
            return (
              <li key={i}>
                <NumberField label="At points" value={t.points} min={1} max={data.limits.MAX_POINTS} onChange={(points) => setTier(i, { points })} invalid={!!problem && problem.startsWith('Two')} />
                <div className="dz-field">
                  <label htmlFor={`tier-a-${i}`}>Then</label>
                  <select id={`tier-a-${i}`} className="dz-select" value={t.action} onChange={(e) => { const action = e.target.value as EscalationTier['action']; setTier(i, { action, duration: action === 'kick' ? null : action === 'ban' ? 'permanent' : '1h' }) }}>
                    {(['mute', 'kick', 'ban'] as const).map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}
                  </select>
                </div>
                {t.action !== 'kick' ? (
                  <div className="dz-field">
                    <label htmlFor={`tier-d-${i}`}>{t.action === 'mute' ? 'For' : 'For (or permanent)'}</label>
                    <input id={`tier-d-${i}`} className="dz-text" value={t.duration ?? ''} maxLength={20} onChange={(e) => setTier(i, { duration: e.target.value })} aria-invalid={!!problem && !problem.startsWith('Two') || undefined} placeholder={t.action === 'mute' ? '1h' : 'permanent'} />
                  </div>
                ) : <div />}
                <button type="button" className="btn btn-ghost btn-sm dz-btn-ico" onClick={() => setTiers(tiers.filter((_, k) => k !== i))} aria-label={`Remove step ${i + 1}`}><Ico name="trash" size={15} />Remove</button>
                {problem && <p className="dz-hint dz-tiers__err">{problem}</p>}
              </li>
            )
          })}
        </ul>
        {tiers.length === 0 && <p className="dz-muted">No steps yet.</p>}
        {tiers.length < data.limits.MAX_TIERS && <button type="button" className="btn btn-ghost btn-sm dz-btn-ico" onClick={() => setTiers([...tiers, { points: (Math.max(0, ...tiers.map((t) => t.points)) || 0) + 3, action: 'mute', duration: '1h' }])}><Ico name="plus" size={15} />Add a step</button>}
      </Panel>

      <Panel title="Locked channels" icon="hash" tone="cyan">
        <p className="dz-muted dz-lead">Use <code>/lock</code> and <code>/unlock</code> in Discord. These roles can still talk in a locked channel; everyone else can’t. Nook always can.</p>
        <MultiPicker title="Roles that can still talk" items={roleItems} value={draft.lockStaffRoles} onChange={(lockStaffRoles) => setDraft({ ...draft, lockStaffRoles })} max={data.limits.MAX_STAFF_ROLES} empty="This server has no roles." />
        <h3 className="dz-subhead">Locked right now</h3>
        {data.locked.length === 0 ? <p className="dz-muted">No channels are locked.</p> : (
          <ul className="dz-list">
            {data.locked.map((l) => (
              <li key={l.channelId}>
                <span className="dz-pill">{l.lockdown ? 'Lockdown' : 'Locked'}</span>
                <div className="dz-list__main"><strong>#{l.name ?? 'deleted channel'}</strong><span>{l.reason || 'No reason given'}</span></div>
                <span className="dz-list__meta">{l.by ? `${l.by} · ` : ''}{l.expiresAt ? `unlocks ${when(l.expiresAt)}` : 'until unlocked'}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="dz-muted dz-foot"><Link to={`/nook/dashboard/${id}/moderation`}>Back to moderation</Link></p>

      {dirty && (
        <div className="dz-savebar" role="region" aria-label="Unsaved changes">
          <div className="dz-savebar__in">
            <span>{blocked ? <Notice kind="err">{problems[0] ?? 'Add at least one step, or turn escalation off.'}</Notice> : 'You have unsaved changes.'}</span>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(saved)} disabled={saving}>Discard</button>
              <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={save} disabled={saving || blocked}><Ico name="check" size={16} />{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </div>
      )}
      <Toasts toasts={toast.toasts} />
    </>
  )
}

export function DashboardModSettings() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Moderation settings" sub={`Warning points, automatic actions and locks in ${data.guild.name}.`} icon="sliders" tone="rose" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
