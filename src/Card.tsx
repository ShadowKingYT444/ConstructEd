import { useState } from 'react'
import { build } from './pages.ts'
import { date, doneMoves, dueText, isDue, lineOf, pack, paid } from './book.ts'
import type { Book, Loan } from './book.ts'
import { titleOf } from './threads.ts'

/** Everything borrowed, on one library card. Only things that happened are on it. */

export function LoanCard({ book, alone, open, close }: { book: Book; alone: (l: Loan) => void; open: (id: string) => void; close: () => void }) {
  const [copied, setCopied] = useState(false)
  const own = book.sheets.reduce((n, s) => n + doneMoves(s).filter((m) => !book.loans.some((l) => l.sheet === s.id && l.move === m)).length, 0)
  const tried = book.loans.filter((l) => l.tries.length)
  const first = tried.filter((l) => l.tries[0].ok).length
  const loans = [...book.loans].sort((a, b) => Number(paid(a)) - Number(paid(b)) || b.t - a.t)
  const share = () => {
    const s = book.sheets.find((x) => x.id === book.open)!
    void navigator.clipboard.writeText(`${location.href.split('#')[0]}#page=${pack(book, s)}`).then(() => setCopied(true))
  }
  return (
    <main className="card-view">
      <article className="loan-card">
        <header>
          <h1>Loan card</h1>
          <p>These are the steps you had help with. Do one alone to pay it back. It comes back later with new numbers, to make sure it stuck.</p>
        </header>
        {!loans.length ? (
          <p className="empty">Nothing borrowed yet. When you get help with a step, it goes on this card until you can do it yourself.</p>
        ) : (
          <table>
            <thead><tr><th>Step</th><th>Where it stands</th><th><span className="sr">Action</span></th></tr></thead>
            <tbody>
              {loans.map((l) => {
                const page = build(l.ref)
                const from = book.sheets.find((s) => s.id === l.sheet)
                const at = from ? lineOf(from, l.move) : 0
                return (
                  <tr key={l.id} className={paid(l) ? 'is-paid' : ''}>
                    <td><b>{l.whole ? 'The whole problem' : at ? `Line ${at}` : 'One step'}</b><button className="link" onClick={() => open(l.sheet)}>{from ? titleOf(from) : page.title}, {date(l.t)}</button></td>
                    <td>
                      {!paid(l) ? <span className="stamp small open">On loan</span> : isDue(l) ? <><span className="stamp small open">Check again</span> You’ve done this before. Still got it?</> : <><span className="stamp small">Paid back</span> {`Comes back ${dueText(l.due)}`}</>}
                      {l.tries.length > 0 && <span className="tries" aria-label="Your tries alone">{l.tries.map((t, i) => <i key={i} className={t.ok ? 'hit' : 'out'} title={`${date(t.t)}: ${t.ok ? 'done alone' : t.note}`}>{t.ok ? '✓' : '✗'}</i>)}</span>}
                    </td>
                    <td><button className={paid(l) && !isDue(l) ? 'quiet' : 'solid'} onClick={() => alone(l)}>{!paid(l) ? 'Do it alone' : isDue(l) ? 'Check again' : 'Practise early'}</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        <p className="sum">You’ve written {own === 1 ? '1 step' : `${own} steps`} yourself and borrowed {book.loans.length}.{tried.length ? ` You got ${first} of ${tried.length} right on the first try alone.` : ''}</p>
        <footer>
          <button className="solid" onClick={close}>Back to my page</button>
          <button className="quiet" onClick={share}>{copied ? 'Link copied' : `Copy a tutor link to “${build(book.sheets.find((x) => x.id === book.open)!.ref).title}”`}</button>
        </footer>
      </article>
    </main>
  )
}
