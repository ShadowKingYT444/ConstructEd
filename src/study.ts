import {
  courses,
  problemFor,
  nextVariant,
  type Problem,
  type CourseId,
  type Course,
} from './curriculum.ts'

export type Message = { role: 'user' | 'assistant'; content: string }
export type Help = { kind: 'hint' | 'concept' | 'step' | 'chat'; text: string }
export type Task = {
  skill: number
  variant: number
  solo: boolean
  help: Help[]
  messages: Message[]
  written?: string
  selected: number | null
  answer: number | null
  completed: number | null
  flagged: boolean
}
export type Session = {
  id: string
  course: CourseId
  mode: 'guided' | 'solo'
  tasks: Task[]
  cursor: number
  started: number
  ended: number | null
  seconds: number
}
export type State = {
  sessions: Session[]
  active: CourseId
  exams: Record<CourseId, string>
  name: string
  model: boolean
  goals: Record<CourseId, string>
}
export type Evidence = {
  skill: number
  status: 'new' | 'retry' | 'solo' | 'due' | 'retained'
  reason: string
  attempts: number
  clean: number
  next: number | null
  latest?: Task
}
export function courseOf(id: CourseId) {
  return courses.find((c) => c.id === id)!
}
export function current(state: State) {
  return state.sessions.find((s) => s.course === state.active)!
}
export function dayString(time: number) {
  const d = new Date(time)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function daysLeft(date: string) {
  return Math.round((Date.parse(date) - Date.parse(dayString(Date.now()))) / 86400000)
}
export function initial(now = Date.now()): State {
  const exam = dayString(now + 7 * 86400000)
  return {
    sessions: [makeSession('physics', 'guided', [0, 1, 2, 3], [], now)],
    active: 'physics',
    exams: { physics: exam, algebra: exam, calculus: exam },
    goals: { physics: '', calculus: '', algebra: '' },
    name: 'Student',
    model: true,
  }
}
export function makeSession(
  course: CourseId,
  mode: Session['mode'],
  order: number[],
  sessions: Session[],
  now = Date.now(),
): Session {
  const memory = evidence(sessions, course, now)
  const tasks = order.map((skill) => {
    const { latest, status } = memory[skill]
    const same = mode === 'solo' || status === 'retry' || status === 'due'
    const variant = latest ? nextVariant(latest.variant, same) : 0
    return {
      skill,
      variant,
      solo: mode === 'solo',
      help: [],
      messages: [],
      selected: null,
      answer: null,
      completed: null,
      flagged: false,
    }
  })
  return {
    id: course + '-' + now + '-' + sessions.length,
    course,
    mode,
    tasks,
    cursor: 0,
    started: now,
    ended: null,
    seconds: 0,
  }
}
export function setTask(session: Session, task: Task): Session {
  return { ...session, tasks: session.tasks.map((t, i) => (i === session.cursor ? task : t)) }
}
export function logHelp(task: Task, kind: Help['kind'], text: string): Task {
  if (task.solo || task.completed !== null) throw Error('This attempt is closed to hints')
  return { ...task, help: [...task.help, { kind, text }] }
}
export function submit(task: Task, answer: number, now = Date.now()): Task {
  if (task.completed !== null || !Number.isInteger(answer) || answer < 0 || answer > 3)
    throw Error('Invalid attempt')
  return { ...task, answer, selected: answer, completed: now }
}
export function isRight(id: CourseId, t: Task) {
  return t.answer === problemFor(id, t.skill, t.variant).correct
}
export function evidence(sessions: Session[], id: CourseId, now = Date.now()): Evidence[] {
  // The list is newest first. Starting or resuming a plan never counts as an attempt.
  const all = sessions.filter((s) => s.course === id).flatMap((s) => s.tasks)
  return courseOf(id).skills.map((_, skill) => {
    const history = all.filter(
      (t) => t.skill === skill && (t.completed !== null || t.help.length || t.flagged),
    )
    const latest = history[0]
    const completed = history.filter((t) => t.completed !== null)
    const clean = completed.filter((t) => isRight(id, t) && !t.help.length)
    const base = { skill, attempts: completed.length, clean: clean.length, latest, next: null }
    if (!latest) return { ...base, status: 'new', reason: 'No attempts yet' }
    const helped = latest.help.at(-1)
    if (helped || latest.flagged || !isRight(id, latest)) {
      const reason =
        helped?.text ||
        (latest.flagged ? 'You saved this skill for review.' : 'Try this again after a missed question.')
      return { ...base, status: 'retry', reason }
    }
    const day = 86400000
    const retained = clean.some(
      (t) =>
        Math.floor(t.variant / 3) === Math.floor(latest.variant / 3) &&
        latest.completed! - t.completed! >= day,
    )
    const next = latest.completed! + (retained ? 3 : 1) * day
    return {
      ...base,
      status: now >= next ? 'due' : retained ? 'retained' : 'solo',
      next,
      reason:
        now >= next
          ? 'Check what stayed with you.'
          : retained
            ? 'Solved independently on separate days.'
            : 'Correct without hints. Recheck after a day.',
    }
  })
}
export function prioritize(course: Course, history: Session[], now = Date.now()) {
  const rank = { retry: 0, due: 1, new: 2, solo: 3, retained: 4 }
  return evidence(history, course.id, now)
    .sort((a, b) => rank[a.status] - rank[b.status])
    .map((e) => e.skill)
}

const phrases: Record<CourseId, RegExp[]> = {
  physics: [
    /component|vertical velocity|horizontal velocity|resolve|vector/i,
    /flight|air time|hang time/i,
    /height|apex|peak/i,
    /range|horizontal distance/i,
  ],
  calculus: [
    /power rule|differentiat/i,
    /slope|at a point/i,
    /tangent/i,
    /turning|stationary|critical point/i,
  ],
  algebra: [
    /leading coefficient|opening direction/i,
    /symmetry/i,
    /vertex/i,
    /zeros?|roots?|intercepts?|factor/i,
  ],
}
const subjects: Record<CourseId, RegExp> = {
  physics: /physics|projectile|kinematic|velocity|launch/i,
  calculus: /calculus|derivative|tangent line/i,
  algebra: /algebra|quadratic|parabola/i,
}
export function chooseCourse(text: string, fallback: CourseId): CourseId {
  return (
    courses.find((c) => subjects[c.id].test(text))?.id ??
    courses.find((c) => phrases[c.id].some((r) => r.test(text)))?.id ??
    fallback
  )
}
export function buildPlan(course: Course, goal: string, sessions: Session[], now = Date.now()) {
  const focus = new Set<number>()
  function add(i: number) {
    if (i < 0 || focus.has(i)) return
    focus.add(i)
    course.skills[i].requires.forEach((id) => add(course.skills.findIndex((s) => s.id === id)))
  }
  phrases[course.id].forEach((r, i) => {
    if (r.test(goal)) add(i)
  })
  return prioritize(course, sessions, now).filter((i) => !focus.size || focus.has(i))
}

export const storageKey = 'borrowed-ink-v1'
export function readState(): State {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (data && current(data)?.tasks.length && data.exams && data.goals) return data
  } catch {
    /* unavailable storage, demo still works in memory */
  }
  return initial()
}
export const formatTime = (value: number) =>
  [...(value >= 3600 ? [Math.floor(value / 3600)] : []), Math.floor(value / 60) % 60, value % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
export const dateLabel = (date: number | string) =>
  new Date(typeof date === 'string' ? date + 'T12:00:00' : date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })

