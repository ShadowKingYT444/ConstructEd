// What is on every page, who wrote it, and what is still owed. Saved on this device only.
import { build } from './pages.ts'
import type { Pt, Ref } from './pages.ts'
import type { Gap, Notes } from './notes.ts'

export type From = 'tutor' | 'paste' | 'helper'
export type Entry = {
  id: string
  t: number
  by: 'you' | From
  kind: 'line' | 'stroke'
  text: string
  pts?: Pt[]
  snap?: [Pt, Pt]
  move?: string
  status: 'ok' | 'work' | 'no'
  note: string
  /** A right sum that the page can't place. It gets no tick. */
  loose?: boolean
  /** A right answer with nothing under it. It takes this step as soon as a line that supports it is on the page. */
  waits?: string
  /** Earlier steps that this same line shows too. */
  also?: string[]
}
/** idea: told what to do, wrote it alone. ink: someone else wrote the line. */
export type Level = 'idea' | 'ink'
export type Try = { t: number; ref: Ref; ok: boolean; text: string; pts?: Pt[]; note: string }
export type Loan = { id: string; sheet: string; ref: Ref; move: string; level: Level; from: From; t: number; tries: Try[]; kept: number; due: number; whole?: boolean }
export type Sheet = { id: string; ref: Ref; t: number; /** The question as the student wrote it. */ words?: string; entries: Entry[]; nudges: { t: number; move: string }[]; lifted: boolean; /** Steps the student has seen in an answer that was pasted and then closed. */ shown?: string[]; name?: string; /** Opened from the exam plan, or from the practice test with this id. */ via?: string; pin?: boolean; talk?: Said[]; checks?: Checked[] }
/** One message in the thread's talk with the tutor. */
export type Said = { t: number; by: 'you' | 'tutor'; text: string }
/** One interactive check: which one, what the student expected first, and how many tries it took. */
export type Checked = { id: string; t: number; kind: string; seed: number; guess?: string; tries: number; ok: boolean; /** The figure as it stood when it was right. */ state?: Record<string, number> }
/** The worksheet the student pasted or opened. It stays, so the next question is one press away. */
export type Guide = { id: string; name: string; text: string; t: number }
export type Book = { v: 2; sheets: Sheet[]; open: string; loans: Loan[]; guides?: Guide[]; exam?: Exam; mocks?: Mock[]; notes?: Notes[] }
/** The test the student is getting ready for. */
export type Exam = { name: string; day: string; keys: string[] }
/** One practice test: the questions, what was written, and whether it was right. */
export type Mock = { id: string; t: number; items: { ref: Ref; said: string; ok?: boolean }[]; /** Missing words from the student's own notes. */ gaps?: Gap[]; done?: number }

export const day = 86_400_000
/** Days until a step is checked again, after 1, 2, 3 and more successes in a row. */
export const gaps = [1, 3, 7, 21]
/** Midnight, some days on: "tomorrow" starts in the morning and not 24 hours after the last try. */
export const morning = (t: number, days: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.getTime()
}
export const uid = () => Math.random().toString(36).slice(2, 9)
export const newSheet = (ref: Ref, t = Date.now()): Sheet => ({ id: uid(), ref, t, entries: [], nudges: [], lifted: false })

export const loansOn = (book: Book, sheet: Sheet) => book.loans.filter((l) => l.sheet === sheet.id)
export const paid = (l: Loan) => l.kept > 0
export const isDue = (l: Loan, now = Date.now()) => l.kept > 0 && l.due <= now
/** Which line of the page took this step, counted as the page shows them. */
export const lineOf = (s: Sheet, move: string) => s.entries.filter((e) => e.kind === 'line' || e.move).findIndex((e) => e.status === 'ok' && e.move === move) + 1
/** A bare answer counts once there is a drawing, a step or a sum on the page that it can rest on. */
export const holdsUp = (entries: Entry[], given = '') => entries.some((e) => !e.waits && (e.move || (e.kind === 'line' && /[\da-z)]\s*[-−+*·×÷/^²³]\s*[\da-z(√]|²|³|√|sqrt|\d\s*(?:%|percent)\s*of\b|\d\s*[a-z]\s*=|=\s*\d+\s*[a-z]/i.test(e.text) && !bare(given).includes(bare(e.text)))))
const bare = (t: string) => t.toLowerCase().replace(/[−–]/g, '-').replace(/[\s*·×]/g, '')
export const support = (entries: Entry[], given = ''): Entry[] =>
  holdsUp(entries, given)
    ? entries.map((e) => (e.waits ? { ...e, status: 'ok' as const, move: e.waits, waits: undefined, note: '' } : e))
    : entries
