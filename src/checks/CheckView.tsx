// One check, in three moves: say what you expect, make it happen, then see how the two compare.
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { build } from '../pages.ts'
import { rules, solve } from '../formula.ts'
import type { Ref } from '../pages.ts'
import type { Checked } from '../book.ts'
import { checkFor } from './kinds.ts'
import type { State } from './kinds.ts'
import { figures, Pull } from './Figures.tsx'

const Solid = lazy(() => import('./Solid.tsx'))

export function CheckView({ of, at, save, next }: { of: Ref; at: Checked; save: (c: Checked) => void; next?: () => void }) {
  const check = useMemo(() => checkFor(of, at.seed, at.kind), [of, at.seed, at.kind])
  const [s, setS] = useState<State>(at.state ?? check.start)
  const [note, setNote] = useState('')
  const set = (more: Partial<State>) => { setNote(''); setS((o) => ({ ...o, ...more }) as State) }
  const guessed = at.guess !== undefined
  const play = useRef<HTMLDivElement>(null)
  const before = useRef(guessed)
  // The figure opens under the guess, which is often below the edge of the screen.
  useEffect(() => {
    if (guessed && !before.current) setTimeout(() => play.current?.closest('.check')?.querySelector('.guess [role=status]')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 80)
    before.current = guessed
  }, [guessed])
  const right = guessed && at.guess === check.guess.options[check.guess.right]
  const mark = () => {
    const ok = check.ok(s)
    save({ ...at, t: Date.now(), tries: at.tries + 1, ok, state: ok ? s : undefined })
    setNote(ok ? '' : check.hint(s))
  }
  const Figure = figures[at.kind]
  const pull = () => {
    const letters = build(of).ref.p
    const key = check.controls[0]
    const v = Object.fromEntries(Object.entries(letters).filter(([, n]) => Number.isFinite(Number(n))).map(([l, n]) => [l === 'dia' ? 'r' : l, l === 'dia' ? Number(n) / 2 : Number(n)]))
    const input = Object.keys(v).find((l) => v[l] === check.start.n)!
    const [k, want] = [String(letters.k), check.title.match(/do to the (.*)\?$/)![1]]
    const out = (n: number) => solve(k, wantOf(k, want), { pi: Math.PI, ...v, [input]: n })
    return <Pull now={s.n} was={check.start.n} before={check.start.base} after={out(s.n)} input={key.label} output={want[0].toUpperCase() + want.slice(1)} />
  }
  return (
    <section className={at.ok ? 'check done' : 'check'} aria-label={check.title}>
      <h2>{check.title}</h2>
      <div className="guess">
        <p>{check.guess.ask}</p>
        <div className="options">
          {check.guess.options.map((o, i) => (
            <button key={o} type="button" aria-pressed={at.guess === o} className={guessed ? (i === check.guess.right ? 'hit' : at.guess === o ? 'miss' : '') : ''} disabled={guessed} onClick={() => save({ ...at, t: Date.now(), guess: o })}>{o}</button>
          ))}
        </div>
        {guessed ? <p role="status"><b>{right ? 'Yes.' : 'Not quite.'}</b> {check.guess.why}</p> : <p className="fine">Go with your gut. This isn’t graded.</p>}
      </div>
      {guessed && (
        <div className="play" ref={play}>
          <p className="task">{check.task}</p>
          {at.kind === 'scale' ? pull() : Figure ? <Figure s={s} set={set} /> : <Suspense fallback={<p className="fine">Loading the 3D view…</p>}><Solid kind={at.kind} s={s} /></Suspense>}
          {!at.ok && (
            <>
              {check.controls.map((c) => (
                <label key={c.key} className="slide"><span>{c.label}</span><input type="range" min={c.min} max={c.max} step={c.step} value={s[c.key]} onChange={(e) => set({ [c.key]: Number(e.target.value) })} /><output>{String(Number(s[c.key].toFixed(2))).replace('-', '−')}{c.unit}</output></label>
              ))}
              {check.buttons && <div className="options">{check.buttons.map((b) => <button key={b.label} type="button" onClick={() => { setNote(''); setS(b.go) }}>{b.label}</button>)}<button type="button" onClick={() => { setNote(''); setS(check.start) }}>Start over</button></div>}
              <button type="button" className="solid" onClick={mark}>Check it</button>
            </>
          )}
          {note && <p className="note bad" role="alert">{note}</p>}
          {at.ok && <p className="note" role="status"><b>That’s it.</b> {check.done}{next && <> <button type="button" className="link" onClick={next}>Try another</button></>}</p>}
        </div>
      )}
    </section>
  )
}
/** The letter behind a name such as "area". */
function wantOf(k: string, name: string) {
  return Object.entries(rules[k].letters).find(([, [n]]) => n === name)![0]
}
