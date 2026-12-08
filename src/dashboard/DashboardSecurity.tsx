import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { Notice, NumberField, Panel, Segmented, Spinner, Toasts, Toggle, useToasts } from './ui'
import { ApiError, api } from './api'
import { usePageMeta } from '../hooks/usePageMeta'
import type { NukeKind, SecurityData, SecuritySettings } from './types'

const lines = (text: string) => text.split(/\r?\n|,/).map((l) => l.trim()).filter(Boolean)
const NUKE: { kind: NukeKind; label: string; what: string }[] = [
  { kind: 'channels', label: 'Deleting channels', what: 'channels deleted' },
  { kind: 'roles', label: 'Deleting roles', what: 'roles deleted' },
  { kind: 'bans', label: 'Banning members', what: 'members banned' },
  { kind: 'kicks', label: 'Kicking members', what: 'members kicked' },
]

function Need({ ok, children }: { ok: boolean; children: ReactNode }) {
  return ok ? null : <Notice kind="warn">{children}</Notice>
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [data, setData] = useState<SecurityData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<SecuritySettings | null>(null)
  const [trustedText, setTrustedText] = useState('')
  const [saving, setSaving] = useState(false)

  const apply = (d: SecurityData) => { setData(d); setDraft(d.settings); setTrustedText(d.settings.nuke.trusted.join('\n')) }
  useEffect(() => { api.security(id).then(apply).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load Security.')) }, [id])

  // Raid mode starts and ends on its own, so keep its status fresh without touching unsaved edits.
  const refreshRaid = useCallback(() => { api.security(id).then((d) => setData((cur) => (cur ? { ...cur, raid: d.raid, perms: d.perms } : d))).catch(() => {}) }, [id])
  useEffect(() => {
    const t = window.setInterval(() => { if (!document.hidden) refreshRaid() }, 10000)
    return () => window.clearInterval(t)
  }, [refreshRaid])

  if (error) return <Notice kind="err">{error}</Notice>
  if (!data || !draft) return <Spinner />

  const current: SecuritySettings = { ...draft, nuke: { ...draft.nuke, trusted: lines(trustedText) } }
  const dirty = JSON.stringify(current) !== JSON.stringify(data.settings)
  const setRaid = (p: Partial<SecuritySettings['raid']>) => setDraft({ ...draft, raid: { ...draft.raid, ...p } })
  const setNew = (p: Partial<SecuritySettings['raid']['newAccounts']>) => setRaid({ newAccounts: { ...draft.raid.newAccounts, ...p } })
  const setNuke = (p: Partial<SecuritySettings['nuke']>) => setDraft({ ...draft, nuke: { ...draft.nuke, ...p } })
  const chosen = data.channels.find((c) => c.id === draft.alertChannelId)
  const r = draft.raid
  const raidPerm = r.action === 'ban' ? data.perms.ban : r.action === 'kick' ? data.perms.kick : data.perms.timeout

  const save = async () => {
    setSaving(true)
    try { apply(await api.saveSecurity(id, current)); toast.ok('Security settings saved.') }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.') }
    finally { setSaving(false) }
  }
  const end = async () => {
    try { setData(await api.endRaid(id)); toast.ok('Raid mode ended.') }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not end raid mode.') }
  }

  return (
    <>
      {data.raid.active && (
        <Notice kind="warn">
          Raid mode is on{data.raid.until ? ` until ${new Date(data.raid.until).toLocaleTimeString()}` : ''}. {data.raid.count} {data.raid.count === 1 ? 'member has' : 'members have'} been handled.{' '}
          <button type="button" className="btn btn-ghost btn-sm" onClick={end}>End raid mode</button>
        </Notice>
      )}

      <Panel title="Alerts" icon="mail" tone="cyan">
        <div className="dz-field">
          <label htmlFor="sec-ch">Channel for security alerts</label>
          <select id="sec-ch" className="dz-select" value={draft.alertChannelId ?? ''} onChange={(e) => setDraft({ ...draft, alertChannelId: e.target.value || null })}>
            <option value="">No alerts</option>
            {data.channels.map((c) => <option key={c.id} value={c.id}>#{c.name}{c.canSend ? '' : '  (Nook can’t post here)'}</option>)}
          </select>
          <p className="dz-hint">Raid mode starting and ending, blocked new accounts and anti-nuke actions are posted here. Use a private staff channel.</p>
          {chosen && !chosen.canSend && <Notice kind="warn">Nook can’t post in #{chosen.name}. Give it <strong>View Channel</strong>, <strong>Send Messages</strong> and <strong>Embed Links</strong> there.</Notice>}
        </div>
      </Panel>

      <Panel title="Anti-raid" icon="shield" tone="cyan">
        <Toggle checked={r.enabled} onChange={(enabled) => setRaid({ enabled })} label="Turn anti-raid on" hint="When lots of people join at once, Nook switches to raid mode and handles the burst and everyone who joins afterwards." />
        <div className="dz-pair">
          <NumberField label="Joins that count as a raid" value={r.joins} onChange={(joins) => setRaid({ joins })} min={3} max={50} />
          <NumberField label="Within" value={r.seconds} onChange={(seconds) => setRaid({ seconds })} min={5} max={120} suffix="seconds" />
          <NumberField label="Raid mode lasts" value={r.durationMinutes} onChange={(durationMinutes) => setRaid({ durationMinutes })} min={1} max={120} suffix="minutes" />
        </div>
        <div className="dz-field">
          <label>What to do with them</label>
          <Segmented<'kick' | 'ban' | 'timeout'> label="Raid action" value={r.action} onChange={(action) => setRaid({ action })}
            options={[{ value: 'kick', label: 'Kick' }, { value: 'timeout', label: 'Time out' }, { value: 'ban', label: 'Ban' }]} />
          <p className="dz-hint">{r.action === 'timeout' ? `They stay in the server but can’t talk for ${r.durationMinutes} minutes.` : r.action === 'kick' ? 'They are removed and can rejoin once raid mode ends.' : 'They are banned. Unban any real people you catch from the Bans list.'}</p>
        </div>
        <Need ok={raidPerm}>Nook is missing the <strong>{r.action === 'ban' ? 'Ban Members' : r.action === 'kick' ? 'Kick Members' : 'Moderate Members'}</strong> permission for this action.</Need>
      </Panel>

      <Panel title="New accounts" icon="clock" tone="cyan">
        <Toggle checked={r.newAccounts.enabled} onChange={(enabled) => setNew({ enabled })} label="Block very new accounts" hint="Works even when there is no raid, and needs anti-raid to be on. Bots are skipped." />
        <div className="dz-pair">
          <NumberField label="Account must be older than" value={r.newAccounts.days} onChange={(days) => setNew({ days })} min={1} max={60} suffix="days" />
        </div>
        <div className="dz-field">
          <label>When it’s younger</label>
          <Segmented<'kick' | 'ban'> label="New account action" value={r.newAccounts.action} onChange={(action) => setNew({ action })} options={[{ value: 'kick', label: 'Kick' }, { value: 'ban', label: 'Ban' }]} />
        </div>
      </Panel>

      <Panel title="Anti-nuke" icon="lock" tone="rose">
        <Toggle checked={draft.nuke.enabled} onChange={(enabled) => setNuke({ enabled })} label="Turn anti-nuke on" hint="Stops one person or bot from wrecking the server. If they go over a limit below, Nook punishes them and posts an alert. The server owner, Nook and trusted people are never touched." />
        <div className="dz-field">
          <label>When someone goes over a limit</label>
          <Segmented<'strip' | 'kick' | 'ban'> label="Anti-nuke action" value={draft.nuke.action} onChange={(action) => setNuke({ action })}
            options={[{ value: 'strip', label: 'Remove their roles' }, { value: 'kick', label: 'Kick' }, { value: 'ban', label: 'Ban' }]} />
        </div>
        {NUKE.map(({ kind, label, what }) => {
          const k = draft.nuke[kind]
          return (
            <div key={kind} className="dz-rulebody">
              <Toggle checked={k.enabled} onChange={(enabled) => setNuke({ [kind]: { ...k, enabled } })} label={label} />
              {k.enabled && (
                <div className="dz-pair">
                  <NumberField label={`Limit (${what})`} value={k.limit} onChange={(limit) => setNuke({ [kind]: { ...k, limit } })} min={2} max={20} />
                  <NumberField label="Within" value={k.seconds} onChange={(seconds) => setNuke({ [kind]: { ...k, seconds } })} min={5} max={120} suffix="seconds" />
                </div>
              )}
            </div>
          )
        })}
        <div className="dz-field">
          <label htmlFor="sec-trusted">Trusted people</label>
          <textarea id="sec-trusted" className="dz-textarea" rows={3} placeholder={'one Discord user ID per line'} value={trustedText} onChange={(e) => setTrustedText(e.target.value)} />
          <p className="dz-hint">They can delete and ban in bulk without being stopped. Add trusted admins and your own other bots. Up to 25 IDs.</p>
        </div>
        <Need ok={data.perms.auditLog}>Nook needs <strong>View Audit Log</strong> to see who did something.</Need>
        <Need ok={draft.nuke.action !== 'strip' || data.perms.manageRoles}>Nook needs <strong>Manage Roles</strong> to remove roles.</Need>
        <Notice>Nook can’t undo a nuke: deleted channels and roles are not brought back. Keep Nook’s role high in the role list so it can act on others.</Notice>
      </Panel>

      {dirty && (
        <div className="dz-savebar" role="region" aria-label="Unsaved changes">
          <div className="dz-savebar__in">
            <span>You have unsaved changes.</span>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => apply(data)} disabled={saving}>Discard</button>
              <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={save} disabled={saving}><Ico name="check" size={16} />{saving ? 'Saving…' : 'Save changes'}</button>
            </div>
          </div>
        </div>
      )}
      <Toasts toasts={toast.toasts} />
    </>
  )
}

export function DashboardSecurity() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="Security" sub={`Anti-raid and anti-nuke for ${data.guild.name}.`} icon="shield" tone="cyan" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
