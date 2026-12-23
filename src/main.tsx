import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/libre-franklin'
import '@fontsource-variable/besley'
import '@fontsource/mynerve/400.css'
import '@fontsource-variable/caveat'
import './style.css'
import { fresh, starters } from './pages.ts'
import { alike, exampleBook, isDue, load, loansOn, newSheet, paid, save, standing, unpack } from './book.ts'
import { readGuide } from './bring.ts'
import type { Book, Loan } from './book.ts'
import type { Ref } from './pages.ts'
import { SheetView } from './Sheet.tsx'
import { Alone } from './Alone.tsx'
import { LoanCard } from './Card.tsx'
import { NewProblem } from './New.tsx'
import { ExamPrep } from './Exam.tsx'
import { Sidebar, Toast } from './Sidebar.tsx'
import type { View } from './Sidebar.tsx'
import { drop, titleOf, undo, untouched } from './threads.ts'
import type { Gone } from './threads.ts'

const shared = location.hash.startsWith('#page=') ? unpack(location.hash.slice(6)) : null

function App() {
  const [book, setBook] = useState<Book>(() => shared ?? load(starters[0]))
  // Someone new lands where they can type, with the idea shown underneath. After that, the last thread opens.
  const [view, setView] = useState<View>(() => (!shared && book.sheets.every((s) => untouched(book, s)) && !book.guides?.length ? 'new' : 'thread'))
  const [test, setTest] = useState<string | null>(null)
  const [list, setList] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [over, setOver] = useState(false)
  const [gone, setGone] = useState<Gone | null>(null)
  const [demo, setDemo] = useState<Book | null>(null)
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
  const take = (ref: Ref, built?: boolean) => {
    // The same problem on a clean page would let borrowed ink be copied in blue.
    const owed = book.sheets.find((x) => alike(x.ref, ref) && loansOn(book, x).some((l) => !paid(l)))
    if (owed) {
      setAgain(owed.id)
      return show(owed.id)
    }
    // A question of the student's own homework opens again as it was left.
    const mine = !built && book.sheets.find((x) => alike(x.ref, ref) && x.entries.length)
    if (mine) return show(mine.id)
    // One of the built-in problems comes with new numbers the second time.
    const had = book.sheets.some((x) => alike(x.ref, ref) && (x.entries.length || loansOn(book, x).length))
    const s = newSheet(had && built ? fresh(ref, Date.now() % 9973) : ref)
    // An untouched page is replaced, so the list only holds pages with work on them.
    setBook((b) => ({ ...b, open: s.id, sheets: [...b.sheets.filter((x) => x.entries.length || x.nudges.length || loansOn(b, x).length), s] }))
    setView('thread')
  }
  // What is left of the worksheet this problem came from, in its own order.
  const asked = useMemo(() => (book.guides ?? []).map((g) => readGuide(g.text).filter((f) => f.ref)).find((list) => list.some((f) => alike(f.ref!, sheet.ref))) ?? [], [book.guides, sheet.ref])
  const left = asked.filter((f) => standing(book, f.ref!) === 'new')
  const after = asked.length > 1 && left[0] ? { text: left[0].text, count: `${asked.length - left.length} of ${asked.length} opened`, go: () => take(left[0].ref!) } : undefined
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
  // The Back button closes whatever is open on top of the page, instead of leaving the app.
  const away = !!loan || view !== 'thread' || !!demo
  useEffect(() => {
    if (away && !history.state?.in) history.pushState({ in: true }, '')
    else if (!away && history.state?.in) history.back()
  }, [away])
  useEffect(() => {
    const back = () => {
      if (history.state?.in) return
      setTest(null)
      setDemo(null)
      setView('thread')
    }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  return (
    <div className={alonePage ? 'shell focus' : 'shell'}>
      {!alonePage && (
        <Sidebar
          book={book}
          view={view}
          waiting={open}
          go={setView}
          open={show}
          edit={setBook}
          remove={remove}
          out={list}
          close={closeList}
        />
      )}
      <div className="stage">
      <header className="top">
        {!alonePage && <button className="menu" onClick={() => setList(true)}>Threads{open > 0 && <b>{open}</b>}</button>}
        <button className="brand" onClick={() => { setTest(null); setDemo(null); setView('thread') }} aria-label="Borrowed Ink, back to my work">
          <span className="b-lent">Borrowed</span> <span className="b-you">Ink</span>
        </button>
        {shared ? <p className="shared">A page shared with you</p> : (
          <nav>
            {loan ? <button onClick={() => leave(loan.sheet)}>Leave the exam book</button> : demo ? null : <button onClick={() => setView('new')}>New problem</button>}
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
        <NewProblem book={book} edit={setBook} take={take} dropped={file} taken={() => setFile(null)} example={() => setDemo(exampleBook())} />
      ) : view === 'exam' ? (
        <ExamPrep book={book} edit={setBook} take={take} alone={alone} add={() => setView('new')} />
      ) : view === 'card' ? (
        <LoanCard book={book} alone={alone} open={show} close={() => setView('thread')} />
      ) : (
        <main><SheetView key={sheet.id} book={book} sheet={sheet} edit={setBook} alone={shared ? undefined : alone} newPage={() => setView('new')} after={after} example={shared || book.loans.length ? undefined : () => setDemo(exampleBook())} readOnly={!!shared} /></main>
      )}
      </div>
      {over && <div className="drop-here"><p>Drop it here and I’ll read it</p></div>}
      {gone && <Toast text={gone.loans.length ? `Deleted “${titleOf(gone.sheet)}”, along with ${gone.loans.length === 1 ? 'the step you borrowed' : `the ${gone.loans.length} steps you borrowed`} there.` : `Deleted “${titleOf(gone.sheet)}”.`} act="Undo" press={() => { setBook((b) => undo(b, gone)); setGone(null); setView('thread') }} done={() => setGone(null)} />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
