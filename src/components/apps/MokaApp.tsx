import { useState } from 'react'
import type { FormEvent } from 'react'
import { AppIcon } from './icons'

type Tab = { id: number; history: string[]; at: number }

const SITES = [
  { url: 'daily.example', name: 'Daily' },
  { url: 'shop.example', name: 'Shop' },
  { url: 'recipes.example', name: 'Recipes' },
  { url: 'videos.example', name: 'Videos' },
]
const TRACKERS: Record<string, number> = { 'daily.example': 14, 'shop.example': 9, 'recipes.example': 11, 'videos.example': 17 }

const toUrl = (input: string) => {
  const text = input.trim().toLowerCase()
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? text : `search: ${input.trim()}`
}
const titleOf = (url: string) => (!url ? 'New tab' : url.startsWith('search: ') ? url.slice(8) : (SITES.find((s) => s.url === url)?.name ?? url))

function Ad({ on, wide }: { on: boolean; wide?: boolean }) {
  if (on) return null
  return <div className={`moka__ad${wide ? ' is-wide' : ''}`}>Advertisement<strong>Buy now! 90% off!</strong></div>
}

function Page({ url, blocking, go }: { url: string; blocking: boolean; go: (u: string) => void }) {
  if (url.startsWith('search: ')) {
    const q = url.slice(8)
    return (
      <div className="moka__doc">
        <p className="app__dim">Results for “{q}”. Your search isn’t saved.</p>
        <Ad on={blocking} wide />
        {SITES.map((s) => (
          <button type="button" key={s.url} className="moka__result" onClick={() => go(s.url)}>
            <small>{s.url}</small>
            <span>{q} on {s.name}</span>
          </button>
        ))}
      </div>
    )
  }
  if (url === 'daily.example')
    return (
      <div className="moka__doc">
        <h4>City opens its first rooftop farm</h4>
        <Ad on={blocking} wide />
        <p>The garden on top of the old post office will grow herbs and greens for nearby cafés.</p>
        <p>Volunteers can sign up from next week. The first harvest is expected in spring.</p>
        <Ad on={blocking} />
      </div>
    )
  if (url === 'shop.example')
    return (
      <div className="moka__doc">
        <h4>Coffee gear</h4>
        <Ad on={blocking} wide />
        <div className="moka__goods">
          {['Pour-over kit', 'Hand grinder', 'Travel mug'].map((g) => <div key={g}><i /><span>{g}</span></div>)}
        </div>
      </div>
    )
  if (url === 'recipes.example')
    return (
      <div className="moka__doc">
        <h4>Iced mocha in five minutes</h4>
        <Ad on={blocking} wide />
        <p>1. Stir cocoa and sugar into a hot shot of espresso.</p>
        <p>2. Fill a glass with ice and cold milk.</p>
        <p>3. Pour the espresso over the top.</p>
      </div>
    )
  if (url === 'videos.example')
    return (
      <div className="moka__doc">
        <Ad on={blocking} wide />
        <div className="moka__video"><AppIcon name="play" size={34} /></div>
        <h4>How latte art works</h4>
        <p className="app__dim">{blocking ? 'Plays straight away.' : 'Your video starts after 2 ads.'}</p>
      </div>
    )
  return (
    <div className="moka__doc">
      <h4>{url}</h4>
      <p className="app__dim">This preview can’t load real websites. Try one of the sites on a new tab.</p>
    </div>
  )
}

