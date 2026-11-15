import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, guildIcon } from './api'
import { tintFor } from './tones'
import { useGuild } from './useGuild'
import { Ico } from './Icons'
import type { IconName, Tone } from './Icons'
import { Notice, Spinner } from './ui'
import { useQuiet } from './useQuiet'
import { fmt } from './levelMath'
import { useInvite } from './invite'
import { usePageMeta } from '../hooks/usePageMeta'
import type { GuildSnapshot, LeaderboardRow } from './types'

export function GuildGate({ children }: { children: (data: GuildSnapshot, h: ReturnType<typeof useGuild>) => React.ReactNode }) {
  const { guildId } = useParams()
  const h = useGuild(guildId)
  const { session, guild } = h

  if (session.status === 'loading') return <div className="dz-page"><Spinner /></div>
  if (session.status === 'out') {
    return (
      <div className="dz-page">
        <PageHead title="Log in to continue" sub="Your session ended or you haven’t logged in yet." />
        {session.error && <Notice kind="err">{session.error}</Notice>}
        <a className="btn btn-primary dz-btn-ico" href={api.loginUrl()}>Log in with Discord</a>
      </div>
    )
  }
  if (guild.status === 'loading') return <div className="dz-page"><Spinner /></div>
  if (guild.status === 'error') {
    return (
      <div className="dz-page">
        <Notice kind="err">
          {guild.code === 'bot_not_in_guild' ? 'Nook isn’t in that server yet. Add it from the server list first.'
            : guild.httpStatus === 403 ? 'You need the Manage Server permission in that server.'
            : guild.message}
        </Notice>
        <p className="dz-back"><Link to="/nook/dashboard" className="text-link"><Ico name="arrowLeft" size={15} /> All servers</Link>{guild.httpStatus !== 403 && guild.code !== 'bot_not_in_guild' && <> <button type="button" className="dz-linkbtn" onClick={h.reload}>Try again</button></>}</p>
      </div>
    )
  }
  return <div className="dz-page">{children(guild.data, h)}</div>
}

export function PageHead({ title, sub, action, icon, tone = 'violet' }: { title: string; sub?: string; action?: React.ReactNode; icon?: IconName; tone?: Tone }) {
  return (
    <header className={`dz-pagehead tone-${tone}`}>
      {icon && <span className={`dz-headtile tone-${tone}`} aria-hidden="true"><Ico name={icon} size={24} /></span>}
      <div className="dz-pagehead__text">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </header>
  )
}

export function GuildHeader({ data, current }: { data: GuildSnapshot; current: string }) {
  const sub = current === 'Leveling' ? `XP, ranks and role rewards in ${data.guild.name}.` : `${data.guild.name} · ${fmt(data.guild.memberCount)} members`
  return <PageHead title={current} sub={sub} icon={current === 'Leveling' ? 'star' : 'layers'} tone={current === 'Leveling' ? 'pink' : 'violet'} />
}

