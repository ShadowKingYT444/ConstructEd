// Getting ready for a test. Everything here counts what the student really did: nothing is predicted or scored by guesswork.
import { build, fresh, starters } from './pages.ts'
import type { Ref } from './pages.ts'
import { doneMoves, isDue, loansOn, paid, uid } from './book.ts'
import type { Book, Loan, Mock } from './book.ts'
import { judgeLine } from './check.ts'
import { readGuide } from './bring.ts'
import { touched } from './threads.ts'

const DAY = 86_400_000
const dawn = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const topicOf = (r: Ref) => (r.family === 'formula' ? `formula.${r.p.k}` : r.family)
export const daysLeft = (day: string, now = Date.now()) => Math.round((new Date(`${day}T00:00:00`).getTime() - dawn(now)) / DAY)

export type Topic = { key: string; title: string; subject: string; ref: Ref; tried: number; finished: number; owed: Loan[]; right: number; wrong: number; last: number }
/** Every topic the student has met or was given, with what they have done on it. */
export function topics(b: Book): Topic[] {
  const all = new Map<string, Topic>()
  const at = (ref: Ref) => {
    const key = topicOf(ref)
    if (!all.has(key)) all.set(key, { key, title: build(ref).title, subject: build(ref).subject, ref, tried: 0, finished: 0, owed: [], right: 0, wrong: 0, last: 0 })
    return all.get(key)!
  }
  for (const g of b.guides ?? []) for (const f of readGuide(g.text)) if (f.ref) at(f.ref)
  for (const s of b.sheets) {
    const loans = loansOn(b, s)
    if (!s.entries.length && !loans.length) continue
    const t = at(s.ref)
    t.tried++
    t.last = Math.max(t.last, touched(s))
    t.owed.push(...loans.filter((l) => !paid(l)))
    if (doneMoves(s).includes(build(s.ref).moves.at(-1)!.id)) t.finished++
  }
  for (const m of b.mocks ?? []) if (m.done) for (const i of m.items) { const t = at(i.ref); t[i.ok ? 'right' : 'wrong']++; t.last = Math.max(t.last, m.done) }
  // Topics ticked for the test that have not come up yet.
  for (const r of starters) if (b.exam?.keys.includes(topicOf(r))) at(r)
  return [...all.values()]
}
/** What to practise first: owed steps and missed questions, then topics nobody has touched, then the rest. */
export const need = (t: Topic) => 4 * t.owed.length + 3 * Math.max(0, t.wrong - t.right) + (t.tried + t.right + t.wrong ? 0 : 2) - Math.min(t.finished + t.right, 5) * 0.5
export const onTest = (b: Book) => topics(b).filter((t) => b.exam?.keys.includes(t.key)).sort((x, y) => need(y) - need(x) || x.last - y.last)

export type Task = { id: string; kind: 'loan' | 'topic' | 'test'; text: string; why: string; loan?: Loan; topic?: Topic; done: boolean }
export type Day = { t: number; tasks: Task[] }
/** One list for each day until the test. Topics rotate, so each one comes back after a gap instead of all at once. */
export function plan(b: Book, now = Date.now()): Day[] {
  if (!b.exam) return []
  const left = daysLeft(b.exam.day, now)
  const list = onTest(b)
  const keys = new Set(list.map((t) => t.key))
  const mine = b.loans.filter((l) => keys.has(topicOf(l.ref)))
  const owed = mine.filter((l) => !paid(l))
  const today = (t: number) => dawn(t) === dawn(now)
  return Array.from({ length: Math.max(1, Math.min(left, 14)) }, (_, i) => {
    const t = dawn(now + 0) + i * DAY + DAY / 2
    const tasks: Task[] = []
    const step = (l: Loan) => ({ id: l.id, kind: 'loan' as const, loan: l, done: false })
    for (const l of owed.slice(i * 3, i * 3 + 3)) tasks.push({ ...step(l), text: `Do your borrowed step from “${build(l.ref).title}” alone`, why: 'Someone wrote this one for you' })
    for (const l of mine.filter((l) => paid(l) && (i ? dawn(l.due) === dawn(t) : isDue(l, now)))) tasks.push({ ...step(l), text: `Try a step from “${build(l.ref).title}” again`, why: 'You could do it a while ago. Can you still?' })
    // The day before, a full practice test comes first. After that, every third day or so.
    const test = left > 0 && [1, 4, 8, 12].includes(left - i)
    if (test) tasks.push({ id: `test${i}`, kind: 'test', text: 'Take a practice test', why: 'New numbers, no help, like the real thing', done: !i && !!b.mocks?.some((m) => m.done && today(m.done)) })
    const n = Math.min(list.length, Math.max(0, (test ? 3 : 4) - tasks.length))
    for (let j = 0; j < n; j++) {
      const topic = list[(i * 2 + j) % list.length]
      if (tasks.some((x) => x.topic === topic) || tasks.some((x) => x.loan && topicOf(x.loan.ref) === topic.key)) continue
      tasks.push({ id: topic.key, kind: 'topic', topic, text: topic.tried + topic.right + topic.wrong ? `Do another “${topic.title}” problem` : `Try “${topic.title}”`, why: topic.wrong > topic.right ? 'You missed this on a practice test' : topic.tried ? 'To keep it fresh' : 'You haven’t tried this one yet', done: !i && b.sheets.some((s) => topicOf(s.ref) === topic.key && today(touched(s)) && s.t >= dawn(now) && doneMoves(s).includes(build(s.ref).moves.at(-1)!.id)) })
    }
    return { t, tasks }
  })
}

/** A mixed set with new numbers. Topics the student needs most come up most, and never twice in a row. */
export function makeMock(b: Book, count: number, seed = Date.now() % 9973): Mock {
  const list = onTest(b)
  const items = Array.from({ length: count }, (_, i) => ({ ref: fresh(list[i % list.length].ref, seed + i * 31), said: '' }))
  const pool = items.map((x, i) => ({ x, key: topicOf(x.ref), at: (seed * (i + 3) * 7919) % 101 })).sort((p, q) => p.at - q.at)
  const order: typeof items = []
  for (let last = ''; pool.length; ) {
    const count = (key: string) => pool.filter((p) => p.key === key).length
    const open = pool.filter((p) => p.key !== last)
    const next = (open.length ? open : pool).reduce((a, b) => (count(b.key) > count(a.key) ? b : a))
    pool.splice(pool.indexOf(next), 1)
    order.push(next.x)
    last = next.key
  }
  return { id: uid(), t: Date.now(), items: order }
}
/** Right means the final answer is right. How they got there is for the thread, not for the test. */
export function isRight(ref: Ref, said: string): boolean {
  if (!said.trim()) return false
  const page = build(ref)
  const mark = judgeLine(page, said, page.moves.slice(0, -1).map((m) => m.id), page.moves.slice(0, -1).map((m) => m.ink))
  return mark.status === 'ok' && mark.move === page.moves.at(-1)!.id
}
export const finish = (m: Mock): Mock => ({ ...m, done: Date.now(), items: m.items.map((i) => ({ ...i, ok: isRight(i.ref, i.said) })) })
