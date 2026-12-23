import { printed } from './rows.ts'
import { useState } from 'react'
import { build, starters } from './pages.ts'
import type { Ref } from './pages.ts'
import { equationRef, readGuide } from './bring.ts'
import type { Found } from './bring.ts'
import { date, doneMoves, dueText, isDue, lineOf, pack, paid, standing } from './book.ts'
import type { Book, Guide, Loan } from './book.ts'
import { Dialog, written } from './Bits.tsx'

/** Everything borrowed, on one library card. Only things that happened are on it. */
/** x^2 as it looks on paper. Only a minus that stands in a sum is changed, so words such as x-axis stay. */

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
          <p>A step stays on loan until you have done it alone. After that it comes back on a later day, in a new setting or with new numbers. Open a step to see what it was. The name alone can give it away.</p>
        </header>
        {!loans.length ? (
          <p className="empty">Nothing borrowed yet. When someone writes a step for you, it is listed here until you can do it yourself.</p>
        ) : (
          <table>
            <thead><tr><th>Borrowed step</th><th>Lent by</th><th>Attempts alone</th><th>Next check</th><th><span className="sr">Action</span></th></tr></thead>
            <tbody>
              {loans.map((l) => {
                const page = build(l.ref)
                const from = book.sheets.find((s) => s.id === l.sheet)
                const at = from ? lineOf(from, l.move) : 0
                return (
                  <tr key={l.id} className={paid(l) ? 'is-paid' : ''}>
                    <td><details><summary>{at ? `Line ${at}` : 'One step'}</summary>{l.whole ? 'The whole problem, because a full answer was pasted.' : page.moves.find((m) => m.id === l.move)!.name}</details><button className="link" onClick={() => open(l.sheet)}>{page.title}, {date(l.t)}</button></td>
                    <td data-th="Lent by">{{ tutor: 'Tutor', paste: 'Pasted answer', helper: 'Someone with the pen' }[l.from]}{l.level === 'idea' ? ' (idea only)' : ''}</td>
                    <td data-th="Attempts alone">{l.tries.length ? <span className="tries">{l.tries.map((t, i) => <i key={i} className={t.ok ? 'hit' : 'out'} title={`${date(t.t)}: ${t.ok ? 'done alone' : t.note}`}>{t.ok ? '✓' : '✗'}</i>)}</span> : 'none yet'}</td>
                    <td data-th="Next check">{!paid(l) ? <span className="stamp small open">On loan</span> : isDue(l) ? <><span className="stamp small open">Check again</span> Done alone before. Still yours?</> : <><span className="stamp small">Paid back</span> {`Comes back ${dueText(l.due)}`}</>}</td>
                    <td><button className={paid(l) && !isDue(l) ? 'quiet' : 'solid'} onClick={() => alone(l)}>{!paid(l) ? 'Do it alone' : isDue(l) ? 'Check again' : 'Practise early'}</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        <dl className="counts">
          <div><dt>Steps you wrote yourself</dt><dd>{own}</dd></div>
          <div><dt>Steps borrowed</dt><dd>{book.loans.length}</dd></div>
          <div><dt>Done alone on the first try</dt><dd>{tried.length ? `${first} of ${tried.length}` : 'not tried yet'}</dd></div>
        </dl>
        <footer>
          <button className="solid" onClick={close}>Back to my page</button>
          <button className="quiet" onClick={share}>{copied ? 'Link copied' : `Copy a tutor link to “${build(book.sheets.find((x) => x.id === book.open)!.ref).title}”`}</button>
          <button className="quiet" onClick={() => window.print()}>Print</button>
        </footer>
      </article>
    </main>
  )
}

async function fileText(file: File) {
  if (!/pdf$/i.test(file.type || file.name)) return (await file.text()).slice(0, 80_000)
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
  const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise
  let text = ''
  for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
    text += printed((await (await doc.getPage(n)).getTextContent()).items.filter((x) => 'str' in x))
    text += '\n'
  }
  return text
}

/** Where a built-in problem stands in the list. */
const shelf = (r: Ref) => { const s = build(r).subject; return s === 'Trigonometry' ? 'Geometry' : /Word|Fractions/.test(s) ? 'Numbers' : s }

const stands = { new: '', started: 'Started', 'on loan': 'On loan', finished: '✓ Finished' }

export function Bring({ book, keep, close, take }: { book: Book; keep: (guide?: Guide) => void; close: () => void; take: (ref: Ref, built?: boolean) => void }) {
  const [text, setText] = useState(book.guide?.text ?? '')
  const [name, setName] = useState(book.guide?.name ?? '')
  // The worksheet stays on this device, so the next question does not have to be pasted again.
  const change = (next: string, from = name) => {
    setText(next)
    keep(next.trim() ? { name: from, text: next.slice(0, 40_000) } : undefined)
    if (!next.trim()) setName('')
  }
  const [error, setError] = useState('')
  const one = text.trim() && !text.trim().includes('\n') ? equationRef(text) : null
  const found: Found[] = one?.ref ? [{ text: text.trim(), ref: one.ref }] : readGuide(text)
  const good = found.filter((f) => f.ref)
  const bad = found.filter((f) => !f.ref)
  const load = (file?: File) => {
    if (!file) return
    setError('')
    setName(file.name)
    fileText(file).then((t) => (t.trim() ? change(t, file.name) : setError('This file has no text in it. If it is a scan, type one of its problems instead.'))).catch(() => setError('I could not open this file. PDF and plain text files work.'))
  }
  return (
    <Dialog title="Start a new page" close={close}>
      <div className="bring">
        <section onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]) }}>
          <h3>Bring your own homework</h3>
          <textarea rows={5} value={text} onChange={(e) => change(e.target.value)} aria-label="Type or paste problems" placeholder={'4(x + 3) = 2x + 20\nA ball is kicked at 18 m/s at 50°. How long is it in the air?'} />
          <div className="source">
            <label className="file">
              <input type="file" accept=".pdf,.txt,.md,.csv,application/pdf,text/*" onChange={(e) => load(e.target.files?.[0])} />
              {name || 'Open a study guide (PDF or text)'}
            </label>
            {text.trim() ? <button className="link" onClick={() => change('')}>Clear this worksheet</button> : null}
          </div>
          <p className="fine">Files are read in this browser and never uploaded.</p>
          {!text.trim() && <p className="reads"><b>It can check</b> equations, inequalities, pairs of equations, lines, quadratics, expanding, factoring, fractions, sale prices, triangles, areas, volumes, speed, density, force, voltage, launches, slopes and tangents. Anything else is listed with the reason.</p>}
          {error && <p className="note bad">{error}</p>}
          {text.trim() && !found.length && <p className="note bad">I found no problem in this that I can check. Try one equation with an x in it.</p>}
          {good.length > 0 && <h4>{good.length} {good.length === 1 ? 'problem' : 'problems'} I can check</h4>}
          <ul className="found">{good.map((f) => <li key={f.text}><button onClick={() => take(f.ref!)}><span>{written(f.text)}{/^(formula|launch|percent|ladder|right|triangle|tangent|slope)$/.test(f.ref!.family) && <em>I read this as: {build(f.ref!).prompt}</em>}</span><small className={standing(book, f.ref!) === 'on loan' ? 'owing' : undefined}>{stands[standing(book, f.ref!)] || build(f.ref!).subject}</small></button></li>)}</ul>
          {bad.length > 0 && <details open><summary>{bad.length} I cannot check</summary><ul className="refused">{bad.map((f) => <li key={f.text}><span>{written(f.text)}</span><small>{f.why}</small></li>)}</ul></details>}
        </section>
        <section>
          <h3>Or take one of these</h3>
          <div className="found kinds">
            {[...new Set(starters.map(shelf))].map((name) => (
              <div key={name}>
                <h4>{name}</h4>
                <p>{starters.filter((r) => shelf(r) === name).map((r) => <button key={build(r).title} onClick={() => take(r, true)}>{build(r).title}</button>)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Dialog>
  )
}
