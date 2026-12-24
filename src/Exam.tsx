// Exam prep: when the test is, what to do each day until then, and practice tests that code marks.
import { useRef, useState } from 'react'
import { build, starters } from './pages.ts'
import type { Ref } from './pages.ts'
import { standing, uid } from './book.ts'
import type { Book, Mock } from './book.ts'
import { judgeLine } from './check.ts'
import { readFile } from './files.ts'
import { problemsIn } from './New.tsx'
import { daysLeft, finish, makeMock, named, notesOn, onTest, plan, score, topicOf, topics, unfinished } from './exam.ts'
import { known, pointsIn } from './notes.ts'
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
  if (mock) return <Test book={book} doTask={doTask} mock={mock} put={put} take={(ref) => take(ref, false, mock.id)} close={() => setOpen('')} />
  if (setup || !book.exam) return <Setup book={book} edit={edit} done={() => { setSetup(false); scrollTo(0, 0) }} />
  const left = daysLeft(book.exam.day)
  const days = plan(book)
  const list = onTest(book)
  const past = (book.mocks ?? []).filter((m) => m.done).sort((a, b) => b.done! - a.done!)
  const half = (book.mocks ?? []).find((m) => !m.done)
  const go = (t: Task) => (t.kind === 'test' ? (half ? setOpen(half.id) : start(6)) : doTask(t))
  return (
    <main className="new exam-prep">
      <h1>{book.exam.name}</h1>
      <p className="when"><b>{until(left)}.</b> {nice(new Date(`${book.exam.day}T12:00`).getTime())} <button className="link" onClick={() => setSetup(true)}>Change the date or topics</button></p>
      {left < 0 ? <p className="note">How did it go? Set a new date when the next one comes up. Your topics and practice tests are still here.</p> : (
        <section className="today">
          <h2>Today</h2>
          {days[0].tasks.length ? (
            <ul>{days[0].tasks.map((t, i) => <li key={t.id} className={t.done ? 'did' : ''}><span><b>{t.text}</b><small>{t.why}</small></span>{t.done ? <em>Done ✓</em> : <button className={i === days[0].tasks.findIndex((x) => !x.done) ? 'solid' : 'quiet'} onClick={() => go(t)}>{t.kind === 'test' ? (half ? 'Carry on' : 'Start the test') : 'Start'}</button>}</li>)}</ul>
          ) : <p>Nothing left for today. Rest counts as studying too.</p>}
          {days[0].tasks.length > 0 && days[0].tasks.every((t) => t.done) && <p className="note">That’s everything for today. Stop here, sleep on it, and pick it up tomorrow.</p>}
        </section>
      )}
      <section>
        <h2>Practice test</h2>
        <p>Mixed questions from your topics, with new numbers and no help. The ones you miss turn into threads you can work through.</p>
        <p className="tools">{half ? <button className="solid" onClick={() => setOpen(half.id)}>Carry on with your test</button> : <><button className="quiet" onClick={() => start(6)}>6 questions</button><button className="quiet" onClick={() => start(12)}>12 questions</button></>}</p>
        {past.length > 0 && <ul className="past">{past.slice(0, 5).map((m) => <li key={m.id}><button className="link" onClick={() => setOpen(m.id)}>{nice(m.done!)}: {score(m).right} of {score(m).of} right</button></li>)}</ul>}
      </section>
      {left > 1 && (
        <section>
          <h2>After today</h2>
          <ol className="ahead">{days.slice(1).map((d) => <li key={d.t}><b>{nice(d.t)}</b><span>{d.tasks.map((t) => (t.kind === 'topic' ? t.topic!.title : t.kind === 'notes' ? t.text.replace(/^Write (.*) from memory$/, (_, x: string) => x[0].toUpperCase() + x.slice(1)) : t.kind === 'test' ? 'Practice test' : `Borrowed step: ${build(t.loan!.ref).title}`)).join(', ') || 'Nothing planned. Rest, or get ahead.'}</span></li>)}</ol>
          <p className="fine">Topics come back after a gap on purpose. Having to remember them is what makes them stick. The list changes as you work.</p>
        </section>
      )}
      <section>
        <h2>What’s on it</h2>
        <table>
          <thead><tr><th>Topic</th><th>Finished</th><th>Steps still borrowed</th><th>Practice tests</th></tr></thead>
          <tbody>{list.map((t) => <tr key={t.key}><td><button className="link" onClick={() => take(t.ref, true, 'plan')}>{t.title}</button></td><td>{t.finished ? t.finished : 'none yet'}</td><td>{t.owed.length || '0'}</td><td>{t.right + t.wrong ? `${t.right} of ${t.right + t.wrong} right` : 'not tested'}</td></tr>)}{notesOn(book).map((s) => <tr key={s.id}><td><button className="link" onClick={() => doTask({ id: s.id, kind: 'notes', notes: s.id, text: '', why: '', done: false })}>{s.name}</button></td><td>{known(s)} of {s.points.length} from memory</td><td></td><td></td></tr>)}</tbody>
        </table>
      </section>
    </main>
  )
}

