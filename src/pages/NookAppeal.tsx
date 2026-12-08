import { useEffect, useState } from 'react'
import { ApiError, DASHBOARD_CONFIGURED, api } from '../dashboard/api'
import { Ico } from '../dashboard/Icons'
import { useSession } from '../dashboard/session'
import { Notice, Spinner } from '../dashboard/ui'
import { usePageMeta } from '../hooks/usePageMeta'
import { APPEAL_TEXT } from '../dashboard/appealText'
import type { MyAppeals } from '../dashboard/types'
import '../dashboard/dashboard.css'

type Entry = MyAppeals['appeals'][number]
const keyOf = (e: Entry) => `${e.guildId}:${e.type}:${e.ref ?? ''}`
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

function Counter({ value, min, max }: { value: string; min: number; max: number }) {
  const n = value.trim().length
  return <span className={`dz-hint ${n > 0 && n < min ? 'is-bad' : ''}`}>{n}/{max}{n > 0 && n < min ? ` · at least ${min}` : ''}</span>
}

function AppealForm({ entry, limits, onDone }: { entry: Entry; limits: MyAppeals['limits']; onDone: () => void }) {
  const [why, setWhy] = useState('')
  const [unban, setUnban] = useState('')
  const [extra, setExtra] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const T = APPEAL_TEXT[entry.type]
  const ok = why.trim().length >= limits.min && unban.trim().length >= limits.min

  const send = async () => {
    setBusy(true); setError(null)
    try { await api.submitAppeal(entry.guildId, entry.type, entry.ref, { why, unban, extra }); onDone() }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not send your appeal. Try again.') }
    finally { setBusy(false) }
  }

  return (
    <form className="dz-appeal-form" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) void send() }}>
      <div className="dz-field">
        <label htmlFor="ap-why">{T.why}</label>
        <textarea id="ap-why" className="dz-textarea" rows={4} maxLength={limits.max} value={why} onChange={(e) => setWhy(e.target.value)} />
        <Counter value={why} min={limits.min} max={limits.max} />
      </div>
      <div className="dz-field">
        <label htmlFor="ap-unban">{T.unban}</label>
        <textarea id="ap-unban" className="dz-textarea" rows={5} maxLength={limits.max} value={unban} onChange={(e) => setUnban(e.target.value)} />
        <Counter value={unban} min={limits.min} max={limits.max} />
      </div>
      <div className="dz-field">
        <label htmlFor="ap-extra">Anything else we should know? <span className="dz-muted">Optional</span></label>
        <textarea id="ap-extra" className="dz-textarea" rows={3} maxLength={limits.max} value={extra} onChange={(e) => setExtra(e.target.value)} />
      </div>
      {error && <Notice kind="err">{error}</Notice>}
      <div><button type="submit" className="btn btn-primary dz-btn-ico" disabled={!ok || busy}><Ico name="mail" size={16} />{busy ? 'Sending…' : 'Send appeal'}</button></div>
    </form>
  )
}

function blurb(e: Entry) {
  if (!e.active) return e.last?.status === 'pending' ? `Your ${e.type === 'warn' ? 'warning' : e.type} appeal is waiting for review.` : ''
  if (e.type === 'ban') return 'You are banned from this server.'
  if (e.type === 'mute') return `You are muted${e.until ? ` until ${new Date(e.until).toLocaleString()}` : ''}.`
  return `You have a warning${e.at ? ` from ${fmtDate(e.at)}` : ''}${e.ref ? ` (${e.ref})` : ''}.`
}

