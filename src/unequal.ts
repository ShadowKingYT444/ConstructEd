// Marks a line of an inequality. Two lines agree when they allow exactly the same numbers.
import { isPlain, mentions, poly, readLine, same, show, value } from './math.ts'
import type { Line, Node } from './math.ts'
import type { Mark } from './check.ts'
import { linearHint, sidesOf } from './mistakes.ts'
import { xNames } from './pages.ts'
import type { Page } from './pages.ts'

export const mirror: Record<string, string> = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '=': '=' }
const works = (a: number, rel: string, b: number) => (same(a, b) ? /[≤≥=]/.test(rel) : rel === '=' ? false : /[<≤]/.test(rel) ? a < b : a > b)

/** Where the statement is true: which side of which number. `null` when it is not about x to the first power. */
export function region(sides: Node[], rel: string): { edge: number; way: string } | 'any' | null {
  const [l, r] = sides.map((n) => poly(n))
  if (!l || !r || l[0] || r[0]) return null
  const k = l[1] - r[1]
  if (Math.abs(k) < 1e-9) return 'any'
  return { edge: (r[2] - l[2]) / k, way: k < 0 ? mirror[rel] : rel }
}

export function judgeUnequal(page: Page, line: Line, done: string[]): Mark {
  const no = (note: string): Mark => ({ status: 'no', line, note })
  if (line.parts.length > 1) return { status: 'huh', note: 'Write one statement on each line here.' }
  let [sides] = line.parts
  let [rel] = line.rel
  if (sides.length === 1) return { status: 'huh', note: page.half?.(line) ?? 'Add a sign such as < or ≥, and the other side.' }
  // "x < 6/2 = 3" is a statement and a sum.
  if (sides.length === 3 && rel[1] === '=' && !mentions(sides.slice(1), 'x')) {
    const [b, c] = sides.slice(1).map((n) => value(n, {}))
    if (!same(b, c, 0.004)) return no('Right up to the last equals sign. Work that part out again.')
    sides = [sides[0], sides[2]]
    rel = rel[0]
  }
  if (sides.length !== 2) return { status: 'huh', note: 'Use one sign on each line here.' }
  const [first] = readLine(String(page.ref.p.eq), xNames).parts
  const sign = readLine(String(page.ref.p.eq), xNames).rel[0]
  const at = (x: number) => first.map((n) => value(n, { x }))
  const says = (x: number) => { const [a, b] = at(x); return `${show(a, 4)} ${sign} ${show(b, 4)}` }
  const goal = region(first, sign) as { edge: number; way: string }
  const mine = region(sides, rel)
  if (!mine) return { status: 'huh', note: 'I can only check lines with x to the first power here.' }
  if (mine === 'any') {
    const [a, b] = sides.map((n) => value(n, { x: 0 }))
    if (!works(a, rel, b)) return no(mentions(sides, 'x') ? 'No number can make this line true, so something changed on the way here.' : `That isn’t true: ${show(a)} and ${show(b)}.`)
    return { status: 'work', line, note: mentions(sides, 'x') ? 'True whatever x is, so it says nothing about this problem yet.' : 'That’s true. I’ll keep it as working.' }
  }
  // 2.99 is not 3. Only an edge that never ends, such as 7/3, may be rounded.
  const ends = Math.abs(goal.edge * 1e4 - Math.round(goal.edge * 1e4)) < 1e-6
  const edge = same(mine.edge, goal.edge) || (!ends && Math.abs(mine.edge - goal.edge) <= 0.005)
  if (rel === '=') return edge ? { status: 'huh', note: 'That’s the edge, where both sides are equal. Which side of it makes the problem true?' } : no(`At the edge both sides are equal. With x = ${show(mine.edge)} they are ${at(mine.edge).map((v) => show(v)).join(' and ')}.`)
  if (!edge || mine.way !== goal.way) {
    if (edge && mine.way[0] !== goal.way[0] && /[<≤]/.test(mine.way) === /[<≤]/.test(goal.way)) {
      const both = show(at(goal.edge)[0])
      return no(/[≤≥]/.test(mine.way) ? `This line lets x be exactly ${show(goal.edge)}. Then both sides are ${both}, and the problem needs one to be bigger.` : `With x = ${show(goal.edge)} both sides are ${both}, and ${sign} allows that. This line leaves it out.`)
    }
    const [from] = readLine(String(page.ref.p.eq), xNames).parts
    const ref = sidesOf(from[0], from[1])
    const alone = sides.some((n) => !mentions([n], 'x') && isPlain(n)) && sides.some((n) => /^x$/.test(line.raw.replace(/[^a-z]/gi, '')) && poly(n)?.[1] === 1 && !poly(n)?.[2])
    const slip = edge ? ` ${alone ? `The ${show(goal.edge)} is` : 'The numbers are'} right. Look at which way the sign points.` : ref ? ` ${linearHint(mine.edge, ref, alone, [from[0], from[1]]) ?? ''}`.trimEnd() : ''
    const allows = (x: number) => works(x, mine.way, mine.edge)
    const right = (x: number) => works(x, goal.way, goal.edge)
    // A number halfway between the two edges shows the mistake without printing the right edge.
    const middle = (mine.edge + goal.edge) / 2
    const near = Array.from({ length: 121 }, (_, i) => (i % 2 ? (i + 1) / 2 : -i / 2)).filter((x) => edge || !same(x, goal.edge)).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
    const extra = [...near, middle].find((x) => allows(x) && !right(x))
    if (extra !== undefined) return no(`This line allows x = ${show(extra, 4)}. With that, the problem says ${says(extra)}.${slip}`)
    const lost = [...near, middle].find((x) => right(x) && !allows(x))!
    return no(`x = ${show(lost, 4)} works in the problem, because ${says(lost)}. This line leaves it out.${slip}`)
  }
  const plain: Line = { ...line, parts: [sides], rel: [rel] }
  const move = [...page.moves].reverse().find((m) => m.match?.(plain))
  if (!move) return { status: 'work', line, note: sides.some((n) => !mentions([n], 'x') && !isPlain(n)) ? 'True. Now work it out to one number.' : 'That’s true. I’ll keep it as working.' }
  return done.includes(move.id) ? { status: 'work', line, note: 'That’s true. You’ve done this step already, so it counts as working.' } : { status: 'ok', line, move: move.id, note: '' }
}

/** "Can x be 2?" is answered by trying it, which is what a student should do too. */
export function tryNumber(page: Page, x: number) {
  const { parts: [sides], rel: [sign] } = readLine(String(page.ref.p.eq), xNames)
  const [a, b] = sides.map((n) => value(n, { x }))
  return { ok: works(a, sign, b), says: `With x = ${show(x)} the problem says ${show(a)} ${sign} ${show(b)}.` }
}
