import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import { AppIcon } from './icons'
import { useLater } from './useLater'

const BUG = '  return items.reduce((sum, i) => sum + i.price, 0)'
const FIX = '  return items.reduce((sum, i) => sum + i.price * i.qty, 0)'
const GHOST = '(total: number) => `$${total.toFixed(2)}`'

const FILES: Record<string, string> = {
  'cart.ts': `import type { Item } from './types'

export function cartTotal(items: Item[]) {
${BUG}
}

export const formatPrice = `,
  'cart.test.ts': `import { cartTotal } from './cart'

test('counts quantity', () => {
  const items = [{ name: 'Mug', price: 8, qty: 3 }]
  expect(cartTotal(items)).toBe(24)
})`,
  'types.ts': `export type Item = {
  name: string
  price: number
  qty: number
}`,
}

type Log = { text: string; tone?: 'ok' | 'bad' | 'dim' }

export default function ForgeApp() {
  const [files, setFiles] = useState(FILES)
  const [open, setOpen] = useState('cart.ts')
  const [panel, setPanel] = useState<'terminal' | 'forge'>('terminal')
  const [log, setLog] = useState<Log[]>([{ text: 'Run the tests to see what breaks.', tone: 'dim' }])
  const [chat, setChat] = useState<'idle' | 'thinking' | 'fix' | 'explain' | 'applied'>('idle')
  const later = useLater()

  const source = files['cart.ts']
  const lines = source.split('\n')
  const ghostLine = lines.findIndex((l) => l === 'export const formatPrice = ')
  const ghost = open === 'cart.ts' && ghostLine >= 0 ? { line: ghostLine, text: GHOST } : undefined
  const set = (name: string, next: string) => setFiles((f) => ({ ...f, [name]: next }))

  const test = () => {
    setPanel('terminal')
    setLog([{ text: '$ forge test' }, { text: 'Running cart.test.ts…', tone: 'dim' }])
    later(() => {
      const ok = /price\s*\*\s*\w+\.qty|qty\s*\*\s*\w+\.price/.test(source)
      setLog(
        ok
          ? [{ text: '$ forge test' }, { text: '✓ counts quantity', tone: 'ok' }, { text: '1 passed', tone: 'ok' }]
          : [{ text: '$ forge test' }, { text: '✗ counts quantity', tone: 'bad' }, { text: 'Expected 24, received 8', tone: 'bad' }, { text: 'at cart.ts, line 4', tone: 'dim' }],
      )
    }, 600)
  }

  const ask = (kind: 'fix' | 'explain') => {
    setPanel('forge')
    setChat('thinking')
    later(() => setChat(kind), 700)
  }

  const apply = () => {
    set('cart.ts', source.replace(BUG, FIX))
    setOpen('cart.ts')
    setChat('applied')
  }

  return (
    <div className="app forge">
      <nav className="forge__side" aria-label="Files">
        <p className="app__label">shop/src</p>
        {Object.keys(files).map((f) => (
          <button type="button" key={f} className="app__item" aria-pressed={f === open} onClick={() => setOpen(f)}>
            <AppIcon name="file" size={13} /> {f}
          </button>
        ))}
        <p className="forge__branch"><AppIcon name="branch" size={13} /> main</p>
      </nav>
      <div className="forge__main">
        <div className="app__tabs">
          {Object.keys(files).map((f) => (
            <button type="button" key={f} className="app__tab" aria-pressed={f === open} onClick={() => setOpen(f)}>
              {f}
            </button>
          ))}
        </div>
        <CodeEditor
          label={`${open} source`}
          value={files[open]}
          onChange={(next) => set(open, next)}
          ghost={ghost}
          onAccept={() => set('cart.ts', lines.map((l, i) => (i === ghostLine ? l + GHOST : l)).join('\n'))}
        />
        <div className="forge__bar">
          <button type="button" className="app__btn" onClick={test}><AppIcon name="play" size={12} /> Test</button>
          <button type="button" className="app__btn" onClick={() => ask('explain')}>Explain</button>
          <button type="button" className="app__btn" onClick={() => ask('fix')}><AppIcon name="spark" size={12} /> Fix bug</button>
          {ghost && (
            <button type="button" className="app__primary forge__accept" onClick={() => set('cart.ts', lines.map((l, i) => (i === ghostLine ? l + GHOST : l)).join('\n'))}>
              Accept<span className="forge__key"> (Tab)</span>
            </button>
          )}
        </div>
        <div className="forge__panel">
          <div className="forge__panel-tabs">
            <button type="button" aria-pressed={panel === 'terminal'} onClick={() => setPanel('terminal')}>Terminal</button>
            <button type="button" aria-pressed={panel === 'forge'} onClick={() => setPanel('forge')}>Forge</button>
          </div>
          <div className="forge__panel-body" aria-live="polite">
            {panel === 'terminal' ? (
              log.map((l, i) => <p key={i} className={l.tone ? `is-${l.tone}` : undefined}>{l.text}</p>)
            ) : (
              <>
                {chat === 'idle' && <p className="is-dim">Press Explain or Fix bug.</p>}
                {chat === 'thinking' && <p className="is-dim">Reading your project…</p>}
                {chat === 'explain' && (
                  <p>
                    <code>cartTotal</code> adds up each item’s <code>price</code>. <code>Item</code> in types.ts also has a
                    <code> qty</code>, which may be ignored here.
                  </p>
                )}
                {chat === 'fix' &&
                  (source.includes(BUG) ? (
                    <>
                      <p className="forge__del">- {BUG.trim()}</p>
                      <p className="forge__add">+ {FIX.trim()}</p>
                      <div className="forge__choice">
                        <button type="button" className="app__primary" onClick={apply}>Apply</button>
                        <button type="button" className="app__btn" onClick={() => setChat('idle')}>Discard</button>
                      </div>
                    </>
                  ) : (
                    <p>I don’t see that bug any more. Run the tests to check.</p>
                  ))}
                {chat === 'applied' && <p className="is-ok">Applied to cart.ts. Press Test to check it.</p>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
