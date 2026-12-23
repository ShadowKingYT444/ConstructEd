// Exam prep: when the test is, what to do each day until then, and practice tests that code marks.
import { useRef, useState } from 'react'
import { build, starters } from './pages.ts'
import type { Ref } from './pages.ts'
import { standing, uid } from './book.ts'
import type { Book, Mock } from './book.ts'
import { judgeLine } from './check.ts'
import { readFile } from './files.ts'
import { problemsIn } from './New.tsx'
import { daysLeft, finish, makeMock, onTest, plan, topicOf, topics } from './exam.ts'
import type { Task } from './exam.ts'
import { Ink } from './Ink.tsx'
import { written } from './Bits.tsx'

type Props = { book: Book; edit: (f: (b: Book) => Book) => void; take: (ref: Ref, built?: boolean, via?: string) => void; doTask: (t: Task) => void; open: string; setOpen: (id: string) => void }
const pad = (n: number) => String(n).padStart(2, '0')
const iso = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const nice = (t: number) => new Date(t).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const until = (n: number) => (n > 1 ? `${n} days to go` : n === 1 ? 'It’s tomorrow' : n === 0 ? 'It’s today' : 'That day has passed')

export function ExamPrep({ book, edit, take, doTask, open, setOpen }: Props) {
  const [setup, setSetup] = useState(!book.exam)
  const put = (m: Mock) => edit((b) => ({ ...b, mocks: [...(b.mocks ?? []).filter((x) => x.id !== m.id), m] }))
  const mock = book.mocks?.find((m) => m.id === open)
  const start = (count: number) => { const m = makeMock(book, count); put(m); setOpen(m.id) }
  if (mock) return <Test book={book} mock={mock} put={put} take={(ref) => take(ref, false, mock.id)} close={() => setOpen('')} />
  if (setup || !book.exam) return <Setup book={book} edit={edit} done={() => { setSetup(false); scrollTo(0, 0) }} />
  const left = daysLeft(book.exam.day)
  const days = plan(book)
  const list = onTest(book)
  const past = (book.mocks ?? []).filter((m) => m.done).sort((a, b) => b.done! - a.done!)
  const half = (book.mocks ?? []).find((m) => !m.done)
  const go = (t: Task) => (t.kind === 'test' ? start(6) : doTask(t))
  return (
    <main className="new exam-prep">
      <h1>{book.exam.name}</h1>
      <p className="when"><b>{until(left)}.</b> {nice(new Date(`${book.exam.day}T12:00`).getTime())} <button className="link" onClick={() => setSetup(true)}>Change the date or topics</button></p>
      {left < 0 ? <p className="note">How did it go? Set a new date when the next one comes up. Your topics and practice tests are still here.</p> : (
        <section className="today">
          <h2>Today</h2>
          {days[0].tasks.length ? (
            <ul>{days[0].tasks.map((t, i) => <li key={t.id} className={t.done ? 'did' : ''}><span><b>{t.text}</b><small>{t.why}</small></span>{t.done ? <em>Done ✓</em> : <button className={i === days[0].tasks.findIndex((x) => !x.done) ? 'solid' : 'quiet'} onClick={() => go(t)}>{t.kind === 'test' ? 'Start the test' : 'Start'}</button>}</li>)}</ul>
          ) : <p>Nothing left for today. Rest counts as studying too.</p>}
          {days[0].tasks.length > 0 && days[0].tasks.every((t) => t.done) && <p className="note">That’s everything for today. Stop here, sleep on it, and pick it up tomorrow.</p>}
        </section>
      )}
      <section>
        <h2>Practice test</h2>
        <p>Mixed questions from your topics, with new numbers and no help. The ones you miss turn into threads you can work through.</p>
        <p className="tools">{half ? <button className="solid" onClick={() => setOpen(half.id)}>Carry on with your test</button> : <><button className="quiet" onClick={() => start(6)}>6 questions</button><button className="quiet" onClick={() => start(12)}>12 questions</button></>}</p>
        {past.length > 0 && <ul className="past">{past.slice(0, 5).map((m) => <li key={m.id}><button className="link" onClick={() => setOpen(m.id)}>{nice(m.done!)}: {m.items.filter((i) => i.ok).length} of {m.items.length} right</button></li>)}</ul>}
      </section>
      {left > 1 && (
        <section>
          <h2>The days after</h2>
          <ol className="ahead">{days.slice(1).map((d) => <li key={d.t}><b>{nice(d.t)}</b><span>{d.tasks.map((t) => (t.kind === 'topic' ? t.topic!.title : t.kind === 'test' ? 'Practice test' : `Borrowed step: ${build(t.loan!.ref).title}`)).join(', ')}</span></li>)}</ol>
          <p className="fine">Topics come back after a gap on purpose. Having to remember them is what makes them stick. The list changes as you work.</p>
        </section>
      )}
      <section>
        <h2>What’s on it</h2>
        <table>
          <thead><tr><th>Topic</th><th>Finished</th><th>Steps still borrowed</th><th>Practice tests</th></tr></thead>
          <tbody>{list.map((t) => <tr key={t.key}><td><button className="link" onClick={() => take(t.ref, true, 'plan')}>{t.title}</button></td><td>{t.finished ? t.finished : 'none yet'}</td><td>{t.owed.length || '0'}</td><td>{t.right + t.wrong ? `${t.right} of ${t.right + t.wrong} right` : 'not tested'}</td></tr>)}</tbody>
        </table>
      </section>
    </main>
  )
}

