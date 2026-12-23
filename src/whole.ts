// Pages about an expression, such as "Expand 3(x − 4) + 2x". There is nothing to solve here, so a line
// is right when it says the same as the problem for every x.
import { bare, holds, isName, isPlain, mentions, show, value } from './math.ts'
import type { Env, Line, Node } from './math.ts'
import type { Mark } from './check.ts'
import type { Page } from './pages.ts'

/** What an expression page is about, and the slips it can name. */
export type Whole = {
  at: (x: number) => number
  env: (x: number) => Env
  /** The problem as it was given, so copying it out decides nothing. */
  given: string
  /** Names the mistake in one side of a line. */
  slip: (side: Node) => string | undefined
  /** Lines about one piece of the work, such as "3 + 4 = 7" while factoring. */
  part?: (line: Line, done: string[]) => { status: Mark['status']; move?: string; note: string } | undefined
  /** What the page calls the thing it compares with. */
  noun: string
}

const tries = [2, 3, -1, 0.5, 5]
const target: Node = { k: 'var', n: 'E', s: '' }
export const agree = (sides: Node[], page: Page) => tries.every((x) => holds(sides, { ...page.whole!.env(x), E: page.whole!.at(x) }))
export const isWhole = (n: Node, page: Page) => agree([n, target], page)
/** Every side of a line that says the same as the problem. */
export const wholes = (line: Line, page: Page) => line.parts.flat().filter((n) => isWhole(n, page))

export function judgeWhole(page: Page, line: Line, done: string[], seen: string[]): Mark {
  const w = page.whole!
  if (line.rel.some((r) => /[<>≤≥]/.test(r))) return { status: 'huh', note: 'There’s nothing to compare here. Write the expression in another way.' }
  const part = w.part?.(line, done)
  if (part) return { line, ...part } as Mark
  for (const p of line.parts) {
    const solves = p.length > 1 && !agree(p, page) && (p.some((n) => isPlain(n) && value(n, {}) === 0) || (p.some((n) => isName(n, 'x')) && p.some(isPlain)))
    if (solves && page.names.some(([, n]) => n === 'x')) return { status: 'huh', note: page.say?.('The problem isn’t an equation, so x can be any number. Leave out the equals sign and keep the expression.') ?? 'The problem isn’t an equation, so x can be any number. Leave out the equals sign and keep the expression.' }
    const right = p.find((n) => isWhole(n, page))
    const bad = p.length === 1 || right ? p.find((n) => !isWhole(n, page)) : p.find((n) => !agree([p[0], n], page))
    if (!bad) continue
    const x = tries.find((v) => v !== Number(page.ref.p.x) && [bad, p[0]].every((n) => Number.isFinite(value(n, w.env(v)))) && Math.abs(value(bad, w.env(v)) - (right || p.length === 1 ? w.at(v) : value(p[0], w.env(v)))) > 0.01) ?? 2
    const has = mentions(p, 'x') || mentions(p, 'D') || mentions(p, 'y')
    if (p.length > 1 && !right) {
      const [a, b] = [value(p[0], w.env(x)), value(bad, w.env(x))]
      return { status: 'no', line, note: w.slip(bad) ?? (has ? `The two sides aren’t the same. With x = ${x} they come to ${show(a)} and ${show(b)}.` : `The two sides don’t match: ${show(a)} and ${show(b)}.`) }
    }
    return { status: 'no', line, note: w.slip(bad) ?? `Try a number. With x = ${x}, ${w.noun} comes to ${show(w.at(x))} and this comes to ${show(value(bad, w.env(x)))}.` }
  }
  const move = [...page.moves].reverse().find((m) => m.match?.(line, seen))
  if (move) return done.includes(move.id) ? { status: 'work', line, note: 'That’s true. You’ve done this step already, so it counts as working.' } : { status: 'ok', line, move: move.id, note: '' }
  const text = (t: string) => t.replace(/\s|\*|·/g, '').replace(/²/g, '^2').replace(/−/g, '-')
  if (line.parts.some((p) => p.some((n) => isWhole(n, page))) && text(line.raw) === text(w.given)) return { status: 'work', line, note: 'That’s the problem as it was given. Now change its form.' }
  return { status: 'work', line, note: page.partly?.(line) ?? 'That’s true. I’ll keep it as working.' }
}

