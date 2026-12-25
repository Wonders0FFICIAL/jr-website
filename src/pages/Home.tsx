import { Link } from 'react-router-dom'
import { HeroShowcase } from '../components/HeroShowcase'
import { WaitlistForm } from '../components/WaitlistForm'
import { Audiences } from '../components/Audiences'
import { ProductMark } from '../components/ProductMark'
import { PRINCIPLES, PRODUCTS } from '../data/products'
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
                JR. builds software for developers, businesses and everyday people. Five tools are in
                development. Our Discord bot, <Link className="text-link" to="/nook">Nook</Link>, is already live.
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

      <section className="cta" aria-labelledby="cta-title">
        <div className="container">
          <div className="cta__panel">
            <div className="cta__copy">
              <ul className="cta__marks" aria-hidden="true">
                {PRODUCTS.map((p) => (
                  <li key={p.id}><ProductMark product={p} size={44} /></li>
                ))}
              </ul>
              <h2 id="cta-title">Get an email when the first one is ready.</h2>
              <p>Join the waitlist and we will only write when there is something to try. Leave whenever you like.</p>
            </div>
            <WaitlistForm variant="inline" />
          </div>
        </div>
      </section>
    </>
  )
}
