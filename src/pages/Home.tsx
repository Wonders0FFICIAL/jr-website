import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { HeroShowcase } from '../components/HeroShowcase'
import { Audiences } from '../components/Audiences'
import { WaitlistPanel } from '../components/WaitlistPanel'
import { PRINCIPLES, PRODUCTS } from '../data/products'
import { usePageMeta } from '../hooks/usePageMeta'
import './Home.css'

export function Home() {
  usePageMeta('/')
  const [index, setIndex] = useState(0)

  return (
    <>
      <section className="hero" style={{ '--hero': PRODUCTS[index].accent } as CSSProperties}>
        <div className="container">
          <div className="hero__top">
            <h1>Software, made<br />with purpose<span className="hero__dot">.</span></h1>
            <div className="hero__side">
              <p className="lead">
                JR. builds software for developers, businesses and everyday people. Five tools are in
                development, and none are out yet.
              </p>
              <div className="hero__actions">
                <Link className="btn btn-primary btn-lg" to="/waitlist">
                  Join the waitlist
                </Link>
                <Link className="btn btn-ghost btn-lg" to="/products">
                  See the products
                </Link>
              </div>
            </div>
          </div>
          <HeroShowcase index={index} onSelect={setIndex} />
          <p className="hero__note">Type, click and break things. These are previews, not the finished products.</p>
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

      <WaitlistPanel />
    </>
  )
}
