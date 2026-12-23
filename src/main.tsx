import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/libre-franklin'
import '@fontsource-variable/besley'
import '@fontsource/mynerve/400.css'
import '@fontsource-variable/caveat'
import './style.css'
import { build, starters } from './pages.ts'
import { isDue, load, loansOn, newSheet, paid, save, unpack } from './book.ts'
import type { Book, Loan } from './book.ts'
import { SheetView } from './Sheet.tsx'
import { Alone } from './Alone.tsx'
import { Bring, LoanCard } from './Card.tsx'

const shared = location.hash.startsWith('#page=') ? unpack(location.hash.slice(6)) : null

function App() {
  const [book, setBook] = useState<Book>(() => shared ?? load(starters[0]))
  const [view, setView] = useState<'page' | 'card'>('page')
  const [test, setTest] = useState<string | null>(null)
  const [bring, setBring] = useState(false)
  const [kept, setKept] = useState(true)
  useEffect(() => {
    if (!shared) setKept(save(book))
  }, [book])

  const sheet = book.sheets.find((s) => s.id === book.open)!
  const loan = book.loans.find((l) => l.id === test)
  const open = book.loans.filter((l) => !paid(l) || isDue(l)).length
  const alone = (l: Loan) => {
    setTest(l.id)
    window.scrollTo(0, 0)
  }
  const show = (id: string) => {
    setBook((b) => ({ ...b, open: id }))
    setView('page')
  }
  return (
    <>
      <header className="top">
        <button className="brand" onClick={() => { setTest(null); setView('page') }} aria-label="Borrowed Ink, back to my page">
          <span className="b-lent">Borrowed</span> <span className="b-you">Ink</span>
        </button>
        <p className="line-1">Every hint is a loan. Pay it back by doing that step alone.</p>
        {shared ? <p className="shared">A page shared with you</p> : (
          <nav>
            {!loan && book.sheets.length > 1 && view === 'page' && (
              <select value={sheet.id} onChange={(e) => show(e.target.value)} aria-label="Open one of my pages">
                {book.sheets.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {build(s.ref).title}</option>)}
              </select>
            )}
            {loan && <button onClick={() => { setTest(null); show(loan.sheet) }}>Leave the exam book</button>}
            {!loan && <button onClick={() => setBring(true)}>New page</button>}
            {!loan && <button className="card-tab" onClick={() => setView(view === 'card' ? 'page' : 'card')} aria-pressed={view === 'card'}>Loan card{open > 0 && <b>{open}</b>}</button>}
          </nav>
        )}
      </header>
      {!kept && <p className="warn">This browser is not saving your pages. They will be gone when you close it.</p>}
      {loan ? (
        <Alone
          key={loan.id}
          loan={loan}
          save={(l) => setBook((b) => ({ ...b, loans: b.loans.map((x) => (x.id === l.id ? l : x)) }))}
          leave={() => { setTest(null); show(loan.sheet); window.scrollTo(0, 0) }}
        />
      ) : view === 'card' ? (
        <LoanCard book={book} alone={alone} open={show} close={() => setView('page')} />
      ) : (
        <main><SheetView key={sheet.id} book={book} sheet={sheet} edit={setBook} alone={alone} newPage={() => setBring(true)} readOnly={!!shared} /></main>
      )}
      {bring && (
        <Bring
          close={() => setBring(false)}
          take={(ref) => {
            const s = newSheet(ref)
            // An untouched page is replaced, so the list only holds pages with work on them.
            setBook((b) => ({ ...b, open: s.id, sheets: [...b.sheets.filter((x) => x.entries.length || x.nudges.length || loansOn(b, x).length), s] }))
            setBring(false)
            setView('page')
          }}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
