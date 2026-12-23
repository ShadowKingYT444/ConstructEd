import { useState, useRef, useEffect, type ReactNode } from 'react'
import {
  ArrowRight,
  Atom,
  Check,
  CalendarDays,
  ChartSpline,
  ChevronRight,
  File,
  FileUp,
  History,
  Network,
  PencilLine,
  Radical,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import { courses, type CourseId, decisionLabel } from './curriculum'
import {
  buildPlan,
  chooseCourse,
  courseOf,
  dateLabel,
  dayString,
  daysLeft,
  evidence,
  formatTime,
  isRight,
  prioritize,
  type State,
  type Evidence,
  type Session,
} from './study'
import type { Runtime } from './Room'

export const icons = { physics: Atom, calculus: ChartSpline, algebra: Radical }
export const statusName = {
  new: 'Not started',
  retry: 'Needs practice',
  solo: 'Solved unaided',
  due: 'Due now',
  retained: 'Rechecked',
}
export const courseUnits = { physics: 'Kinematics', calculus: 'Differentiation', algebra: 'Polynomials' }
export const needsReview = (e: Evidence) => e.status === 'retry' || e.status === 'due'
export type View = 'room' | 'plan' | 'map' | 'practice' | 'history'
export type Start = (
  mode: Session['mode'],
  skills: number[],
  id?: CourseId,
  exam?: string,
  goal?: string,
) => void
type Props = { data: State; start: Start; setup: () => void }

export function Subject({ id }: { id: CourseId }) {
  const Icon = icons[id]
  return (
    <span className={'subject ' + id}>
      <Icon />
    </span>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    d.current?.showModal()
  }, [])
  return (
    <dialog
      ref={d}
      onCancel={close}
      onClick={(e) => {
        if (e.target === d.current) close()
      }}
      aria-label={title}
    >
      <div className="modal-content">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
async function noteText(file: File) {
  if (file.size > 15 * 1024 * 1024) throw Error('Choose a file smaller than 15 MB.')
  if (/\.(md|txt|csv)$/i.test(file.name)) return (await file.text()).slice(0, 80000)
  if (!/\.pdf$/i.test(file.name)) throw Error('Use a PDF, text, Markdown or CSV file.')
  const [pdf, { default: worker }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdf.GlobalWorkerOptions.workerSrc = worker
  const loadingTask = pdf.getDocument({ data: await file.arrayBuffer() })
  const doc = await loadingTask.promise
  try {
    let text = ''
    for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
      const page = await doc.getPage(i)
      text +=
        ' ' +
        (await page.getTextContent()).items.map((item) => ('str' in item ? item.str : '')).join(' ')
    }
    if (!text.trim()) throw Error('No text layer found. Paste your topic into the goal field.')
    return text.slice(0, 80000)
  } finally {
    await loadingTask.destroy()
  }
}

export function Setup({ data, start, close }: { data: State; start: Start; close: () => void }) {
  const [id, setId] = useState(data.active),
    [goal, setGoal] = useState(''),
    [date, setDate] = useState(data.exams[id])
  const [source, setSource] = useState({ name: '', text: '' }),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const course = courseOf(id)
  const all = buildPlan(course, goal + ' ' + source.text, data.sessions)
  const [custom, setCustom] = useState<number[] | null>(null)
  const order = custom ?? all
  const today = dayString(Date.now())
  function changeCourse(next: CourseId) {
    setId(next)
    setCustom(null)
    if (id !== next) setDate(data.exams[next])
  }
  async function upload(f: File) {
    setLoading(true)
    setError('')
    setSource({ name: '', text: '' })
    try {
      const text = await noteText(f)
      setSource({ name: f.name, text })
      changeCourse(chooseCourse(goal + ' ' + text, id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read this file.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <Modal title="New study session" close={close}>
      <p className="muted">
        Choose a test or add your study guide. Ink matches topics to the available lessons and puts your
        gaps first.
      </p>
      <label>
        Study goal
        <input
          value={goal}
          maxLength={180}
          placeholder="e.g. Review derivatives and tangent lines"
          onChange={(e) => {
            setGoal(e.target.value)
            changeCourse(chooseCourse(e.target.value, id))
          }}
        />
      </label>
      <div className="form-row">
        <label>
          Course
          <select value={id} onChange={(e) => changeCourse(e.target.value as CourseId)}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Test date
          <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <input
        ref={file}
        hidden
        type="file"
        accept=".pdf,.txt,.md,.csv"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) upload(f)
          e.target.value = ''
        }}
      />
      {source.name ? (
        <div className="inline source">
          <File />
          {source.name}
          <button
            className="icon"
            aria-label="Remove study guide"
            onClick={() => {
              setCustom(null)
              setSource({ name: '', text: '' })
            }}
          >
            <X />
          </button>
        </div>
      ) : (
        <button className="upload" disabled={loading} onClick={() => file.current?.click()}>
          <FileUp />
          {loading ? 'Reading topics…' : 'Add study guide'} <small>PDF, TXT, MD, CSV</small>
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="form-head">
        <Sparkles />
        {course.topic}
        <small>{order.length} skills selected</small>
      </div>
      <div className="topics">
        {prioritize(course, data.sessions).map((i) => (
          <button
            key={i}
            aria-pressed={order.includes(i)}
            onClick={() => setCustom(order.includes(i) ? order.filter((n) => n !== i) : [...order, i])}
          >
            <i>{order.includes(i) && <Check />}</i>
            {course.skills[i].title}
          </button>
        ))}
      </div>
      <small>
        Starting a session saves your previous work in History. Files are scanned on this device for
        topic keywords only.
      </small>
      <button
        className="primary wide"
        disabled={!order.length || loading || !date || date < today}
        onClick={() => start('guided', order, id, date, goal.trim())}
      >
        Start session
        <ArrowRight />
      </button>
    </Modal>
  )
}

export function Settings({
  data,
  runtime,
  save,
  close,
  reset,
}: {
  data: State
  runtime: Runtime
  save: (s: Partial<State>) => void
  close: () => void
  reset: () => void
}) {
  const [name, setName] = useState(data.name),
    [date, setDate] = useState(data.exams[data.active]),
    [model, setModel] = useState(data.model)
  const [wipe, setWipe] = useState(false)
  return (
    <Modal title="Settings" close={close}>
      <div className="form-row">
        <label>
          Display name
          <input maxLength={25} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          {courseOf(data.active).title} test
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="setting">
        <h3>Ink tutor</h3>
        <p>
          {runtime.available
            ? runtime.provider === 'ollama'
              ? 'Connected to ' + runtime.model + ' on this computer.'
              : 'Using ' +
                runtime.model +
                '. Free-text questions and recent turns go to your configured cloud provider.'
            : 'The built-in lesson guide supports hints, formulas and explanations. Start the local app with Ollama to enable free-form AI replies.'}
        </p>
        {runtime.available && (
          <label className="inline">
            <input type="checkbox" checked={model} onChange={(e) => setModel(e.target.checked)} />
            Use AI for follow-up questions
          </label>
        )}
        <small>AI replies may contain errors. A separate math checker grades answers.</small>
      </div>
      <div className="setting">
        <h3>Local data</h3>
        <p>
          Sessions, messages and progress are saved in this browser. Study time counts visible, unpaused
          time in the study room.
        </p>
        {wipe ? (
          <div className="actions">
            <button className="danger" onClick={reset}>
              Confirm delete all study data
            </button>
            <button onClick={() => setWipe(false)}>Cancel</button>
          </div>
        ) : (
          <button className="danger" onClick={() => setWipe(true)}>
            Clear study data
          </button>
        )}
      </div>
      <button
        className="primary wide"
        disabled={!date || !name.trim()}
        onClick={() => save({ name: name.trim(), model, exams: { ...data.exams, [data.active]: date } })}
      >
        Save changes
      </button>
    </Modal>
  )
}

function Status({ e }: { e: Evidence }) {
  return <span className={'status ' + e.status}>{statusName[e.status]}</span>
}
export function Overview({
  data,
  start,
  setup,
  view,
  edit,
  review,
}: Props & { view: View; edit: () => void; review: (s: Session) => void }) {
  const id = data.active,
    c = courseOf(id),
    memory = evidence(data.sessions, id)
  const [index, select] = useState(0)
  const available = memory.filter(needsReview)
  const deadline = data.exams[id]
  const remaining = daysLeft(deadline)
  const history = data.sessions.filter(
    (s) => s.course === id && s.tasks.some((t) => t.completed || t.help.length || t.flagged),
  )
  const order = prioritize(c, data.sessions)
  const [lifted, lift] = useState(false)
  if (view === 'history')
    return (
      <article className="page">
        <div className="eyebrow violet">
          <History />
          {c.title}
        </div>
        <h1>Session history</h1>
        <p className="lead">
          Review your answers and lift the tutor’s contributions from earlier sessions.
        </p>
        <div className="rows">
          {history.map((s) => (
            <button key={s.id} className="row record" onClick={() => review(s)}>
              <Subject id={id} />
              <div>
                <h3>
                  {c.topic} · {s.mode === 'solo' ? 'Solo' : 'Guided'}
                </h3>
                <p>
                  {dateLabel(s.started)} · {formatTime(s.seconds)} ·{' '}
                  {s.tasks.filter((t) => isRight(id, t) && !t.help.length).length} unaided ·{' '}
                  {s.tasks.filter((t) => t.help.length).length} with help
                </p>
              </div>
              <ChevronRight />
            </button>
          ))}
          {!history.length && (
            <div className="row">
              <h3>No attempts yet</h3>
              <p>Your first attempt or hint will appear here.</p>
            </div>
          )}
        </div>
      </article>
    )
  if (view === 'practice')
    return (
      <article className="page">
        <div className="eyebrow violet">
          <Target />
          {c.title}
        </div>
        <h1>Solo practice</h1>
        <p className="lead">
          Take a fresh question on each decision you made with help, missed or saved. Ink waits until you
          answer.
        </p>
        <div className="actions">
          <button
            className="primary"
            onClick={() => start('solo', available.length ? available.map((e) => e.skill) : order)}
          >
            {available.length
              ? 'Start ' + available.length + ' solo check' + (available.length === 1 ? '' : 's')
              : 'Practice all skills'}{' '}
            <ArrowRight />
          </button>
          {available.length > 0 && (
            <button className="secondary" onClick={() => lift(!lifted)}>
              {lifted ? 'Show notes' : 'Lift tutor ink'}
            </button>
          )}
        </div>
        <div className="rows">
          {(available.length ? available : memory).map((e) => (
            <div key={e.skill} className="row">
              <div className="between">
                <h3>{c.skills[e.skill].title}</h3>
                <Status e={e} />
              </div>
              {e.latest && <p className="move">{decisionLabel(id, e.skill, e.latest.variant)}</p>}
              <div className="between">
                <p>{lifted ? 'Help hidden for your next try.' : e.reason}</p>
                <button
                  className="square"
                  aria-label={'Practice ' + c.skills[e.skill].title}
                  onClick={() => start('solo', [e.skill])}
                >
                  <ArrowRight />
                </button>
              </div>
            </div>
          ))}
        </div>
      </article>
    )
  if (view === 'map') {
    const skill = c.skills[index],
      e = memory[index]
    const pos = [
      [50, 14],
      [25, 50],
      [75, 50],
      [50, 86],
    ]
    const connections = c.skills.flatMap((skill, i) =>
      skill.requires.map((r) => [c.skills.findIndex((s) => s.id === r), i]),
    )
    // Chains of prerequisites read vertically, while forks spread across the plane.
    if (id === 'algebra') pos.splice(0, 4, [50, 14], [50, 38], [50, 62], [50, 86])
    if (id === 'calculus') pos.splice(0, 4, [50, 14], [50, 50], [25, 86], [75, 86])
    return (
      <article className="page">
        <div className="eyebrow violet">
          <Network />
          {c.title}
        </div>
        <h1>Knowledge map</h1>
        <p className="lead">
          Follow the connections from prerequisites to new skills. Select a skill to inspect your
          evidence.
        </p>
        <div className="map">
          <svg width="100%" height="100%" aria-hidden="true">
            {connections.map(([a, b]) => (
              <line
                key={a + '-' + b}
                x1={pos[a][0] + '%'}
                y1={pos[a][1] + '%'}
                x2={pos[b][0] + '%'}
                y2={pos[b][1] + '%'}
                stroke={index === a || index === b ? '#a287f5' : '#605778'}
                strokeWidth={1.5}
                strokeDasharray={index === b ? '' : '5 4'}
              />
            ))}
          </svg>
          {c.skills.map((s, i) => (
            <button
              key={i}
              onClick={() => select(i)}
              className={'map-node ' + (i === index ? 'selected' : '')}
              style={{ left: pos[i][0] + '%', top: pos[i][1] + '%' }}
            >
              {s.title}
              <Status e={memory[i]} />
            </button>
          ))}
        </div>
        <section className="row detail">
          <div className="between">
            <h3>{skill.title}</h3>
            <span>
              {e.clean} unaided / {e.attempts} attempts
            </span>
          </div>
          <p>{skill.goal}</p>
          {skill.requires.length > 0 && (
            <p>
              Builds on{' '}
              {skill.requires.map((r) => c.skills.find((s) => s.id === r)?.title).join(' and ')}.
            </p>
          )}
          <p>{e.reason}</p>
          <div className="actions">
            <button className="secondary" onClick={() => start('guided', [index])}>
              Study this skill
            </button>
            <button className="primary" onClick={() => start('solo', [index])}>
              Try solo <ArrowRight />
            </button>
          </div>
        </section>
      </article>
    )
  }
  return (
    <article className="page">
      <div className="eyebrow violet">
        <CalendarDays />
        {c.title}
      </div>
      <h1>Study plan</h1>
      <p className="lead">
        {data.goals[id] || c.topic} ·{' '}
        {remaining > 0
          ? remaining + ' days to prepare'
          : remaining === 0
            ? 'Test today'
            : 'Choose your next test date'}
      </p>
      <div className="row between exam-row">
        <CalendarDays />
        <div>
          <h3>{c.title} test</h3>
          <p>{dateLabel(deadline)}</p>
        </div>
        <button className="secondary" onClick={edit}>
          Edit date
        </button>
      </div>
      <div className="section-title">
        <h2>Recommended order</h2>
        <button className="inline" onClick={setup}>
          <PencilLine />
          Customize
        </button>
      </div>
      <p className="muted">
        {remaining < 0
          ? 'Update the test date to plan your next review.'
          : remaining <= 1
            ? 'Your test is close. Prioritize a solo check of missed and assisted steps before you start new material.'
            : 'Ink puts missed and assisted steps first, then due checks and new skills.'}
      </p>
      <div className="rows">
        {order.map((i, n) => {
          const e = memory[i]
          return (
            <button
              key={i}
              className="row plan-row"
              onClick={() => start(e.latest ? 'solo' : 'guided', [i])}
            >
              <b>{n + 1}</b>
              <div>
                <h3>{c.skills[i].title}</h3>
                <p>
                  {needsReview(e)
                    ? 'Solo check today'
                    : e.next
                      ? remaining >= 0 && dayString(e.next) > deadline
                        ? 'Recheck before the test on ' + dateLabel(deadline)
                        : 'Return ' + dateLabel(e.next)
                      : c.skills[i].goal}
                </p>
              </div>
              <Status e={e} />
              <ChevronRight />
            </button>
          )
        })}
      </div>
      <button
        className="primary"
        onClick={() =>
          available.length
            ? start(
                'solo',
                available.map((e) => e.skill),
              )
            : start('guided', order)
        }
      >
        {available.length ? 'Check priority skills' : 'Start guided session'}
        <ArrowRight />
      </button>
    </article>
  )
}
