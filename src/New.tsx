// The start of every thread: type a problem, paste one, or drop in a worksheet.
import { useEffect, useMemo, useRef, useState } from 'react'
import { build, starters } from './pages.ts'
import { tellRef } from './story.ts'
import type { Ref } from './pages.ts'
import { equationRef, readGuide } from './bring.ts'
import type { Found } from './bring.ts'
import { standing, uid } from './book.ts'
import type { Book, Guide } from './book.ts'
import { written } from './Bits.tsx'
import { readFile } from './files.ts'
import type { Next } from './next.ts'
import { keysIn, pointsIn } from './notes.ts'
import type { Point } from './notes.ts'

/** Where a built-in problem stands in the list. */
const shelf = (r: Ref) => { const s = build(r).subject; return s === 'Trigonometry' ? 'Geometry' : /Word|Fractions/.test(s) ? 'Numbers' : s }
const stands = { new: '', started: 'Started', 'on loan': 'Step borrowed', finished: 'Finished' }

/** One equation on one line may be shorter than anything a worksheet would hold. */
export const problemsIn = (text: string): Found[] => {
  const one = text.trim() && !text.trim().includes('\n') ? equationRef(text) : null
  if (one?.ref) return [{ text: text.trim(), ref: one.ref }]
  // One story that was typed or pasted over a few lines.
  const told = !one && text.trim().split('\n').length < 7 ? tellRef(text) : undefined
  return told?.ref ? [{ text: text.trim().replace(/\s+/g, ' '), ref: told.ref }] : readGuide(text)
}

function Problems({ book, list, take }: { book: Book; list: Found[]; take: (ref: Ref, built?: boolean, via?: string, words?: string) => void }) {
  const good = list.filter((f) => f.ref)
  const bad = list.filter((f) => !f.ref)
  return (
    <>
      <ul className="found">
        {good.map((f) => (
          <li key={f.text}>
            <button onClick={() => take(f.ref!, false, undefined, f.text)}>
              <span>{written(f.text)}{/^(formula|launch|percent|ladder|right|triangle|tangent|slope)$/.test(f.ref!.family) && <em>I read this as: {build(f.ref!).prompt}</em>}</span>
              <small className={standing(book, f.ref!) === 'on loan' ? 'owing' : undefined}>{stands[standing(book, f.ref!)] || build(f.ref!).subject}</small>
            </button>
          </li>
        ))}
      </ul>
      {bad.length > 0 && (
        <details>
          <summary>{bad.length === 1 ? 'One I can’t check yet' : `${bad.length} I can’t check yet`}</summary>
          <ul className="refused">{bad.map((f) => <li key={f.text}><span>{written(f.text)}</span><small>{f.why}</small></li>)}</ul>
        </details>
      )}
    </>
  )
}

/** The whole idea in one click, for someone who has never been here. */
/** One from each shelf, so the first screen shows the range without a wall of buttons. */
const few = ['triangle', 'linear', 'story', 'right', 'quadratic', 'chance', 'launch', 'derive'].map((f) => starters.find((r) => r.family === f)!)

function Idea({ example }: { example: () => void }) {
  const [up, setUp] = useState(false)
  // It plays once on its own, so nobody has to find the button to see the point.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setUp(true), 2200)
    return () => clearTimeout(t)
  }, [])
  return (
    <section className={up ? 'idea lifted' : 'idea'}>
      <div className="mini" aria-hidden="true">
        <p className="q">Solve 3(x − 4) = x + 6</p>
        <p className="lent"><small>borrowed</small><span>3x − 12 = x + 6</span></p>
        <p className="you"><small>you</small><span>2x = 18</span></p>
        <p className="you"><small>you</small><span>x = 9</span></p>
      </div>
      <div>
        <h2>{up ? 'That’s what happens on the test' : 'Get help, but find out what you really know'}</h2>
        <p>{up ? 'Take the help away and the lines built on it fall. So you do that one step yourself, on new numbers, and it goes back in your own ink.' : 'Blue is what you wrote. Red is a step someone gave you. See what’s left of the page without it.'}</p>
        <p className="tools"><button className="quiet" onClick={() => setUp(!up)}>{up ? 'Put it back' : 'Take the red line away'}</button>{up && <button className="quiet" onClick={example}>See the full example</button>}</p>
      </div>
    </section>
  )
}

