// The most useful thing to do now, for someone who comes back.
import { doneMoves, isDue, loansOn, paid } from './book.ts'
import type { Book, Loan } from './book.ts'
import { build } from './pages.ts'
import { daysLeft, plan } from './exam.ts'
import { titleOf, touched, untouched } from './threads.ts'

export type Next = { id: string; text: string; why: string; act: string; loan?: Loan; thread?: string; notes?: string; exam?: boolean }

const over = (b: Book, id: string) => {
  const s = b.sheets.find((x) => x.id === id)!
  const last = build(s.ref).moves.at(-1)!.id
  return doneMoves(s).includes(last)
}

export function nextUp(b: Book, now = Date.now()): Next[] {
  const out: Next[] = []
  const name = (l: Loan) => { const s = b.sheets.find((x) => x.id === l.sheet); return s ? titleOf(s) : build(l.ref).title }
  const due = b.loans.filter((l) => paid(l) && isDue(l, now))
  if (due[0]) out.push({ id: 'due', text: due.length === 1 ? `A step from “${name(due[0])}” is back` : `${due.length} steps are back`, why: 'You did it alone before. See if it’s still there.', act: 'Do it alone', loan: due[0] })
  const owed = b.loans.filter((l) => !paid(l)).sort((x, y) => y.t - x.t)
  if (owed[0]) out.push({ id: 'owed', text: `You borrowed a step in “${name(owed[0])}”`, why: owed.length > 1 ? `And ${owed.length - 1} more on your loan card.` : 'Do that one step alone and the page is yours.', act: 'Do it alone', loan: owed[0] })
  const half = b.sheets.filter((s) => !untouched(b, s) && s.entries.length && !loansOn(b, s).length && !over(b, s.id)).sort((x, y) => touched(y) - touched(x))[0]
  if (half) out.push({ id: 'half', text: `You’re partway through “${titleOf(half)}”`, why: `${half.entries.length === 1 ? 'One line' : `${half.entries.length} lines`} in so far.`, act: 'Keep going', thread: half.id })
  const set = (b.notes ?? []).map((n) => ({ n, due: n.points.filter((p) => p.tries.length && p.due <= now).length })).sort((x, y) => y.due - x.due)[0]
  if (set?.due) out.push({ id: 'notes', text: `${set.due === 1 ? 'One point' : `${set.due} points`} from “${set.n.name}” ${set.due === 1 ? 'is' : 'are'} back`, why: 'See how much is still there.', act: 'Write from memory', notes: set.n.id })
  if (b.exam) {
    const left = daysLeft(b.exam.day, now)
    const todo = left < 0 ? 0 : plan(b, now)[0].tasks.filter((t) => !t.done).length
    if (todo) out.push({ id: 'exam', text: `${b.exam.name} is ${left > 1 ? `in ${left} days` : left === 1 ? 'tomorrow' : 'today'}`, why: `${todo === 1 ? 'One thing' : `${todo} things`} left on today’s list.`, act: 'Open the plan', exam: true })
  }
  return out.slice(0, 3)
}
