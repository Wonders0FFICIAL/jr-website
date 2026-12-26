import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ProductMark } from '../components/ProductMark'
import { ProductWindow } from '../components/ProductWindow'
import { Reveal } from '../components/Reveal'
import { PRODUCTS } from '../data/products'
import { usePageMeta } from '../hooks/usePageMeta'
import './Products.css'

export function Products() {
  usePageMeta('/products')

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Five tools in the works.</h1>
          <p className="lead">
            A programming language, an AI assistant, a code editor, cloud servers and a private browser.
            All five are still in development, so details may change before launch.
          </p>
          <nav className="jump" aria-label="Jump to a product">
            {PRODUCTS.map((p) => (
              <a key={p.id} href={`#${p.id}`} style={{ '--accent': p.accent } as CSSProperties}>
                <ProductMark product={p} size={28} />
                {p.name}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="showcase">
        {PRODUCTS.map((p) => (
          <Reveal as="article" key={p.id} className={`showcase__band showcase__band--${p.id}`}>
            <div id={p.id} className="showcase__anchor" />
            <div className="container showcase__row" style={{ '--accent': p.accent } as CSSProperties}>
            <div className="showcase__stage">
              <ProductWindow product={p} />
            </div>
            <div className="showcase__body">
              <ProductMark product={p} size={112} />
              <h2>{p.name}</h2>
              <p className="eyebrow" style={{ color: p.accent }}>{p.category}</p>
              <p className="showcase__tag">{p.tagline}</p>
              <p>{p.description}</p>
              <ul className="checklist">
                {p.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <p className="showcase__meta">
                {p.status}, for {p.audiences.map((a) => a.toLowerCase()).join(' and ')}.
              </p>
              <Link className="btn btn-ghost" to={`/waitlist?interest=${p.id}`}>
                Get updates on {p.name}
              </Link>
            </div>
            </div>
          </Reveal>
        ))}
      </div>
    </>
  )
}