function Setup({ data }: { data: GuildSnapshot }) {
  const l = data.leveling
  const items: [boolean, string, string][] = [
    [l.enabled, 'Turn leveling on', 'General'],
    [l.announce.enabled && !!l.announce.channelId, 'Choose a channel for level-up messages', 'Announcements'],
    [l.rewards.length > 0, 'Add a role reward', 'Rewards'],
    [l.ignoredChannels.length > 0, 'Ignore spam channels', 'Ignored'],
  ]
  const done = items.filter((i) => i[0]).length
  return (
    <section className="dz-card tone-cyan dz-span-4" aria-label="Setup checklist">
      <div className="dz-card__head"><h2>Setup</h2><span className="dz-count">{done} of {items.length} done</span></div>
      <div className="dz-setup">
        <div className="dz-ring" style={{ '--p': Math.round((done / items.length) * 100) } as React.CSSProperties} role="img" aria-label={`${done} of ${items.length} steps done`}><span>{done}/{items.length}</span></div>
        <ul className="dz-checks">
          {items.map(([ok, text, where]) => (
            <li key={text} className={ok ? 'is-done' : ''}>
              <span className="dz-check" aria-hidden="true">{ok && <Ico name="check" size={13} />}</span>
              <span>{text}</span>
              {!ok && <Link className="dz-rowlink" to={`/nook/dashboard/${data.guild.id}/leveling`}>{where}</Link>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Top members this week, straight from the bot. Quiet failure: the rest of the overview still works. */
function TopMembers({ data }: { data: GuildSnapshot }) {
  const [rows, setRows] = useState<LeaderboardRow[] | null | 'error'>(null)
  useEffect(() => {
    let live = true
    api.leaderboard(data.guild.id, 'weekly', 1).then((r) => live && setRows(r.rows.slice(0, 5))).catch(() => live && setRows('error'))
    return () => { live = false }
  }, [data.guild.id])
  const top = Array.isArray(rows) && rows[0] ? rows[0].xp || 1 : 1
  return (
    <section className="dz-card tone-amber dz-span-8" aria-label="Top members this week">
      <div className="dz-card__head"><h2>Top members this week</h2>
        <Link className="dz-rowlink" to={`/nook/dashboard/${data.guild.id}/leveling`}>See everyone</Link></div>
      {rows === null && <Spinner />}
      {rows === 'error' && <p className="dz-muted">Couldn’t load the leaderboard just now.</p>}
      {Array.isArray(rows) && rows.length === 0 && <p className="dz-muted">Nobody has earned XP this week yet. It starts filling as soon as members chat.</p>}
      {Array.isArray(rows) && rows.length > 0 && (
        <ol className="dz-top">
          {rows.map((r) => (
            <li key={r.userId} className={r.rank === 1 ? 'is-first' : ''}>
              <span className="dz-top__rank">{r.rank}</span>
              <span className="dz-top__name">{r.username ?? 'Former member'}</span>
              <span className="dz-top__lv">Level {r.level}</span>
              <span className="dz-top__bar" aria-hidden="true"><i style={{ width: `${Math.max(6, Math.round((r.xp / top) * 100))}%` }} /></span>
              <span className="dz-top__xp">{fmt(r.xp)} XP</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function Hero({ data }: { data: GuildSnapshot }) {
  const l = data.leveling
  const icon = guildIcon(data.guild.id, data.guild.icon)
  const lb = l.leaderboard
  return (
    <section className="dz-banner">
      {icon ? <img className="dz-banner__icon" src={icon} alt="" width="84" height="84" /> : <span className={`dz-banner__icon dz-arch ${tintFor(data.guild.id)}`} aria-hidden="true">{data.guild.name.slice(0, 1).toUpperCase()}</span>}
      <div className="dz-banner__text">
        <h1>{data.guild.name}</h1>
        <p>{fmt(data.guild.memberCount)} members · Leveling is {l.enabled ? 'on' : 'off'}</p>
      </div>
      <div className="dz-banner__actions">
        {lb.public && lb.slug
          ? <a className="btn btn-ghost btn-sm dz-btn-ico" href={`/nook/leaderboard/${lb.slug}`} target="_blank" rel="noreferrer">Public leaderboard<Ico name="external" size={15} /></a>
          : <Link className="btn btn-ghost btn-sm" to={`/nook/dashboard/${data.guild.id}/leveling`}>Share your leaderboard</Link>}
        <Link className="btn btn-primary btn-sm dz-btn-ico" to={`/nook/dashboard/${data.guild.id}/leveling`}>Open leveling<Ico name="arrowRight" size={16} /></Link>
      </div>
    </section>
  )
}

function ModCard({ to, tone, icon, title, blurb, big, small }: { to: string; tone: string; icon: IconName; title: string; blurb: string; big: React.ReactNode; small: string }) {
  return (
    <Link to={to} className={`dz-card dz-modcard dz-span-4 ${tone}`}>
      <div>
        <span className="dz-stat__ico"><Ico name={icon} size={20} /></span>
      </div>
      <div>
        <h3>{title}</h3>
        <p>{blurb}</p>
      </div>
      <div className="dz-modcard__foot"><span><b className="dz-stat__value" style={{ fontSize: '1.9rem' }}>{big}</b> <span className="dz-stat__sub">{small}</span></span><Ico name="arrowRight" size={18} /></div>
    </Link>
  )
}

export function DashboardGuild() {
  usePageMeta('/nook/dashboard')
  const invite = useInvite()
  return (
    <GuildGate>
      {(data) => {
        const l = data.leveling
        return <Overview data={data} invite={invite} l={l} />
      }}
    </GuildGate>
  )
}

function Overview({ data, l, invite }: { data: GuildSnapshot; l: GuildSnapshot['leveling']; invite: string | null }) {
  const id = data.guild.id
  const mod = useQuiet(() => api.moderation(id), [id])
  const tix = useQuiet(() => api.tickets(id), [id])
  return (
    <>
      <Hero data={data} />
      <div className="dz-bento">
        <ModCard to={`/nook/dashboard/${id}/leveling`} tone="tone-pink" icon="star" title="Leveling" blurb={`${l.xpMin}–${l.xpMax} XP per message, ranks and rewards.`} big={fmt(data.ranked)} small="ranked members" />
        <ModCard to={`/nook/dashboard/${id}/moderation`} tone="tone-rose" icon="shield" title="Moderation" blurb="Warnings and who has them." big={mod.data ? fmt(mod.data.total) : '–'} small="active warnings" />
        <ModCard to={`/nook/dashboard/${id}/tickets`} tone="tone-cyan" icon="forum" title="Tickets" blurb="Support requests from members." big={tix.data ? fmt(tix.data.stats.open) : '–'} small="open now" />
        <TopMembers data={data} />
        <Setup data={data} />
      </div>
      <p className="dz-muted dz-foot">
        Coming to the dashboard next: welcome messages, logging and role menus.
        {invite && <> Want Nook somewhere else? <a className="text-link" href={invite} target="_blank" rel="noopener noreferrer">Add it to another server</a>.</>}
      </p>
    </>
  )
}
