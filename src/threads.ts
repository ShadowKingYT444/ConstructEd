// Threads: one problem, the work on it and everything said about it. This file names, sorts, finds and removes them.
import { build } from './pages.ts'
import { doneMoves, isDue, loansOn, paid } from './book.ts'
import type { Book, Loan, Sheet } from './book.ts'

/** A short problem is its own best name. A long one goes by its topic, until the student gives it a name. */
export function titleOf(s: Sheet): string {
  if (s.name) return s.name
  const page = build(s.ref)
  const prompt = page.prompt.replace(/\.$/, '')
  // Several word problems would all have the same name, so each is called by how its story starts.
  if (page.ref.family === 'story' && prompt.length > 38) return `${prompt.slice(0, 36).replace(/[\s,.]+\S*$/, '')}…`
  return prompt.length <= 38 ? prompt : page.title
}

/** The last time anything happened here. */
export const touched = (s: Sheet) => Math.max(s.t, ...s.entries.map((e) => e.t), ...(s.talk ?? []).map((m) => m.t), ...(s.checks ?? []).map((c) => c.t))
/** A thread nobody has written in yet. It is not worth keeping in the list. */
export const untouched = (b: Book, s: Sheet) => !s.entries.length && !s.nudges.length && !s.talk?.length && !s.checks?.length && !s.name && !loansOn(b, s).length

export type Ink = 'you' | 'lent' | 'paid' | 'none'
/** Who wrote each step, in order. */
export function inks(b: Book, s: Sheet): Ink[] {
  const done = doneMoves(s)
  const loans = loansOn(b, s)
  return build(s.ref).moves.map((m) => {
    const loan = loans.find((l) => l.move === m.id || l.whole)
    return loan ? (paid(loan) ? 'paid' : 'lent') : done.includes(m.id) ? 'you' : 'none'
  })
}
/** What the student still has to do here, in a few words. */
export function stateOf(b: Book, s: Sheet, now = Date.now()): string {
  const loans = loansOn(b, s)
  const owed = loans.filter((l) => !paid(l)).length
  const back = loans.filter((l) => isDue(l, now)).length
  if (owed) return `${owed} borrowed`
  if (back) return 'Ready to review'
  const all = inks(b, s)
  return all.every((i) => i !== 'none') || doneMoves(s).includes(build(s.ref).moves.at(-1)!.id) ? 'Finished' : s.entries.length ? 'In progress' : 'New'
}

const dawn = (t: number) => new Date(t).setHours(0, 0, 0, 0)
/** Pinned first, then by the day they were last used. */
export function groups(b: Book, look = '', now = Date.now()): { name: string; threads: Sheet[] }[] {
  const words = look.toLowerCase().split(/\s+/).filter(Boolean)
  const hit = (s: Sheet) => {
    const page = build(s.ref)
    const text = [titleOf(s), page.title, page.subject, page.prompt, ...s.entries.map((e) => e.text), ...(s.talk ?? []).map((m) => m.text)].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  }
  // A clean page nobody has written on is not a thread yet, unless it is the one on the desk.
  const list = b.sheets.filter((s) => !untouched(b, s) || (s.id === b.open && b.sheets.length > 1)).filter(hit).sort((x, y) => touched(y) - touched(x))
  const age = (s: Sheet) => Math.round((dawn(now) - dawn(touched(s))) / 86_400_000)
  const names: [string, (s: Sheet) => boolean][] = [
    ['Pinned', (s) => !!s.pin],
    ['Today', (s) => !s.pin && age(s) <= 0],
    ['Yesterday', (s) => !s.pin && age(s) === 1],
    ['Last 7 days', (s) => !s.pin && age(s) > 1 && age(s) <= 7],
    ['Older', (s) => !s.pin && age(s) > 7],
  ]
  return names.map(([name, is]) => ({ name, threads: list.filter(is) })).filter((g) => g.threads.length)
}

const change = (b: Book, id: string, f: (s: Sheet) => Sheet): Book => ({ ...b, sheets: b.sheets.map((s) => (s.id === id ? f(s) : s)) })
export const rename = (b: Book, id: string, name: string) => change(b, id, (s) => ({ ...s, name: name.trim().slice(0, 80) || undefined }))
export const pin = (b: Book, id: string) => change(b, id, (s) => ({ ...s, pin: !s.pin }))

/** What went with a deleted thread, so that Undo can bring all of it back. */
export type Gone = { sheet: Sheet; at: number; loans: Loan[]; open: string }
export function drop(b: Book, id: string, spare: () => Sheet): { book: Book; gone: Gone } {
  const at = b.sheets.findIndex((s) => s.id === id)
  const gone = { sheet: b.sheets[at], at, loans: b.loans.filter((l) => l.sheet === id), open: b.open }
  const rest = b.sheets.filter((s) => s.id !== id)
  const sheets = rest.length ? rest : [spare()]
  // The thread next to it opens, the way a chat app does it.
  const next = b.open === id ? [...sheets].sort((x, y) => touched(y) - touched(x))[0].id : b.open
  return { book: { ...b, sheets, open: next, loans: b.loans.filter((l) => l.sheet !== id) }, gone }
}
export function undo(b: Book, g: Gone): Book {
  const kept = b.sheets.filter((s) => !untouched(b, s) || s.id === b.open)
  return { ...b, sheets: [...kept.slice(0, g.at), g.sheet, ...kept.slice(g.at)], open: g.open, loans: [...b.loans, ...g.loans] }
}
