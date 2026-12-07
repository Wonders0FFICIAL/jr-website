import { useEffect, useState } from 'react'
import { ApiError, DASHBOARD_CONFIGURED, api } from '../dashboard/api'
import { Ico } from '../dashboard/Icons'
import { useSession } from '../dashboard/session'
import { Notice, Spinner } from '../dashboard/ui'
import { usePageMeta } from '../hooks/usePageMeta'
import type { MyAppeals } from '../dashboard/types'
import '../dashboard/dashboard.css'

type Entry = MyAppeals['appeals'][number]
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
  const ok = why.trim().length >= limits.min && unban.trim().length >= limits.min

  const send = async () => {
    setBusy(true); setError(null)
    try { await api.submitAppeal(entry.guildId, { why, unban, extra }); onDone() }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not send your appeal. Try again.') }
    finally { setBusy(false) }
  }

  return (
    <form className="dz-appeal-form" onSubmit={(e) => { e.preventDefault(); if (ok && !busy) void send() }}>
      <div className="dz-field">
        <label htmlFor="ap-why">Why were you banned?</label>
        <textarea id="ap-why" className="dz-textarea" rows={4} maxLength={limits.max} value={why} onChange={(e) => setWhy(e.target.value)} />
        <Counter value={why} min={limits.min} max={limits.max} />
      </div>
      <div className="dz-field">
        <label htmlFor="ap-unban">Why should you be unbanned?</label>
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

function Card({ entry, limits, reload }: { entry: Entry; limits: MyAppeals['limits']; reload: () => void }) {
  const [sent, setSent] = useState(false)
  const last = entry.last
  return (
    <section className="dz-panel dz-appeal">
      <header className="dz-appeal__head">
        {entry.icon ? <img src={entry.icon} alt="" width="48" height="48" /> : <span className="dz-appeal__ph" aria-hidden="true">{entry.guildName.slice(0, 1).toUpperCase()}</span>}
        <div><h2>{entry.guildName}</h2><p className="dz-muted">{entry.banned ? 'You are banned from this server.' : 'Your appeal is waiting for review.'}</p></div>
      </header>
      {entry.banReason && <p className="dz-appeal__reason"><strong>Ban reason</strong><span>{entry.banReason}</span></p>}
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

  const load = () => api.myAppeals().then(setData).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not check your ban status.'))
  useEffect(() => { if (loggedIn) void load() }, [loggedIn])

  const login = () => { try { sessionStorage.setItem('nook.return', '/nook/appeal') } catch { /* storage blocked */ } window.location.href = api.loginUrl() }

  let body
  if (!DASHBOARD_CONFIGURED) body = <Notice kind="warn">Appeals aren’t available right now.</Notice>
  else if (state.status === 'loading') body = <Spinner />
  else if (!loggedIn) {
    body = (
      <>
        {state.status === 'out' && state.error && <Notice kind="err">{state.error}</Notice>}
        <p className="dz-lead">Log in with the Discord account that was banned. We only read your name and check whether you’re banned from a server that accepts appeals.</p>
        <div><button type="button" className="btn btn-primary btn-lg dz-btn-ico" onClick={login}>Log in with Discord</button></div>
      </>
    )
  } else if (error) body = <Notice kind="err">{error}</Notice>
  else if (!data) body = <Spinner />
  else if (!data.appeals.length) {
    body = <Notice>We couldn’t find a ban on your account in a server that takes appeals here. If you were banned from a different server, contact that server’s staff. If an appeal of yours was accepted, you’re unbanned and can rejoin.</Notice>
  } else body = <div className="dz-appeal-list">{data.appeals.map((a) => <Card key={a.guildId} entry={a} limits={data.limits} reload={() => void load()} />)}</div>

  return (
    <div className="dz">
      <div className="dz-page dz-page--narrow dz-appeal-page">
        <section className="dz-hero">
          <h1>Appeal a ban</h1>
          <p>Banned from a Discord server that uses Nook? Tell the staff your side here. You don’t need to be in the server.</p>
        </section>
        {body}
      </div>
    </div>
  )
}
