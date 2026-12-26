import { PRODUCTS } from '../data/products'
import { ProductMark } from './ProductMark'
import { WaitlistForm } from './WaitlistForm'
import './WaitlistPanel.css'

export function WaitlistPanel() {
  return (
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
  )
}
