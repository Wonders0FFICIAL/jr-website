import { ContactForm } from '../components/ContactForm'
import { Icon } from '../components/Icon'
import { DONATE, SOCIALS } from '../data/site'
import { usePageMeta } from '../hooks/usePageMeta'
import './Content.css'

export function Contact() {
  usePageMeta('/contact')

  const channels = [
    ...SOCIALS,
    { id: 'kofi' as const, label: DONATE.label, href: DONATE.href, blurb: 'Chip in on Ko-fi' },
  ]

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Say hello.</h1>
          <p className="lead">
            Questions, feedback, partnerships or press. Send a message and we will reply by email.
          </p>
        </div>
      </section>

      <div className="container contact">
        <section className="contact__panel" aria-labelledby="form-title">
          <h2 id="form-title" className="contact__title">Send a message</h2>
          <ContactForm />
        </section>

        <section className="contact__panel" aria-labelledby="else-title">
          <h2 id="else-title" className="contact__title">Find us elsewhere</h2>
          <ul className="channels">
            {channels.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="channel">
                  <span className="channel__icon"><Icon name={s.id} size={20} /></span>
                  <span className="channel__text">
                    <strong>{s.label}</strong>
                    <span>{s.blurb}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
