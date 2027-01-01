import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AppIcon } from './icons'
import { useLater } from './useLater'

type Status = 'running' | 'stopped' | 'starting'
type Server = { name: string; region: string; size: string; ip: string; status: Status; base: number }

const REGIONS = ['Frankfurt', 'Singapore', 'Mumbai', 'New York']
const SIZES = ['1 vCPU, 2 GB', '2 vCPU, 4 GB', '4 vCPU, 8 GB']
const START: Server[] = [
  { name: 'web-01', region: 'Frankfurt', size: SIZES[1], ip: '203.0.113.10', status: 'running', base: 34 },
  { name: 'db-01', region: 'Frankfurt', size: SIZES[2], ip: '203.0.113.11', status: 'running', base: 61 },
  { name: 'worker-01', region: 'Singapore', size: SIZES[0], ip: '203.0.113.24', status: 'stopped', base: 18 },
]
const flat = (base: number) => Array.from({ length: 30 }, (_, i) => base + Math.round(Math.sin(i / 2) * 5 + Math.sin(i * 1.7) * 3))

function Chart({ label, data, unit }: { label: string; data: number[]; unit: string }) {
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${40 - (v / 100) * 38}`).join(' ')
  return (
    <div className="lapis__chart">
      <p><span>{label}</span><strong>{data[data.length - 1]}{unit}</strong></p>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={`0,40 ${pts} 100,40`} fill="currentColor" opacity="0.14" />
        <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

export default function LapisApp() {
  const [page, setPage] = useState<'servers' | 'snapshots' | 'firewall'>('servers')
  const [servers, setServers] = useState(START)
  const [selected, setSelected] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [region, setRegion] = useState(REGIONS[0])
  const [size, setSize] = useState(SIZES[1])
  const [tab, setTab] = useState<'metrics' | 'console'>('metrics')
  const [cpu, setCpu] = useState(() => flat(34))
  const [mem, setMem] = useState(() => flat(52))
  const [snapshots, setSnapshots] = useState(['db-01, nightly', 'web-01, before deploy'])
  const [rules, setRules] = useState([
    { port: '22', name: 'SSH', on: true },
    { port: '80', name: 'HTTP', on: true },
    { port: '443', name: 'HTTPS', on: true },
    { port: '5432', name: 'Postgres', on: false },
  ])
  const [lines, setLines] = useState(['Type help to see what you can run.'])
  const [cmd, setCmd] = useState('')
  const later = useLater()
  const term = useRef<HTMLDivElement>(null)
  const server = servers.find((s) => s.name === selected)
  const live = server?.status === 'running' ? server.base : 0

  useEffect(() => {
    if (!selected) return
    const move = (base: number) => (d: number[]) => [...d.slice(1), base ? Math.max(2, Math.min(98, base + Math.round((Math.random() - 0.5) * 22))) : 0]
    const id = window.setInterval(() => {
      setCpu(move(live))
      setMem(move(live ? 52 : 0))
    }, 900)
    return () => clearInterval(id)
  }, [selected, live])

  useEffect(() => {
    const el = term.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines, tab])

  const setStatus = (name: string, status: Status) => setServers((all) => all.map((s) => (s.name === name ? { ...s, status } : s)))
  const boot = (name: string) => {
    setStatus(name, 'starting')
    later(() => setStatus(name, 'running'), 1600)
  }

  const open = (s: Server) => {
    setSelected(s.name)
    setTab('metrics')
    setCpu(flat(s.status === 'running' ? s.base : 0).map((v) => Math.max(0, v)))
    setMem(flat(s.status === 'running' ? 52 : 0).map((v) => (s.status === 'running' ? v : 0)))
    setLines([`Connected to ${s.name}. Type help to see what you can run.`])
  }

  const create = () => {
    let n = 1
    while (servers.some((s) => s.name === `app-0${n}`)) n++
    const name = `app-0${n}`
    setServers((all) => [...all, { name, region, size, ip: `203.0.113.${40 + n}`, status: 'starting', base: 12 }])
    setCreating(false)
    later(() => setStatus(name, 'running'), 2000)
  }

  const run = (e: FormEvent) => {
    e.preventDefault()
    const c = cmd.trim()
    if (!c || !server) return
    setCmd('')
    if (c === 'clear') return setLines([])
    const up = server.status === 'running'
    const answers: Record<string, string> = {
      help: 'uptime, whoami, ls, df, free, reboot, clear',
      uptime: 'up 12 days, 4:07, load average: 0.34',
      whoami: 'root',
      ls: 'app  backups  deploy.sh  logs',
      df: '/dev/vda1   80G   23G used   57G free',
      free: `Memory: ${server.size.split(', ')[1]} total, ${mem[mem.length - 1]}% used`,
      reboot: 'Rebooting now…',
    }
    setLines((l) => [...l, `root@${server.name}:~# ${c}`, up ? (answers[c] ?? `${c}: command not found`) : 'The server is off. Start it first.'].slice(-40))
    if (c === 'reboot' && up) boot(server.name)
  }

  const nav = [
    { id: 'servers', label: 'Servers', icon: 'server' },
    { id: 'snapshots', label: 'Snapshots', icon: 'camera' },
    { id: 'firewall', label: 'Firewall', icon: 'wall' },
  ] as const

  return (
    <div className="app lapis">
      <nav className="lapis__side" aria-label="Lapis console">
        {nav.map((n) => (
          <button type="button" key={n.id} className="app__item" aria-pressed={page === n.id} onClick={() => { setPage(n.id); setSelected(null); setCreating(false) }}>
            <AppIcon name={n.icon} size={14} /> {n.label}
          </button>
        ))}
      </nav>
      <div className="lapis__main">
        {page === 'servers' && !server && (
          <>
            <div className="app__head">
              <strong>{creating ? 'New server' : 'Servers'}</strong>
              <button type="button" className={creating ? 'app__btn' : 'app__primary'} onClick={() => setCreating(!creating)} disabled={!creating && servers.length >= 5}>
                {creating ? 'Cancel' : <><AppIcon name="plus" size={13} /> New server</>}
              </button>
            </div>
            {creating ? (
              <div className="lapis__form">
                <p className="app__label">Region</p>
                <div className="lapis__choices">
                  {REGIONS.map((x) => <button type="button" key={x} aria-pressed={x === region} onClick={() => setRegion(x)}>{x}</button>)}
                </div>
                <p className="app__label">Size</p>
                <div className="lapis__choices">
                  {SIZES.map((x) => <button type="button" key={x} aria-pressed={x === size} onClick={() => setSize(x)}>{x}</button>)}
                </div>
                <button type="button" className="app__primary lapis__create" onClick={create}>Create server</button>
              </div>
            ) : (
              servers.map((s) => (
                <button type="button" key={s.name} className="lapis__row" onClick={() => open(s)}>
                  <span className={`lapis__dot is-${s.status}`} />
                  <span><strong>{s.name}</strong><small>{s.region}, {s.size}</small></span>
                  <small className="lapis__ip">{s.ip}</small>
                  <small className="lapis__state">{s.status}</small>
                </button>
              ))
            )}
          </>
        )}
        {page === 'servers' && server && (
          <>
            <div className="app__head">
              <button type="button" className="app__icon" aria-label="Back to servers" onClick={() => setSelected(null)}><AppIcon name="back" /></button>
              <span className={`lapis__dot is-${server.status}`} />
              <strong>{server.name}</strong>
              <small className="app__dim" aria-live="polite">{server.status}</small>
            </div>
            <div className="lapis__actions">
              <button type="button" className="app__btn" disabled={server.status === 'starting'} onClick={() => (server.status === 'running' ? setStatus(server.name, 'stopped') : boot(server.name))}>
                <AppIcon name="power" size={13} /> {server.status === 'stopped' ? 'Start' : 'Stop'}
              </button>
              <button type="button" className="app__btn" disabled={server.status !== 'running'} onClick={() => boot(server.name)}><AppIcon name="reset" size={13} /> Restart</button>
              <button type="button" className="app__btn" onClick={() => setSnapshots((s) => [`${server.name}, snapshot ${s.length + 1}`, ...s].slice(0, 6))}><AppIcon name="camera" size={13} /> Snapshot</button>
            </div>
            <div className="lapis__switch">
              <button type="button" aria-pressed={tab === 'metrics'} onClick={() => setTab('metrics')}>Metrics</button>
              <button type="button" aria-pressed={tab === 'console'} onClick={() => setTab('console')}>Console</button>
            </div>
            {tab === 'metrics' ? (
              <div className="lapis__charts">
                <Chart label="CPU" data={cpu} unit="%" />
                <Chart label="Memory" data={mem} unit="%" />
              </div>
            ) : (
              <div className="lapis__term">
                <div ref={term} aria-live="polite">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
                <form onSubmit={run}>
                  <span>#</span>
                  <input value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder="help" aria-label="Command" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={60} />
                </form>
              </div>
            )}
          </>
        )}
        {page === 'snapshots' && (
          <>
            <div className="app__head"><strong>Snapshots</strong></div>
            {snapshots.length === 0 && <p className="app__dim">No snapshots. Open a server to take one.</p>}
            {snapshots.map((s) => (
              <div key={s} className="lapis__line">
                <AppIcon name="camera" size={14} /><span>{s}</span>
                <button type="button" className="app__icon" aria-label={`Delete ${s}`} onClick={() => setSnapshots((all) => all.filter((x) => x !== s))}><AppIcon name="trash" size={14} /></button>
              </div>
            ))}
          </>
        )}
        {page === 'firewall' && (
          <>
            <div className="app__head"><strong>Firewall</strong><small className="app__dim">Incoming traffic</small></div>
            {rules.map((r) => (
              <label key={r.port} className="lapis__line">
                <code>{r.port}</code><span>{r.name}</span>
                <small className="app__dim">{r.on ? 'Allowed' : 'Blocked'}</small>
                <input type="checkbox" className="app__toggle" checked={r.on} onChange={() => setRules((all) => all.map((x) => (x.port === r.port ? { ...x, on: !x.on } : x)))} />
              </label>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
