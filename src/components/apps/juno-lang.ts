/* A small interpreter for the subset of Juno used in the playground. */

type Tok = { t: 'num' | 'str' | 'id' | 'op' | 'end'; v: string; line: number }
type Value = number | string | boolean | Value[] | Fn | undefined
type Fn = { params: string[]; body: Node[]; name: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = { k: string; line: number; [key: string]: any }

class JunoError extends Error {}
const fail = (line: number, msg: string): never => {
  throw new JunoError(`line ${line}: ${msg}`)
}

function lex(src: string, startLine = 1): Tok[] {
  const re = /\s+|\/\/.*|(\d+(?:\.\d+)?)|"((?:\\.|[^"\\\n])*)"|([A-Za-z_]\w*)|(\.\.|->|==|!=|<=|>=|&&|\|\||\+=|-=|[-+*/%=<>!(){}[\],:.;])|(.)/g
  const out: Tok[] = []
  let line = startLine
  for (const m of src.matchAll(re)) {
    const [all, num, str, id, op, bad] = m
    if (num !== undefined) out.push({ t: 'num', v: num, line })
    else if (str !== undefined) out.push({ t: 'str', v: str, line })
    else if (id !== undefined) out.push({ t: 'id', v: id, line })
    else if (op !== undefined) out.push({ t: 'op', v: op, line })
    else if (bad !== undefined) fail(line, bad === '"' ? 'this string is missing its closing quote' : `unexpected character ${bad}`)
    line += all.split('\n').length - 1
  }
  out.push({ t: 'end', v: '', line })
  return out
}

const PRECEDENCE: Record<string, number> = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '<=': 4, '>': 4, '>=': 4, '..': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7 }

function parse(toks: Tok[]) {
  let i = 0
  const peek = () => toks[i]
  const next = () => toks[i++]
  const is = (v: string) => peek().t !== 'str' && peek().v === v
  const eat = (v: string) => (is(v) ? (i++, true) : false)
  const need = (v: string) => (is(v) ? next() : fail(peek().line, `expected ${v} but found ${peek().v || 'the end of the file'}`))
  const name = () => (peek().t === 'id' ? next().v : fail(peek().line, 'expected a name'))
  const sameLine = () => i > 0 && toks[i - 1].line === peek().line
  const skipType = () => {
    name()
    if (eat('<')) {
      do skipType()
      while (eat(','))
      need('>')
    }
  }
  const list = (close: string) => {
    const items: Node[] = []
    while (!eat(close)) {
      items.push(expr())
      if (!is(close)) need(',')
    }
    return items
  }
  function primary(): Node {
    const tok = next()
    const { line } = tok
    let node: Node
    if (tok.t === 'num') node = { k: 'lit', line, value: Number(tok.v) }
    else if (tok.t === 'str') node = { k: 'str', line, value: tok.v }
    else if (tok.v === 'true' || tok.v === 'false') node = { k: 'lit', line, value: tok.v === 'true' }
    else if (tok.t === 'id') node = { k: 'var', line, name: tok.v }
    else if (tok.v === '(') {
      node = expr()
      need(')')
    } else if (tok.v === '[') node = { k: 'list', line, items: list(']') }
    else if (tok.v === '-' || tok.v === '!') return { k: 'unary', line, op: tok.v, of: primary() }
    else return fail(line, `unexpected ${tok.v || 'end of file'}`)
    for (;;) {
      if (sameLine() && eat('(')) node = { k: 'call', line, fn: node, args: list(')') }
      else if (sameLine() && eat('[')) {
        node = { k: 'index', line, of: node, at: expr() }
        need(']')
      } else return node
    }
  }
  function expr(min = 1): Node {
    let left = primary()
    for (;;) {
      const op = peek().v
      const p = peek().t === 'op' ? PRECEDENCE[op] : undefined
      if (p === undefined || p < min || !sameLine()) return left
      next()
      left = { k: 'bin', line: left.line, op, a: left, b: expr(p + 1) }
    }
  }
  const block = () => {
    need('{')
    const body: Node[] = []
    while (!eat('}')) {
      if (peek().t === 'end') fail(peek().line, 'a { was never closed')
      body.push(statement())
    }
    return body
  }
  function statement(): Node {
    const { line } = peek()
    if (eat(';')) return { k: 'none', line }
    if (eat('use')) {
      do name()
      while (eat('.'))
      return { k: 'none', line }
    }
    if (eat('fn')) {
      const fnName = name()
      need('(')
      const params: string[] = []
      while (!eat(')')) {
        params.push(name())
        if (eat(':')) skipType()
        if (!is(')')) need(',')
      }
      if (eat('->')) skipType()
      return { k: 'fn', line, name: fnName, params, body: block() }
    }
    if (is('let') || is('var')) {
      const mutable = next().v === 'var'
      const id = name()
      if (eat(':')) skipType()
      need('=')
      return { k: 'decl', line, name: id, mutable, value: expr() }
    }
    if (eat('if')) {
      const test = expr()
      const then = block()
      const other = eat('else') ? (is('if') ? [statement()] : block()) : []
      return { k: 'if', line, test, then, other }
    }
    if (eat('while')) return { k: 'while', line, test: expr(), body: block() }
    if (eat('for')) {
      const id = name()
      need('in')
      return { k: 'for', line, name: id, of: expr(), body: block() }
    }
    if (eat('return')) return { k: 'return', line, value: is('}') ? undefined : expr() }
    const target = expr()
    if (is('=') || is('+=') || is('-=')) {
      const op = next().v
      if (target.k !== 'var') fail(line, 'only a variable can be assigned to')
      return { k: 'assign', line, name: target.name, op, value: expr() }
    }
    return { k: 'expr', line, value: target }
  }
  const program: Node[] = []
  while (peek().t !== 'end') program.push(statement())
  return program
}

