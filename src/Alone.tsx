import { useMemo, useRef, useState } from 'react'
import { build, fresh } from './pages.ts'
import type { Pt } from './pages.ts'
import { judgeLine, judgeStroke } from './check.ts'
import { story } from './stories.ts'
import { date, dueText, settle } from './book.ts'
import type { Loan, Try } from './book.ts'
import { Figure, plot, tutorStroke } from './Figure.tsx'
import type { Mark } from './Figure.tsx'
import { Ink } from './Ink.tsx'
import { Keys } from './Bits.tsx'

/** One borrowed step, on new numbers, with every kind of help switched off. */
export function Alone({ loan, save, leave, example }: { loan: Loan; save: (l: Loan) => void; leave: () => void; example?: boolean }) {
  const [start] = useState(loan)
  const [round, setRound] = useState(0)
  // The numbers depend on the loan and the tries so far, so leaving the book does not deal an easier problem.
  const [seed] = useState(() => [...loan.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99_991, 7) + loan.tries.length * 7)
  // A step that was done alone before comes back in another setting. After a miss it is the plain kind again.
  const back = start.kept > 0 && round === 0
  const ref = useMemo(() => {
    const seen = loan.tries.map((t) => JSON.stringify(t.ref.p))
    let next = fresh(loan.ref, seed + round * 7)
    for (let i = 1; i < 12 && (seen.includes(JSON.stringify(next.p)) || (back && !story(build(next), seed))); i++) next = fresh(loan.ref, seed + round * 7 + i)
    return next
  }, [round]) // eslint-disable-line
  const page = useMemo(() => build(ref), [ref])
  const told = back ? story(page, seed) : undefined
  const [draft, setDraft] = useState('')
  const [note, setNote] = useState('')
  /** True lines written for this attempt, so x = 4 and then x = −4 count together. */
  const [said, setSaid] = useState<string[]>([])
  const [miss, setMiss] = useState<Pt[] | null>(null)
  const [result, setResult] = useState<Try | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const at = page.moves.findIndex((m) => m.id === loan.move)
  const move = page.moves[at]
  const drawing = move.ink === 'draw'
  // A method that was borrowed whole is paid back with a whole problem, by any method.
  const before = loan.whole ? [] : page.moves.slice(0, at)
  const after = page.moves.slice(at + 1).filter((m) => m.ink !== 'draw')

  const hand = (ok: boolean, why: string, text: string, pts?: Pt[]) => {
    const attempt: Try = { t: Date.now(), ref, ok, text, pts, note: why }
    setResult(attempt)
    setNote('')
    save(settle(loan, attempt))
  }
  const line = (text: string) => {
    const mark = judgeLine(page, text, before.map((m) => m.id), [...before.map((m) => m.ink), ...said])
    if (mark.status === 'work') setSaid([...said, text])
    if (mark.status === 'huh') return setNote(mark.note)
    if (mark.status === 'no') return hand(false, mark.note, text)
    const reached = page.moves.findIndex((m) => m.id === mark.move)
    // A = 25π puts the numbers in and finishes the sum at once.
    if (reached === at || (page.asks && reached > at && move.match?.(mark.line!, said))) return hand(true, '', text)
    setNote(reached > at ? 'That’s true, but you’ve jumped past the step we’re practising. Write that step down first.' : `${mark.note && !/I’ll keep|already/.test(mark.note) ? mark.note : 'That’s true, but it isn’t the answer yet.'} Keep going, this one doesn’t count against you.`)
  }
  const stroke = (pts: Pt[]) => {
    const mark = judgeStroke(page, pts)
    if (mark.status === 'ok') return hand(true, '', move.name, pts)
    if (mark.status === 'no') return hand(false, mark.note, '', pts)
    setMiss(pts)
    setNote(mark.note || 'That line doesn’t split the figure in a way that helps. Have another go, this one doesn’t count.')
  }
  const again = () => {
    setRound(round + 1)
    setSaid([])
    setResult(null)
    setDraft('')
    setNote('')
    setMiss(null)
  }

  const marks: Mark[] = []
  const f = page.figure
  if (f && !drawing && !loan.whole && page.moves[0].ink === 'draw' && f.kind === 'triangle') marks.push({ id: 'given', by: 'lent', pts: [f.a, f.foot], snap: [f.a, f.foot] })
  if (f && !drawing && f.kind === 'launch') marks.push({ id: 'given', by: 'lent', pts: [f.tip, [f.tip[0], 0]], snap: [f.tip, [f.tip[0], 0]] })
  // After a miss the tutor shows the step on this problem. The next attempt has other numbers.
  const shown = drawing && f ? tutorStroke(page) : null
  if (result && !result.ok && shown) marks.push({ id: 'shown', by: 'lent', pts: shown, snap: shown, state: 'shown' })
  const mine = result?.text ? plot(page, result.text) : null
  if (mine) marks.push({ id: 'mine', by: 'you', pts: mine, snap: mine, state: result!.ok ? undefined : 'miss' })
  if (result?.pts) marks.push({ id: 'mine', by: 'you', pts: result.pts, state: result.ok ? undefined : 'miss' })
  else if (miss) marks.push({ id: 'miss', by: 'you', pts: miss, state: 'miss' })
  const misses = [...loan.tries].reverse().findIndex((t) => t.ok) === -1 ? loan.tries.length : [...loan.tries].reverse().findIndex((t) => t.ok)
  const early = result?.ok && start.kept > 0 && result.t < start.due

  return (
    <div className="desk alone">
      <article className={`paper exam ${f ? 'has-figure' : ''}`}>
        <header className="cover">
          <div>
            <h1>Exam book</h1>
            <p>{loan.whole ? 'One problem' : 'One step'}. {told ? 'A new setting' : 'New numbers'}. No help in here.</p>
          </div>
          <dl>
            <div><dt>Subject</dt><dd>{page.subject}</dd></div>
            <div><dt>Date</dt><dd>{date(Date.now())}</dd></div>
            <div><dt>Attempt</dt><dd>{start.tries.length + round + 1}</dd></div>
          </dl>
        </header>
        <p className="prompt">{told ?? page.prompt}</p>
        {f && <div className="fig-wrap"><Figure page={page} marks={marks} onStroke={drawing && !result ? stroke : undefined} /></div>}
        <div className="work">
          {before.some((m) => m.ink !== 'draw') && (
            <ol className="given" aria-label="Already done for you">
              {before.filter((m) => m.ink !== 'draw').map((m) => <li key={m.id}><Ink text={m.ink} page={page} /></li>)}
            </ol>
          )}
          <h2 className="task">{loan.whole ? 'Do the whole problem, any way you like. The answer has to be right.' : move.ask}</h2>
          {!result && !drawing && (
            <>
              <form className="answer" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) line(draft) }}>
                <input ref={input} autoFocus value={draft} onChange={(e) => { setDraft(e.target.value); setNote('') }} aria-label="Your line" placeholder="Your line" autoComplete="off" autoCapitalize="off" spellCheck={false} />
                <button className="solid" disabled={!draft.trim()}>Hand it in</button>
              </form>
              {/[/^*]|sqrt/.test(draft) && <p className="preview you"><Ink text={draft} page={page} /></p>}
              <Keys keys={page.keys} press={(k) => { setDraft((d) => d + k); input.current?.focus() }} erase={() => setDraft((d) => d.slice(0, -1))} />
            </>
          )}
          {!result && drawing && <p className="caption">Drag on the figure, or tap two points. Your first real line is the one that counts.</p>}
          {!result && <p className="note" role="status">{note}</p>}
          {!result && <button className="link" onClick={() => hand(false, 'Left blank.', '')}>I don’t know this {loan.whole ? 'one' : 'step'} yet</button>}
          {result && (
            <div className={`result ${result.ok ? 'pass' : 'fail'}`} role="status">
              {!drawing && result.text && <p className="you final"><Ink text={result.text} page={page} /></p>}
              {result.ok ? (
                <>
                  <div className="stamp">{early ? 'Still yours' : 'Paid back'}<span>{date(result.t)}</span></div>
                  <p className="say"><b>{loan.whole ? 'The whole problem' : move.name}.</b> You {loan.whole ? 'did it' : 'made that decision'} with nobody in the room.</p>
                  {after.length > 0 && <p className="rest">The rest follows from your step: {after.map((m) => <Ink key={m.id} text={m.ink} page={page} />)}</p>}
                  <p className="next-check">You’ve got it for now. {example ? 'On your own pages' : 'This'}{example ? ', a step like this comes' : loan.whole ? ' problem comes' : ' step comes'} back {dueText(loan.due, result.t)}, {story(page, seed) ? 'in a different setting' : 'with different numbers'}.</p>
                  <button className="solid big" onClick={leave}>Tape it into my page</button>
                </>
              ) : (
                <>
                  <p className="say"><b>Still borrowed.</b> {result.note}</p>
                  <div className="shown lent">
                    {loan.whole ? (
                      <>
                        <p>Here’s one way to do it. {page.moves[0].ink === 'draw' && `${page.moves[0].name}.`}</p>
                        {page.moves.filter((m) => m.ink !== 'draw').map((m) => <div key={m.id}><Ink text={m.ink} page={page} /></div>)}
                      </>
                    ) : (
                      <>
                        <p>{move.idea}</p>
                        {!drawing && <Ink text={move.ink} page={page} />}
                        <small>{move.why}</small>
                      </>
                    )}
                    {misses > 1 && <small><b>Missed {misses} times in a row.</b> Before the next one, answer this out loud: {move.nudge}</small>}
                  </div>
                  <div className="row">
                    <button className="solid big" onClick={again}>Try another one</button>
                    <button className="quiet" onClick={leave}>Back to my page</button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  )
}
