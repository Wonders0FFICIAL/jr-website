import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Product } from '../data/products'
import './ProductWindow.css'

/* Illustrative concept screens. None of these are real product screenshots. */

/** setTimeout that is cleared when the screen goes away. */
function useLater() {
  const ids = useRef<number[]>([])
  useEffect(() => () => ids.current.forEach(clearTimeout), [])
  return (fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms))
  }
}

const r = (i: number): CSSProperties => ({ '--i': i } as CSSProperties)

function CodeLine({ n, i, children }: { n: number; i: number; children?: ReactNode }) {
  return (
    <p className="pw__line pw-r" style={r(i)}>
      <span className="pw__ln">{n}</span>
      <span className="pw__src">{children}</span>
    </p>
  )
}

function JunoScreen() {
  const [run, setRun] = useState<'idle' | 'busy' | 'done'>('idle')
  const later = useLater()
  const start = () => {
    setRun('busy')
    later(() => setRun('done'), 900)
  }
  return (
    <div className="pw__ide">
      <div className="pw__tabs">
        <span className="is-active">main.juno</span>
        <span>net.juno</span>
        <span>tests.juno</span>
      </div>
      <div className="pw__editor">
        <CodeLine n={1} i={0}><b>use</b> std.http</CodeLine>
        <CodeLine n={2} i={1}><b>fn</b> <em>fetch</em>(url: <u>Str</u>) -&gt; <u>Result</u>&lt;<u>Page</u>&gt; {'{'}</CodeLine>
        <CodeLine n={3} i={2}>{'  '}http.get(url)?</CodeLine>
        <CodeLine n={4} i={3}>{'}'}</CodeLine>
        <CodeLine n={5} i={4}><s>// runs every fetch at once</s></CodeLine>
        <CodeLine n={6} i={5}><b>fn</b> <em>main</em>() {'{'}</CodeLine>
        <CodeLine n={7} i={6}>{'  '}<b>let</b> pages = <em>spawn_all</em>(urls, fetch)</CodeLine>
        <CodeLine n={8} i={7}>{'  '}<b>for</b> page <b>in</b> pages {'{'}</CodeLine>
        <CodeLine n={9} i={8}>{'    '}<em>print</em>(page.title)</CodeLine>
        <CodeLine n={10} i={9}>{'  }'}</CodeLine>
        <CodeLine n={11} i={10}>{'}'}</CodeLine>
      </div>
      <div className="pw__term">
        <div className="pw__term-head">
          <span><span className="pw__prompt">$</span> juno run</span>
          <button type="button" className="pw__btn" onClick={start} disabled={run === 'busy'}>
            {run === 'done' ? 'Run again' : '▶ Run'}
          </button>
        </div>
        <div aria-live="polite">
          {run === 'idle' && <p className="pw__faint">Press Run to compile.</p>}
          {run === 'busy' && <p className="pw__faint">Compiling…</p>}
          {run === 'done' && (
            <>
              <p className="pw__ok">✓ Compiled in 0.31s · 0 warnings</p>
              <p>Fetched 3 pages at once.</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const ASKS = [
  {
    q: 'Summarise this week’s feedback.',
    title: 'Customer feedback · this week',
    a: ['Faster onboarding is the top request', 'Small teams want clearer pricing', 'The new export tool is getting praise'],
  },
  {
    q: 'What is on my plate today?',
    title: 'Today',
    a: ['Review the pricing draft', 'Reply to two support threads', 'Demo at 4 pm, notes are ready'],
  },
  {
    q: 'Draft a reply to Sam.',
    title: 'Draft for Sam',
    a: ['Thanks for flagging this, Sam.', 'The fix ships with Friday’s update.', 'I will confirm once it is live.'],
  },
]

function AveryScreen() {
  const [ask, setAsk] = useState(0)
  const [busy, setBusy] = useState(false)
  const later = useLater()
  const pick = (i: number) => {
    setAsk(i)
    setBusy(true)
    later(() => setBusy(false), 700)
  }
  const current = ASKS[ask]
  return (
    <div className="pw__chat">
      <p className="pw__bubble pw__bubble--me">{current.q}</p>
      <div className="pw__bubble pw__bubble--ai" aria-live="polite">
        {busy ? (
          <span>Avery is thinking…</span>
        ) : (
          <>
            <strong>{current.title}</strong>
            <ul>
              {current.a.map((line) => <li key={line}>{line}</li>)}
            </ul>
            <span className="pw__memory">Remembered: you prefer short answers</span>
          </>
        )}
      </div>
      <div className="pw__asks">
        {ASKS.map((x, i) => (
          <button type="button" key={x.q} aria-pressed={i === ask} disabled={busy} onClick={() => pick(i)}>
            {x.q}
          </button>
        ))}
      </div>
    </div>
  )
}

function ForgeScreen() {
  const files = ['App.tsx', 'cart.ts', 'api.ts', 'types.ts', 'utils.ts']
  const [accepted, setAccepted] = useState(false)
  const ghost = accepted ? undefined : 'pw__ghost'
  return (
    <div className="pw__forge">
      <div className="pw__tree">
        <small>src</small>
        {files.map((f) => (
          <span key={f} className={f === 'cart.ts' ? 'is-active' : ''}>{f}</span>
        ))}
      </div>
      <div className="pw__ide">
        <div className="pw__tabs"><span className="is-active">cart.ts</span><span>types.ts</span></div>
        <div className="pw__editor">
          <CodeLine n={1} i={0}><b>import</b> {'{'} Item {'}'} <b>from</b> <q>'./types'</q></CodeLine>
          <CodeLine n={2} i={1}>&nbsp;</CodeLine>
          <CodeLine n={3} i={2}><b>export function</b> <em>cartTotal</em>(items: <u>Item</u>[]) {'{'}</CodeLine>
          <CodeLine n={4} i={3}>{'  '}<b>return</b> items.<em>reduce</em>(</CodeLine>
          <CodeLine n={5} i={4}>
            {'    '}<span className={ghost}>(sum, i) =&gt; sum + i.price * i.qty,</span>
          </CodeLine>
          <CodeLine n={6} i={5}>{'    '}<span className={ghost}>0</span></CodeLine>
          <CodeLine n={7} i={6}>{'  )'}</CodeLine>
          <CodeLine n={8} i={7}>{'}'}</CodeLine>
        </div>
        <div className="pw__ask">
          <span className="pw__spark">✦</span>
          <span>{accepted ? 'Suggestion accepted' : 'Suggestion ready'}</span>
          <button type="button" className={accepted ? 'pw__undo' : 'pw__tab'} onClick={() => setAccepted(!accepted)}>
            {accepted ? 'Undo' : 'Accept (Tab ⇥)'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Spark({ pts }: { pts: number[] }) {
  const max = Math.max(...pts)
  const d = pts.map((p, i) => `${(i / (pts.length - 1)) * 64},${22 - (p / max) * 20}`).join(' ')
  return (
    <svg className="pw__spark-svg" viewBox="0 0 64 24" aria-hidden="true">
      <polyline points={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function LapisScreen() {
  const rows = [
    { n: 'web-01', r: 'Frankfurt', c: 34, p: [3, 5, 4, 6, 5, 7, 6, 8, 7, 9] },
    { n: 'db-01', r: 'Frankfurt', c: 61, p: [5, 6, 8, 7, 9, 8, 10, 9, 8, 10] },
    { n: 'worker-02', r: 'Singapore', c: 18, p: [4, 3, 3, 4, 2, 3, 2, 3, 2, 2] },
  ]
  const [restarting, setRestarting] = useState<string[]>([])
  const later = useLater()
  const restart = (name: string) => {
    setRestarting((cur) => [...cur, name])
    later(() => setRestarting((cur) => cur.filter((x) => x !== name)), 1800)
  }
  return (
    <div className="pw__dash">
      <div className="pw__dash-head pw-r" style={r(0)}>
        <strong>Servers</strong>
        <small>Click restart on a server</small>
      </div>
      <div className="pw__stats pw-r" style={r(1)}>
        <div><strong>3</strong><small>Running</small></div>
        <div><strong>8</strong><small>Snapshots</small></div>
        <div><strong>3</strong><small>Firewall rules</small></div>
      </div>
      {rows.map((s) => {
        const busy = restarting.includes(s.n)
        return (
          <div className={`pw__server${busy ? ' is-busy' : ''}`} key={s.n}>
            <span className="pw__live" />
            <div>
              <strong>{s.n}</strong>
              <small aria-live="polite">{busy ? 'Restarting…' : s.r}</small>
            </div>
            <Spark pts={busy ? [1, 1, 1, 1, 1, 1, 1, 1, 1, 1].map((v, i) => (i ? 0.2 : v * 8)) : s.p} />
            <small className="pw__cpu">{busy ? 0 : s.c}% CPU</small>
            <button type="button" className="pw__restart" onClick={() => restart(s.n)} disabled={busy} aria-label={`Restart ${s.n}`}>
              ↻
            </button>
          </div>
        )
      })}
    </div>
  )
}

function MokaScreen() {
  const tiles = ['Mail', 'Docs', 'Photos', 'Tasks']
  const week = [38, 52, 44, 66, 58, 72, 49]
  const [site, setSite] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(1284)
  const [here, setHere] = useState(0)
  const visit = (name: string, i: number) => {
    const n = [7, 4, 11, 3][i]
    setSite(name)
    setHere(n)
    setBlocked((b) => b + n)
  }
  return (
    <div className="pw__moka">
      <div className="pw__btabs pw-r" style={r(0)}>
        <span className="is-active">New tab</span>
        <span className="pw__private">Private</span>
        <i>+</i>
      </div>
      <div className="pw__url pw-r" style={r(1)}>
        <span className="pw__lock" />
        <span aria-live="polite">
          {site ? `${site.toLowerCase()}.example · ${here} trackers blocked` : 'Search or enter address'}
        </span>
      </div>
      <div className="pw__start">
        <p className="pw__hello pw-r" style={r(2)}>Good evening.</p>
        <div className="pw__search pw-r" style={r(3)}>Pick a site below</div>
        <div className="pw__tiles pw-r" style={r(4)}>
          {tiles.map((t, i) => (
            <button type="button" key={t} onClick={() => visit(t, i)}><i>{t[0]}</i>{t}</button>
          ))}
        </div>
      </div>
      <div className="pw__week pw-r" style={r(5)}>
        <div>
          <small>Blocked this week</small>
          <strong>{blocked.toLocaleString('en-US')}</strong>
        </div>
        <div className="pw__bars" aria-hidden="true">
          {week.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
        </div>
      </div>
    </div>
  )
}

const SCREENS: Record<Product['id'], () => ReactNode> = {
  juno: () => <JunoScreen />,
  avery: () => <AveryScreen />,
  forge: () => <ForgeScreen />,
  lapis: () => <LapisScreen />,
  moka: () => <MokaScreen />,
}

/** A concept screen for one product, drawn as a plain app window. */
export function ProductWindow({ product, label = true }: { product: Product; label?: boolean }) {
  return (
    <div className="pw" style={{ '--accent': product.accent } as CSSProperties}>
      <div className="pw__window" role="group" aria-label={`Interactive concept of ${product.name}`}>
        <div className="pw__bar-top">
          <span className="pw__dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="pw__title">
            <img src={product.logo} alt="" width="16" height="16" decoding="sync" />
            {product.name}
          </span>
          <span className="pw__spacer" />
        </div>
        <div className="pw__body" key={product.id}>{SCREENS[product.id]()}</div>
      </div>
      {label && <p className="pw__note">Click around. It is a concept, not the final design.</p>}
    </div>
  )
}
