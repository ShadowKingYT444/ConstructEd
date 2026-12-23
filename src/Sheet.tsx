import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { readLine } from './math.ts'
import { build, proof } from './pages.ts'
import type { Pt } from './pages.ts'
import { answer, bareAnswer, judgeLine, judgeStroke } from './check.ts'
import type { Mark as Verdict, } from './check.ts'
import { readAnswer } from './bring.ts'
import { borrow, date, doneMoves, inHead, lineOf, loansOn, nextMove, paid, shaky, steps, uid, support, holdsUp } from './book.ts'
import type { Book, Entry, From, Loan, Sheet } from './book.ts'
import { Figure, plot, tutorStroke } from './Figure.tsx'
import type { Mark } from './Figure.tsx'
import { Ink } from './Ink.tsx'
import { Dialog, Keys, written } from './Bits.tsx'
import { CheckView } from './checks/CheckView.tsx'
import { kindFor } from './checks/kinds.ts'

export type Edit = (change: (book: Book) => Book) => void
const who = { you: 'you', tutor: 'borrowed', paste: 'pasted', helper: 'helper' }

/** The student's own answer from the new problem, taped over the gap the tutor's ink left. */
function Slip({ loan }: { loan: Loan }) {
  const won = [...loan.tries].reverse().find((t) => t.ok)!
  const page = build(won.ref)
  return (
    <div className="slip">
      {won.pts ? <Figure page={page} marks={[{ id: 's', by: 'you', pts: won.pts }]} label="Your line on the new problem" /> : <Ink text={won.text} page={page} />}
      <small>New problem, {date(won.t)}</small>
    </div>
  )
}

/** Two ways to write the same question, give or take signs, spaces and a "Solve" in front. */
const plainWords = (t: string) => t.toLowerCase().replace(/^\s*\(?\d{0,2}[a-z]?[.)]\s+/, '').replace(/^\s*(?:solve|factor|factori[sz]e|expand|simplify)(?: for [a-z])?:?/, '').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/[^\da-z+\-^/=<>≤≥]/g, '')

