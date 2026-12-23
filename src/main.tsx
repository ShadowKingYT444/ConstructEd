import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/libre-franklin'
import '@fontsource-variable/besley'
import '@fontsource/mynerve/400.css'
import '@fontsource-variable/caveat'
import './style.css'
import { build, fresh, starters } from './pages.ts'
import { alike, exampleBook, isDue, load, loansOn, newSheet, paid, save, standing, unpack } from './book.ts'
import { readGuide } from './bring.ts'
import type { Book, Loan } from './book.ts'
import type { Ref } from './pages.ts'
import { SheetView } from './Sheet.tsx'
import { Alone } from './Alone.tsx'
import { Bring, LoanCard } from './Card.tsx'

const shared = location.hash.startsWith('#page=') ? unpack(location.hash.slice(6)) : null

function App() {
  const [book, setBook] = useState<Book>(() => shared ?? load(starters[0]))
  const [view, setView] = useState<'page' | 'card'>('page')
  const [test, setTest] = useState<string | null>(null)
  const [bring, setBring] = useState(false)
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
    setView('page')
  }
  const take = (ref: Ref, built?: boolean) => {
    setBring(false)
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
    setView('page')
  }
  // What is left of the worksheet, in its own order.
  const asked = useMemo(() => (book.guide ? readGuide(book.guide.text).filter((f) => f.ref) : []), [book.guide])
  const left = asked.filter((f) => standing(book, f.ref!) === 'new')
  const after = asked.length > 1 && left[0] ? { text: left[0].text, count: `${asked.length - left.length} of ${asked.length} opened`, go: () => take(left[0].ref!) } : undefined
  // The Back button closes whatever is open on top of the page, instead of leaving the app.
  const away = !!loan || view === 'card' || bring || !!demo
  useEffect(() => {
    if (away && !history.state?.in) history.pushState({ in: true }, '')
    else if (!away && history.state?.in) history.back()
  }, [away])
  useEffect(() => {
    const back = () => {
      if (history.state?.in) return
      setTest(null)
      setBring(false)
      setDemo(null)
      setView('page')
    }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  return (
    <>
      <header className="top">
        <button className="brand" onClick={() => { setTest(null); setDemo(null); setView('page') }} aria-label="Borrowed Ink, back to my page">
          <span className="b-lent">Borrowed</span> <span className="b-you">Ink</span>
        </button>
        <p className="line-1">Every hint is a loan. Pay it back by doing that step alone.</p>
        {shared ? <p className="shared">A page shared with you</p> : (
          <nav>
            {!loan && !demo && book.sheets.length > 1 && view === 'page' && (
              <select value={sheet.id} onChange={(e) => show(e.target.value)} aria-label="Open one of my pages">
                {book.sheets.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {build(s.ref).title}</option>)}
              </select>
            )}
            {loan && <button onClick={() => leave(loan.sheet)}>Leave the exam book</button>}
            {!loan && !demo && <button onClick={() => setBring(true)}>New page</button>}
            {!loan && !demo && <button className="card-tab" onClick={() => setView(view === 'card' ? 'page' : 'card')} aria-pressed={view === 'card'}>Loan card{open > 0 && <b>{open}</b>}</button>}
          </nav>
        )}
      </header>
      {due > 0 && !loan && !demo && !shared && view === 'page' && (
        <div className="example came-back"><p><b>{due === 1 ? 'A step you paid back is up for a check.' : `${due} steps you paid back are up for a check.`}</b> Can you still do {due === 1 ? 'it' : 'them'} alone?</p><button className="solid" onClick={() => setView('card')}>Open the loan card</button></div>
      )}
      {again === sheet.id && !loan && !demo && view === 'page' && (
        <div className="example came-back"><p><b>You already have this problem.</b> A step on it is still borrowed, so here is your page as you left it.</p><button className="quiet" onClick={() => setAgain('')}>OK</button></div>
      )}
      {!kept && <p className="warn">This browser is not saving your pages. They will be gone when you close it.</p>}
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
              {back ? <><b>That is the whole idea.</b> You did the missing step with no help, so the page stands again. Your own pages work the same way.</>
              : demo.sheets[0].lifted ? <><b>One borrowed line was holding up two of yours.</b> Now do that step yourself, on new numbers.</>
              : <><b>An example written by the app.</b> Two lines are blue, one is borrowed. Lift the red ink and watch the blue lines.</>}
            </p>
            <button className={back ? 'solid' : 'quiet'} onClick={() => setDemo(null)}>Now let me try</button>
          </div>
          <SheetView book={demo} sheet={demo.sheets[0]} edit={(f) => setDemo((d) => d && f(d))} alone={alone} newPage={() => {}} readOnly />
        </main>
      ) : view === 'card' ? (
        <LoanCard book={book} alone={alone} open={show} close={() => setView('page')} />
      ) : (
        <main><SheetView key={sheet.id} book={book} sheet={sheet} edit={setBook} alone={shared ? undefined : alone} newPage={() => setBring(true)} after={after} example={shared || book.loans.length ? undefined : () => setDemo(exampleBook())} readOnly={!!shared} /></main>
      )}
      {bring && (
        <Bring
          close={() => setBring(false)}
          book={book}
          keep={(guide) => setBook((b) => ({ ...b, guide }))}
          take={take}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
