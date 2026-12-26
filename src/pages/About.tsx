import { Audiences } from '../components/Audiences'
import { Icon } from '../components/Icon'
import { ProductMark } from '../components/ProductMark'
import { WaitlistPanel } from '../components/WaitlistPanel'
import { PRINCIPLES, PRODUCTS } from '../data/products'
import { SOCIALS } from '../data/site'
import { usePageMeta } from '../hooks/usePageMeta'
import './Content.css'

export function About() {
  usePageMeta('/about')

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Software, built in-house.</h1>
          <p className="lead">
            We design and build our own tools for developers, businesses and everyday people, and we
            sweat the details.
          </p>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="building-title">
        <div className="container about-intro">
          <div className="about-intro__text">
            <h2 id="building-title">What we are building</h2>
            <p>
              We are working on the things people rely on every day. Each one is made in-house, from
              scratch.
            </p>
            <p>
              None of them have launched yet. We will share progress here, and the waitlist is the
              quickest way to hear about launches.
            </p>
          </div>
          <ul className="about-products">
            {PRODUCTS.map((p) => (
              <li key={p.id}>
                <ProductMark product={p} size={48} />
                <span>
                  <strong>{p.name}</strong>
                  {p.tagline}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="audience-title">
        <div className="container">
          <div className="section__head">
            <h2 id="audience-title">Who each tool is for</h2>
          </div>
          <Audiences />
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="principles-title">
        <div className="container principles-layout">
          <h2 id="principles-title">How we build</h2>
          <ol className="principles">
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="principle">
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--follow" aria-labelledby="follow-title">
        <div className="container">
          <div className="section__head">
            <h2 id="follow-title">Follow along</h2>
          </div>
          <ul className="social-grid">
            {SOCIALS.map((s) => (
              <li key={s.id}>
                <a className="btn btn-ghost btn-block" href={s.href} target="_blank" rel="noopener noreferrer">
                  <Icon name={s.id} size={18} />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <WaitlistPanel />
    </>
  )
}
