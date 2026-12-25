import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { HeroShowcase } from '../components/HeroShowcase'
import { WaitlistForm } from '../components/WaitlistForm'
import { AUDIENCES, PRINCIPLES, PRODUCT_BY_ID } from '../data/products'
import { usePageMeta } from '../hooks/usePageMeta'
import './Home.css'

export function Home() {
  usePageMeta('/')

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero__top">
            <h1>We make our own software.</h1>
            <div className="hero__side">
              <p className="lead">
                JR. is a software company. Five of our tools are in development, for developers,
                businesses and everyday people. None are out yet.
              </p>
              <div className="hero__actions">
                <Link className="btn btn-primary btn-lg" to="/waitlist">
                  Join the waitlist
                </Link>
                <Link className="text-link" to="/products">
                  What we are building
                </Link>
              </div>
            </div>
          </div>
          <HeroShowcase />
          <p className="hero__note">Screens are concepts, not final designs.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="audience-title">
        <div className="container">
          <div className="section__head">
            <h2 id="audience-title">Some are for developers. Some are for everyone.</h2>
          </div>
          <div className="audience-grid">
            {AUDIENCES.map((a) => (
              <div key={a.id} className="audience-card">
                <h3>{a.title}</h3>
                <p>{a.blurb}</p>
                <ul className="audience-card__products" aria-label={`Products for ${a.title.toLowerCase()}`}>
                  {a.products.map((id) => (
                    <li key={id}>
                      <Link
                        to={{ pathname: '/products', hash: `#${id}` }}
                        style={{ '--accent': PRODUCT_BY_ID[id].accent } as CSSProperties}
                      >
                        {PRODUCT_BY_ID[id].name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="principles-title">
        <div className="container principles-layout">
          <h2 id="principles-title">Powerful should never mean complicated.</h2>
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

      <section className="cta" aria-labelledby="cta-title">
        <div className="container cta__inner">
          <h2 id="cta-title">Be first to try what we build.</h2>
          <div>
            <p>Join the waitlist and we will email you when there is something to share. No account needed.</p>
            <WaitlistForm variant="inline" />
          </div>
        </div>
      </section>
    </>
  )
}
