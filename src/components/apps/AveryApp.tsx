import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AppIcon } from './icons'
import { runJuno } from './juno-lang'

type Message = { me?: boolean; text: string; sources?: string[]; note?: string }

const SUGGESTIONS = ['What’s on my plate today?', 'Draft a reply to Sam', 'Summarise this week’s feedback']

function reply(input: string, memories: string[]): Message & { remember?: string } {
  const q = input.toLowerCase()
  const short = memories.some((m) => /short|brief/i.test(m))
  const remember = /^(please )?remember( that)? (.+)/i.exec(input)
  if (remember) return { text: 'Got it. I’ll keep that in mind.', note: 'Saved to memory', remember: remember[3].replace(/[.!]$/, '') }
  const sum = /^(what(’|'| i)s )?([\d\s+\-*/().%]+)\??$/.exec(q)
  if (sum && /\d/.test(sum[3])) {
    const result = runJuno(`print(${sum[3]})`)
    if (!result.error) return { text: `${sum[3].trim()} = ${result.out[0]}` }
  }
  if (/plate|today|schedule/.test(q))
    return {
      text: short ? 'Pricing draft, two support threads, demo at 4 pm.' : 'Three things today:\n1. Review the pricing draft before lunch.\n2. Reply to two open support threads.\n3. Run the demo at 4 pm. Your notes are ready.',
      sources: ['Calendar', 'Inbox'],
    }
  if (/sam|reply|draft|email/.test(q))
    return {
      text: short ? 'Hi Sam, thanks for flagging this. The fix ships Friday.' : 'Hi Sam,\n\nThanks for flagging this. The fix ships with Friday’s update, and I’ll confirm once it’s live.\n\nBest',
      sources: ['Thread with Sam'],
    }
  if (/feedback|summar/.test(q))
    return {
      text: short ? 'People want faster onboarding and clearer pricing. The export tool is a hit.' : 'This week’s themes:\n• Faster onboarding is the top request.\n• Small teams want clearer pricing.\n• The new export tool is getting praise.',
      sources: ['Feedback form', 'Support inbox'],
    }
  if (/who are you|what can you/.test(q)) return { text: 'I’m Avery. I help with research, writing, code and data, and I remember how you like things done.' }
  if (/^(hi|hey|hello)\b/.test(q)) return { text: 'Hi! What are we working on?' }
  return { text: 'This is a preview, so I only know a few things. Try one of the suggestions, a sum, or “remember that…”.' }
}

export default function AveryApp() {
  const [messages, setMessages] = useState<Message[]>([{ text: 'Morning. Ask me something, or tell me to remember something about how you work.' }])
  const [memories, setMemories] = useState(['Works in a small team', 'Demo is on Thursdays'])
  const [view, setView] = useState<'chat' | 'memory'>('chat')
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState<{ full: Message; shown: number } | null>(null)
  const thread = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!typing) return
    const id = window.setTimeout(() => {
      if (typing.shown >= typing.full.text.length) {
        setMessages((m) => [...m, typing.full])
        setTyping(null)
      } else setTyping({ ...typing, shown: typing.shown + 3 })
    }, 24)
    return () => clearTimeout(id)
  }, [typing])

  // Scrolls only the thread, never the page.
  useEffect(() => {
    const el = thread.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, typing, view])

  const send = (text: string) => {
    const clean = text.trim()
    if (!clean || typing) return
    setView('chat')
    setInput('')
    setMessages((m) => [...m, { me: true, text: clean }])
    const answer = reply(clean, memories)
    if (answer.remember) setMemories((m) => [...m, answer.remember as string].slice(-8))
    setTyping({ full: answer, shown: 0 })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(input)
  }

  const newChat = () => {
    setView('chat')
    setTyping(null)
    setMessages([{ text: 'New chat. I still remember what you told me.' }])
  }

  const short = memories.includes('Prefers short answers')

  return (
    <div className="app avery">
      <nav className="avery__side" aria-label="Avery">
        <button type="button" className="app__btn avery__new" onClick={newChat}><AppIcon name="plus" size={13} /> New chat</button>
        <button type="button" className="app__item" aria-pressed={view === 'chat'} onClick={() => setView('chat')}><AppIcon name="chat" size={14} /> Chat</button>
        <button type="button" className="app__item" aria-pressed={view === 'memory'} onClick={() => setView('memory')}><AppIcon name="memory" size={14} /> Memory ({memories.length})</button>
        <label className="avery__switch">
          <input
            type="checkbox"
            checked={short}
            onChange={() => setMemories((m) => (short ? m.filter((x) => x !== 'Prefers short answers') : [...m, 'Prefers short answers']))}
          />
          Short answers
        </label>
      </nav>

      {view === 'memory' ? (
        <div className="avery__memory">
          <p className="avery__title">What I remember</p>
          {memories.length === 0 && <p className="app__dim">Nothing yet. Say “remember that…” in the chat.</p>}
          {memories.map((m) => (
            <div className="avery__fact" key={m}>
              <span>{m}</span>
              <button type="button" className="app__icon" aria-label={`Forget: ${m}`} onClick={() => setMemories((all) => all.filter((x) => x !== m))}>
                <AppIcon name="trash" size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="avery__chat">
          <div className="avery__thread" ref={thread} aria-live="polite">
            {[...messages, ...(typing ? [{ ...typing.full, text: typing.full.text.slice(0, typing.shown), sources: undefined, note: undefined }] : [])].map((m, i) => (
              <div key={i} className={`avery__msg${m.me ? ' is-me' : ''}`}>
                <p>{m.text}</p>
                {m.note && <span className="avery__chip"><AppIcon name="memory" size={11} /> {m.note}</span>}
                {m.sources?.map((s) => <span key={s} className="avery__chip"><AppIcon name="file" size={11} /> {s}</span>)}
              </div>
            ))}
          </div>
          <div className="avery__suggest">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s} disabled={!!typing} onClick={() => send(s)}>{s}</button>
            ))}
          </div>
          <form className="avery__compose" onSubmit={submit}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Message Avery" aria-label="Message Avery" maxLength={200} />
            <button type="submit" className="app__primary" aria-label="Send" disabled={!input.trim() || !!typing}><AppIcon name="send" size={14} /></button>
          </form>
        </div>
      )}
      <button type="button" className="app__btn avery__mobile" onClick={() => setView(view === 'chat' ? 'memory' : 'chat')}>
        {view === 'chat' ? `Memory (${memories.length})` : 'Back to chat'}
      </button>
    </div>
  )
}
