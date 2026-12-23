import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/libre-franklin'
import '@fontsource-variable/besley'
import '@fontsource/mynerve/400.css'
import '@fontsource-variable/caveat'
import './style.css'
import { build, fresh, starters } from './pages.ts'
import { uid, alike, exampleBook, isDue, load, loansOn, newSheet, paid, save, standing, unpack } from './book.ts'
import { readGuide } from './bring.ts'
import type { Book, Loan } from './book.ts'
import type { Ref } from './pages.ts'
import { SheetView } from './Sheet.tsx'
import { Alone } from './Alone.tsx'
import { LoanCard } from './Card.tsx'
import { NewProblem } from './New.tsx'
import { ExamPrep } from './Exam.tsx'
import { Sidebar, Toast } from './Sidebar.tsx'
import { drop, titleOf, undo, untouched } from './threads.ts'
import { address, onTop, placeOf } from './where.ts'
import type { View } from './where.ts'
import { nextUp } from './next.ts'
import { NotesView } from './Notes.tsx'
import type { Notes } from './notes.ts'
import { plan, topicOf } from './exam.ts'
import type { Task } from './exam.ts'
import type { Gone } from './threads.ts'

const shared = location.hash.startsWith('#page=') ? unpack(location.hash.slice(6)) : null

function App() {
  const [first] = useState(() => placeOf(location.hash))
  const [book, setBook] = useState<Book>(() => {
    if (shared) return shared
    const b = load(starters[0])
    const id = first.thread ?? b.loans.find((l) => l.id === first.loan)?.sheet
    return b.sheets.some((s) => s.id === id) ? { ...b, open: id! } : b
  })
  // Without an address the app opens where a new problem starts, with what to do next above it.
  const [view, setView] = useState<View>(() => (shared || (first.view === 'thread' && book.open === (first.thread ?? book.loans.find((l) => l.id === first.loan)?.sheet)) ? 'thread' : first.view === 'thread' || (first.view === 'notes' && !book.notes?.some((n) => n.id === first.notes)) ? 'new' : first.view))
  const [test, setTest] = useState<string | null>(() => (book.loans.some((l) => l.id === first.loan) ? first.loan! : null))
  const [mock, setMock] = useState(first.test ?? '')
  const [set, setSet] = useState(first.notes ?? '')
  const [list, setList] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [over, setOver] = useState(false)
  const [gone, setGone] = useState<Gone | null>(null)
  const [lost, setLost] = useState<Notes | null>(null)
  const [demo, setDemo] = useState<Book | null>(() => (first.example ? exampleBook() : null))
  const [kept, setKept] = useState(true)
  const [again, setAgain] = useState('')
  useEffect(() => {
    if (!shared) setKept(save(book))
  }, [book])

  const leave = (sheetId: string) => {
    setTest(null)
    if (!demo) show(sheetId)
    scrollTo(0, 0)
  }

  const sheet = book.sheets.find((s) => s.id === book.open)!
  const loan = (demo ?? book).loans.find((l) => l.id === test)
  const back = demo && paid(demo.loans[0])
  const open = book.loans.filter((l) => !paid(l) || isDue(l)).length
  const due = book.loans.filter((l) => isDue(l)).length
  const alone = (l: Loan) => {
    setTest(l.id)
    window.scrollTo(0, 0)
  }
  const show = (id: string) => {
    setBook((b) => ({ ...b, open: id }))
    setView('thread')
  }
  const go = (v: View) => {
    setMock('')
    setView(v)
    scrollTo(0, 0)
  }
  const [spot, setSpot] = useState('')
  const learn = (id: string, point = '') => { setSet(id); setSpot(point); go('notes') }
  const work = () => go(untouched(book, sheet) ? 'new' : 'thread')
  const take = (ref: Ref, built?: boolean, via?: string, words?: string) => {
    const from = (id: string) => via && setBook((b) => ({ ...b, sheets: b.sheets.map((x) => (x.id === id ? { ...x, via } : x)) }))
    // The same problem on a clean page would let borrowed ink be copied in blue.
    const owed = book.sheets.find((x) => alike(x.ref, ref) && loansOn(book, x).some((l) => !paid(l)))
    if (owed) {
      setAgain(owed.id)
      from(owed.id)
      return show(owed.id)
    }
    // A question of the student's own homework opens again as it was left.
    const mine = !built && book.sheets.find((x) => alike(x.ref, ref) && x.entries.length)
    if (mine) {
      from(mine.id)
      return show(mine.id)
    }
    // One of the built-in problems comes with new numbers the second time.
    const had = book.sheets.some((x) => alike(x.ref, ref) && (x.entries.length || loansOn(book, x).length))
    const s = { ...newSheet(had && built ? fresh(ref, Date.now() % 9973) : ref), via, words: words?.trim().slice(0, 400) }
    // An untouched page is replaced, so the list only holds pages with work on them.
    setBook((b) => ({ ...b, open: s.id, sheets: [...b.sheets.filter((x) => x.entries.length || x.nudges.length || loansOn(b, x).length), s] }))
    setView('thread')
    scrollTo(0, 0)
  }
  const doTask = (t: Task) => {
    if (t.loan) {
      const id = t.loan.sheet
      setBook((b) => ({ ...b, sheets: b.sheets.map((x) => (x.id === id ? { ...x, via: 'plan' } : x)) }))
      return alone(t.loan)
    }
    if (t.topic) return take(t.topic.ref, true, 'plan')
    if (t.notes) return learn(t.notes, t.point)
    go('exam')
  }
  // What is left of the worksheet this problem came from, in its own order.
  const asked = useMemo(() => (book.guides ?? []).map((g) => readGuide(g.text).filter((f) => f.ref)).find((list) => list.some((f) => alike(f.ref!, sheet.ref))) ?? [], [book.guides, sheet.ref])
  const left = asked.filter((f) => standing(book, f.ref!) === 'new')
  /** Where to go once this page is done: on with the practice test, the plan or the worksheet that it came from. */
  const onward = () => {
    const from = book.mocks?.find((m) => m.id === sheet.via)
    if (from) {
      const missed = from.items.filter((i) => !i.ok && standing(book, i.ref) !== 'finished' && !alike(i.ref, sheet.ref))
      if (missed[0]) return { label: 'Next one you missed', text: build(missed[0].ref).prompt, count: `${missed.length} still to work through`, go: () => take(missed[0].ref, false, from.id) }
      return { label: 'Back to your practice test', text: '', count: 'That was the last one you missed. Take a new test when you’re ready.', go: () => { go('exam'); setMock(from.id) } }
    }
    if (sheet.via === 'plan' && book.exam) {
      const todo = plan(book)[0].tasks.filter((t) => !t.done && t.loan?.sheet !== sheet.id && t.topic?.key !== topicOf(sheet.ref))
      if (todo[0]) return { label: 'Next in your plan', text: todo[0].text, count: `${todo.length} left for today`, go: () => doTask(todo[0]) }
      return { label: 'Back to your plan', text: '', count: 'That’s everything for today.', go: () => go('exam') }
    }
    if (asked.length > 1 && left[0]) return { label: 'Next on your worksheet', text: left[0].text, count: `${asked.length - left.length} of ${asked.length} opened`, go: () => take(left[0].ref!, false, undefined, left[0].text) }
  }
  const after = shared || demo ? undefined : onward()
  const closeList = useCallback(() => setList(false), [])
  const remove = (id: string) => {
    const out = drop(book, id, () => newSheet(starters[0]))
    setBook(out.book)
    setGone(out.gone)
  }
  // The exam book, the example and a shared page have nothing around them.
  const alonePage = !!loan || !!demo || !!shared
  // A file can be dropped anywhere in the app.
  useEffect(() => {
    if (alonePage) return
    let leave = 0
    const move = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      clearTimeout(leave)
      leave = window.setTimeout(() => setOver(false), 180)
      setOver(true)
    }
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.files.length) return
      e.preventDefault()
      setOver(false)
      setFile(e.dataTransfer.files[0])
      setView('new')
    }
    addEventListener('dragover', move)
    addEventListener('drop', drop)
    return () => { clearTimeout(leave); removeEventListener('dragover', move); removeEventListener('drop', drop) }
  }, [alonePage])
  const here = address({ view, notes: set, thread: sheet.id, test: mock || undefined, loan: test ?? undefined, example: !!demo })
  useEffect(() => {
    const now = address(placeOf(location.hash))
    if (shared || here === now) return
    history[onTop(now) && !onTop(here) ? 'replaceState' : 'pushState'](null, '', here === '#/' ? location.pathname + location.search : here)
  }, [here])
  useEffect(() => {
    if (shared) return
    const move = () => {
      // A link from a tutor holds a page of its own, so it opens like a new visit.
      if (location.hash.startsWith('#page=')) return location.reload()
      const to = placeOf(location.hash)
      setDemo((d) => (to.example ? (d ?? exampleBook()) : null))
      setTest(to.loan ?? null)
      setMock(to.test ?? '')
      setList(false)
      if (to.thread) setBook((b) => (b.sheets.some((s) => s.id === to.thread) ? { ...b, open: to.thread! } : b))
      if (to.notes) setSet(to.notes)
      setView(to.view)
    }
    addEventListener('popstate', move)
    return () => removeEventListener('popstate', move)
  }, [])
  return (
    <div className={alonePage ? 'shell focus' : 'shell'}>
      {!alonePage && (
        <Sidebar
          book={book}
          view={view}
          waiting={open}
          go={go}
          open={show}
          set={view === 'notes' ? set : ''}
          learn={(id) => learn(id)}
          forget={(id) => { const n = book.notes?.find((x) => x.id === id); setLost(n ?? null); setBook((b) => ({ ...b, notes: b.notes?.filter((x) => x.id !== id) })); if (set === id && view === 'notes') go('new') }}
          edit={setBook}
          remove={remove}
          out={list}
          close={closeList}
        />
      )}
      <div className="stage">
      <header className="top">
        {!alonePage && <button className="menu" onClick={() => setList(true)}>Threads{open > 0 && <b>{open}</b>}</button>}
        <button className="brand" onClick={() => { setTest(null); setDemo(null); go('new') }} aria-label="Borrowed Ink, start page">
          <span className="b-lent">Borrowed</span> <span className="b-you">Ink</span>
        </button>
        {shared ? <p className="shared">A page shared with you</p> : (
          <nav>
            {loan ? <button onClick={() => leave(loan.sheet)}>Leave the exam book</button> : demo ? null : <button onClick={() => go('new')}>New problem</button>}
          </nav>
        )}
      </header>
      {due > 0 && !loan && !demo && !shared && view === 'thread' && (
        <div className="example came-back"><p><b>{due === 1 ? 'It’s been a while since you did this step.' : `${due} steps are ready for another look.`}</b> Can you still do {due === 1 ? 'it' : 'them'} alone?</p><button className="solid" onClick={() => setView('card')}>Open the loan card</button></div>
      )}
      {again === sheet.id && !loan && !demo && view === 'thread' && (
        <div className="example came-back"><p><b>You’ve already started this one.</b> There’s still a borrowed step on it, so here it is the way you left it.</p><button className="quiet" onClick={() => setAgain('')}>OK</button></div>
      )}
      {!kept && <p className="warn">Heads up: this browser isn’t saving your work, so it’ll be gone when you close the tab.</p>}
      {loan ? (
        <Alone
          key={loan.id}
          loan={loan}
          save={(l) => {
            const put = (b: Book) => ({ ...b, loans: b.loans.map((x) => (x.id === l.id ? l : x)) })
            if (demo) setDemo(put(demo))
            else setBook(put)
          }}
          leave={() => leave(loan.sheet)}
          example={!!demo}
        />
      ) : demo ? (
        <main>
          <div className="example">
            <p>
              {back ? <><b>That’s the whole idea.</b> You did the missing step yourself, so the page holds together again. Your own problems work the same way.</>
              : demo.sheets[0].lifted ? <><b>One borrowed line was holding up two of yours.</b> Now do that step yourself, on new numbers.</>
              : <><b>Here’s an example.</b> The blue lines are the student’s, and the red one was written for them. Lift the red ink and watch what happens to the blue.</>}
            </p>
            <button className={back ? 'solid' : 'quiet'} onClick={() => setDemo(null)}>Now let me try</button>
          </div>
          <SheetView book={demo} sheet={demo.sheets[0]} edit={(f) => setDemo((d) => d && f(d))} alone={alone} newPage={() => {}} readOnly />
        </main>
      ) : view === 'new' ? (
        <NewProblem book={book} edit={setBook} take={take} next={nextUp(book)} learn={(name, points) => { const id = uid(); setBook((b) => ({ ...b, notes: [{ id, name, t: Date.now(), points }, ...(b.notes ?? [])].slice(0, 24) })); learn(id) }} follow={(n) => (n.loan ? alone(n.loan) : n.notes ? learn(n.notes) : n.thread ? show(n.thread) : go('exam'))} dropped={file} taken={() => setFile(null)} example={() => setDemo(exampleBook())} />
      ) : view === 'notes' && book.notes?.some((n) => n.id === set) ? (
        <NotesView
          key={set + spot}
          start={spot || undefined}
          notes={book.notes.find((n) => n.id === set)!}
          put={(n) => setBook((b) => ({ ...b, notes: b.notes?.map((x) => (x.id === n.id ? n : x)) }))}
          done={book.exam?.keys.includes(`notes.${set}`) ? { label: 'Back to my plan', go: () => go('exam') } : { label: 'Add it to my exam plan', go: () => { setBook((b) => (b.exam ? { ...b, exam: { ...b.exam, keys: [...b.exam.keys, `notes.${set}`] } } : b)); go('exam') } }}
          home={() => go('new')}
        />
      ) : view === 'exam' ? (
        <ExamPrep book={book} edit={setBook} take={take} doTask={doTask} open={mock} setOpen={(id) => { setMock(id); scrollTo(0, 0) }} />
      ) : view === 'card' ? (
        <LoanCard book={book} alone={alone} open={show} close={work} />
      ) : (
        <main><SheetView key={sheet.id} book={book} sheet={sheet} edit={setBook} alone={shared ? undefined : alone} newPage={() => go('new')} after={after} example={shared || book.loans.length ? undefined : () => setDemo(exampleBook())} readOnly={!!shared} /></main>
      )}
      </div>
      {over && <div className="drop-here"><p>Drop it here and I’ll read it</p></div>}
      {lost && <Toast text={`Deleted “${lost.name}”.`} act="Undo" press={() => { setBook((b) => ({ ...b, notes: [lost, ...(b.notes ?? [])] })); setLost(null) }} done={() => setLost(null)} />}
      {gone && <Toast text={gone.loans.length ? `Deleted “${titleOf(gone.sheet)}”, along with ${gone.loans.length === 1 ? 'the step you borrowed' : `the ${gone.loans.length} steps you borrowed`} there.` : `Deleted “${titleOf(gone.sheet)}”.`} act="Undo" press={() => { setBook((b) => undo(b, gone)); setGone(null); setView('thread') }} done={() => setGone(null)} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
