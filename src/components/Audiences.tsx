import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { AUDIENCES, PRODUCT_BY_ID } from '../data/products'
import { ProductMark } from './ProductMark'

export function Audiences() {
  return (
    <div className="audience-grid">
      {AUDIENCES.map((a) => (
        <div key={a.id} className="audience-card">
          <h3>{a.title}</h3>
          <p>{a.blurb}</p>
          <ul className="audience-card__products" aria-label={`Products for ${a.title.toLowerCase()}`}>
            {a.products.map((id) => {
              const p = PRODUCT_BY_ID[id]
              return (
                <li key={id}>
                  <Link
                    to={{ pathname: '/products', hash: `#${id}` }}
                    style={{ '--accent': p.accent } as CSSProperties}
                  >
                    <ProductMark product={p} size={52} />
                    <span>{p.name}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
