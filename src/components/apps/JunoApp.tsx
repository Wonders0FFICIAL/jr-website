import { useState } from 'react'
import { CodeEditor } from './CodeEditor'
import { AppIcon } from './icons'
import { runJuno } from './juno-lang'

const EXAMPLES = [
  {
    name: 'hello.juno',
    code: `// Change anything, then press Run.
fn greet(name: Str) -> Str {
  return "Hello, {name}!"
}

fn main() {
  let people = ["Ada", "Linus", "Grace"]
  for person in people {
    print(greet(person))
  }
}`,
  },
  {
    name: 'fib.juno',
    code: `fn fib(n: Int) -> Int {
  if n < 2 { return n }
  return fib(n - 1) + fib(n - 2)
}

fn main() {
  for i in 0..12 {
    print("fib({i}) = {fib(i)}")
  }
}`,
  },
  {
    name: 'fizzbuzz.juno',
    code: `fn main() {
  for n in 1..31 {
    if n % 15 == 0 {
      print("FizzBuzz")
    } else if n % 3 == 0 {
      print("Fizz")
    } else if n % 5 == 0 {
      print("Buzz")
    } else {
      print(n)
    }
  }
}`,
  },
]

export default function JunoApp() {
  const [file, setFile] = useState(0)
  const [code, setCode] = useState(EXAMPLES.map((e) => e.code))
  const [result, setResult] = useState<ReturnType<typeof runJuno> | null>(null)
  const run = () => setResult(runJuno(code[file]))

  return (
    <div className="app juno">
      <div className="app__tabs">
        {EXAMPLES.map((e, i) => (
          <button type="button" key={e.name} className="app__tab" aria-pressed={i === file} onClick={() => { setFile(i); setResult(null) }}>
            {e.name}
          </button>
        ))}
        <button type="button" className="app__primary juno__run" onClick={run}>
          <AppIcon name="play" size={12} /> Run
        </button>
      </div>
      <div className="juno__split">
        <CodeEditor
          label={`${EXAMPLES[file].name} source`}
          value={code[file]}
          onChange={(next) => setCode(code.map((c, i) => (i === file ? next : c)))}
          onRun={run}
        />
        <div className="juno__out" aria-live="polite">
          <p className="app__label">Output</p>
          <div className="juno__log">
            {!result && <p className="app__dim">Press Run, or Ctrl + Enter.</p>}
            {result?.out.map((line, i) => <p key={i}>{line}</p>)}
            {result?.error && <p className="juno__error">error, {result.error}</p>}
            {result && !result.error && <p className="juno__done">Finished{result.out.length ? '' : ' with no output'}.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
