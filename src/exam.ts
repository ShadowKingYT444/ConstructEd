// Getting ready for a test. Everything here counts what the student really did: nothing is predicted or scored by guesswork.
import { gapsFrom, known, like } from './notes.ts'
import { build, fresh, starters, xNames } from './pages.ts'
import type { Ref } from './pages.ts'
import { doneMoves, isDue, loansOn, paid, uid, lineOf } from './book.ts'
import type { Book, Loan, Mock, Sheet } from './book.ts'
import { isName, readLine, same, value } from './math.ts'
import { shapeOf } from './turn.ts'
import { isMono } from './whole.ts'
import { judgeLine } from './check.ts'
import { readGuide } from './bring.ts'
import { titleOf, touched } from './threads.ts'

const DAY = 86_400_000
const dawn = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const topicOf = (r: Ref) => (r.family === 'number' ? `number.${r.p.k}` : r.family === 'formula' ? `formula.${r.p.k}` : r.family === 'turn' ? `turn.${(shapeOf(String(r.p.eq)) as { kind?: string }).kind}` : r.family === 'expand' && isMono(readLine(String(r.p.e), xNames).parts[0][0]) ? 'expand.powers' : r.family)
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

export type Task = { id: string; kind: 'loan' | 'topic' | 'test' | 'notes'; text: string; why: string; loan?: Loan; topic?: Topic; notes?: string; /** One point of those notes. */ point?: string; done: boolean }
/** The sets of notes that are on the test, the least known ones first. */
export const notesOn = (b: Book) => (b.notes ?? []).filter((n) => b.exam?.keys.includes(`notes.${n.id}`)).sort((x, y) => known(x) / x.points.length - known(y) / y.points.length)
export type Day = { t: number; tasks: Task[] }
/** One list for each day until the test. Topics rotate, so each one comes back after a gap instead of all at once. */
/** Two borrowed lines of one problem are two tasks, so each says which line it is. */
const borrowed = (b: Book, l: Loan) => {
  const from = b.sheets.find((s) => s.id === l.sheet)
  const line = from && !l.whole ? lineOf(from, l.move) : 0
  return `Do ${line ? `line ${line} of ` : ''}“${titleOf(from ?? ({ ref: l.ref } as Sheet))}” alone`
}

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
    for (const l of owed.slice(i * 3, i * 3 + 3)) tasks.push({ ...step(l), text: borrowed(b, l), why: 'You had help with this one' })
    for (const l of mine.filter((l) => paid(l) && (i ? dawn(l.due) === dawn(t) : isDue(l, now)))) tasks.push({ ...step(l), text: `Try a step from “${build(l.ref).title}” again`, why: 'You could do it a while ago. Can you still?' })
    // The day before, a full practice test comes first. After that, every third day or so.
    const test = left > 0 && [1, 4, 8, 12].includes(left - i)
    if (test) tasks.push({ id: `test${i}`, kind: 'test', text: 'Take a practice test', why: 'New numbers, no help, like the real thing', done: !i && !!b.mocks?.some((m) => m.done && today(m.done)) })
    // New points are spread over the days that are left, so none of them is new the night before.
    for (const s of notesOn(b)) {
      const did = i ? 0 : s.points.filter((p) => p.tries.some((x) => today(x.t))).length
      const fresh = s.points.filter((p) => !p.tries.length).length
      const back = s.points.filter((p) => p.tries.length && (i ? dawn(p.due) === dawn(t) : p.due <= now)).length
      const share = Math.min(8, Math.ceil((fresh + did) / Math.max(1, left - 1)))
      const todo = i ? (i * share < fresh ? share : 0) + back : Math.max(0, share - did) + back
      if (todo || did) tasks.push({ id: `notes.${s.id}`, kind: 'notes', notes: s.id, text: `Write ${todo === 1 ? 'one point' : `${todo || did} points`} from “${s.name}” from memory`, why: back ? 'Some of these are back for another look' : 'To see what you still know', done: !todo })
    }
    const n = Math.min(list.length, Math.max(0, (test ? 3 : 4) - tasks.length))
    for (let j = 0; j < n; j++) {
      const topic = list[(i * 2 + j) % list.length]
      if (tasks.some((x) => x.topic === topic) || tasks.some((x) => x.loan && topicOf(x.loan.ref) === topic.key)) continue
      tasks.push({ id: topic.key, kind: 'topic', topic, text: topic.tried + topic.right + topic.wrong ? `Do another “${topic.title}” problem` : `Try “${topic.title}”`, why: topic.wrong > topic.right ? 'You missed this on a practice test' : topic.tried || topic.right ? 'To keep it fresh' : 'You haven’t tried this one yet', done: !i && b.sheets.some((s) => topicOf(s.ref) === topic.key && today(touched(s)) && s.t >= dawn(now) && doneMoves(s).includes(build(s.ref).moves.at(-1)!.id)) })
    }
    return { t, tasks }
  })
}

