import { useState } from 'react'
import type { ComponentType, CSSProperties } from 'react'
import type { Product } from '../data/products'
import AveryApp from './apps/AveryApp'
import ForgeApp from './apps/ForgeApp'
import JunoApp from './apps/JunoApp'
import LapisApp from './apps/LapisApp'
import MokaApp from './apps/MokaApp'
import { AppIcon } from './apps/icons'
import './ProductWindow.css'

/* Playable previews. None of these are the real products. */
const APPS: Record<Product['id'], ComponentType> = {
  juno: JunoApp,
  avery: AveryApp,
  forge: ForgeApp,
  lapis: LapisApp,
  moka: MokaApp,
}

const TITLES: Record<Product['id'], string> = {
  juno: 'Juno Playground',
  avery: 'Avery',
  forge: 'Forge',
  lapis: 'Lapis Console',
  moka: 'Moka',
}

export function ProductWindow({ product, label = true }: { product: Product; label?: boolean }) {
  const [round, setRound] = useState(0)
  const App = APPS[product.id]

  return (
    <div className="pw" style={{ '--accent': product.accent } as CSSProperties}>
      <div className="pw__window" role="group" aria-label={`Playable preview of ${product.name}`}>
        <div className="pw__bar-top">
          <span className="pw__dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="pw__title">
            <img src={product.logo} alt="" width="16" height="16" decoding="sync" />
            {TITLES[product.id]}
          </span>
          <button type="button" className="pw__reset" onClick={() => setRound(round + 1)} aria-label={`Reset the ${product.name} preview`}>
            <AppIcon name="reset" size={13} /> Reset
          </button>
        </div>
        <div className="pw__body" key={`${product.id}-${round}`}><App /></div>
      </div>
      {label && <p className="pw__note">Try it. It’s a preview, not the finished product.</p>}
    </div>
  )
}
