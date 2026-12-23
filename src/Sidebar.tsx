// The list of threads: find one, start one, name it, pin it, delete it.
import { useEffect, useRef, useState } from 'react'
import { build } from './pages.ts'
import { groups, inks, pin, rename, stateOf, titleOf } from './threads.ts'
import type { Book, Sheet } from './book.ts'

export type View = 'thread' | 'new' | 'card' | 'exam'
type Props = {
  book: Book
  view: View
  waiting: number
  go: (view: View) => void
  open: (id: string) => void
  edit: (f: (b: Book) => Book) => void
  remove: (id: string) => void
  /** On a small screen the list slides in over the page. */
  out: boolean
  close: () => void
}

export function Sidebar({ book, view, waiting, go, open, edit, remove, out, close }: Props) {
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
        <button className="brand" onClick={() => { go('thread'); close() }} aria-label="Borrowed Ink, back to my work"><span className="b-lent">Borrowed</span> <span className="b-you">Ink</span></button>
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
          {!list.length && <p className="nothing">{look ? `Nothing matches “${look}”.` : 'Your problems will show up here once you start one.'}</p>}
        </div>
        <nav aria-label="Review">
          <button aria-pressed={view === 'exam'} onClick={() => { go('exam'); close() }}>Exam prep</button>
          <button className="card-tab" aria-pressed={view === 'card'} onClick={() => { go('card'); close() }}>Loan card{waiting > 0 && <b>{waiting}</b>}</button>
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
