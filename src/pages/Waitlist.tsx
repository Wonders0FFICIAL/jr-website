import { useSearchParams } from 'react-router-dom'
import { WaitlistForm } from '../components/WaitlistForm'
import { PRODUCTS } from '../data/products'
import type { Product } from '../data/products'
import { usePageMeta } from '../hooks/usePageMeta'
import './Content.css'

export function Waitlist() {
  usePageMeta('/waitlist')
  const [params] = useSearchParams()
  const pre = params.get('interest')
  const initial = PRODUCTS.filter((p) => p.id === pre).map((p) => p.id) as Product['id'][]

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Be first in line.</h1>
          <p className="lead">
            Tell us where to reach you and what you care about. We will email you when something is ready.
            There is no account to create.
          </p>
        </div>
      </section>

      <div className="container contact">
        <section className="contact__panel" aria-labelledby="join-title">
          <h2 id="join-title" className="contact__title">Join the waitlist</h2>
          <WaitlistForm initialInterests={initial} key={pre ?? 'none'} />
        </section>

        <section className="contact__panel" aria-labelledby="expect-title">
          <h2 id="expect-title" className="contact__title">What to expect</h2>
          <ul className="expect">
            <li>
              <strong>Only real news</strong>
              We will only write when there is something to share.
            </li>
            <li>
              <strong>Just your email</strong>
              Everything else on the form is optional.
            </li>
            <li>
              <strong>Easy to leave</strong>
              Ask us on the contact page and we will remove you.
            </li>
          </ul>
        </section>
      </div>
    </>
  )
}