// Require recall on solo questions where every option measures the same quantity.
// For expressions and qualitative choices keep the authored alternatives.
export function numericKey(t: Task, p: Problem) {
  if (!t.solo) return null
  const parts = p.choices.map((v) => /^([−-]?\d+(?:\.\d+)?)(?: (m\/s|m|s))?$/.exec(v))
  const expected = parts[p.correct]
  if (!expected || parts.some((part) => !part || part[2] !== expected[2])) return null
  return {
    unit: expected[2] ?? '',
    digits: expected[1].split('.')[1]?.length ?? 0,
    values: parts.map((m) => Number(m![1].replace('−', '-'))),
  }
}
export function readNumber(raw: string) {
  const str = raw.trim().replace('−', '-')
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(str) && Number.isFinite(Number(str)) ? Number(str) : null
}
export function submitNumber(t: Task, p: Problem, raw: string, now = Date.now()): Task {
  const key = numericKey(t, p),
    value = readNumber(raw)
  if (!key || value === null || t.completed !== null)
    throw Error('Expected a number on an open solo task')
  const answer = key.values.findIndex((n) =>
    key.digits === 0 ? value === n : Math.abs(n - value) < 0.5 * 10 ** -key.digits,
  )
  return { ...t, completed: now, answer, written: raw.trim() }
}

export type Proposal = { id: CourseId; skills: number[]; mode: Session['mode']; rationale: string }
export function propose(
  text: string,
  course: Course,
  sessions: Session[],
  now = Date.now(),
): Proposal | null {
  const practice =
    /\b(quiz me|test me|drill|solo|practice|retest|mock test|give me (another|a fresh|a new))\b/i.test(
      text,
    )
  const gaps =
    /\b(gaps?|missed|mistakes?|weak\w*|struggl\w*|with help|review next|study next|got wrong)\b/i.test(
      text,
    )
  const plan =
    /\b(study|plan|teach me|prepare|prep for|review|focus on|switch to|learn|work on)\b/i.test(text)
  if (!practice && !gaps && !plan) return null
  const id = chooseCourse(text, course.id)
  const chosen = courseOf(id)
  const memory = evidence(sessions, id, now)
  const urgent = memory.filter((e) => e.status === 'retry' || e.status === 'due').map((e) => e.skill)
  const matched = phrases[id].flatMap((r, i) => (r.test(text) ? [i] : []))
  if (gaps && urgent.length)
    return {
      id,
      mode: 'solo',
      skills: urgent,
      rationale:
        'I found ' +
        urgent.length +
        ' skill' +
        (urgent.length === 1 ? '' : 's') +
        ' to recheck. I’ll change the question and withhold hints until you answer.',
    }
  if (practice && !gaps)
    return {
      id,
      mode: 'solo',
      skills: matched.length ? matched : prioritize(chosen, sessions, now),
      rationale:
        'I can give you a fresh check without hints. Your results will update the knowledge map.',
    }
  if (
    !gaps &&
    !matched.length &&
    !subjects[id].test(text) &&
    !/(study plan|review|what (should|do) i study)/i.test(text)
  )
    return null
  return {
    id,
    mode: 'guided',
    skills: buildPlan(chosen, text, sessions, now),
    rationale: gaps
      ? 'No missed or due steps yet. I’ll use a guided session to check your starting point.'
      : 'I’ve included the foundations you’ll need and prioritized earlier gaps.',
  }
}