export function SheetView({ book, sheet, edit, alone, newPage, after, example, readOnly }: { book: Book; sheet: Sheet; edit: Edit; alone?: (loan: Loan) => void; newPage: () => void; after?: { label: string; text: string; count: string; go: () => void }; example?: () => void; readOnly?: boolean }) {
  const page = useMemo(() => build(sheet.ref), [sheet.ref])
  const [draft, setDraft] = useState('')
  // The maths keys come when the student starts to write, and then they stay, so nothing jumps.
  const [keys, setKeys] = useState(false)
  const [note, setNote] = useState<{ bad?: boolean; text: string } | null>(null)
  const [slips, setSlips] = useState(0)
  const [miss, setMiss] = useState<Pt[] | null>(null)
  const [older, setOlder] = useState(false)
  const talk = sheet.talk ?? []
  const [question, setQuestion] = useState('')
  const [helper, setHelper] = useState(false)
  const [paste, setPaste] = useState(false)
  const [upTo, setUpTo] = useState<number | null>(null)
  const [pasted, setPasted] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const loans = loansOn(book, sheet)
  const owed = loans.filter((l) => !paid(l))
  const seen = sheet.entries.filter((e) => e.kind === 'line' && e.status !== 'no').map((e) => e.text)
  const planned = nextMove(sheet)
  const next = planned && (page.follow?.(planned, seen) ?? planned)
  const aside = page.aside?.(seen)
  const done = doneMoves(sheet)
  // Only ink that is on the page can be lifted. An idea waiting to be used is not there yet.
  const onPage = owed.filter((l) => done.includes(l.move))
  const lifted = sheet.lifted && onPage.length > 0
  const taken = steps(book, sheet)
  const head = inHead(sheet).filter((id) => !taken.some((x) => x.id === id))
  const [way, wayBy, held] = useMemo(() => {
    let found: readonly [string, Entry['by']] | undefined
    const held: string[] = []
    for (const e of sheet.entries.filter((x) => x.kind === 'line')) {
      const step = e.by === 'you' ? page.instead?.(e.text) : undefined
      if (step) held.push(step)
      try {
        const said = found ? undefined : page.way?.(readLine(page.read?.(e.text) ?? e.text, page.names, page.units))
        if (said) found = [said, e.by]
      } catch {
        /* a sketch or an old line that no longer reads */
      }
    }
    return [found?.[0], found?.[1], held] as const
  }, [sheet.entries, page])
  const { owed: owedMoves, falls } = shaky(book, sheet, wayBy === 'you', held)
  const loanFor = (move?: string) => loans.find((l) => l.move === move)
  const nudged = next && sheet.nudges.some((n) => n.move === next.id)
  const idea = next && loanFor(next.id)
  const by: 'you' | From = helper ? 'helper' : 'you'

  useEffect(() => {
    if (upTo === null || upTo >= sheet.entries.length) return
    const timer = setTimeout(() => setUpTo(upTo + 1), 900)
    return () => clearTimeout(timer)
  }, [upTo, sheet.entries.length])
  // Lines that lose their support drop into a heap at the foot of the page.
  const lines = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const box = lines.current
    if (!box || !lifted) return
    // Measured the way each line will lie in the end, because some turn on their left corner and some on their right.
    const heap = [...box.querySelectorAll<HTMLElement>('.line.falls .ink')].map((el) => {
      el.style.animation = 'none'
      const flat = el.getBoundingClientRect()
      el.style.transform = 'rotate(var(--tilt))'
      const lies = el.getBoundingClientRect()
      el.style.transform = el.style.animation = ''
      return { el, top: flat.top, height: lies.height, below: lies.bottom }
    })
    // The page grows when the heap would not fit.
    const need = heap.reduce((sum, h) => sum + h.height, 0)
    const room = heap.length ? box.getBoundingClientRect().bottom - heap[0].top - 20 : 0
    if (need > room) box.style.paddingBottom = `${need - room}px`
    let floor = box.getBoundingClientRect().bottom - 8
    heap.reverse().forEach((h, i) => {
      h.el.style.setProperty('--fall', `${Math.max(12, floor - h.below)}px`)
      // The lowest line goes first, so that no line falls through the one under it.
      h.el.style.setProperty('--n', String(i))
      floor -= h.height
    })
    // On a phone the figure and the lines do not fit together, so bring the lines into view.
    if (innerWidth <= 820) scrollTo({ top: box.getBoundingClientRect().top + scrollY - 190, behavior: 'smooth' })
    return () => { box.style.paddingBottom = '' }
  }, [lifted, sheet.id])
  /** On a page with a figure, a line that uses only what the problem gives does not lean on a borrowed step. */
  const standsAlone = (text: string) => {
    if (!page.figure) return false
    const made = page.moves.filter((m) => (owedMoves.has(m.id) || falls.has(m.id)) && m.ink !== 'draw').map((m) => m.ink).join(' ; ')
    const read = (t: string, what: RegExp) => new Set(t.replace(/sqrt|sin|cos|tan|pi/gi, ' ').match(what) ?? [])
    const [letters, numbers] = [read(made, /[a-z]+(?:_[a-z])?/gi), read(made, /\d+(?:\.\d+)?/g)]
    const known = read(`${page.prompt} 1 2`, /\d+(?:\.\d+)?/g)
    if ([...read(text, /[a-z]+(?:_[a-z])?/gi)].some((l) => letters.has(l) || l.length > 2)) return false
    return wayBy === 'you' || ![...read(text, /\d+(?:\.\d+)?/g)].some((n) => numbers.has(n) && !known.has(n))
  }
  // Working that was written after a borrowed line leans on it too.
  const leaning = new Set<string>()
  let weak = false
  for (const e of sheet.entries) {
    const needless = held.includes(e.move ?? '') || (wayBy === 'you' && !page.figure && page.skips?.includes(e.move ?? ''))
    if (e.move && ((owedMoves.has(e.move) && !needless) || falls.has(e.move))) weak = true
    else if (!e.move && e.kind === 'line' && weak && !standsAlone(e.text)) leaning.add(e.id)
  }
  // On a phone the answer to a line can land below the edge of the screen.
  const said = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (note && innerWidth <= 820) said.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [note])
  const count = useRef(sheet.entries.length)
  useEffect(() => {
    if (count.current !== sheet.entries.length && innerWidth <= 820 && !sheet.lifted) input.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    count.current = sheet.entries.length
  }, [sheet.entries.length]) // eslint-disable-line
  const shown = upTo === null ? sheet.entries : sheet.entries.slice(0, upTo)

  const update = (change: (s: Sheet) => Sheet, after: (b: Book) => Book = (b) => b) =>
    edit((b) => after({ ...b, sheets: b.sheets.map((s) => (s.id === sheet.id ? change(s) : s)) }))
  const add = (entries: Entry[], level: (b: Book) => Book = (b) => b) => {
    update((s) => ({ ...s, entries: support([...s.entries, ...entries], page.prompt), lifted: false }), level)
    setMiss(null)
  }
  const entry = (e: Partial<Entry> & Pick<Entry, 'text' | 'status'>): Entry => ({ id: uid(), t: Date.now(), by, kind: 'line', note: '', ...e })

  /** A tutor who opens a shared page reads about the student. */
  const whose = (t: string) => (readOnly ? t.replace(/\byours\b/g, 'the student’s').replace(/\bYou did\b/g, 'They did').replace(/\byour tutor\b/g, 'the help').replace(/\byour\b/g, 'their').replace(/\bYour\b/g, 'Their').replace(/\bask you\b/g, 'ask them') : t)
  const full = (lines: Verdict[]) => lines.some((l) => l.line && page.way?.(l.line))
  /** An answer that jumps ahead leans on steps it does not show. Those go on the page, and on the card, as well. */
  const unshown = (lines: Verdict[], by: From, wrong = false): Entry[] => {
    if (full(lines)) return []
    const have = new Set([...doneMoves(sheet), ...lines.flatMap((l) => l.move ?? [])])
    const missing = new Set<string>()
    const dig = (id: string) => page.moves.find((m) => m.id === id)!.needs.forEach((n) => { if (!have.has(n)) missing.add(n); dig(n) })
    lines.forEach((l) => l.move && dig(l.move))
    return page.moves.filter((m) => missing.has(m.id)).map((m) => {
      const snap = m.ink === 'draw' ? tutorStroke(page) : undefined
      return entry({ by, kind: snap ? 'stroke' : 'line', text: snap ? m.name : m.ink, pts: snap, snap, status: 'ok', move: m.id, note: wrong ? 'The answer you pasted got this step wrong or skipped it.' : 'The answer skipped this step, but the next line depends on it.' })
    })
  }
  const leans = (n: number, wrong = false) => (n ? { text: `${wrong ? 'I left out a wrong line.' : `That skips ${n === 1 ? 'a step' : `${n} steps`}.`} ${wrong ? (n === 1 ? 'The right one is' : 'The right ones are') : n === 1 ? 'It is' : 'They are'} on your page and on your card too.` } : null)

  /** Opens something to play with that tests the idea behind this page. */
  const check = (about?: string) => {
    const id = uid()
    update((s) => ({ ...s, checks: [...(s.checks ?? []), { id, t: Date.now(), kind: about ?? kindFor(page.ref), seed: (s.checks?.length ?? 0) + (s.t % 97), tries: 0, ok: false }] }))
    setTimeout(() => document.querySelector('.check:last-of-type')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 60)
  }
  const write = (text: string, who: 'you' | From = helper ? 'helper' : 'you') => {
    const mark = judgeLine(page, text, doneMoves(sheet), sheet.entries.map((e) => e.text))
    // Reading a pasted answer, closing it and typing the line again is still borrowing.
    const told = who === 'you' && mark.status === 'ok' && !!mark.move && !!sheet.shown?.includes(mark.move)
    const by = told ? 'paste' : who
    if (mark.status === 'huh' || mark.status === 'no') {
      // A wrong equation is drawn too, so the point it misses can be seen.
      setMiss(mark.status === 'no' ? plot(page, text) : null)
      if (mark.status === 'no') setSlips((n) => n + 1)
      return setNote({ bad: true, text: mark.note })
    }
    // The right answer alone proves nothing, so it waits for one line that it can come from.
    const last = page.moves[page.moves.length - 1]
    const oneStep = page.ref.family === 'quadratic' && /^\s*x\s*(?:\^\s*2|²)\s*=\s*\d+(?:\.\d+)?\s*$/.test(String(page.ref.p.eq))
    if (by === 'you' && mark.move === last.id && last.needs.length > 0 && !oneStep && !holdsUp(sheet.entries, page.prompt) && (bareAnswer(mark.line) || /^(slope|tangent)$/.test(page.ref.family))) {
      if (sheet.entries.some((e) => e.waits)) return setNote({ text: 'You’ve already got that answer. Now write one line that shows where it came from.' })
      const ask = 'That’s right! Now write one line that shows how you got it, and you’re done.'
      add([entry({ text, by, status: 'work', waits: last.id, note: '' })])
      setDraft('')
      return setNote({ text: ask })
    }
    const extra = by !== 'you' && mark.move ? unshown([mark], by) : []
    add([...extra, entry({ text, by, status: mark.status, move: mark.move, also: by === 'you' ? mark.also : undefined, note: mark.note, ...(mark.loose ? { loose: true } : {}) })], (b) => (by !== 'you' && mark.move ? [...extra.flatMap((e) => e.move ?? []), mark.move].reduce((x, m) => borrow(x, sheet, m, 'ink', by, undefined, full([mark])), b) : b))
    setPasted(false)
    setDraft('')
    setNote(told ? { text: 'The answer you pasted showed you this step, so it goes in red.' } : mark.note ? { text: mark.note } : leans(extra.length))
  }
  const stroke = (pts: Pt[]) => {
    const mark = judgeStroke(page, pts)
    if (mark.status === 'no') {
      setMiss(pts)
      return setNote({ bad: true, text: mark.note })
    }
    if (mark.status !== 'ok' || done.includes('draw')) {
      add([entry({ kind: 'stroke', text: 'Sketch', pts, status: 'work' })])
      return setNote({ text: mark.status === 'ok' ? 'You’ve already drawn that line.' : mark.note || 'I’ve kept that as a sketch. It isn’t a step I can check.' })
    }
    add([entry({ kind: 'stroke', text: page.moves[0].name, pts, snap: mark.snap, status: 'ok', move: 'draw' })], (b) => (helper ? borrow(b, sheet, 'draw', 'ink', 'helper') : b))
    setNote(null)
  }
  const help = (level: 'nudge' | 'idea' | 'ink') => {
    if (!next) return
    setNote(null)
    if (level === 'nudge') return update((s) => ({ ...s, nudges: [...s.nudges, { t: Date.now(), move: next.id }] }))
    if (level === 'idea') return edit((b) => borrow(b, sheet, next.id, 'idea', 'tutor'))
    setDraft('')
    const snap = next.ink === 'draw' ? tutorStroke(page) : undefined
    add([entry({ by: 'tutor', kind: snap ? 'stroke' : 'line', text: snap ? next.name : next.ink, pts: snap, snap, status: 'ok', move: next.id, note: next.why })], (b) => borrow(b, sheet, next.id, 'ink', 'tutor'))
  }
  const undo = () => {
    const last = [...sheet.entries].reverse().find((e) => e.by === 'you')
    if (last) update((s) => ({ ...s, entries: s.entries.filter((e) => e !== last) }))
    setMiss(null)
    setNote(null)
  }

  const marks: Mark[] = shown
    .filter((e) => e.kind === 'stroke')
    // A line that was paid back is the student's own, so it stays on the figure in blue.
    .map((e) => ({ id: e.id, by: e.by === 'you' || loanFor(e.move)?.kept ? 'you' : 'lent', pts: e.pts!, snap: e.snap, state: lifted && e.by !== 'you' && !loanFor(e.move)?.kept ? 'gone' : e.move ? undefined : 'sketch' }))
  const drawn = shown.filter((e) => e.kind === 'line').map((e) => ({ e, pts: plot(page, e.text) })).filter((d) => d.pts)
  for (const { e, pts } of drawn.slice(-1)) marks.push({ id: `line-${e.id}`, by: e.by === 'you' || loanFor(e.move)?.kept ? 'you' : 'lent', pts: pts!, snap: pts!, state: lifted && e.by !== 'you' ? 'gone' : lifted && e.move && falls.has(e.move) ? 'sketch' : undefined })
  if (miss) marks.push({ id: 'miss', by: 'you', pts: miss, state: 'miss' })
  const drawLoan = loanFor('draw')
  const mine = taken.filter((s) => s.state === 'you' || s.state === 'paid').length
  const stand = taken.filter((s) => !owedMoves.has(s.id) && !falls.has(s.id)).length

  const meter = (
    <ol className="blocks">
      {/* Another full method has no use for the usual steps, so only the steps it took are shown. */}
      {page.moves.filter((m) => !(way && !next) || taken.some((x) => x.id === m.id)).map((m) => {
        const s = taken.find((x) => x.id === m.id)
        const state = !s ? (head.includes(m.id) ? 'head' : 'blank') : lifted && owedMoves.has(m.id) ? 'hole' : lifted && falls.has(m.id) ? 'drop' : s.state === 'ink' ? 'red' : s.state
        return <li key={m.id} className={state} title={s ? `${m.name}: ${state === 'you' || state === 'paid' ? 'yours' : 'borrowed'}` : state === 'head' ? 'Done in your head' : 'Not done yet'} />
      })}
    </ol>
  )
  return (
    <div className={`desk ${lifted ? 'is-lifted' : ''} ${onPage.length ? 'owes' : ''} ${taken.length ? '' : 'untouched'}`}>
      <article className={`paper ${page.figure ? 'has-figure' : ''}`} aria-label={page.title}>
        <header className="problem">
          <p className="kicker">{page.subject}</p>
          <h1>{page.title}</h1>
          <p className="prompt">{page.prompt}</p>
          {sheet.words && plainWords(sheet.words) !== plainWords(page.prompt) && <p className="fine words">You wrote: “{sheet.words}”</p>}
        </header>
        {page.figure && (
          <div className="fig-wrap">
            <Figure page={page} marks={marks} onStroke={readOnly || lifted || page.moves[0].ink !== 'draw' ? undefined : stroke} />
            {drawLoan && paid(drawLoan) && upTo === null && <div className={`taped ${page.figure.kind}`}><Slip loan={drawLoan} /></div>}
            {!readOnly && !lifted && page.moves[0].ink === 'draw' && !doneMoves(sheet).includes('draw') && <p className="caption">Draw on the figure. Drag, or tap two points.</p>}
          </div>
        )}
        <div className="work">
          <ol className="lines" ref={lines}>
            {shown.filter((e) => e.kind === 'line' || e.move).map((e, n) => {
              const loan = e.status === 'ok' && loanFor(e.move)
              const isPaid = loan && paid(loan)
              const gone = lifted && e.by !== 'you' && !isPaid
              const fall = lifted && !gone && (leaning.has(e.id) || (!!e.move && falls.has(e.move)))
              const told = loan && e.by === 'you' && !isPaid
              return (
                <li key={e.id} className={`line ${e.by === 'you' ? 'you' : 'lent'} ${told ? 'told' : ''} ${gone ? 'gone' : ''} ${fall ? 'falls' : ''} ${isPaid ? 'paid' : ''}`} style={{ '--n': n, '--tilt': `${[-6, 7, -4, 8][n % 4]}deg` } as React.CSSProperties}>
                  <span className="tag">{isPaid ? 'paid back' : told ? 'idea borrowed' : e.by === 'you' && readOnly && !alone ? 'student' : who[e.by]}</span>
                  <div className="body">
                    {isPaid && e.by !== 'you' && e.kind === 'line' ? <><Ink text={e.text} page={page} /><Slip loan={loan} /></> : e.kind === 'stroke' ? <span className="ink">{e.text.split(' ').map((w, i) => <span key={i} className="tk" style={{ '--i': i } as React.CSSProperties}>{w}&nbsp;</span>)}</span> : <Ink text={e.text} page={page} />}
                    {e.by !== 'you' && !lifted && !isPaid && e.note && <p className="why">{e.note}</p>}
                  </div>
                  <span className="tick" aria-label={e.status === 'ok' ? 'checked, true' : 'true, kept as working'}>{e.status === 'ok' ? '✓' : <small>{e.loose ? 'working' : '✓ working'}</small>}</span>
                </li>
              )
            })}
            {!readOnly && !lifted && next && (
              <li className={`line now ${by === 'you' ? 'you' : 'lent'}`}>
                <span className="tag">{by === 'you' ? 'you' : 'helper'}</span>
                <form
                  className="body"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (draft.trim() && !pasted) write(draft)
                  }}
                >
                  <input ref={input} value={draft} onFocus={() => setKeys(true)} onChange={(e) => { setDraft(e.target.value); setNote(null); if (!e.target.value) setPasted(false) }} onPaste={() => by === 'you' && setPasted(true)} placeholder={page.figure ? (sheet.entries.length ? 'Next line' : 'First line') : sheet.entries.length ? 'Write your next line' : 'Write your first line'} aria-label="Write a line of working" autoComplete="off" autoCapitalize="off" spellCheck={false} />
                  <button className="solid" disabled={!draft.trim() || pasted}>Check line</button>
                </form>
              </li>
            )}
          </ol>
          {draft && !lifted && /[/^*]|sqrt/.test(draft) && <p className={`preview ${by === 'you' ? 'you' : 'lent'}`}><Ink text={draft} page={page} /></p>}
          {pasted && !lifted && (
            <div className="whose" role="status">
              You pasted this line. Who wrote it?
              <button className="quiet" onClick={() => write(draft)}>I did</button>
              <button className="quiet" onClick={() => write(draft, 'paste')}>Someone else</button>
            </div>
          )}
          <p ref={said} className={`note ${note?.bad ? 'bad' : ''}`} role="status">{note?.text}</p>
          {!next && !lifted && by === 'you' && taken.length > 0 && (
            <div className="solved">
              <b>{onPage.length ? 'Finished, with some help' : 'Solved'}</b>
              {onPage.length ? `${onPage.length === 1 ? 'One step on this page is' : `${onPage.length} steps on this page are`} borrowed. Lift the red ink and see what’s left.` : proof(page) ?? 'Every step that counts is on the page.'}
            </div>
          )}
          {note?.bad && slips > 1 && !readOnly && !sheet.checks?.length && <p className="note try">Not clicking yet? <button className="link" onClick={() => check(/bracket/.test(note.text) && /^(linear|inequality|expand)$/.test(page.ref.family) ? 'reach' : undefined)}>Play with the idea for a minute</button>, then come back to this line.</p>}
          {!readOnly && !lifted && next && (
            <>
              {keys && <Keys keys={page.keys} press={(k) => { setDraft((d) => d + k); input.current?.focus() }} erase={() => setDraft((d) => d.slice(0, -1))} />}
              {(nudged || idea) && (
                <div className="margin-note">
                  {nudged && !idea && <p>{next.nudge}</p>}
                  {idea && <p className="lent-text">{next.idea}</p>}
                </div>
              )}
              <div className="near" aria-hidden="true">{meter}</div>
              <section className="help" aria-label="Help with this step">
                <h2>Stuck on this step?</h2>
                {aside && <p className="fine">{aside}</p>}
                <div className="help-row">
                  <button onClick={() => help('nudge')} disabled={!!nudged || !!idea}><b>Ask me a question</b><small>free</small></button>
                  <button onClick={() => help('idea')} disabled={!!idea}><b>Tell me the idea</b><small className="lent-text">borrowed</small></button>
                  <button onClick={() => help('ink')}><b>{next.ink === 'draw' ? 'Draw it for me' : 'Write it for me'}</b><small className="lent-text">borrowed</small></button>
                </div>
                {talk.length > 0 && (
                  <ol className="talk" aria-label="What you asked">
                    {!older && talk.length > 4 && <li><button type="button" className="link" onClick={() => setOlder(true)}>Show {talk.length - 4} earlier</button></li>}
                    {(older ? talk : talk.slice(-4)).map((m, n, all) => <li key={m.t + m.by + n} className={m.by}>{m.by === 'tutor' && n === all.length - 1 ? <p className="reply" role="status">{m.text}</p> : <p>{m.text}</p>}</li>)}
                  </ol>
                )}
                <form
                  className="ask"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!question.trim()) return
                    const back = answer(page, question, [...sheet.entries].reverse().find((x) => x.move)?.move, next, note?.bad && draft.trim() ? { line: draft.trim(), note: note.text } : undefined)
                    const t = Date.now()
                    update((s) => ({ ...s, talk: [...(s.talk ?? []), { t, by: 'you' as const, text: question.trim().slice(0, 400) }, { t, by: 'tutor' as const, text: back.say }].slice(-60) }))
                    setQuestion('')
                  }}
                >
                  <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Or type a question" aria-label="Ask about this page" />
                  <button>Ask</button>
                </form>
                <div className="others">
                  <details open={helper || undefined}>
                    <summary>Got help somewhere else?</summary>
                    <button className="quiet chatbot" onClick={() => setPaste(true)}>Paste an answer from a chatbot</button>
                    <button className="quiet" aria-pressed={helper} onClick={() => setHelper(!helper)}>{helper ? 'Give me the pen back' : 'Hand someone else the pen'}</button>
                  </details>
                  {sheet.entries.some((e) => e.by === 'you') && <button className="link" onClick={undo}>Undo my last line</button>}
                </div>
              </section>
            </>
          )}
        </div>
        {!lifted && sheet.checks?.map((c) => (
          <CheckView key={c.id} of={page.ref} at={c} save={(to) => update((s) => ({ ...s, checks: s.checks?.map((x) => (x.id === to.id ? to : x)) }))} next={c === sheet.checks!.at(-1) ? () => check() : undefined} />
        ))}
      </article>

      <aside className="rail" aria-label="Whose ink is on this page">
        <h2>{lifted ? (stand ? `${stand} of ${taken.length} steps still ${stand === 1 ? 'stands' : 'stand'}` : 'No step is left standing') : 'Whose ink is this?'}</h2>
        {meter}
        {!taken.length && (
          <ol className="how">
            <li>Work in <b className="you-text">blue ink.</b></li>
            <li>Stuck? Borrow one step in <b className="lent-text">red ink.</b></li>
            <li>Then lift the red ink, see which of your lines fall, and do that one step yourself on a new problem.</li>
          </ol>
        )}
        {!taken.length && example && <button className="solid big" onClick={example}>See it on an example</button>}
        {!lifted && taken.length > 0 && (
          <p className="tally">
            {whose(!onPage.length ? (readOnly && alone ? 'Nothing on this page is borrowed anymore.' : next ? `${mine + head.length} of ${page.moves.length} steps so far, all yours.`
            : way ? `Done, and every line is yours. ${way}`
            : taken.length + head.length < page.moves.length ? 'Done, and the answer is yours. The page doesn’t show how you got it, so add a line if your teacher wants to see your working.'
            : head.length ? `Done, and every line is yours. You did ${head.length} ${head.length === 1 ? 'step' : 'steps'} in your head.`
            : 'Done, and every step is yours. There’s no red ink to lift.')
            : `${mine === 0 ? 'None of the steps is yours yet' : `${mine} ${mine === 1 ? 'step is' : 'steps are'} yours`}. ${onPage.length} ${onPage.length === 1 ? 'is' : 'are'} borrowed.`)}
          </p>
        )}
        {lifted && <p className="tally">{whose(!sheet.entries.some((e) => e.by === 'you' && e.move) ? 'Every step here was borrowed, so there was nothing of yours left to fall.' : falls.size && taken.some((s) => falls.has(s.id) && sheet.entries.some((e) => e.by === 'you' && e.move === s.id)) ? 'The lines that fell were built on the borrowed one. Your arithmetic was fine, but it started from a step you didn’t do yourself.' : wayBy === 'you' || onPage.every((l) => held.includes(l.move)) ? 'Your answer still stands, because you never used the borrowed line. It stays on your card until you can do it.' : 'This is your page without the help. On a test, that gap is where you’d get stuck.')}</p>}
        {!lifted && sheet.entries.some((e) => e.status === 'work') && <p className="fine key">Lines marked <b>working</b> are right too. They just don’t finish a step on their own.</p>}
        {onPage.length > 0 && !lifted && <button className="solid big" onClick={() => { update((s) => ({ ...s, lifted: true })); setNote(null); setUpTo(null) }}>Lift the borrowed ink</button>}
        {lifted && (
          <ul className="owed">
            {onPage.map((l, i) => (
              <li key={l.id}>
                {!alone ? <b>{page.moves.find((m) => m.id === l.move)!.name}</b> : <button className={i ? 'quiet big' : 'solid big'} onClick={() => alone(l)}>{l.whole ? 'Do a whole problem alone' : `Do line ${lineOf(sheet, l.move)} alone`}</button>}
              </li>
            ))}
          </ul>
        )}
        {!next && !owed.length && !readOnly && after && (
          <>
            <button className="solid big" onClick={after.go}>{after.label}</button>
            <p className="fine upcoming">{after.text ? <>{after.count}. Next: {written(after.text)}</> : after.count}</p>
          </>
        )}
        {!next && !owed.length && !readOnly && !after && <button className="solid big" onClick={newPage}>Start a new problem</button>}
        {!readOnly && !lifted && sheet.checks?.at(-1)?.ok !== false && <button className={!next && !owed.length && !sheet.checks?.length ? 'quiet big' : 'quiet'} onClick={() => check()}>{sheet.checks?.length ? 'Another check' : 'Check I get it'}</button>}
        {lifted && <button className="quiet" onClick={() => update((s) => ({ ...s, lifted: false }))}>Put the ink back</button>}
        {sheet.entries.length > 1 && !lifted && upTo !== -1 && <button className="quiet" onClick={() => setUpTo(upTo === null || upTo >= sheet.entries.length ? 0 : null)}>{upTo !== null && upTo < sheet.entries.length ? 'Stop the replay' : 'Replay this page'}</button>}
      </aside>
      {paste && (
        <PasteBox
          close={(lines) => {
            setPaste(false)
            const seen = lines.flatMap((l) => (l.mark.status === 'ok' && l.mark.move ? [l.mark.move, ...(l.mark.also ?? [])] : []))
            if (seen.length) update((s) => ({ ...s, shown: [...new Set([...(s.shown ?? []), ...seen])] }))
          }}
          read={(text) => readAnswer(page, text)}
          have={doneMoves(sheet)}
          show={(text) => <Ink text={text} page={page} />}
          keep={(lines, told) => {
            setPaste(false)
            const have = doneMoves(sheet)
            const wrong = lines.some((l) => l.mark.status === 'no')
            const good = lines.filter((l) => l.mark.status !== 'no' && !(l.mark.move && have.includes(l.mark.move)))
            const drew = told && page.figure?.kind === 'triangle' && !have.includes('draw')
            const extra = unshown([...good.map((l) => l.mark), ...(drew ? [{ status: 'ok' as const, note: '', move: 'draw' }] : [])], 'paste', wrong)
            const snap = drew ? tutorStroke(page) : undefined
            const strokes = snap ? [entry({ by: 'paste', kind: 'stroke', text: page.moves[0].name, pts: snap, snap, status: 'ok', move: 'draw' })] : []
            // A step that was left out goes right in front of the first line that comes after it.
            const place = (m?: string) => page.moves.findIndex((x) => x.id === m)
            const rows = good.map((l) => entry({ by: 'paste', text: l.text, status: l.mark.status as 'ok', move: l.mark.move }))
            for (const e of extra) {
              const at = rows.findIndex((r) => place(r.move) > place(e.move))
              rows.splice(at < 0 ? rows.length : at, 0, e)
            }
            add([...strokes, ...rows], (b) =>
              [...(drew ? ['draw'] : []), ...extra.flatMap((e) => e.move ?? []), ...good.flatMap((l) => l.mark.move ?? [])].reduce((x, m) => borrow(x, sheet, m, 'ink', 'paste', undefined, full(good.map((l) => l.mark))), b),
            )
            setNote(leans(extra.length, wrong))
          }}
        />
      )}
    </div>
  )
}