function Setup({ book, edit, done }: { book: Book; edit: Props['edit']; done: () => void }) {
  const met = topics({ ...book, exam: undefined })
  const all = [...met, ...starters.filter((r) => !met.some((t) => t.key === topicOf(r))).map((r) => ({ key: topicOf(r), title: build(r).title }))]
  const [name, setName] = useState(book.exam?.name ?? '')
  const [day, setDay] = useState(book.exam?.day ?? '')
  const [keys, setKeys] = useState<string[]>(book.exam?.keys ?? met.map((t) => t.key))
  const pick = useRef<HTMLInputElement>(null)
  const [said, setSaid] = useState<{ bad?: boolean; text: string } | null>(null)
  /** Reads a study guide right here, and ticks the topics it is about. */
  const guide = (file?: File) => {
    if (!file) return
    setSaid({ text: `Reading ${file.name}…` })
    readFile(file, (n) => setSaid({ text: `Reading ${file.name}… ${Math.round(n * 100)}%` }))
      .then(({ text }) => {
        const list = problemsIn(text)
        const refs = list.flatMap((f) => (f.ref ? [f.ref] : []))
        if (!refs.length) return setSaid({ bad: true, text: `I couldn’t find a problem in ${file.name} that I know how to check. You can still tick topics yourself.` })
        const now = [...new Set(refs.map(topicOf))]
        edit((b) => ({ ...b, guides: [{ id: uid(), name: file.name, text: text.trim().slice(0, 40_000), t: Date.now() }, ...(b.guides ?? []).filter((g) => g.text !== text.trim().slice(0, 40_000))].slice(0, 12) }))
        setKeys((s) => [...new Set([...s, ...now])])
        const rest = list.length - refs.length
        setSaid({ text: `${refs.length === 1 ? 'One problem' : `${refs.length} problems`} in ${file.name}, so I ticked ${now.map((k) => build(refs.find((r) => topicOf(r) === k)!).title).join(', ')}.${rest ? ` There ${rest === 1 ? 'is one more' : `are ${rest} more`} I can’t check yet.` : ''}` })
      })
      .catch(() => setSaid({ bad: true, text: 'I can’t open that kind of file. PDF, Word, text files and photos (JPG or PNG) all work.' }))
  }
  const flip = (k: string) => setKeys((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))
  const chip = (t: { key: string; title: string }) => <label key={t.key} className={keys.includes(t.key) ? 'chip on' : 'chip'}><input type="checkbox" checked={keys.includes(t.key)} onChange={() => flip(t.key)} />{t.title}</label>
  return (
    <main className="new exam-prep">
      <h1>When’s your test?</h1>
      <form onSubmit={(e) => { e.preventDefault(); edit((b) => ({ ...b, exam: { name: name.trim() || 'My maths test', day, keys } })); done() }}>
        <div className="fields">
          <label>Name <input value={name} maxLength={60} placeholder="Algebra unit 3" onChange={(e) => setName(e.target.value)} /></label>
          <label>Date <input type="date" required min={iso(Date.now())} value={day} onChange={(e) => setDay(e.target.value)} /></label>
        </div>
        <h2>What’s on it?</h2>
        <p className="tools">
          <input ref={pick} type="file" hidden aria-label="Add a study guide" accept=".pdf,.docx,.pptx,.txt,.md,.csv,image/*,application/pdf,text/*" onChange={(e) => { guide(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" className="quiet" onClick={() => pick.current?.click()}>Add your study guide</button>
          <span className="fine">I’ll tick the topics that are in it.</span>
        </p>
        {said && <p className={said.bad ? 'note bad' : 'note'} role="status">{said.text}</p>}
        {met.length > 0 && <><p className="fine">From your threads and worksheets</p><div className="chips">{all.slice(0, met.length).map(chip)}</div></>}
        <p className="fine">{met.length ? 'Other topics I can check' : 'Tick what’s on the test'}</p>
        <div className="chips">{all.slice(met.length).map(chip)}</div>
        <p className="tools">
          <button className="solid" disabled={!day || !keys.length}>Make my plan</button>
          {book.exam && <button type="button" className="link" onClick={done}>Never mind</button>}
        </p>
      </form>
    </main>
  )
}

/** Why an answer on a practice test is wrong, as far as code can tell from the answer alone. */
const whyNot = (ref: Ref, said: string) => {
  const page = build(ref)
  // On a test "12" is an answer, so it is tried as the letter that the question asks for.
  const letter = page.moves.at(-1)!.ink.match(/^([a-z]\w*) ?=/i)?.[1]
  const alone = /^\s*[-−]?[\d.]+(?:\s*\/\s*\d+)?\s*$/.test(said) && letter ? judgeLine(page, `${letter} = ${said}`) : undefined
  const m = alone && alone.status !== 'huh' ? alone : judgeLine(page, said)
  return m.status === 'work' ? 'That’s true, but it isn’t the final answer yet.' : m.note
}

function Test({ book, mock, put, take, close }: { book: Book; mock: Mock; put: (m: Mock) => void; take: (ref: Ref) => void; close: () => void }) {
  const say = (n: number, said: string) => put({ ...mock, items: mock.items.map((x, i) => (i === n ? { ...x, said } : x)) })
  const blank = mock.items.filter((i) => !i.said.trim()).length
  const right = mock.items.filter((i) => i.ok).length
  return (
    <main className="new exam-prep">
      <h1>{mock.done ? `${right} of ${mock.items.length} right` : 'Practice test'}</h1>
      <p>{mock.done ? (right === mock.items.length ? 'Every one, with no help. These topics will come up less often in your plan now.' : 'The ones you missed are the useful part. Open one and work through it a line at a time.') : 'Work on paper and type your final answers here. There’s no timer and no help, and you can come back to it later.'}</p>
      <ol className="paper test">
        {mock.items.map((item, n) => {
          const page = build(item.ref)
          return (
            <li key={n} className={mock.done ? (item.ok ? 'hit' : 'out') : ''}>
              <p>{written(page.prompt)}</p>
              {mock.done ? (
                <div className="verdict">
                  <span>{item.said.trim() ? <>You wrote <Ink text={item.said} page={page} /></> : 'You left this one blank.'}</span>
                  {item.ok ? <b>Right ✓</b> : standing(book, item.ref) === 'finished' ? <button className="quiet" onClick={() => take(item.ref)}>Worked through ✓</button> : <button className="quiet" onClick={() => take(item.ref)}>Work through it</button>}
                  {!item.ok && item.said.trim() && <p className="fine">{whyNot(item.ref, item.said)}</p>}
                </div>
              ) : <label>Answer <input value={item.said} autoComplete="off" onChange={(e) => say(n, e.target.value)} /></label>}
            </li>
          )
        })}
      </ol>
      <p className="tools">
        {!mock.done && <button className="solid" onClick={() => { put(finish(mock)); scrollTo(0, 0) }}>{blank ? `Hand it in with ${blank} blank` : 'Hand it in'}</button>}
        <button className="quiet" onClick={close}>{mock.done ? 'Back to my plan' : 'Finish later'}</button>
      </p>
    </main>
  )
}