export default function MokaApp() {
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, history: [''], at: 0 }])
  const [active, setActive] = useState(1)
  const [draft, setDraft] = useState<string | null>(null)
  const [panel, setPanel] = useState(false)
  const [opts, setOpts] = useState({ ads: true, fingerprint: true, vpn: false })
  const [blocked, setBlocked] = useState(1284)

  const tab = tabs.find((t) => t.id === active) ?? tabs[0]
  const url = tab.history[tab.at]
  const here = TRACKERS[url] ?? (url ? 3 : 0)
  const update = (next: Tab) => setTabs((all) => all.map((t) => (t.id === next.id ? next : t)))

  const go = (to: string) => {
    const history = [...tab.history.slice(0, tab.at + 1), to]
    update({ ...tab, history, at: history.length - 1 })
    setDraft(null)
    setPanel(false)
    if (opts.ads) setBlocked((b) => b + (TRACKERS[to] ?? 3))
  }
  const move = (by: number) => {
    update({ ...tab, at: tab.at + by })
    setDraft(null)
  }
  const add = () => {
    const id = Math.max(...tabs.map((t) => t.id)) + 1
    setTabs([...tabs, { id, history: [''], at: 0 }])
    setActive(id)
    setDraft(null)
  }
  const close = (id: number) => {
    const rest = tabs.filter((t) => t.id !== id)
    setTabs(rest)
    if (id === active) setActive(rest[rest.length - 1].id)
    setDraft(null)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const value = draft?.trim()
    if (value) go(toUrl(value))
  }

  return (
    <div className="app moka">
      <div className="moka__tabs">
        {tabs.map((t) => (
          <div key={t.id} className={`moka__tab${t.id === tab.id ? ' is-active' : ''}`}>
            <button type="button" onClick={() => { setActive(t.id); setDraft(null) }}>{titleOf(t.history[t.at])}</button>
            {tabs.length > 1 && <button type="button" aria-label="Close tab" onClick={() => close(t.id)}><AppIcon name="close" size={11} /></button>}
          </div>
        ))}
        {tabs.length < 4 && <button type="button" className="app__icon" aria-label="New tab" onClick={add}><AppIcon name="plus" size={14} /></button>}
      </div>
      <div className="moka__bar">
        <button type="button" className="app__icon" aria-label="Back" disabled={tab.at === 0} onClick={() => move(-1)}><AppIcon name="back" size={15} /></button>
        <button type="button" className="app__icon" aria-label="Forward" disabled={tab.at === tab.history.length - 1} onClick={() => move(1)}><AppIcon name="forward" size={15} /></button>
        <form onSubmit={submit}>
          <AppIcon name="lock" size={12} />
          <input value={draft ?? url.replace(/^search: /, '')} onChange={(e) => setDraft(e.target.value)} onFocus={(e) => e.target.select()} placeholder="Search or enter address" aria-label="Address" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={60} />
        </form>
        <button type="button" className={`moka__shield${opts.ads ? '' : ' is-off'}`} aria-expanded={panel} aria-label="Shield settings" onClick={() => setPanel(!panel)}>
          <AppIcon name="shield" size={15} /> {opts.ads ? here : 'Off'}
        </button>
      </div>
      <div className="moka__view">
        {url ? (
          <Page url={url} blocking={opts.ads} go={go} />
        ) : (
          <div className="moka__home">
            <img src="/products/moka.png" alt="" width="52" height="52" />
            <p className="moka__count">{blocked.toLocaleString('en-US')}</p>
            <p className="app__dim">ads and trackers blocked this week</p>
            <div className="moka__sites">
              {SITES.map((s) => (
                <button type="button" key={s.url} onClick={() => go(s.url)}><i>{s.name[0]}</i>{s.name}</button>
              ))}
            </div>
          </div>
        )}
        {panel && (
          <div className="moka__panel">
            {([['ads', 'Block ads and trackers'], ['fingerprint', 'Fingerprint protection'], ['vpn', 'VPN']] as const).map(([key, label]) => (
              <label key={key}>
                <span>{label}</span>
                <input type="checkbox" className="app__toggle" checked={opts[key]} onChange={() => setOpts({ ...opts, [key]: !opts[key] })} />
              </label>
            ))}
            <p className="app__dim">{opts.vpn ? 'Connected through Frankfurt.' : 'VPN is off.'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
