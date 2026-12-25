import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { PRODUCTS } from '../data/products'
import { ProductWindow } from './ProductWindow'
import './HeroShowcase.css'

export function HeroShowcase() {
  const [index, setIndex] = useState(0)
  const product = PRODUCTS[index]

  return (
    <div className="hshow" style={{ '--accent': product.accent } as CSSProperties}>
      <div className="hshow__list" role="tablist" aria-label="Products" aria-orientation="vertical">
        {PRODUCTS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={`hshow__row${i === index ? ' is-active' : ''}`}
            style={{ '--row': p.accent } as CSSProperties}
            onClick={() => setIndex(i)}
          >
            <span className="hshow__name">{p.name}</span>
            <span className="hshow__cat">{p.category}</span>
          </button>
        ))}
        <p className="hshow__detail" aria-live="polite">
          <span>{product.tagline}</span>
          <Link to={{ pathname: '/products', hash: `#${product.id}` }} className="text-link">
            About {product.name}
          </Link>
        </p>
      </div>

      <div className="hshow__stage">
        <ProductWindow product={product} label={false} />
      </div>
    </div>
  )
}