type Scope = { vars: Map<string, { value: Value; mutable: boolean }>; parent?: Scope }
const find = (s: Scope | undefined, n: string): { value: Value; mutable: boolean } | undefined =>
  s && (s.vars.get(n) ?? find(s.parent, n))

class Return {
  value: Value
  constructor(value: Value) {
    this.value = value
  }
}

const show = (v: Value): string =>
  Array.isArray(v) ? `[${v.map(show).join(', ')}]` : typeof v === 'object' ? `fn ${v.name}` : v === undefined ? 'nothing' : String(v)

export function runJuno(src: string): { out: string[]; error?: string } {
  const out: string[] = []
  let steps = 0
  let depth = 0
  const tick = (line: number) => {
    if (++steps > 200000) fail(line, 'stopped: this runs too long for the playground')
  }
  const global: Scope = { vars: new Map() }

  function evaluate(n: Node, s: Scope): Value {
    tick(n.line)
    switch (n.k) {
      case 'lit':
        return n.value
      case 'str':
        return (n.value as string)
          .replace(/\{([^{}]+)\}/g, (_, code: string) => {
            const inner = parse(lex(code, n.line))
            return inner[0]?.k === 'expr' ? show(evaluate(inner[0].value, s)) : ''
          })
          .replace(/\\n/g, '\n')
          .replace(/\\"/g, '"')
      case 'var': {
        const found = find(s, n.name)
        return found ? found.value : fail(n.line, `${n.name} is not defined`)
      }
      case 'list':
        return n.items.map((x: Node) => evaluate(x, s))
      case 'unary': {
        const v = evaluate(n.of, s)
        return n.op === '!' ? !v : -(v as number)
      }
      case 'index': {
        const of = evaluate(n.of, s) as Value[]
        const at = evaluate(n.at, s) as number
        if (!Array.isArray(of) || at < 0 || at >= of.length) fail(n.line, `index ${at} is out of range`)
        return of[at]
      }
      case 'bin': {
        const a = evaluate(n.a, s) as number
        if (n.op === '&&') return Boolean(a) && Boolean(evaluate(n.b, s))
        if (n.op === '||') return Boolean(a) || Boolean(evaluate(n.b, s))
        const b = evaluate(n.b, s) as number
        if (n.op === '..') {
          if (b - a > 10000) fail(n.line, 'that range is too large for the playground')
          return Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k)
        }
        if (n.op === '==') return a === b
        if (n.op === '!=') return a !== b
        if (typeof a !== typeof b) fail(n.line, `cannot use ${n.op} on a ${typeof a} and a ${typeof b}. Convert with str() first`)
        if ((n.op === '/' || n.op === '%') && b === 0) fail(n.line, 'cannot divide by zero')
        const ops: Record<string, () => Value> = {
          '+': () => {
            const sum = (a as number) + (b as number)
            if (typeof sum === 'string' && (sum as string).length > 2000) fail(n.line, 'that text is too long for the playground')
            return sum
          },
          '-': () => a - b,
          '*': () => a * b,
          '/': () => a / b,
          '%': () => a % b,
          '<': () => a < b,
          '<=': () => a <= b,
          '>': () => a > b,
          '>=': () => a >= b,
        }
        return ops[n.op]()
      }
      case 'call': {
        const args: Value[] = n.args.map((x: Node) => evaluate(x, s))
        const builtin = n.fn.k === 'var' && !find(s, n.fn.name) ? n.fn.name : ''
        if (builtin === 'print') {
          if (out.length >= 200) fail(n.line, 'stopped: too much output')
          out.push(args.map(show).join(' ').slice(0, 300))
          return undefined
        }
        if (builtin === 'str') return show(args[0])
        if (builtin === 'len') return (args[0] as string).length
        if (builtin === 'push') {
          const target = args[0] as Value[]
          if (!Array.isArray(target) || target.length >= 10000) fail(n.line, 'push needs a list with room in it')
          target.push(args[1])
          return undefined
        }
        return call(evaluate(n.fn, s), args, n.line)
      }
    }
    return fail(n.line, 'this is not supported in the playground')
  }

  function call(fn: Value, args: Value[], line: number): Value {
    if (!fn || typeof fn !== 'object' || Array.isArray(fn)) return fail(line, 'that is not a function')
    if (args.length !== fn.params.length) fail(line, `${fn.name} takes ${fn.params.length} value(s), got ${args.length}`)
    if (++depth > 200) fail(line, 'stopped: the functions call each other too deeply')
    const scope: Scope = { parent: global, vars: new Map(fn.params.map((p, k) => [p, { value: args[k], mutable: false }])) }
    try {
      exec(fn.body, scope)
      return undefined
    } catch (e) {
      if (e instanceof Return) return e.value
      throw e
    } finally {
      depth--
    }
  }

  function exec(body: Node[], s: Scope) {
    for (const n of body) {
      tick(n.line)
      const child = (): Scope => ({ parent: s, vars: new Map() })
      if (n.k === 'fn') s.vars.set(n.name, { mutable: false, value: { name: n.name, params: n.params, body: n.body } })
      else if (n.k === 'decl') s.vars.set(n.name, { mutable: n.mutable, value: evaluate(n.value, s) })
      else if (n.k === 'assign') {
        const slot = find(s, n.name) ?? fail(n.line, `${n.name} is not defined`)
        if (!slot.mutable) fail(n.line, `${n.name} was declared with let, so it cannot change. Use var`)
        const v = evaluate(n.value, s)
        slot.value = n.op === '=' ? v : n.op === '+=' ? (slot.value as number) + (v as number) : (slot.value as number) - (v as number)
        if (typeof slot.value === 'string' && slot.value.length > 2000) fail(n.line, 'that text is too long for the playground')
      } else if (n.k === 'if') exec(evaluate(n.test, s) ? n.then : n.other, child())
      else if (n.k === 'while') while (evaluate(n.test, s)) exec(n.body, child())
      else if (n.k === 'for') {
        const items = evaluate(n.of, s)
        if (!Array.isArray(items)) fail(n.line, 'for needs a list or a range')
        for (const item of items as Value[]) exec(n.body, { parent: s, vars: new Map([[n.name, { value: item, mutable: false }]]) })
      } else if (n.k === 'return') throw new Return(n.value && evaluate(n.value, s))
      else if (n.k === 'expr') evaluate(n.value, s)
    }
  }

  try {
    exec(parse(lex(src)), global)
    const main = find(global, 'main')
    if (main) call(main.value, [], 1)
    return { out }
  } catch (e) {
    const error = e instanceof JunoError ? e.message : e instanceof Return ? 'return can only be used inside a function' : 'this program could not run'
    return { out, error }
  }
}
