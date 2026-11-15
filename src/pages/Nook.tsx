import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'
import { useInvite } from '../dashboard/invite'
import './Nook.css'

/** Invented members: the card is a sample, not a real server. Titles are Nook's real rank titles. */
const SAMPLE = [
  { name: 'Marigold', title: 'Gilded Hinge', level: 42, xp: '58,410', pct: 100 },
  { name: 'Quill', title: 'Key Bearer', level: 39, xp: '51,980', pct: 89 },
  { name: 'Tamsin', title: 'Door Opener', level: 37, xp: '47,205', pct: 81 },
  { name: 'Ode', title: 'Comet Chaser', level: 31, xp: '33,760', pct: 58 },
  { name: 'Pip', title: 'Ink & Quill', level: 24, xp: '19,044', pct: 33 },
]

const TIERS = [
  { level: 1, role: 'New Leaf', color: '#7ED957' },
  { level: 5, role: 'Cozy Visitor', color: '#2DD4BF' },
  { level: 10, role: 'Corner Regular', color: '#38BDF8' },
  { level: 15, role: 'Lantern Keeper', color: '#6366F1' },
  { level: 20, role: 'Hearth Warden', color: '#A855F7' },
  { level: 25, role: 'Story Weaver', color: '#D946EF' },
  { level: 30, role: 'Moonlit Sage', color: '#F472B6' },
  { level: 35, role: 'Starlight Keeper', color: '#FB7185' },
  { level: 40, role: 'Ember Crowned', color: '#FB923C' },
  { level: 45, role: 'Grand Architect', color: '#FBBF24' },
  { level: 50, role: 'Nook Legend', color: '#F5C542' },
]

const ALSO = [
  ['Tickets', 'Private support channels with transcripts.'],
  ['Moderation', 'Warnings with case numbers and a clear history.'],
  ['Role menus', 'Let members pick their own roles.'],
  ['Media library', 'Personal and shared stickers, images and GIFs.'],
]

export function Nook() {
  usePageMeta('/nook')
  const invite = useInvite()
  const add = invite ? <a className="nk-btn nk-btn--discord" href={invite} target="_blank" rel="noopener noreferrer">Add to Discord</a> : null
  return (
    <div className="nk">
      <section className="nk-hero">
        <div className="container nk-hero__grid">
          <div className="nk-hero__copy">
            <img className="nk-logo" src="/brand/nook-logo.png" alt="Nook" width="64" height="64" />
            <p className="nk-tag"><span aria-hidden="true" />Nook is live</p>
            <h1>Give your server a reason to come back.</h1>
            <p className="nk-lead">
              Nook adds levels, rank titles and leaderboards to your Discord community, and a dashboard
              that stays out of your way.
            </p>
            <div className="nk-actions">
              {add}
              <Link className={add ? 'nk-btn nk-btn--ghost' : 'nk-btn'} to="/nook/dashboard">Open the dashboard</Link>
              <a className="nk-link" href="#ranks">See the ranks</a>
            </div>
          </div>

          <div className="nk-card" aria-label="Sample leaderboard">
            <div className="nk-card__head">
              <span className="nk-badge" aria-hidden="true" />
              <div><strong>Sample server</strong><span>Leaderboard, this week</span></div>
            </div>
            <ol className="nk-rows">
              {SAMPLE.map((m, i) => (
                <li key={m.name} className={i === 0 ? 'is-first' : ''}>
                  <span className="nk-rank">{i + 1}</span>
                  <span className="nk-avatar" aria-hidden="true" style={{ '--h': `${(i * 47 + 20) % 360}` } as CSSProperties}>{m.name[0]}</span>
                  <span className="nk-who"><strong>{m.name}</strong><em>{m.title}</em></span>
                  <span className="nk-lv">Lv {m.level}</span>
                  <span className="nk-bar" aria-hidden="true"><i style={{ width: `${m.pct}%` }} /></span>
                  <span className="nk-xp">{m.xp} XP</span>
                </li>
              ))}
            </ol>
            <p className="nk-note">Sample data. Names are made up.</p>
          </div>
        </div>
      </section>

      <section className="nk-section container" aria-labelledby="nk-levels">
        <Reveal className="nk-split">
          <div>
            <h2 id="nk-levels">Levels that feel fair</h2>
            <p>Members earn 15–40 XP per message, once a minute, so chatting counts and spamming doesn’t. Pick a steady Linear curve, or Flat, Classic, Easy and Hard, or write your own formula.</p>
            <p>Changing the curve recalculates levels. It never touches anyone’s XP.</p>
          </div>
          <dl className="nk-stats">
            <div><dt>XP per message</dt><dd>15–40</dd></div>
            <div><dt>Cooldown</dt><dd>60 s</dd></div>
            <div><dt>Max level</dt><dd>1000</dd></div>
          </dl>
        </Reveal>
      </section>

      <section id="ranks" className="nk-ranks" aria-labelledby="nk-ranks-title">
        <div className="container">
          <Reveal>
            <h2 id="nk-ranks-title">Fifty titles, from New Leaf to Nook Legend</h2>
            <p className="nk-sub">One click in the dashboard creates the milestone roles and sets them up as level rewards.</p>
          </Reveal>
          <ol className="nk-tiers">
            {TIERS.map((t) => (
              <li key={t.level} style={{ '--c': t.color } as CSSProperties}>
                <span className="nk-tiers__lv">Level {t.level}</span>
                <strong>{t.role}</strong>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="nk-section container" aria-labelledby="nk-public">
        <Reveal className="nk-split nk-split--flip">
          <div className="nk-browser" aria-hidden="true">
            <div className="nk-browser__bar"><i /><i /><i /><span>jrofficial.org/nook/leaderboard/your-server</span></div>
            <div className="nk-browser__body">
              <div className="nk-podium"><span>2</span><span>1</span><span>3</span></div>
            </div>
          </div>
          <div>
            <h2 id="nk-public">A leaderboard you can share</h2>
            <p>Give your server its own link and post it anywhere. It shows the top members by XP and level, with live names and avatars, and nothing else.</p>
            <p>It’s off by default. Turn it on, or off again, whenever you like.</p>
          </div>
        </Reveal>
      </section>

      <section className="nk-section container" aria-labelledby="nk-also">
        <Reveal>
          <h2 id="nk-also">And the rest of what a server needs</h2>
          <ul className="nk-also">
            {ALSO.map(([t, b]) => (<li key={t}><strong>{t}</strong><span>{b}</span></li>))}
          </ul>
        </Reveal>
      </section>

      <section className="container nk-cta-wrap">
        <Reveal className="nk-cta">
          <h2>Set it up in a few minutes.</h2>
          <p>Sign in with Discord, pick a server and start tuning levels.</p>
          <div className="nk-actions">
            {add}
            <Link className={add ? 'nk-btn nk-btn--ghost' : 'nk-btn'} to="/nook/dashboard">Open the dashboard</Link>
            <Link className="nk-link" to="/nook/privacy">Privacy</Link>
            <Link className="nk-link" to="/nook/terms">Terms</Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
