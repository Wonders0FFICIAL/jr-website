import { UPDATES } from '../data/updates'
import { usePageMeta } from '../hooks/usePageMeta'
import './Content.css'

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function Updates() {
  usePageMeta('/updates')

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>What we are building.</h1>
          <p className="lead">Short notes on progress, newest first.</p>
        </div>
      </section>

      <ol className="container updates">
        {UPDATES.map((u) => (
          <li key={u.date + u.title}>
            <time dateTime={u.date}>{day.format(new Date(u.date))}</time>
            <div>
              <h2>{u.title}</h2>
              <p>{u.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