/** A mixed set with new numbers. Topics the student needs most come up most, and never twice in a row. */
export function makeMock(b: Book, count: number, seed = Date.now() % 9973): Mock {
  const list = onTest(b)
  const sets = notesOn(b)
  const lines = sets.length ? gapsFrom(sets, list.length ? Math.floor(count / 2) : count, seed) : []
  const items = Array.from({ length: list.length ? count - lines.length : 0 }, (_, i) => ({ ref: fresh(list[i % list.length].ref, seed + i * 31), said: '' }))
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
  return { id: uid(), t: Date.now(), items: order, ...(lines.length ? { gaps: lines } : {}) }
}
/** Right means the final answer is right. How they got there is for the thread, not for the test. */
export function isRight(ref: Ref, said: string): boolean {
  if (!said.trim()) return false
  const page = build(ref)
  const mark = judgeLine(page, said, page.moves.slice(0, -1).map((m) => m.id), page.moves.slice(0, -1).map((m) => m.ink))
  return (mark.status === 'ok' && mark.move === page.moves.at(-1)!.id) || !!unfinished(ref, said)
}
/** x = 35/7 is the right number with one sum still to do. Gives the finished answer. */
export function unfinished(ref: Ref, said: string): string | undefined {
  if (!/^(linear|story|turn|formula|right)$/.test(ref.family) || !/\d\s*[-+*/·×÷]\s*\d/.test(said)) return
  const page = build(ref)
  const name = page.moves.at(-1)!.ink.match(/^([A-Za-zρ]+) = /)?.[1]
  const goal = name && page.cases.length === 1 ? page.cases[0][0]?.[name] : undefined
  if (goal === undefined) return
  try {
    const line = readLine(page.read?.(said) ?? said, page.names, page.units)
    const sides = line.parts.length === 1 ? line.parts[0].filter((n) => !isName(n, name!)) : []
    if (sides.length === 1 && same(value(sides[0], {}), goal, 1e-6)) return page.moves.at(-1)!.ink
  } catch { return }
}
export const finish = (m: Mock): Mock => ({ ...m, done: Date.now(), items: m.items.map((i) => ({ ...i, ok: isRight(i.ref, i.said) })), ...(m.gaps ? { gaps: m.gaps.map((g) => ({ ...g, ok: !!g.said.trim() && like(g.said.trim(), g.word) })) } : {}) })
export const score = (m: Mock) => ({ right: m.items.filter((i) => i.ok).length + (m.gaps ?? []).filter((g) => g.ok).length, of: m.items.length + (m.gaps?.length ?? 0) })

const is = (family: string, more: (r: Ref) => boolean = () => true) => (r: Ref) => r.family === family && more(r)
const rule = (...k: string[]) => is('formula', (r) => k.includes(String(r.p.k)))
/** What teachers call the topics on a study guide, and the problems here that belong to each. */
const called: [RegExp, (r: Ref) => boolean][] = [
  [/pythag|hypotenuse|right triangles?/i, is('right')],
  [/inequalit/i, is('inequality')],
  [/quadratic|parabola/i, is('quadratic')],
  [/\bfactor(?:ing|i[sz]\w+)?\b/i, is('factor')],
  [/\bexpand|\bfoil\b|distributive|polynomial|like terms/i, (r) => topicOf(r) === 'expand'],
  [/exponent|laws? of indices|powers? of (?:x|a product)/i, (r) => topicOf(r) === 'expand.powers'],
  [/systems? of|simultaneous|pairs? of equations/i, is('system')],
  [/\bslope|equations? of (?:a |the )?(?:straight )?lines?|linear functions?|y ?= ?mx/i, is('slope')],
  [/linear equations?|(?:multi|two|one)-?\s?step equations?|solving equations|solv\w+ for x/i, is('linear')],
  [/percent|discount|mark-?up|sales tax/i, (r) => is('percent')(r) || rule('off')(r)],
  [/^\W*(?:adding |subtracting |multiplying |dividing )?fractions?\b/i, is('fraction')],
  [/derivative|differentiat/i, is('derive')],
  [/tangent (?:line|to)/i, is('tangent')],
  [/\btrig|\bsine\b|cosine|soh/i, is('ladder')],
  [/projectile/i, is('launch')],
  [/free[- ]?fall|falling (?:object|bod)/i, rule('fall')],
  [/circumference|areas? of (?:a )?circles?|^\W*circles?\W*$/i, rule('circle')],
  [/distance.{1,8}time|^\W*(?:average )?speed\W*$|speed.{1,16}(?:distance|time)/i, rule('speed')],
  [/probabilit/i, is('chance')],
  [/\bmean\b|\baverages?\b/i, is('number', (r) => r.p.k === 'mean')],
  [/(?:simplif\w+|reduc\w+|equivalent) fractions|lowest terms|simplest form/i, is('number', (r) => r.p.k === 'low')],
  [/surds?|radicals?|square roots?/i, is('number', (r) => r.p.k === 'root')],
  [/order of operations|pemdas|bodmas|bidmas/i, is('number', (r) => r.p.k === 'sum')],
  [/substitut|evaluat|function notation/i, is('number', (r) => r.p.k === 'put')],
  [/(?:word|story) problems?/i, is('story')],
  [/absolute value/i, is('turn', (r) => /\|/.test(String(r.p.eq)))],
  [/radical|root equations?|square roots?/i, is('turn', (r) => /sqrt|√/.test(String(r.p.eq)))],
  [/rational (?:equation|expression)/i, is('turn', (r) => /\//.test(String(r.p.eq)))],
  [/angles? (?:in|of) (?:a )?triangles?|triangle (?:angles?|sum)|angle sum/i, rule('third')],
  [/areas? of (?:a )?triangles?/i, is('triangle')],
]
/** Only short lines count: a list of topics, or a heading. A sentence that happens to say "percent" is not a topic. */
export const named = (text: string): Ref[] => {
  const lines = text.split(/\n|[;•]/).map((l) => l.trim()).filter((l) => l && l.split(/\s+/).length <= 9 && !/[=?]/.test(l)).flatMap((l) => l.replace(/^[^:]{3,40}:/, '').split(/,| and | & /))
  return starters.filter((r) => called.some(([words, fits]) => fits(r) && lines.some((l) => words.test(l))))
}
