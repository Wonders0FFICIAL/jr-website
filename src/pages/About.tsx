import { Link } from 'react-router-dom'
import { Audiences } from '../components/Audiences'
import { Icon } from '../components/Icon'
import { ProductMark } from '../components/ProductMark'
import { Reveal } from '../components/Reveal'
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
            We design and build our own tools for developers, businesses and everyday people, and we sweat
            the details.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container narrow prose">
          <h2>What we are building</h2>
          <p>
            We are working on the things people rely on every day: {PRODUCTS.map((p) => p.category.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}.
            Each one is made in-house, from scratch.
          </p>
          <p>
            Our five main products have not launched yet. We will share progress here, and the waitlist is the
            quickest way to hear about launches. Our Discord bot, Nook, is already live.
          </p>
          <ul className="about-products">
            {PRODUCTS.map((p) => (
              <li key={p.id}>
                <ProductMark product={p} size={40} />
                <span>
                  <strong>{p.name}</strong> {p.tagline}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section__head">
            <h2>Who each tool is for</h2>
          </Reveal>
          <Audiences />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section__head">
            <h2>How we build</h2>
          </Reveal>
          <ol className="principles">
            {PRINCIPLES.map((p) => (
              <Reveal as="li" key={p.title} className="principle">
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container narrow">
          <Reveal className="note note--stack">
            <h2>Follow along</h2>
            <p>We share progress in the open. Say hello wherever you hang out.</p>
            <ul className="social-links">
              {SOCIALS.map((s) => (
                <li key={s.id}>
                  <a className="btn btn-ghost" href={s.href} target="_blank" rel="noopener noreferrer">
                    <Icon name={s.id} size={18} />
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <Link className="btn btn-primary" to="/waitlist">
              Join the waitlist
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  )
}
