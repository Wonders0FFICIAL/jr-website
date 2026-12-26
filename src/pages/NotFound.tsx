import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import './Content.css'

const PAGES = ['home', 'products', 'pricing', 'waitlist', 'about', 'contact', 'updates']

export function NotFound() {
  usePageMeta('not-found')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [input, setInput] = useState('')
  const [log, setLog] = useState<string[]>([])

  function run(e: FormEvent) {
    e.preventDefault()
    const cmd = input.trim()
    if (!cmd) return
    setInput('')
    const [name, arg = 'home'] = cmd.toLowerCase().split(/\s+/)
    const target = arg.replace(/^\/|\/$/g, '') || 'home'
    if (name === 'clear') return setLog([])
    if (name === 'cd' && PAGES.includes(target)) return navigate(target === 'home' ? '/' : `/${target}`)
    const reply =
      name === 'help' ? 'commands: ls, cd <page>, clear'
      : name === 'ls' ? PAGES.join('  ')
      : name === 'cd' ? `cd: no such page: ${target}`
      : `${name}: command not found. Try help.`
    setLog((cur) => [...cur, `$ ${cmd}`, reply].slice(-8))
  }

  return (
    <section className="notfound">
      <div className="container">
        <h1>This page does not exist.</h1>
        <p className="lead">It may have moved, or the link might be wrong. You can also type your way out.</p>

        <div className="term">
          <div aria-live="polite">
            <p>404: {pathname === '/__404' ? 'page' : pathname} not found</p>
            <p>Type help, or cd home.</p>
            {log.map((line, i) => <p key={i}>{line}</p>)}
          </div>
          <form onSubmit={run}>
            <label htmlFor="term-input">$</label>
            <input id="term-input" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="help" />
          </form>
        </div>

        <Link className="btn btn-primary btn-lg" to="/">
          Back to home
        </Link>
      </div>
    </section>
  )
}
