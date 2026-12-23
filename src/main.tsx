import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Flag,
  History,
  Menu,
  Network,
  PanelLeft,
  Pause,
  Play,
  Plus,
  Settings2,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react'
import { courses, problemFor, type CourseId } from './curriculum'
import {
  Modal,
  Overview,
  Setup,
  Settings,
  Subject,
  courseUnits,
  needsReview,
  type Start,
  type View,
} from './Overview'
import { Room, Summary, Tutor, helpWith, contribution, type Runtime } from './Room'
import {
  courseOf,
  current,
  evidence,
  formatTime,
  initial,
  makeSession,
  readState,
  setTask,
  storageKey,
  type Help,
  type Session,
  type Task,
} from './study'
import './style.css'

const menu = [
  ['room', BookOpen, 'Study room'],
  ['plan', CalendarDays, 'Study plan'],
  ['map', Network, 'Knowledge map'],
  ['practice', Target, 'Solo practice'],
  ['history', History, 'History'],
] as const
const offline: Runtime = { available: false, provider: 'offline', model: '' }

function App() {
  const [data, setData] = useState(readState),
    [view, setView] = useState<View>('room')
  const [modal, setModal] = useState<'setup' | 'settings' | 'end' | null>(null)
  const [past, setPast] = useState<Session | null>(null)
  const [status, setStatus] = useState<Runtime>(offline)
  const [paused, pause] = useState(false),
    [notSaved, warn] = useState(false)
  const [small, setSmall] = useState(window.innerWidth <= 1080)
  const [nav, showNav] = useState(!small),
    [ink, showInk] = useState(!small)
  const main = useRef<HTMLElement>(null)
  const id = data.active,
    c = courseOf(id),
    session = current(data)
  const task = session.tasks[session.cursor]
  const problem = problemFor(id, task.skill, task.variant)
  const pending = evidence(data.sessions, id).filter(needsReview)
  const inRoom = view === 'room' && !session.ended && !past
  const summary = past || (view === 'room' && session.ended ? session : null)
  const screenKey = [session.id, session.cursor, view, summary?.id].join(':')
  useEffect(() => {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return
    fetch('/api/tutor')
      .then((r) => (r.ok ? r.json() : offline))
      .then((s) => {
        if (s.available) setStatus(s)
      })
      .catch(() => {})
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      warn(true)
    }
  }, [data])
  useEffect(() => {
    if (paused || !inRoom || modal) return
    const clock = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setData((d) => ({
        ...d,
        sessions: d.sessions.map((s) => (s.id === session.id ? { ...s, seconds: s.seconds + 1 } : s)),
      }))
    }, 1000)
    return () => clearInterval(clock)
  }, [inRoom, session.id, paused, modal])
  useEffect(() => {
    main.current?.scrollTo({ top: 0 })
    document.title =
      (summary ? 'Session review' : menu.find((m) => m[0] === view)?.[2]) + ' · Borrowed Ink'
  }, [screenKey])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1080px)')
    function onSize() {
      setSmall(media.matches)
      showNav(!media.matches)
      showInk(!media.matches)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && media.matches && !document.querySelector('dialog,.expanded')) {
        showNav(false)
        showInk(false)
      }
    }
    media.addEventListener('change', onSize)
    onSize()
    document.addEventListener('keydown', onKey)
    return () => {
      media.removeEventListener('change', onSize)
      document.removeEventListener('keydown', onKey)
    }
  }, [])
  function dismiss() {
    if (small) {
      showNav(false)
      showInk(false)
    }
  }
  function go(page: View) {
    setView(page)
    setPast(null)
    dismiss()
  }
  function openSetup() {
    setModal('setup')
    dismiss()
  }
  function replace(fn: (s: Session) => Session) {
    setData((d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === session.id ? fn(s) : s)) }))
  }
  function update(next: Task) {
    replace((s) => (s.cursor === session.cursor && !s.ended ? setTask(s, next) : s))
  }
  function jump(cursor: number) {
    replace((s) => ({ ...s, cursor }))
    dismiss()
  }
  const start: Start = (mode, skills, course = id, exam, goal) => {
    if (!skills.length) return
    setData((d) => {
      const newSession = makeSession(course, mode, skills, d.sessions)
      const prior = d.sessions.map((s) =>
        s.course === course && !s.ended ? { ...s, ended: Date.now() } : s,
      )
      return {
        ...d,
        active: course,
        sessions: [newSession, ...prior],
        ...(exam ? { exams: { ...d.exams, [course]: exam } } : {}),
        ...(goal !== undefined ? { goals: { ...d.goals, [course]: goal } } : {}),
      }
    })
    pause(false)
    go('room')
    setModal(null)
  }
  function switchCourse(course: CourseId) {
    if (!data.sessions.some((s) => s.course === course)) return start('guided', [0, 1, 2, 3], course)
    setData((d) => ({ ...d, active: course }))
    pause(false)
    go('room')
  }
  function finish() {
    replace((s) => ({ ...s, ended: Date.now() }))
    setModal(null)
    dismiss()
  }
  function advance() {
    const next = session.tasks.findIndex((t, i) => i > session.cursor && t.completed === null)
    const cursor = next < 0 ? session.tasks.findIndex((t) => t.completed === null) : next
    if (cursor === -1) finish()
    else jump(cursor)
  }
  function help(kind: Help['kind']) {
    update(
      helpWith(
        task,
        kind,
        contribution(task, problem, c, kind),
        kind === 'hint' ? 'Give me a hint' : 'Show me the next step',
      ),
    )
  }
  const priorHelp =
    evidence(
      data.sessions.filter((s) => s.id !== session.id),
      id,
    )[task.skill].status === 'retry'
  const shared = { course: c, session, task, problem, update }
  return (
    <div className={'app ' + (nav ? 'nav-open ' : '') + (ink && inRoom ? 'ink-open' : '')}>
      {small && (nav || (ink && inRoom)) && (
        <button className="drawer-shade" aria-label="Close panel" onClick={dismiss} />
      )}
      {nav && (
        <aside className="sidebar">
          <div className="brand">
            <img width="34" height="34" src="./ink.svg" alt="" />
            Borrowed Ink
            {small && (
              <button className="icon" onClick={dismiss} aria-label="Close navigation">
                <X />
              </button>
            )}
          </div>
          <button className="primary new" onClick={openSetup}>
            <Plus />
            New session
          </button>
          <nav aria-label="Workspace">
            {menu.map(([page, Icon, label]) => (
              <button key={page} className={view === page ? 'active' : ''} onClick={() => go(page)}>
                <Icon />
                {label}
                {page === 'practice' && pending.length > 0 && <b>{pending.length}</b>}
              </button>
            ))}
          </nav>
          <div className="course-group">
            <div className="between">
              <h4>My courses</h4>
              <button
                className="icon"
                onClick={openSetup}
                title="New course session"
                aria-label="New course session"
              >
                <Plus />
              </button>
            </div>
            {courses.map((cr) => (
              <button key={cr.id} aria-current={id === cr.id} onClick={() => switchCourse(cr.id)}>
                <Subject id={cr.id} />
                {cr.title}
                {id === cr.id && <i />}
              </button>
            ))}
          </div>
          <button
            className="profile"
            onClick={() => {
              dismiss()
              setModal('settings')
            }}
            aria-label="Settings"
          >
            <span className="avatar">{data.name[0].toUpperCase()}</span>
            <span>
              {data.name}
              <small>Local profile</small>
            </span>
            <Settings2 />
          </button>
        </aside>
      )}
      <div className="workspace">
        <header>
          <div className="crumbs">
            <button className="icon" aria-label="Toggle navigation" onClick={() => showNav(!nav)}>
              {small ? <Menu /> : <PanelLeft />}
            </button>
            <span className="sep" />
            <button className="course-link" onClick={() => go('plan')}>
              <Subject id={id} />
              {c.title}
            </button>
            <ChevronRight />
            <span>
              {summary
                ? 'Session review'
                : inRoom
                  ? courseUnits[id]
                  : menu.find((m) => m[0] === view)?.[2]}
            </span>
          </div>
          <div className="header-actions">
            {inRoom ? (
              <>
                <button
                  title={paused ? 'Resume study timer' : 'Pause study timer'}
                  aria-label={paused ? 'Resume study timer' : 'Pause study timer'}
                  className={'timer ' + (paused ? 'paused' : '')}
                  onClick={() => pause(!paused)}
                >
                  <Timer />
                  {formatTime(session.seconds)}
                  {paused ? <Play /> : <Pause />}
                </button>
                <span className="sep" />
                <button className="end" onClick={() => setModal('end')}>
                  <Flag />
                  End session
                </button>
                {!ink && (
                  <button
                    className="ink-trigger icon"
                    aria-label="Show tutor"
                    onClick={() => showInk(true)}
                  >
                    <Sparkles />
                  </button>
                )}
              </>
            ) : (
              <button
                className="secondary"
                onClick={() => (past ? go('history') : summary ? openSetup() : go('room'))}
              >
                {past ? 'History' : summary ? 'New session' : 'Study room'}
                <ArrowRight />
              </button>
            )}
          </div>
        </header>
        {notSaved && (
          <div className="warning">Storage is unavailable. This session is only in memory.</div>
        )}
        <div className="stage">
          <main ref={main}>
            {inRoom ? (
              <Room
                key={screenKey}
                {...shared}
                advance={advance}
                help={help}
                openTutor={() => {
                  showInk(true)
                  requestAnimationFrame(() => document.querySelector('textarea')?.focus())
                }}
              />
            ) : summary ? (
              <Summary
                key={summary.id}
                course={c}
                session={summary}
                setup={openSetup}
                start={(order) => start('solo', order)}
              />
            ) : (
              <Overview
                key={id + view}
                data={data}
                start={start}
                view={view}
                setup={openSetup}
                edit={() => setModal('settings')}
                review={setPast}
              />
            )}
          </main>
          {inRoom && ink && (
            <Tutor
              start={start}
              history={data.sessions}
              key={screenKey}
              {...shared}
              runtime={data.model ? status : offline}
              close={() => showInk(false)}
              openPlan={openSetup}
              jump={jump}
              wasHelped={priorHelp}
            />
          )}
        </div>
      </div>
      {modal === 'setup' && <Setup data={data} start={start} close={() => setModal(null)} />}
      {modal === 'settings' && (
        <Settings
          data={data}
          runtime={status}
          save={(patch) => {
            setData((d) => ({ ...d, ...patch }))
            setModal(null)
          }}
          close={() => setModal(null)}
          reset={() => {
            setData(initial())
            setModal(null)
            go('room')
            pause(false)
          }}
        />
      )}
      {modal === 'end' && (
        <Modal title="End this session?" close={() => setModal(null)}>
          <p className="muted">
            You’ve checked {session.tasks.filter((t) => t.completed !== null).length} of{' '}
            {session.tasks.length} questions. Ink will save your attempts and prepare solo checks for any
            assisted, saved or missed steps.
          </p>
          <div className="actions end-actions">
            <button className="secondary" onClick={() => setModal(null)}>
              Keep studying
            </button>
            <button className="primary" onClick={finish}>
              End &amp; review <ArrowRight />
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