export const doneMoves = (s: Sheet) => [...new Set(s.entries.flatMap((e) => (e.status === 'ok' && e.move ? [e.move, ...(e.also ?? [])] : [])))]

/** Two problems are the same when their numbers are. */
export const alike = (a: Ref, b: Ref) => [a, b].map((r) => JSON.stringify([r.family, Object.entries(r.p).sort()]).replace(/\s/g, '')).every((t, _, all) => t === all[0])

/** Where a question of the worksheet stands. */
export function standing(b: Book, ref: Ref): 'new' | 'started' | 'on loan' | 'finished' {
  const s = b.sheets.find((x) => alike(x.ref, ref))
  if (!s || !(s.entries.length || loansOn(b, s).length)) return 'new'
  if (loansOn(b, s).some((l) => !paid(l))) return 'on loan'
  return nextMove(s) ? 'started' : 'finished'
}

/** The next step is the first one after the furthest step on the page. Steps done in the head are skipped. */
export function nextMove(s: Sheet) {
  const { moves } = build(s.ref)
  const done = doneMoves(s)
  const last = Math.max(-1, ...done.map((id) => moves.findIndex((m) => m.id === id)))
  return moves[last + 1]
}

/** Steps nobody wrote down, but which a later line could not be right without. A bare answer proves none of them. */
export function inHead(s: Sheet): string[] {
  const { moves } = build(s.ref)
  const done = doneMoves(s)
  const last = moves[moves.length - 1].id
  // One step of their own is enough to believe the rest was done in the head. The answer alone is not.
  const working = s.entries.some((e) => (e.kind === 'line' && !e.move && !e.waits) || (e.by === 'you' && !!e.move && e.move !== last) || (e.move === last && /=.*=|(?<![\^\d.])\d+(\.\d+)?\s*[-−+*·×/÷^]\s*[\d(π]|π\s*[*·×(]|sqrt|√|sin|cos/i.test(e.text)))
  const out = new Set<string>()
  const dig = (id: string) => moves.find((m) => m.id === id)!.needs.forEach((n) => { if (!done.includes(n)) out.add(n); dig(n) })
  done.filter((id) => id !== last || working).forEach(dig)
  if (moves[0].ink === 'draw' && !done.includes(moves[0].id) && done.some((id) => id !== last)) out.add(moves[0].id)
  return [...out]
}

export type Step = { id: string; name: string; state: 'you' | 'idea' | 'ink' | 'paid'; loan?: Loan }
export function steps(book: Book, s: Sheet): Step[] {
  const loans = loansOn(book, s)
  const done = doneMoves(s)
  return build(s.ref)
    .moves.filter((m) => done.includes(m.id))
    .map((m) => {
      const loan = loans.find((l) => l.move === m.id)
      return { id: m.id, name: m.name, state: loan ? (paid(loan) ? 'paid' : loan.level) : 'you', loan }
    })
}

/** Everything on the page that stands on ink the student has not paid back. */
/** `own`: the student reached the end by another full method. `held`: borrowed steps that they also did in a way of their own. */
export function shaky(book: Book, s: Sheet, own = false, held: string[] = []) {
  const { moves, skips = [] } = build(s.ref)
  const loans = loansOn(book, s)
  const owed = new Set(loans.filter((l) => !paid(l)).map((l) => l.move))
  const proven = new Set(loans.filter(paid).map((l) => l.move))
  const falls = new Set<string>()
  const firm = new Set<string>()
  // A step paid back stands on its own evidence, so it also holds up what was built on it.
  for (const m of moves) {
    const base = m.needs.every((n) => firm.has(n))
    if (proven.has(m.id) || (base && (!owed.has(m.id) || held.includes(m.id)))) firm.add(m.id)
    if (!proven.has(m.id) && !base) falls.add(m.id)
  }
  const last = moves[moves.length - 1]
  const stands = (id: string): boolean => firm.has(id) || (skips.includes(id) && moves.find((m) => m.id === id)!.needs.every(stands))
  if (own && last.needs.every(stands)) falls.delete(last.id)
  return { owed, falls }
}

/** `whole` is for a full method that came in one go, such as a pasted Heron. It is paid back with a whole new problem. */
export function borrow(book: Book, sheet: Sheet, move: string, level: Level, from: From, t = Date.now(), whole = false): Book {
  const old = book.loans.find((l) => l.sheet === sheet.id && l.move === move)
  if (old) return { ...book, loans: book.loans.map((l) => (l === old ? { ...l, level: level === 'ink' ? 'ink' : l.level, from } : l)) }
  return { ...book, loans: [...book.loans, { id: uid(), sheet: sheet.id, ref: sheet.ref, move, level, from, t, tries: [], kept: 0, due: t, ...(whole ? { whole } : {}) }] }
}

export function settle(loan: Loan, attempt: Try): Loan {
  // Practice before the due date is recorded, but only a check on or after it moves the date.
  const counts = !attempt.ok || loan.kept === 0 || attempt.t >= loan.due
  const kept = attempt.ok ? loan.kept + (counts ? 1 : 0) : 0
  const due = !attempt.ok ? attempt.t : counts ? morning(attempt.t, gaps[Math.min(kept, gaps.length) - 1]) : loan.due
  return { ...loan, tries: [...loan.tries, attempt], kept, due }
}

/** A page the app wrote to show the idea. It is labelled as one, and it never reaches the loan card. */
export function exampleBook(): Book {
  const sheet = newSheet({ family: 'linear', p: { eq: '3(x - 4) = x + 6' } })
  const line = (text: string, move: string, by: Entry['by']): Entry => ({ id: uid(), t: sheet.t, by, kind: 'line', text, move, status: 'ok', note: '' })
  sheet.entries = [line('3x - 12 = x + 6', 'open', 'tutor'), line('2x = 18', 'gather', 'you'), line('x = 9', 'value', 'you')]
  return borrow({ v: 2, sheets: [sheet], open: sheet.id, loans: [] }, sheet, 'open', 'ink', 'tutor')
}

const key = 'borrowed-ink-v2'
export function load(first: Ref): Book {
  try {
    const b = JSON.parse(localStorage.getItem(key) ?? '') as Book
    if (b.v === 2) {
      // One page that no longer opens must not take the others with it.
      const sheets = b.sheets.filter((s) => {
        try {
          return !!build(s.ref)
        } catch {
          return false
        }
      })
      if (sheets.length) return { ...b, sheets, open: sheets.some((s) => s.id === b.open) ? b.open : sheets[0].id, loans: b.loans.filter((l) => sheets.some((s) => s.id === l.sheet)) }
    }
  } catch {
    /* first visit, or storage from an older version */
  }
  const sheet = newSheet(first)
  return { v: 2, sheets: [sheet], open: sheet.id, loans: [] }
}
export function save(book: Book) {
  try {
    localStorage.setItem(key, JSON.stringify(book))
    return true
  } catch {
    return false
  }
}

/** A page and its loans packed into a link, so a tutor can open it without an account or a server. */
export const pack = (book: Book, s: Sheet) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ s, l: loansOn(book, s) }))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
export function unpack(code: string): Book | null {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const { s, l } = JSON.parse(new TextDecoder().decode(bytes)) as { s: Sheet; l: Loan[] }
    build(s.ref)
    return { v: 2, sheets: [s], open: s.id, loans: l }
  } catch {
    return null
  }
}
export const date = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export function dueText(t: number, now = Date.now()) {
  const days = Math.ceil((t - now) / day)
  return days <= 0 ? 'now' : days === 1 ? 'tomorrow' : `in ${days} days`
}
