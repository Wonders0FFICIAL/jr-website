import { Link } from 'react-router-dom'
import { Reveal } from './Reveal'
import './NookFeature.css'

/** Invented members: this card is a sample, not a real server. */
const SAMPLE = [
  { name: 'Marigold', title: 'Lantern Keeper', level: 42, xp: '58,410', pct: 100 },
  { name: 'Quill', title: 'Night Courier', level: 39, xp: '51,980', pct: 89 },
  { name: 'Tamsin', title: 'Moss Cartographer', level: 37, xp: '47,205', pct: 81 },
  { name: 'Ode', title: 'Kettle Sage', level: 31, xp: '33,760', pct: 58 },
  { name: 'Pip', title: 'Wandering Apprentice', level: 24, xp: '19,044', pct: 33 },
]

const FEATURES = [
  { title: 'Levels that feel fair', body: '15–40 XP per message with a steady curve, or pick Flat, Classic and more. Change it any time without touching anyone’s XP.' },
  { title: 'Fifty rank titles', body: 'Members climb a ladder of titles, and milestone roles are handed out for you as they get there.' },
  { title: 'A public leaderboard', body: 'Give your server a link like jrofficial.org/nook/leaderboard/your-server. It’s off until you switch it on.' },
]

export function NookFeature() {
  return (
    <section className="nookf" aria-labelledby="nook-title">
      <div className="container nookf__grid">
        <Reveal className="nookf__copy">
          <p className="nookf__live"><span aria-hidden="true" /> Live now</p>
          <h2 id="nook-title">Nook, the Discord bot that makes chatting feel like progress.</h2>
          <p className="nookf__lead">Levels, rank titles and leaderboards for your community, with a dashboard that gets out of the way.</p>
          <ul className="nookf__features">
            {FEATURES.map((f) => (
              <li key={f.title}><strong>{f.title}</strong><span>{f.body}</span></li>
            ))}
          </ul>
          <div className="nookf__actions">
            <Link className="btn nookf__btn" to="/nook/dashboard">Open the dashboard</Link>
            <Link className="text-link" to="/nook/privacy">Privacy</Link>
          </div>
        </Reveal>

        <Reveal className="nookf__card" delay={120}>
          <div className="nookf__cardhead">
            <span className="nookf__badge" aria-hidden="true" />
            <div><strong>Sample server</strong><span>Leaderboard · this week</span></div>
          </div>
          <ol className="nookf__rows" aria-label="Sample leaderboard">
            {SAMPLE.map((m, i) => (
              <li key={m.name} className={i === 0 ? 'is-first' : ''}>
                <span className="nookf__rank">{i + 1}</span>
                <span className="nookf__avatar" aria-hidden="true" style={{ '--h': `${(i * 47 + 20) % 360}` } as React.CSSProperties}>{m.name[0]}</span>
                <span className="nookf__who"><strong>{m.name}</strong><em>{m.title}</em></span>
                <span className="nookf__lv">Lv {m.level}</span>
                <span className="nookf__bar" aria-hidden="true"><i style={{ width: `${m.pct}%` }} /></span>
                <span className="nookf__xp">{m.xp}</span>
              </li>
            ))}
          </ol>
          <p className="nookf__note">Sample data. Names are made up.</p>
        </Reveal>
      </div>
    </section>
  )
}