function PasteBox({ close, read, have, show, keep }: { have: string[]; close: (lines: ReturnType<typeof readAnswer>['lines']) => void; read: (t: string) => ReturnType<typeof readAnswer>; show: (t: string) => React.ReactNode; keep: (l: ReturnType<typeof readAnswer>['lines'], told: boolean) => void }) {
  const [text, setText] = useState('')
  const got = useMemo(() => read(text), [text]) // eslint-disable-line
  const wrong = got.lines.filter((l) => l.mark.status === 'no').length
  // Some lines are cut out of a longer sentence. Those are shown, but not judged and not kept.
  const checked = got.lines.filter((l) => l.mark.status !== 'huh')
  const mine = (l: (typeof got.lines)[number]) => l.mark.status !== 'no' && !!l.mark.move && have.includes(l.mark.move)
  const fresh = checked.filter((l) => l.mark.status !== 'no' && !mine(l)).length
  return (
    <Dialog title="Paste an answer you were given" close={() => close(got.lines)}>
      <p>It can be from a chatbot, a friend or an answer key. I’ll check every line, then put it on your page in red, because you didn’t write it.</p>
      <textarea autoFocus rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-label="The answer you were given" placeholder={'h^2 + 5^2 = 13^2\nh = 12\nA = 60'} />
      {text.trim() && !got.lines.length && <p className="note bad">I can’t find any maths to check in there. I’m looking for lines with an equals sign.</p>}
      <ol className="pasted">
        {got.lines.map((l, i) => (
          <li key={i} className={l.mark.status === 'no' ? 'wrong' : ''}>
            <span className="lent">{show(l.text)}</span>
            <small>{l.mark.status === 'no' ? `Wrong. ${l.mark.note}` : l.mark.status === 'huh' ? 'Not checked. I couldn’t make sense of the words around it.' : mine(l) ? 'True, and you already did this step' : 'True'}</small>
          </li>
        ))}
      </ol>
      {checked.length > 0 && wrong === checked.length && <p className="note bad">Every line here is wrong, so there’s nothing worth putting on your page.</p>}
      {checked.length > wrong && !fresh && <><p className="note">There’s nothing to borrow here. You already did {checked.length - wrong === 1 ? 'the step that’s true' : 'every step that’s true'}, so your page stays in your own ink.</p><button className="solid big" onClick={() => close([])}>Back to my page</button></>}
      {fresh > 0 && <button className="solid big" onClick={() => keep(checked, got.idea)}>{wrong ? `Leave out ${wrong} wrong ${wrong === 1 ? 'line' : 'lines'} and put the rest in red` : 'Put it on my page in red'}</button>}
    </Dialog>
  )
}