/** One term: a number in front and a power of x. */
export type Term = [number, number]
/** Multiplied out, but not collected: (x + 3)(x − 2) gives x², −2x, 3x and −6. */
export function pieces(n: Node): Term[] | null {
  const b = bare(n)
  if (b.k === 'num') return [[b.v, 0]]
  if (b.k === 'var') return b.n === 'x' ? [[1, 1]] : null
  if (b.k === 'neg') return pieces(b.a)?.map(([c, p]): Term => [-c, p]) ?? null
  if (b.k !== 'bin') return null
  const [l, r] = [pieces(b.a), pieces(b.b)]
  if (!l || !r) return null
  if (b.op === '+') return [...l, ...r]
  if (b.op === '-') return [...l, ...r.map(([c, p]): Term => [-c, p])]
  if (b.op === '*') return l.flatMap(([c, p]) => r.map(([d, q]): Term => [c * d, p + q]))
  // x⁵ over x² is a power again, as long as the bottom has no more x's than the top.
  if (b.op === '/' && r.length === 1 && r[0][0] && r[0][1] && l.every(([, p]) => p >= r[0][1])) return l.map(([c, p]): Term => [c / r[0][0], p - r[0][1]])
  if (r.length !== 1 || r[0][1] !== 0) return null
  if (b.op === '/') return l.map(([c, p]): Term => [c / r[0][0], p])
  const k = r[0][0]
  if (!Number.isInteger(k) || k < 0 || k > (l.length === 1 ? 20 : 6)) return null
  if (l.length === 1) return [[l[0][0] ** k, l[0][1] * k]]
  let out: Term[] = [[1, 0]]
  for (let i = 0; i < k; i++) out = out.flatMap(([c, p]) => l.map(([d, q]): Term => [c * d, p + q]))
  return out
}
/** Like terms added up, highest power first. */
export function collect(terms: Term[]): Term[] {
  const by = new Map<number, number>()
  for (const [c, p] of terms) by.set(p, (by.get(p) ?? 0) + c)
  return [...by].map(([p, c]): Term => [Math.abs(c) < 1e-9 ? 0 : Number(c.toFixed(9)), p]).filter(([c]) => c).sort((a, b) => b[1] - a[1])
}
export const isSum = (n: Node): n is Extract<Node, { k: 'bin' }> => n.k === 'bin' && (n.op === '+' || n.op === '-')
/** There is still a bracket to multiply out. */
export function splits(n: Node): boolean {
  if (n.k === 'par' || n.k === 'unit') return splits(n.a)
  if (n.k === 'neg') return isSum(bare(n.a)) || splits(n.a)
  if (n.k !== 'bin') return false
  if (n.op !== '+' && n.op !== '-' && (isSum(bare(n.a)) || isSum(bare(n.b)))) return true
  if (n.op === '-' && isSum(bare(n.b))) return true
  return splits(n.a) || splits(n.b)
}
export const addends = (n: Node): Node[] => {
  const b = bare(n)
  return b.k === 'neg' ? (isSum(bare(b.a)) ? addends(b.a) : [b]) : isSum(b) ? [...addends(b.a), ...addends(b.b)] : [b]
}
export const factors = (n: Node): Node[] => {
  const b = bare(n)
  return b.k === 'neg' ? factors(b.a) : b.k === 'bin' && b.op === '*' ? [...factors(b.a), ...factors(b.b)] : [b]
}
const whole = (a: number, b: number): number => (b ? whole(b, a % b) : Math.abs(a))
/** 3x/2 is finished. 4x/2 and x⁵/x² can still be divided. */
const divided = (m: Extract<Node, { k: 'bin' }>) => {
  if (mentions([m.b], 'x')) return false
  if (!mentions([m.a], 'x')) return true
  const [top, low] = [pieces(m.a), value(m.b, {})]
  return finished(m.a) && top?.length === 1 && !(Number.isInteger(top[0][0]) && Number.isInteger(low) && whole(top[0][0], low) !== 1)
}
/** 6x² is finished. 2 · 3x² and x · x still have a product left in them. */
const finished = (n: Node): boolean => {
  const f = factors(n)
  return f.filter((m) => !mentions([m], 'x')).length <= 1 && f.filter((m) => mentions([m], 'x')).length <= 1 && f.every((m) => m.k !== 'bin' || (m.op === '^' ? bare(m.a).k === 'var' : m.op !== '/' || divided(m)))
}
export const collected = (n: Node) => {
  const all = pieces(n)
  return !!all && !splits(n) && addends(n).every(finished) && addends(n).length === Math.max(1, collect(all).length)
}
/** One term that isn't in its shortest form yet, such as (2x³)(4x²), (2x)³ or x⁵/x². */
/** 12x/4x is how people type 12x over 4x, so the letter goes under the line too. 1/2x stays half of x. */
export const under = (raw: string) => raw.replace(/([a-z)]\s*(?:\^\s*\d+|[²³])?\s*\/\s*)(\d+(?:\.\d+)?[a-z](?:\s*\^\s*\d+|[²³])?)(?![\w(^])/gi, '$1($2)')
export const isMono = (n: Node) => { const t = pieces(n); return !!t && t.length === 1 && t[0][1] >= 0 && mentions([n], 'x') && !splits(n) && !collected(n) }