type Props = { book: Book; edit: (f: (b: Book) => Book) => void; take: (ref: Ref, built?: boolean, via?: string, words?: string) => void; dropped: File | null; taken: () => void; example: () => void; next: Next[]; follow: (n: Next) => void; learn: (name: string, points: Point[]) => void }

export function NewProblem({ book, edit, take, dropped, taken, example, next, follow, learn }: Props) {
  const [text, setText] = useState('')
  const [from, setFrom] = useState<{ name: string; photo?: string } | null>(null)
  const [share, setShare] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [tried, setTried] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  const found = useMemo(() => problemsIn(text), [text])
  const good = found.filter((f) => f.ref)
  const only = found.length === 1 ? found[0] : undefined
  // Whatever isn't a problem may still be worth knowing by heart.
  const facts = useMemo(() => (text.trim().includes('\n') || (text.length > 60 && !(/\d/.test(text) && /\?|\b(?:find|solve|calculate|work out|how (?:long|far|many|much|fast|high))\b/i.test(text))) ? pointsIn(text, found.filter((f) => f.ref).map((f) => f.text)) : []), [text, found])
  const notes = facts.length > 1 || (facts.length === 1 && !good.length)
  const study = () => learn(from?.name.replace(/\.\w{2,5}$/, '') ?? (text.trim().split('\n')[0].replace(/[:.]$/, '').slice(0, 48) || 'My notes'), facts)
  const guides = [...(book.guides ?? [])].sort((a, b) => b.t - a.t)

  const load = (file?: File | null) => {
    if (!file) return
    setError('')
    setTried(false)
    setText('')
    setShare(0)
    const image = file.type.startsWith('image/')
    setFrom({ name: file.name, photo: image ? URL.createObjectURL(file) : undefined })
    readFile(file, setShare)
      .then(({ text, photo }) => {
        if (!text.trim()) return setError('I couldn’t find any words in that file. Try a straight, well-lit photo of the page, or type one problem in.')
        setText(text.trim())
        setFrom((f) => f && { ...f, photo: photo ? (f.photo ?? 'scan') : undefined })
        const list = problemsIn(text)
        // A typed worksheet reads exactly, so it can go straight on the shelf. A photo waits until the student has checked it.
        if (!photo && list.length > 1 && list.some((f) => f.ref)) shelve(text, file.name)
      })
      .catch(() => setError('I can’t open that kind of file. PDF, Word, text files and photos (JPG or PNG) all work.'))
      .finally(() => setShare(null))
  }
  useEffect(() => {
    if (!dropped) return
    load(dropped)
    taken()
  }, [dropped]) // eslint-disable-line
  useEffect(() => box.current?.focus(), [])

  const shelve = (t: string, name: string) => {
    const guide: Guide = { id: uid(), name, text: t.slice(0, 40_000), t: Date.now() }
    edit((b) => ({ ...b, guides: [guide, ...(b.guides ?? []).filter((g) => g.text !== guide.text)].slice(0, 12) }))
    setText('')
    setFrom(null)
    setTried(false)
  }
  const go = () => {
    setTried(true)
    if (only?.ref) return take(only.ref, false, undefined, only.text)
    if (!good.length && notes) return study()
    if (good.length) shelve(text, from?.name ?? `${good.length} problems you typed`)
  }
  return (
    <main className="new">
      <h1>What are you working on?</h1>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); go() }}>
        {from?.photo && from.photo !== 'scan' && <img src={from.photo} alt="The photo you added" />}
        <textarea
          ref={box}
          rows={from?.photo ? 8 : 3}
          value={text}
          aria-label="Type or paste a problem"
          placeholder={'A problem, a worksheet, or notes from any subject\n4(x + 3) = 2x + 20'}
          onChange={(e) => { setText(e.target.value); setTried(false); setError('') }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !from) { e.preventDefault(); go() } }}
          onPaste={(e) => { const f = e.clipboardData.files[0]; if (f) { e.preventDefault(); load(f) } }}
        />
        <div className="tools">
          <input ref={pick} type="file" hidden aria-label="Add a file or photo" accept=".pdf,.docx,.pptx,.txt,.md,.csv,image/*,application/pdf,text/*" onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" className="quiet" onClick={() => pick.current?.click()}>Add a file or photo</button>
          <span className="fine">Files stay on this computer. Nothing gets uploaded.</span>
          <button className="solid" disabled={!text.trim() || share !== null}>{good.length > 1 ? `Use these ${good.length} problems` : !good.length && notes ? 'Learn these notes' : 'Start'}</button>
        </div>
      </form>
      {!text && <p className="for-phone"><a href="#/exam">{book.exam ? 'See the plan for your test' : 'Got a test coming up? Make a plan'}</a></p>}
      {share !== null && <p className="note" role="status">Reading {from?.name}… {share > 0 && `${Math.round(share * 100)}%`}</p>}
      {error && <p className="note bad" role="alert">{error}</p>}
      {from?.photo && share === null && text && <p className="note">Here’s what I read. Small powers and minus signs are easy to misread in a photo, so check it against your page and fix anything that’s off.</p>}
      {only?.ref && /^(formula|launch|percent|ladder|right|triangle|tangent|slope)$/.test(only.ref.family) && <p className="note">I read this as: {build(only.ref).prompt}</p>}
      {tried && only && !only.ref && <p className="note bad" role="alert">I can’t check this one yet. {/not on this page/.test(only.why ?? '') ? 'Open “All kinds of problem” below to see what I know.' : only.why}</p>}
      {notes && share === null && (
        <section>
          <h2>{facts.length === 1 ? 'One thing' : `${facts.length} things`} here to know by heart</h2>
          <p>Write each one from memory, and I’ll show you in red what your notes had to add. I can’t tell if the notes are right, so use ones you trust.</p>
          <ul className="found points">{facts.slice(0, 6).map((p) => <li key={p.id}><div><span>{p.cue}</span><small>{keysIn(p) === 1 ? '1 key word' : `${keysIn(p)} key words`}</small></div></li>)}</ul>
          <p className="tools">{good.length > 0 && <button className="solid" onClick={study}>Learn these notes</button>}{facts.length > 6 && <span className="fine">and {facts.length - 6} more</span>}</p>
        </section>
      )}
      {tried && text.trim() && !found.length && !notes && <p className="note bad" role="alert">I can’t find a problem or any notes in there. Try an equation, a shape with its measurements, or paste a few lines from your study guide in any subject.</p>}
      {found.length > 1 && (good.length > 0 || !notes) && <section><h2>{good.length === 0 ? 'I read these, but can’t check them yet' : good.length === 1 ? 'I found one problem I can check' : `I found ${good.length} problems. Pick one to start`}</h2><Problems book={book} list={found} take={(ref) => { shelve(text, from?.name ?? `${good.length} problems you typed`); take(ref) }} /></section>}
      {next.length > 0 && !text && (
        <section className="today">
          <h2>Pick up where you left off</h2>
          <ul>{next.map((n, i) => <li key={n.id}><span><b>{n.text}</b><small>{n.why}</small></span><button className={i ? 'quiet' : 'solid'} onClick={() => follow(n)}>{n.act}</button></li>)}</ul>
        </section>
      )}
      {guides.length > 0 && !text && (
        <section>
          <h2>Your worksheets</h2>
          {guides.map((g, i) => {
            const list = readGuide(g.text)
            const can = list.filter((f) => f.ref)
            const done = can.filter((f) => standing(book, f.ref!) === 'finished').length
            return (
              <details key={g.id} className="sheet-of" open={i === 0}>
                <summary><b>{g.name}</b> <span>{done} of {can.length} finished</span></summary>
                <Problems book={book} list={list} take={take} />
                <p className="fine"><button className="link" onClick={() => { setText(g.text); setFrom({ name: g.name }); edit((b) => ({ ...b, guides: b.guides?.filter((x) => x.id !== g.id) })) }}>Edit the text</button> <button className="link" onClick={() => edit((b) => ({ ...b, guides: b.guides?.filter((x) => x.id !== g.id) }))}>Remove this worksheet</button></p>
              </details>
            )
          })}
        </section>
      )}
      {!text && !guides.length && !book.loans.length && <Idea example={example} />}
      <section>
        <h2>No homework on you? Try one of these</h2>
        <p className="few">{few.map((r) => <button key={build(r).title} onClick={() => take(r, true)}>{build(r).title}</button>)}</p>
        <details className="more-kinds">
        <summary>All {starters.length} kinds of problem</summary>
        <div className="found kinds">
          {[...new Set(starters.map(shelf))].map((name) => (
            <div key={name}>
              <h3>{name}</h3>
              <p>{starters.filter((r) => shelf(r) === name).map((r) => <button key={build(r).title} onClick={() => take(r, true)}>{build(r).title}</button>)}</p>
            </div>
          ))}
        </div>
        </details>
      </section>
    </main>
  )
}
