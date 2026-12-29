import { useState, type CSSProperties } from 'react'
import { PRODUCTS } from '../data/products'
import { usePageMeta } from '../hooks/usePageMeta'
import './BrandKit.css'

type Asset = { file: string; label: string; stage: 'dark' | 'light' | 'brand' }

const JR_ASSETS: Asset[] = [
  { file: 'jr-logo-white', label: 'White, for dark and purple backgrounds', stage: 'brand' },
  { file: 'jr-logo', label: 'Purple, for light backgrounds', stage: 'light' },
]

const COLOURS = [
  { name: 'JR. purple', hex: '#5136D5', use: 'The JR. logo' },
  { name: 'Accent purple', hex: '#8B3DFF', use: 'Highlights on the website' },
  { name: 'Background', hex: '#0B0B0E', use: 'Pages and dark surfaces' },
  { name: 'Text', hex: '#F4F4F7', use: 'Text on dark' },
  { name: 'Juno', hex: '#19D47B', use: 'Programming language' },
  { name: 'Avery', hex: '#F472B6', use: 'AI assistant' },
  { name: 'Forge', hex: '#FF7A1A', use: 'Code editor' },
  { name: 'Lapis', hex: '#4A9BFF', use: 'Cloud servers' },
  { name: 'Moka', hex: '#C8A27A', use: 'Private browser' },
]

const DONTS = [
  { id: 'stretch', text: 'Don’t stretch or squash it' },
  { id: 'recolour', text: 'Don’t change its colours' },
  { id: 'effect', text: 'Don’t add outlines, glows or effects' },
  { id: 'busy', text: 'Don’t place it on busy or low-contrast backgrounds' },
]

function Download({ file, label, stage }: Asset) {
  return (
    <figure className="kit-asset">
      <div className={`kit-stage kit-stage--${stage}`}>
        <img src={`/kit/${file}.svg`} alt={`${file.replace(/-/g, ' ')} preview`} width="128" height="128" loading="lazy" />
      </div>
      <figcaption>
        <span>{label}</span>
        <span className="kit-asset__links">
          {(['png', 'svg'] as const).map((ext) => (
            <a key={ext} href={`/kit/${file}.${ext}`} download aria-label={`Download ${file} as ${ext.toUpperCase()}`}>
              {ext.toUpperCase()}
            </a>
          ))}
        </span>
      </figcaption>
    </figure>
  )
}

function Swatch({ name, hex, use }: (typeof COLOURS)[number]) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hex)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }
  return (
    <button type="button" className="kit-swatch" onClick={copy}>
      <span className="kit-swatch__chip" style={{ background: hex }} />
      <strong>{name}</strong>
      <span className="kit-swatch__hex">{copied ? 'Copied' : hex}</span>
      <span className="kit-swatch__use">{use}</span>
    </button>
  )
}

export function BrandKit() {
  usePageMeta('/brand-kit')

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Brand kit.</h1>
          <p className="lead">Our logos, colours and fonts, with a few rules for using them.</p>
          <a className="btn btn-primary btn-lg kit-all" href="/kit/jr-brand-kit.zip" download>
            Download everything (.zip)
          </a>
        </div>
      </section>

      <section className="container kit-block">
        <h2>JR. logo</h2>
        <div className="kit-pair">
          {JR_ASSETS.map((a) => (
            <Download key={a.file} {...a} />
          ))}
        </div>
      </section>

      <section className="container kit-block">
        <h2>Product logos</h2>
        <p className="kit-note">Use the app icon by default. Use the logo on its own where a tile would not fit.</p>
        {PRODUCTS.map((p) => (
          <div className="kit-product" key={p.id} style={{ '--kit-accent': p.accent } as CSSProperties}>
            <h3>{p.name}</h3>
            <div className="kit-pair">
              <Download file={`${p.id}-app-icon`} label="App icon" stage="dark" />
              <Download file={`${p.id}-mark`} label="Logo only" stage="dark" />
            </div>
          </div>
        ))}
      </section>

      <section className="container kit-block">
        <h2>Colours</h2>
        <p className="kit-note">Select a colour to copy its code.</p>
        <div className="kit-swatches">
          {COLOURS.map((c) => (
            <Swatch key={c.name} {...c} />
          ))}
        </div>
      </section>

      <section className="container kit-block">
        <h2>Fonts</h2>
        <div className="kit-pair">
          <div className="kit-font">
            <p className="kit-font__sample kit-font__sample--display">Software, made with purpose.</p>
            <p>
              <a href="https://fonts.google.com/specimen/Bricolage+Grotesque" target="_blank" rel="noopener noreferrer">Bricolage Grotesque</a> for headlines.
            </p>
          </div>
          <div className="kit-font">
            <p className="kit-font__sample">We build tools for developers, businesses and everyday people.</p>
            <p>
              <a href="https://fonts.google.com/specimen/Instrument+Sans" target="_blank" rel="noopener noreferrer">Instrument Sans</a> for everything else.
            </p>
          </div>
        </div>
      </section>

      <section className="container kit-block">
        <h2>Using the logos</h2>
        <div className="kit-rules">
          <div>
            <h3>Clear space</h3>
            <p>Leave empty space around a logo of at least a quarter of its width.</p>
          </div>
          <div>
            <h3>Smallest size</h3>
            <p>Product icons: 24 px. JR. logo: 32 px.</p>
          </div>
          <div>
            <h3>Names</h3>
            <p>Write “JR.” with the full stop. Capitalise product names: Juno, Avery, Forge, Lapis, Moka.</p>
          </div>
          <div>
            <h3>Permission</h3>
            <p>
              Use these to refer to JR. and its products. Don’t suggest we endorse or are partnered with you without asking first.
            </p>
          </div>
        </div>
        <ul className="kit-donts">
          {DONTS.map((d) => (
            <li key={d.id}>
              <div className={`kit-stage kit-stage--dark kit-dont kit-dont--${d.id}`}>
                <img src="/kit/forge-app-icon.svg" alt="" width="72" height="72" loading="lazy" />
              </div>
              <p>{d.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
