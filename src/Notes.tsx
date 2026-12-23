// Learning from notes in any subject: write it from memory, see what the notes had to add in red, then do without the red.
import { useEffect, useMemo, useRef, useState } from 'react'
import { denied, keysIn, known, knew, like, mark, near, ready, swapped, words } from './notes.ts'
import type { Notes, Point } from './notes.ts'

type Props = { notes: Notes; /** One point to open right away. */ start?: string; put: (n: Notes) => void; done: { label: string; go: () => void }; home: () => void }
type Stage = 'write' | 'compare' | 'gaps' | 'end'
const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? `1 ${one}` : `${n} ${many}`)

export function NotesView({ notes, start, put, done, home }: Props) {
  const [round, setRound] = useState<string[]>(() => (start ? [start] : ready(notes).slice(0, 8).map((p) => p.id)))
  const [n, setN] = useState(0)
  const [score, setScore] = useState({ had: 0, of: 0 })
  const point = notes.points.find((p) => p.id === round[n])
  const waiting = notes.points.filter((p) => p.tries.length && p.due > Date.now()).length
  const more = ready(notes)
  if (!point)
    return (
      <main className="new notes">
        <h1>{notes.name}</h1>
        {n > 0 ? (
          <>
            <p className="big-line">You wrote {score.had} of {plural(score.of, 'key word')} from memory.</p>
            <p>{waiting ? `${plural(waiting, 'point')} will come back, the shaky ones tomorrow and the others after a few days. Forgetting a little in between is what makes them stick.` : ''}</p>
          </>
        ) : <p>{waiting ? `Nothing to do here today. ${plural(waiting, 'point')} will come back when it’s time.` : 'There’s nothing in these notes yet.'}</p>}
        <p className="tools">
          {more.length > 0 && <button className="solid" onClick={() => { setRound(more.slice(0, 8).map((p) => p.id)); setN(0); setScore({ had: 0, of: 0 }) }}>{n ? `Do ${Math.min(8, more.length)} more` : 'Start'}</button>}
          <button className={more.length ? 'quiet' : 'solid'} onClick={done.go}>{done.label}</button>
          {!more.length && <button className="quiet" onClick={() => { setRound([...notes.points].sort((a, b) => a.kept - b.kept).slice(0, 8).map((p) => p.id)); setN(0); setScore({ had: 0, of: 0 }) }}>Practise early</button>}
        </p>
        <h2>What’s in here</h2>
        <ul className="found points">{notes.points.map((p) => <li key={p.id}><button onClick={() => { setRound([p.id]); setN(0); setScore({ had: 0, of: 0 }) }}><span>{p.cue}</span><small className={p.tries.length && !p.kept ? 'on-loan' : ''}>{p.kept ? `Known ${p.kept === 1 ? 'once' : `${p.kept} times`}` : p.tries.length ? 'Comes back tomorrow' : 'New'}</small></button></li>)}</ul>
        <p className="fine"><button className="link" onClick={home}>Start something else</button></p>
      </main>
    )
  return (
    <main className="new notes">
      <p className="when"><b>{notes.name}</b> {n + 1} of {round.length}{known(notes) ? `. You know ${known(notes)} of ${notes.points.length} so far` : ''}</p>
      <One
        key={point.id + n}
        point={point}
        save={(had, of) => {
          put({ ...notes, points: notes.points.map((p) => (p.id === point.id ? mark(p, had, of) : p)) })
          setScore((s) => ({ had: s.had + had, of: s.of + of }))
        }}
        last={n === round.length - 1}
        next={() => { setN(n + 1); scrollTo(0, 0) }}
        leave={() => {
          put({ ...notes, points: notes.points.filter((p) => p.id !== point.id) })
          setRound(round.filter((id) => id !== point.id))
        }}
      />
    </main>
  )
}

