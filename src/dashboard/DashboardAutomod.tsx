import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { GuildGate, PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { MultiPicker, Notice, NumberField, Panel, Segmented, Spinner, Toasts, Toggle, useToasts } from './ui'
import { ApiError, api } from './api'
import { usePageMeta } from '../hooks/usePageMeta'
import type { AutomodAction, AutomodData, AutomodSettings } from './types'

const ACTIONS: { value: AutomodAction; label: string }[] = [
  { value: 'delete', label: 'Delete only' },
  { value: 'warn', label: 'Delete and warn' },
  { value: 'mute', label: 'Delete and mute' },
]

const lines = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

function ActionPick({ value, onChange, mins, points }: { value: AutomodAction; onChange: (v: AutomodAction) => void; mins: number; points: number }) {
  return (
    <div className="dz-field">
      <label>When it happens</label>
      <Segmented<AutomodAction> label="Action" value={value} onChange={onChange} options={ACTIONS} />
      <p className="dz-hint">
        {value === 'delete' && 'The message is removed and the person is told why. Nothing is saved on their record.'}
        {value === 'warn' && `The message is removed and they get a warning worth ${points} ${points === 1 ? 'point' : 'points'}. Warning points can trigger automatic punishments in Moderation settings.`}
        {value === 'mute' && `The message is removed and they are timed out for ${mins} ${mins === 1 ? 'minute' : 'minutes'}.`}
      </p>
    </div>
  )
}

function Rule({ title, icon, enabled, onToggle, hint, children }: { title: string; icon: 'forum' | 'external' | 'users' | 'ban'; enabled: boolean; onToggle: (v: boolean) => void; hint: string; children: ReactNode }) {
  return (
    <Panel title={title} icon={icon} tone="cyan">
      <Toggle checked={enabled} onChange={onToggle} label={`Turn on ${title.toLowerCase()}`} hint={hint} />
      {enabled && <div className="dz-rulebody">{children}</div>}
    </Panel>
  )
}

function Body({ id }: { id: string }) {
  const toast = useToasts()
  const [data, setData] = useState<AutomodData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<AutomodSettings | null>(null)
  const [draft, setDraft] = useState<AutomodSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [wordsText, setWordsText] = useState('')
  const [sitesText, setSitesText] = useState('')

  const apply = (d: AutomodData) => { setData(d); setSaved(d.settings); setDraft(d.settings); setWordsText(d.settings.words.list.join('\n')); setSitesText(d.settings.links.allowed.join('\n')) }
  useEffect(() => { api.automod(id).then(apply).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load AutoMod.')) }, [id])

  const chItems = useMemo(() => (data?.channels ?? []).map((c) => ({ id: c.id, label: c.kind === 'category' ? c.name : `#${c.name}`, sub: c.kind === 'text' ? undefined : c.kind })), [data])
  const roleItems = useMemo(() => (data?.roles ?? []).map((r) => ({ id: r.id, label: r.name, color: r.color })), [data])

  if (error) return <Notice kind="err">{error}</Notice>
  if (!data || !draft || !saved) return <Spinner />

  const current: AutomodSettings = { ...draft, words: { ...draft.words, list: lines(wordsText) }, links: { ...draft.links, allowed: lines(sitesText) } }
  const dirty = JSON.stringify(current) !== JSON.stringify(saved)
  const set = (p: Partial<AutomodSettings>) => setDraft({ ...draft, ...p })
  const mins = draft.muteMinutes, pts = draft.warnSeverity

  const save = async () => {
    setSaving(true)
    try { apply(await api.saveAutomod(id, current)); toast.ok('AutoMod settings saved.') }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not save. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <>
      <Panel title="AutoMod" icon="wand" tone="cyan">
        <Toggle checked={draft.enabled} onChange={(enabled) => set({ enabled })} label="Turn AutoMod on" hint="Nook checks every message against the rules below. Staff (Manage Messages, Moderate Members, Manage Server), the server owner and bots are never touched." />
        {!draft.enabled && <Notice>AutoMod is off, so none of the rules below do anything yet.</Notice>}
        <div className="dz-pair">
          <NumberField label="Mute length" value={draft.muteMinutes} onChange={(v) => set({ muteMinutes: v })} min={1} max={1440} suffix="minutes" hint="Used by rules set to Delete and mute." />
          <NumberField label="Warning points" value={draft.warnSeverity} onChange={(v) => set({ warnSeverity: v })} min={0} max={3} hint="Used by rules set to Delete and warn. 0 records the warning without points." />
        </div>
        <Notice>Nook needs <strong>Manage Messages</strong> to delete, and <strong>Moderate Members</strong> plus a role above the member to mute.</Notice>
      </Panel>

      <Rule title="Spam" icon="forum" enabled={draft.spam.enabled} onToggle={(enabled) => set({ spam: { ...draft.spam, enabled } })} hint="Too many messages in a short time, or the same message again and again. Everything they just sent is removed.">
        <div className="dz-pair">
          <NumberField label="Messages" value={draft.spam.messages} onChange={(messages) => set({ spam: { ...draft.spam, messages } })} min={3} max={20} />
          <NumberField label="Within" value={draft.spam.seconds} onChange={(seconds) => set({ spam: { ...draft.spam, seconds } })} min={2} max={30} suffix="seconds" />
          <NumberField label="Same message repeated" value={draft.spam.duplicates} onChange={(duplicates) => set({ spam: { ...draft.spam, duplicates } })} min={2} max={10} suffix="times in 30 seconds" />
        </div>
        <ActionPick value={draft.spam.action} onChange={(action) => set({ spam: { ...draft.spam, action } })} mins={mins} points={pts} />
      </Rule>

      <Rule title="Links" icon="external" enabled={draft.links.enabled} onToggle={(enabled) => set({ links: { ...draft.links, enabled } })} hint="Remove invites or any link. Discord attachments, Tenor and Giphy GIFs are always fine when blocking all links.">
        <div className="dz-field">
          <label>What to block</label>
          <Segmented<'invites' | 'all'> label="What to block" value={draft.links.mode} onChange={(mode) => set({ links: { ...draft.links, mode } })} options={[{ value: 'invites', label: 'Discord invites only' }, { value: 'all', label: 'All links' }]} />
        </div>
        <div className="dz-field">
          <label htmlFor="am-sites">Allowed sites</label>
          <textarea id="am-sites" className="dz-textarea" rows={4} placeholder={'youtube.com\ngithub.com'} value={sitesText} onChange={(e) => setSitesText(e.target.value)} />
          <p className="dz-hint">One per line. A site includes its subpages, for example youtube.com also allows music.youtube.com. Add discord.gg here to allow invites.</p>
        </div>
        <ActionPick value={draft.links.action} onChange={(action) => set({ links: { ...draft.links, action } })} mins={mins} points={pts} />
      </Rule>

      <Rule title="Mass mentions" icon="users" enabled={draft.mentions.enabled} onToggle={(enabled) => set({ mentions: { ...draft.mentions, enabled } })} hint="Messages that ping many people or roles at once.">
        <NumberField label="Mentions in one message" value={draft.mentions.max} onChange={(max) => set({ mentions: { ...draft.mentions, max } })} min={2} max={50} hint="A message with this many mentions or more is removed. Replying to yourself and mentioning bots don’t count." />
        <ActionPick value={draft.mentions.action} onChange={(action) => set({ mentions: { ...draft.mentions, action } })} mins={mins} points={pts} />
      </Rule>

      <Rule title="Blocked words" icon="ban" enabled={draft.words.enabled} onToggle={(enabled) => set({ words: { ...draft.words, enabled } })} hint="Remove messages containing words or phrases you choose.">
        <div className="dz-field">
          <label htmlFor="am-words">Words and phrases</label>
          <textarea id="am-words" className="dz-textarea" rows={5} placeholder={'one word or phrase per line'} value={wordsText} onChange={(e) => setWordsText(e.target.value)} />
          <p className="dz-hint">Matches whole words only and ignores capital letters, so “ass” won’t catch “class”. Up to 100 entries.</p>
        </div>
        <ActionPick value={draft.words.action} onChange={(action) => set({ words: { ...draft.words, action } })} mins={mins} points={pts} />
      </Rule>

      <Panel title="Exceptions" icon="shield" tone="green">
        <p className="dz-muted dz-lead">AutoMod ignores these places and roles. Picking a category covers every channel in it.</p>
        <MultiPicker title="Ignored channels" items={chItems} value={draft.ignoredChannels} onChange={(ignoredChannels) => set({ ignoredChannels })} max={50} empty="This server has no channels." />
        <MultiPicker title="Ignored roles" items={roleItems} value={draft.ignoredRoles} onChange={(ignoredRoles) => set({ ignoredRoles })} max={50} empty="This server has no roles." />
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

export function DashboardAutomod() {
  usePageMeta('/nook/dashboard')
  return (
    <GuildGate>
      {(data) => (
        <>
          <PageHead title="AutoMod" sub={`Automatic rules for ${data.guild.name}: spam, links, mentions and words.`} icon="wand" tone="cyan" />
          <Body id={data.guild.id} />
        </>
      )}
    </GuildGate>
  )
}