function Card({ entry, limits, reload }: { entry: Entry; limits: MyAppeals['limits']; reload: () => void }) {
  const [sent, setSent] = useState(false)
  const last = entry.last
  // Once the server reports the appeal's real state, stop trusting the local "sent" flag.
  useEffect(() => { if (last) setSent(false) }, [last?.status, last?.createdAt])
  return (
    <section className="dz-panel dz-appeal">
      <header className="dz-appeal__head">
        {entry.icon ? <img src={entry.icon} alt="" width="48" height="48" /> : <span className="dz-appeal__ph" aria-hidden="true">{entry.guildName.slice(0, 1).toUpperCase()}</span>}
        <div><h2>{entry.guildName}</h2><p className="dz-muted">{blurb(entry)}</p></div>
      </header>
      {entry.reason && <p className="dz-appeal__reason"><strong>{APPEAL_TEXT[entry.type].noun} reason</strong><span>{entry.reason}</span></p>}
      {entry.intro && <p className="dz-appeal__intro">{entry.intro}</p>}

      {sent || (last?.status === 'pending') ? (
        <Notice>Your appeal was sent{last ? ` on ${fmtDate(last.createdAt)}` : ''}. The server’s staff will review it. Come back to this page to check on it.</Notice>
      ) : entry.canAppeal ? (
        <>
          {last?.status === 'denied' && <Notice kind="warn">Your last appeal was denied{last.note ? `: ${last.note}` : '.'}</Notice>}
          <AppealForm entry={entry} limits={limits} onDone={() => { setSent(true); reload() }} />
        </>
      ) : (
        <>
          {last?.status === 'denied' && <Notice kind="warn">Your last appeal was denied{last.note ? `: ${last.note}` : '.'}</Notice>}
          {entry.waitUntil && <Notice>You can send a new appeal on {fmtDate(entry.waitUntil)}.</Notice>}
        </>
      )}
    </section>
  )
}

export function NookAppeal() {
  usePageMeta('/nook/appeal')
  const { state } = useSession()
  const [data, setData] = useState<MyAppeals | null>(null)
  const [error, setError] = useState<string | null>(null)
  const loggedIn = state.status === 'in'

  const load = () => api.myAppeals().then((d) => { setData(d); setError(null) }).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not check your record.'))
  useEffect(() => { if (loggedIn) void load() }, [loggedIn])
  // Re-check every 20 seconds and when the tab comes back, so a decision shows up without a refresh.
  useEffect(() => {
    if (!loggedIn) return
    const t = window.setInterval(() => { if (!document.hidden) void load() }, 20000)
    const vis = () => { if (!document.hidden) void load() }
    document.addEventListener('visibilitychange', vis)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [loggedIn])

  const login = () => { try { sessionStorage.setItem('nook.return', '/nook/appeal') } catch { /* storage blocked */ } window.location.href = api.loginUrl() }

  let body
  if (!DASHBOARD_CONFIGURED) body = <Notice kind="warn">Appeals aren’t available right now.</Notice>
  else if (state.status === 'loading') body = <Spinner />
  else if (!loggedIn) {
    body = (
      <>
        {state.status === 'out' && state.error && <Notice kind="err">{state.error}</Notice>}
        <p className="dz-lead">Log in with the Discord account you want to appeal for. We only read your name and check your bans, mutes and warnings in servers that accept appeals.</p>
        <div><button type="button" className="btn btn-primary btn-lg dz-btn-ico" onClick={login}>Log in with Discord</button></div>
      </>
    )
  } else if (error) body = <Notice kind="err">{error}</Notice>
  else if (!data) body = <Spinner />
  else if (!data.appeals.length) {
    body = <Notice>We couldn’t find a ban, mute or warning on your account in a server that takes appeals here. If it’s from a different server, contact that server’s staff. If an appeal of yours was accepted, it has already been lifted.</Notice>
  } else body = <div className="dz-appeal-list">{data.appeals.map((a) => <Card key={keyOf(a)} entry={a} limits={data.limits} reload={() => void load()} />)}</div>

  return (
    <div className="dz">
      <div className="dz-page dz-page--narrow dz-appeal-page">
        <section className="dz-hero">
          <h1>Appeal a ban, mute or warning</h1>
          <p>Punished in a Discord server that uses Nook? Tell the staff your side here. You can appeal a ban without being in the server.</p>
        </section>
        {body}
      </div>
    </div>
  )
}