/** What someone with no work in the app yet is most likely to need. */
const common = ['linear', 'quadratic', 'story', 'right', 'triangle', 'percent', 'fractions', 'chance'].flatMap((f) => { const r = starters.find((s) => s.family === f); return r ? [topicOf(r)] : [] })

function Setup({ book, edit, done }: { book: Book; edit: Props['edit']; done: () => void }) {
  const met = topics({ ...book, exam: undefined })
  const sets = (book.notes ?? []).map((s) => ({ key: `notes.${s.id}`, title: s.name }))
  const all = [...met, ...starters.filter((r) => !met.some((t) => t.key === topicOf(r))).map((r) => ({ key: topicOf(r), title: build(r).title }))]
  const [name, setName] = useState(book.exam?.name ?? '')
  const [day, setDay] = useState(book.exam?.day ?? '')
  const [keys, setKeys] = useState<string[]>(book.exam?.keys ?? [...met, ...sets].map((t) => t.key))
  // Topics from the student's own work and from their study guide are in sight. The rest is one tap away.
  const [near, setNear] = useState<string[]>(() => [...met.map((t) => t.key), ...(book.exam?.keys ?? [])])
  const upFront = all.filter((t) => near.includes(t.key) || (!met.length && common.includes(t.key)))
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
        // A guide can also just name its topics: "Pythagorean theorem", "Inequalities".
        const names = named(text).filter((r) => !refs.some((x) => topicOf(x) === topicOf(r)))
        const points = pointsIn(text, list.filter((f) => f.ref).map((f) => f.text))
        const id = uid()
        if (points.length > 1 || (points.length && !refs.length)) {
          edit((b) => ({ ...b, notes: [{ id, name: file.name.replace(/\.\w{2,5}$/, ''), t: Date.now(), points }, ...(b.notes ?? [])].slice(0, 24) }))
          setKeys((s) => [...s, `notes.${id}`])
        }
        const learnt = points.length > 1 || (points.length && !refs.length) ? ` I also found ${points.length === 1 ? 'one thing' : `${points.length} things`} to know by heart.` : ''
        if (!refs.length && !names.length && learnt) return setSaid({ text: `${points.length === 1 ? 'One thing' : `${points.length} things`} to know by heart in ${file.name}. I’ll spread them over the days you have left.` })
        if (!refs.length && !names.length) return setSaid({ bad: true, text: `I couldn’t find any problems or notes in ${file.name}. You can still tick topics yourself.` })
        const now = [...new Set([...refs, ...names].map(topicOf))]
        edit((b) => ({ ...b, guides: [{ id: uid(), name: file.name, text: text.trim().slice(0, 40_000), t: Date.now() }, ...(b.guides ?? []).filter((g) => g.text !== text.trim().slice(0, 40_000))].slice(0, 12) }))
        setKeys((s) => [...new Set([...s, ...now])])
        setNear((s) => [...s, ...now])
        const rest = list.length - refs.length
        setSaid({ text: `${refs.length ? `${refs.length === 1 ? 'One problem' : `${refs.length} problems`} in ${file.name}, so I ticked` : `From ${file.name} I ticked`} ${now.map((k) => build([...refs, ...names].find((r) => topicOf(r) === k)!).title).join(', ')}.${rest ? ` There ${rest === 1 ? 'is one more' : `are ${rest} more`} I can’t check yet.` : ''}${learnt}` })
      })
      .catch(() => setSaid({ bad: true, text: 'I can’t open that kind of file. PDF, Word, text files and photos (JPG or PNG) all work.' }))
  }
  const flip = (k: string) => setKeys((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))
  const chip = (t: { key: string; title: string }) => <label key={t.key} className={keys.includes(t.key) ? 'chip on' : 'chip'}><input type="checkbox" checked={keys.includes(t.key)} onChange={() => flip(t.key)} />{t.title}</label>
  return (
    <main className="new exam-prep">
      <h1>When’s your test?</h1>
      <form onSubmit={(e) => { e.preventDefault(); edit((b) => ({ ...b, exam: { name: name.trim() || 'My test', day, keys } })); done() }}>
        <div className="fields">
          <label>Name <input value={name} maxLength={60} placeholder="Biology unit 2" onChange={(e) => setName(e.target.value)} /></label>
          <label>Date <input type="date" required min={iso(Date.now())} value={day} onChange={(e) => setDay(e.target.value)} /></label>
        </div>
        <h2>What’s on it?</h2>
        <p className="tools">
          <input ref={pick} type="file" hidden aria-label="Add a study guide" accept=".pdf,.docx,.pptx,.txt,.md,.csv,image/*,application/pdf,text/*" onChange={(e) => { guide(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" className="quiet" onClick={() => pick.current?.click()}>Add your study guide</button>
          <span className="fine">I’ll tick the topics that are in it.</span>
        </p>
        {said && <p className={said.bad ? 'note bad' : 'note'} role="status">{said.text}</p>}
        {sets.length > 0 && <><p className="fine">Your notes</p><div className="chips">{sets.map(chip)}</div></>}
        {met.length > 0 && <p className="fine">From your threads and worksheets</p>}
        <div className="chips">{upFront.map(chip)}</div>
        <details className="more-kinds">
          <summary>{met.length ? 'Add another topic' : 'More topics'}</summary>
          <div className="chips">{all.filter((t) => !upFront.includes(t)).map(chip)}</div>
        </details>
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

function Test({ book, mock, put, take, doTask, close }: { book: Book; doTask: Props['doTask']; mock: Mock; put: (m: Mock) => void; take: (ref: Ref) => void; close: () => void }) {
  const say = (n: number, said: string) => put({ ...mock, items: mock.items.map((x, i) => (i === n ? { ...x, said } : x)) })
  const lines = mock.gaps ?? []
  const blank = [...mock.items, ...lines].filter((i) => !i.said.trim()).length
  const { right, of } = score(mock)
  const fill = (n: number, said: string) => put({ ...mock, gaps: lines.map((x, i) => (i === n ? { ...x, said } : x)) })
  return (
    <main className="new exam-prep">
      <h1>{mock.done ? `${right} of ${of} right` : 'Practice test'}</h1>
      <p>{mock.done ? (right === of ? 'Every one, with no help. These topics will come up less often in your plan now.' : 'The ones you missed are the useful part. Open one and work through it a line at a time.') : 'Work on paper and type your final answers here. There’s no timer and no help, and you can come back to it later.'}</p>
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
                  {item.ok && unfinished(item.ref, item.said) && <p className="fine">Finish the sum on a real test: {written(unfinished(item.ref, item.said)!)}</p>}
                </div>
              ) : <label>Answer <input value={item.said} autoComplete="off" onChange={(e) => say(n, e.target.value)} /></label>}
            </li>
          )
        })}
        {lines.map((g, n) => (
          <li key={g.point + n} className={mock.done ? (g.ok ? 'hit' : 'out') : ''}>
            <p><small className="fine">{g.cue}</small><br />{g.before}<b className="hole">{mock.done ? g.word : '\u2003\u2003\u2003\u2003'}</b>{g.after}</p>
            {mock.done ? (
              <div className="verdict">
                <span>{g.said.trim() ? <>You wrote <i className="ink">{g.said}</i></> : 'You left this one blank.'}</span>
                {g.ok ? <b>Right ✓</b> : <button className="quiet" onClick={() => doTask({ id: g.set, kind: 'notes', notes: g.set, point: g.point, text: '', why: '', done: false })}>Write it from memory</button>}
              </div>
            ) : <label>Missing word <input value={g.said} autoComplete="off" autoCapitalize="none" onChange={(e) => fill(n, e.target.value)} /></label>}
          </li>
        ))}
      </ol>
      <p className="tools">
        {!mock.done && <button className="solid" onClick={() => { put(finish(mock)); scrollTo(0, 0) }}>{blank ? `Hand it in with ${blank} blank` : 'Hand it in'}</button>}
        <button className="quiet" onClick={close}>{mock.done ? 'Back to my plan' : 'Finish later'}</button>
      </p>
    </main>
  )
}
