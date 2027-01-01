import { useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

const TOKEN = /(\/\/.*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(fn|let|var|for|in|if|else|while|return|use|true|false|import|export|from|function|const|type|test|expect)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()|\b([A-Z]\w*)\b/g
const KINDS = ['comment', 'string', 'keyword', 'number', 'call', 'type']

function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > last) out.push(code.slice(last, m.index))
    const kind = KINDS[m.slice(1).findIndex((g) => g !== undefined)]
    out.push(<span key={m.index} className={`tok-${kind}`}>{m[0]}</span>)
    last = m.index + m[0].length
  }
  out.push(code.slice(last))
  return out
}

type Props = {
  value: string
  onChange: (next: string) => void
  label: string
  /** Suggested text shown in grey after the cursor line; Tab accepts it. */
  ghost?: { line: number; text: string }
  onAccept?: () => void
  onRun?: () => void
}

export function CodeEditor({ value, onChange, label, ghost, onAccept, onRun }: Props) {
  const back = useRef<HTMLPreElement>(null)
  const nums = useRef<HTMLDivElement>(null)
  const lines = value.split('\n')

  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && ghost && onAccept) {
      e.preventDefault()
      onAccept()
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && onRun) {
      e.preventDefault()
      onRun()
    }
  }

  return (
    <div className="code">
      <div className="code__nums" ref={nums} aria-hidden="true">
        {lines.map((_, i) => <span key={i}>{i + 1}</span>)}
      </div>
      <div className="code__area">
        <pre className="code__back" ref={back} aria-hidden="true">
          {ghost
            ? lines.map((line, i) => (
                <span key={i}>
                  {highlight(line)}
                  {i === ghost.line && <span className="code__ghost">{ghost.text}</span>}
                  {'\n'}
                </span>
              ))
            : highlight(value + '\n')}
        </pre>
        <textarea
          aria-label={label}
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={key}
          onScroll={(e) => {
            const t = e.currentTarget
            if (back.current) back.current.style.transform = `translate(${-t.scrollLeft}px, ${-t.scrollTop}px)`
            if (nums.current) nums.current.scrollTop = t.scrollTop
          }}
        />
      </div>
    </div>
  )
}
