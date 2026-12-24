// The list of threads: find one, start one, name it, pin it, delete it.
import { useEffect, useRef, useState } from 'react'
import { build } from './pages.ts'
import { groups, inks, pin, rename, stateOf, titleOf } from './threads.ts'
import type { Book, Sheet } from './book.ts'
import { known } from './notes.ts'

import type { View } from './where.ts'
type Props = {
  book: Book
  view: View
  waiting: number
  go: (view: View) => void
  open: (id: string) => void
  /** The notes that are open, if any. */
  set: string
  learn: (id: string) => void
  forget: (id: string) => void
  edit: (f: (b: Book) => Book) => void
  remove: (id: string) => void
  /** On a small screen the list slides in over the page. */
  out: boolean
  close: () => void
}

export function Sidebar({ book, view, waiting, go, open, set, learn, forget, edit, remove, out, close }: Props) {
  const [look, setLook] = useState('')
  const [menu, setMenu] = useState('')
  const [naming, setNaming] = useState('')
  const box = useRef<HTMLElement>(null)
  const find = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu('')
        close()
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        find.current?.focus()
      }
    }
    const away = (e: PointerEvent) => !(e.target as Element).closest('.thread-menu, .more') && setMenu('')
    addEventListener('keydown', key)
    addEventListener('pointerdown', away)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('pointerdown', away)
    }
  }, [close])
  const list = groups(book, look)
  const sets = (book.notes ?? []).filter((n) => [n.name, ...n.points.flatMap((p) => [p.cue, p.text])].join(' ').toLowerCase().includes(look.trim().toLowerCase()))
  const call = (id: string, to: string) => { if (to.trim()) edit((b) => ({ ...b, notes: b.notes?.map((n) => (n.id === id ? { ...n, name: to.trim().slice(0, 80) } : n)) })); setNaming('') }
  const row = (s: Sheet) => {
    const name = titleOf(s)
    const here = view === 'thread' && s.id === book.open
    return (
      <li key={s.id} className={here ? 'thread here' : 'thread'}>
        {naming === s.id ? (
          <form onSubmit={(e) => { e.preventDefault(); const to = new FormData(e.currentTarget).get('name') as string; edit((b) => rename(b, s.id, to)); setNaming('') }}>
            <input name="name" aria-label="Name of this thread" defaultValue={name} autoFocus maxLength={80} onFocus={(e) => e.target.select()} onBlur={(e) => { const to = e.target.value; if (naming) edit((b) => rename(b, s.id, to)); setNaming('') }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setNaming('') } }} />
          </form>
        ) : (
          <button className="thread-open" aria-current={here ? 'page' : undefined} onClick={() => { open(s.id); close() }} onDoubleClick={() => setNaming(s.id)} title={build(s.ref).prompt}>
            <span className="thread-name">{name}</span>
            <span className="thread-state">
              <span className="strip" aria-hidden="true">{inks(book, s).map((i, n) => <i key={n} className={i} />)}</span>
              {stateOf(book, s)}
            </span>
          </button>
        )}
        {naming !== s.id && <button className="more" aria-label={`Options for ${name}`} aria-expanded={menu === s.id} onClick={() => setMenu(menu === s.id ? '' : s.id)}><span aria-hidden="true">⋯</span></button>}
        {menu === s.id && (
          <div className="thread-menu" role="menu">
            <button role="menuitem" autoFocus onClick={() => { setMenu(''); setNaming(s.id) }}>Rename</button>
            <button role="menuitem" onClick={() => { setMenu(''); edit((b) => pin(b, s.id)) }}>{s.pin ? 'Unpin' : 'Pin to top'}</button>
            <button role="menuitem" onClick={() => { setMenu(''); remove(s.id) }}>Delete</button>
          </div>
        )}
      </li>
    )
  }
  return (
    <>
      {out && <div className="shade" onClick={close} />}
      <aside className={out ? 'shelf out' : 'shelf'} ref={box} aria-label="Your threads">
        <button className="brand" onClick={() => { go('new'); close() }} aria-label="Borrowed Ink, start page"><span className="b-lent">Borrowed</span> <span className="b-you">Ink</span></button>
        <p className="motto">Get help with a step, then learn to do it without the help.</p>
        <button className="solid start" onClick={() => { go('new'); close() }}>New problem</button>
        <input ref={find} className="find" type="search" value={look} onChange={(e) => setLook(e.target.value)} placeholder="Search your threads" aria-label="Search your threads" />
        <div className="threads">
          {list.map((g) => (
            <section key={g.name}>
              <h2>{g.name}</h2>
              <ul>{g.threads.map(row)}</ul>
            </section>
          ))}
          {sets.length > 0 && (
            <section>
              <h2>Notes</h2>
              <ul>
                {sets.map((n) => (
                  <li key={n.id} className={set === n.id ? 'thread here' : 'thread'}>
                    {naming === n.id ? (
                      <form onSubmit={(e) => { e.preventDefault(); call(n.id, new FormData(e.currentTarget).get('name') as string) }}><input name="name" aria-label="Name of these notes" defaultValue={n.name} autoFocus maxLength={80} onFocus={(e) => e.target.select()} onBlur={(e) => call(n.id, e.target.value)} /></form>
                    ) : (
                      <button className="thread-open" aria-current={set === n.id ? 'page' : undefined} onClick={() => { learn(n.id); close() }}>
                        <span className="thread-name">{n.name}</span>
                        <span className="thread-state">{known(n)} of {n.points.length} from memory</span>
                      </button>
                    )}
                    {naming !== n.id && <button className="more" aria-label={`Options for ${n.name}`} aria-expanded={menu === n.id} onClick={() => setMenu(menu === n.id ? '' : n.id)}><span aria-hidden="true">⋯</span></button>}
                    {menu === n.id && (
                      <div className="thread-menu" role="menu">
                        <button role="menuitem" autoFocus onClick={() => { setMenu(''); setNaming(n.id) }}>Rename</button>
                        <button role="menuitem" onClick={() => { setMenu(''); forget(n.id) }}>Delete</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!list.length && !sets.length && <p className="nothing">{look ? `Nothing matches “${look}”.` : 'Your problems and notes will show up here once you start.'}</p>}
        </div>
        <nav aria-label="Review">
          <button aria-pressed={view === 'exam'} onClick={() => { go('exam'); close() }}><span>Exam prep<small>A plan and practice tests</small></span></button>
          <button className="card-tab" aria-pressed={view === 'card'} onClick={() => { go('card'); close() }}><span>Loan card<small>Steps to do on your own</small></span>{waiting > 0 && <b>{waiting}</b>}</button>
        </nav>
      </aside>
    </>
  )
}

/** "Deleted. Undo", for as long as someone needs to notice it. */
export function Toast({ text, act, press, done }: { text: string; act: string; press: () => void; done: () => void }) {
  useEffect(() => {
    const t = setTimeout(done, 9000)
    return () => clearTimeout(t)
  }, [text]) // eslint-disable-line
  return (
    <div className="toast" role="status">
      <p>{text}</p>
      <button className="link" onClick={press}>{act}</button>
    </div>
  )
}