function One({ point, save, next, leave, last }: { point: Point; save: (had: number, of: number) => void; next: () => void; leave: () => void; last: boolean }) {
  const [stage, setStage] = useState<Stage>('write')
  const [said, setSaid] = useState('')
  const [own, setOwn] = useState<string[]>([])
  const [fill, setFill] = useState<Record<number, string>>({})
  const [tries, setTries] = useState(0)
  const area = useRef<HTMLTextAreaElement>(null)
  const line = useRef<HTMLParagraphElement>(null)
  useEffect(() => { area.current?.focus({ preventScroll: true }) }, [])
  const all = useMemo(() => words(point, said, own), [point, said, own])
  const of = keysIn(point)
  const had = all.filter((w) => w.key && w.had).length
  // Six gaps at a time is as much as anyone can hold after one look.
  const lifted = useMemo(() => all.flatMap((w, i) => (w.key && !w.had ? [i] : [])).slice(0, 6), [all])
  const right = (i: number) => like(fill[i] ?? '', all[i].text)
  const misspelt = all.filter((w) => w.key && !w.had).flatMap((w) => (said.match(/[\p{L}]+/gu) ?? []).filter((s) => near(s, w.text)).slice(0, 1).map((s) => ({ s, w: w.text })))[0]
  const turned = swapped(point.text, said)
  const extra = turned && !own.length ? (turned[1] ? ` Look at the order: your notes go “${turned[0]}” and then “${turned[1]}”, and you have it the other way round.` : ` Your notes say “${turned[0]}”, and you wrote the opposite.`) : denied(point.text, said) ? ' You wrote that something is not so, and your notes don’t say “not”. Read both again.' : misspelt ? ` You wrote “${misspelt.s}” and your notes say “${misspelt.w}”. One letter can change the meaning.` : ''
  const close = () => { save(had, of); setStage('end') }
  useEffect(() => { if (stage === 'gaps') line.current?.querySelector('input')?.focus({ preventScroll: true }) }, [stage])
  const left = lifted.filter((i) => !right(i))
  const check = () => {
    setTries(tries + 1)
    if (!left.length || tries >= 1) return setStage('end')
    line.current?.querySelectorAll('input')[0]?.focus()
  }
  return (
    <section className="paper one">
      <h1>{point.cue}</h1>
      {stage === 'write' ? (
        <form onSubmit={(e) => { e.preventDefault(); setStage('compare') }}>
          <p>Write what you remember about this. Full sentences or just key words both work, and nobody’s grading it.</p>
          <textarea ref={area} rows={3} value={said} aria-label="What you remember" onChange={(e) => setSaid(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && said.trim()) { e.preventDefault(); setStage('compare') } }} />
          <p className="tools"><button className="solid" disabled={!said.trim()}>Compare with my notes</button><button type="button" className="quiet" onClick={() => setStage('compare')}>I can’t remember any of it</button><button type="button" className="link" onClick={leave}>Leave this one out</button></p>
        </form>
      ) : (
        <>
          {said.trim() && <p className="mine">{said}</p>}
          <h2>Your notes say</h2>
          <p className={`said ${stage}`} ref={line}>
            {all.map((w, i) => {
              if (!w.key) return <span key={i}>{w.text}</span>
              if (w.had) return <b key={i} className="you">{w.text}</b>
              if (stage === 'compare') return <button key={i} type="button" className="lent" title="I said this in other words" onClick={() => setOwn([...own, w.text])}>{w.text}</button>
              if (!lifted.includes(i)) return <b key={i} className="lent">{w.text}</b>
              if (stage === 'gaps' && !(tries && right(i))) return <span key={i} className="gap">{!tries && <i className="lent ghost" aria-hidden="true">{w.text}</i>}<input aria-label="Missing word" className={tries ? 'again' : ''} autoComplete="off" autoCapitalize="none" spellCheck={false} size={Math.max(4, w.text.length)} value={fill[i] ?? ''} onChange={(e) => setFill({ ...fill, [i]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const box = [...line.current!.querySelectorAll('input')]; const to = box[box.indexOf(e.currentTarget) + 1]; if (to) to.focus(); else check() } }} /></span>
              return <b key={i} className={right(i) ? 'you' : 'lent'}>{w.text}</b>
            })}
          </p>
          {stage === 'compare' && (
            <>
              <p className="note" role="status">{had === of ? 'You had every key word.' : had ? `You had ${had} of ${plural(of, 'key word')}. The red ones came from your notes.` : said.trim() ? 'None of the key words were there yet, so this one is all borrowed.' : 'That’s fine. Read it through once, then try it without the red.'}{extra}</p>
              {had < of && had > 0 && <p className="fine">I only compare words, not meaning. If you said something in other words, tap the red word and it counts as yours.</p>}
              <p className="tools">{had < of ? <button className="solid" onClick={() => { save(had, of); setStage('gaps') }}>Lift the red ink</button> : <button className="solid" onClick={() => { close(); next() }}>{last ? 'Finish' : 'Next one'}</button>}</p>
            </>
          )}
          {stage === 'gaps' && (
            <>
              <p className="note" role="status">{tries ? `${plural(left.length, 'word')} still missing. ${left.map((i) => `One starts with “${all[i].text[0]}”`).slice(0, 1)}. One more try.` : 'The red ink is gone. Put the words back from memory.'}</p>
              <p className="tools"><button className="solid" onClick={check}>Check the gaps</button></p>
            </>
          )}
          {stage === 'end' && (
            <>
              <p className="note" role="status">{lifted.length && !left.length ? 'You put every word back yourself.' : left.length ? `${plural(left.length, 'word')} still in red, and that’s normal the first time.` : ''} {knew(had, of) ? 'This one comes back in a few days.' : 'You’ll write this one from memory again tomorrow.'}</p>
              <p className="tools"><button className="solid" autoFocus onClick={next}>{last ? 'Finish' : 'Next one'}</button></p>
            </>
          )}
        </>
      )}
    </section>
  )
}
