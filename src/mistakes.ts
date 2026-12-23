// The mistakes that students make most, each one worked out with the problem's own numbers.
// A mistake is only named when the student's line is exactly what that mistake gives.
import { bare, isName, isPlain, mentions, poly, readLine, same, show, value, walk } from './math.ts'
import type { Line, Names, Node } from './math.ts'

const near = (a: number, b: number) => same(a, b) || Math.abs(a - b) < 0.0051
const alike = (a: number[], b: number[]) => a.length === b.length && a.every((v) => b.some((w) => near(v, w))) && b.every((v) => a.some((w) => near(v, w)))
const term = (v: number, name = 'x') => (Math.abs(v) === 1 ? `${v < 0 ? '−' : ''}${name}` : `${show(v)}${name}`)

/** An equation as [x terms, plain numbers] on the left and then on the right. */
export type Sides = [number, number, number, number]
export const sidesOf = (l: Node, r: Node): Sides | undefined => {
  const [u, w] = [poly(l), poly(r)]
  return u && w && !u[0] && !w[0] ? [u[1], u[2], w[1], w[2]] : undefined
}

const kept = 'A plain number changed sides and kept its sign.'
const keptX = 'An x term changed sides and kept its sign.'
export const bracketRule = 'The number in front of a bracket has to reach every term inside it.'

/** What a bracket leaves behind when the number in front only reaches the x: the change in the plain number. */
const skipped = (n: Node) => {
  let gap = 0
  walk(n, (m) => {
    if (m.k !== 'bin' || m.op !== '*' || !mentions([m], 'x')) return
    const [k, inside] = mentions([m.b], 'x') ? [m.a, m.b] : [m.b, m.a]
    const q = bare(inside).k === 'var' || mentions([k], 'x') ? null : poly(inside)
    if (q) gap += q[2] - value(k, {}) * q[2]
  })
  return gap
}

/** Why x (or the edge of an inequality) came out as `v`. `solved` is a line such as x = 6. */
export function linearHint(v: number, [a1, b1, a2, b2]: Sides, solved: boolean, eq?: [Node, Node]): string | undefined {
  const [k, c] = [a1 - a2, b2 - b1]
  if (!k || !Number.isFinite(v) || same(v, c / k)) return
  const found = new Set<string>()
  const says = (at: number, text: string) => { if (Number.isFinite(at) && near(v, at)) found.add(text) }
  if (b1 && b2) says((b1 + b2) / k, kept)
  if (b1 && !b2) says(b1 / k, kept)
  if (a1 && a2) says(c / (a1 + a2), keptX)
  if (a1 && b1 && !a2) says(b2 / (a1 + b1), `${show(b1)} and ${term(a1)} aren’t alike, so they can’t be joined into one term.`)
  says(-c / k, 'One sign has flipped on the way.')
  if (b1 && !a2 && Math.abs(k) !== 1) says(b2 / k - b1, `Dividing by ${show(k)} has to reach every term, the ${show(Math.abs(b1))} as well.`)
  if (eq) { const [p, q] = eq.map(skipped); if (p || q) says((c - p + q) / k, bracketRule) }
  if (solved && Math.abs(k) !== 1) {
    const under = Math.round(1 / k)
    const over = Math.abs(k) < 1 && same(1 / k, under)
    const n = over ? under : k
    const what = over ? `x/${show(n)} means x divided by ${show(n)}. What undoes a division?` : `${term(k)} means ${show(k)} times x. What undoes that?`
    says(c, `That is what ${over ? `x/${show(n)}` : term(k)} comes to, and not x.`)
    for (const at of [c * k, c - n, c + n]) says(at, what)
    if (!over) says(k / c, `Divide by the ${show(k)}, not the other way round.`)
  }
  return found.size === 1 ? [...found][0] : undefined
}

/** The plain numbers that stand on their own in a side: the 4 in 2(x + 3) + 4. */
const loners = (n: Node, sign = 1): number[] => {
  const m = bare(n)
  if (m.k === 'bin' && /[+-]/.test(m.op) && mentions([m], 'x')) return [...loners(m.a, sign), ...loners(m.b, m.op === '-' ? -sign : sign)]
  return mentions([m], 'x') ? [] : [sign * value(m, {})]
}

/** One term was left out when both sides were multiplied or divided. */
export function leftOut(now: Sides, ref: Sides, eq?: [Node, Node]): string | undefined {
  if (ref.some((v, i) => !v && !same(now[i], 0))) return
  // 2(x + 3) + 4 = 20 turned into x + 3 + 4 = 10.
  if (eq) for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) for (const f of [1 / n, n]) for (const i of [1, 3]) for (const v of loners(eq[(i - 1) / 2])) {
    if (!v || same(v, ref[i]) || !ref.every((r, j) => same(now[j], j === i ? r * f + v * (1 - f) : r * f))) continue
    return `You ${f > 1 ? 'multiplied' : 'divided'} by ${n}, but the ${show(Math.abs(v))} didn’t change. Every term on both sides has to be ${f > 1 ? 'multiplied' : 'divided'}.`
  }
  const live = [0, 1, 2, 3].filter((i) => ref[i])
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20]) for (const f of [n, 1 / n, -n, -1 / n]) {
    const hit = live.filter((i) => same(now[i], ref[i] * f))
    const miss = live.filter((i) => !hit.includes(i))
    if (!miss.length || (hit.length < miss.length && Math.abs(f) > 1) || !hit.some((i) => i % 2 === 0) || !miss.every((i) => same(now[i], ref[i]))) continue
    const say = (list: number[]) => list.map((i) => (i % 2 ? show(Math.abs(ref[i])) : term(ref[i]).replace('0.33x', 'x/3').replace('0.5x', 'x/2').replace('0.25x', 'x/4').replace('0.2x', 'x/5'))).join(' and the ')
    const did = Math.abs(f) > 1 ? 'multiplied' : 'divided'
    const by = show(Math.abs(f) > 1 ? f : 1 / f)
    return hit.length >= miss.length ? `You ${did} by ${by}, but the ${say(miss)} didn’t change. Every term on both sides has to be ${did}.` : `Only the ${say(hit)} was ${did} by ${by}. Every term on both sides has to be.`
  }
}

/** 2x/5 or x/5 for x/2 + x/3, and x + x once the other side was multiplied by `times`. */
export function badFraction(n: Node, got: number, times?: number): string | undefined {
  const parts: [number, number][] = []
  let plain = true
  walk(n, (m) => {
    if (m.k === 'bin' && m.op === '/' && mentions([m.a], 'x') && isPlain(m.b)) { const q = poly(m.a); if (q && !q[0] && !q[2]) parts.push([q[1], value(m.b, {})]); else plain = false }
    if (m.k === 'bin' && m.op === '-') plain = false
  })
  if (!plain || parts.length < 2) return
  const under = parts.reduce((s, [, d]) => s + d, 0)
  const tops = parts.reduce((s, [t]) => s + t, 0)
  if (times) return same(got, tops) && !same(got, times * parts.reduce((s, [t, d]) => s + t / d, 0)) ? `You multiplied the right side by ${show(times)}. On the left only the bottoms went away. What is ${show(times)} times ${term(parts[0][0])}/${show(parts[0][1])}?` : undefined
  return same(got, tops / under) || same(got, 1 / under) ? 'Fractions with different bottoms don’t add up by adding the bottoms. Halves and thirds have to become the same kind of piece first.' : undefined
}

export type Curve = { l: Node; r: Node; a: number; b: number; c: number; roots: number[]; names: Names }
const factorsOf = (n: Node): Node[] => {
  const m = bare(n)
  if (m.k === 'bin' && m.op === '*') return [...factorsOf(m.a), ...factorsOf(m.b)]
  return m.k === 'bin' && m.op === '^' && bare(m.a).k !== 'var' && same(value(m.b, {}), 2) ? [...factorsOf(m.a), ...factorsOf(m.a)] : [n]
}
const curved = (n: Node) => { const f = factorsOf(n).filter((m) => mentions([m], 'x')); return f.length > 1 ? f : undefined }
const only = (sides: Node[]) => {
  const [u, w] = [poly(sides[0]), poly(sides[1])]
  return u && w && !u[0] && !w[0] && u[1] !== w[1] ? (w[2] - u[2]) / (u[1] - w[1]) : NaN
}
const say = (a: number, b: number, c: number) => `${a ? `${a === 1 ? '' : a === -1 ? '−' : show(a)}x²` : ''}${b ? `${a ? (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : show(Math.abs(b))}x` : ''}${c ? `${c < 0 ? ' − ' : ' + '}${show(Math.abs(c))}` : ''}`

export function quadraticSlip(q: Line, { l, r, a, b, c, roots, names }: Curve, zero: boolean, seen: string[] = []): string | undefined {
  // The part under the root says what went wrong, even when it has no root at all.
  let inside: number | undefined
  for (const n of q.parts.flat()) walk(n, (m) => { if (m.k === 'fn' && !mentions([m.a], 'x')) inside ??= value(m.a, {}) })
  if (inside !== undefined && a * c && !same(inside, b * b - 4 * a * c)) {
    if (same(inside, b * b + 4 * a * c)) return `Look under the root again. It is b² − 4ac, and here 4ac is ${show(4 * a * c)}.`
    if (b < 0 && same(inside, -b * b - 4 * a * c)) return `Look under the root again. ${show(b)} squared is ${show(b * b)}, because a minus times a minus is a plus.`
  }
  const vals = q.parts.map((p) => (p.length === 2 ? only(p) : NaN))
  const [L0, R0] = [poly(l)!, poly(r)!]
  if (vals.every(Number.isFinite)) {
    const rooted = [q.raw, ...seen].some((t) => /[√±]|sqrt|\+-/.test(t))
    // x(x − 5) = −6 does not split into x = −6 and x − 5 = −6.
    const before = seen.flatMap((t) => { try { return readLine(t, names).parts } catch { return [] } }).filter((p) => p.length === 2)
    for (const [u, w] of [[l, r], ...before]) for (const [one, other] of [[u, w], [w, u]]) {
      const f = curved(one)
      const k = isPlain(other) ? value(other, {}) : 0
      if (!f || !k) continue
      const at = f.map((n) => { const m = poly(n); return m && m[1] ? (k - m[2]) / m[1] : NaN })
      const nil = f.map((n) => { const m = poly(n); return m && m[1] ? -m[2] / m[1] : NaN })
      if (vals.length > 1 && alike(vals, nil)) return `Those numbers make a bracket 0, and here the product has to be ${show(k)}.`
      if (vals.every((v) => at.some((x) => near(x, v))) && vals.some((v) => !roots.some((x) => near(x, v)))) return `A product only splits like that when it equals 0. Two numbers can multiply to ${show(k)} in many ways.`
    }
    const turned = roots.map((x) => -x)
    if (vals.length > 1 && !alike(roots, turned) && alike(vals, turned)) return rooted ? `The formula starts with −b. Here b is ${show(b)}, so look at that sign again.` : 'Both signs are the wrong way round. Put each value back into its bracket and see if it makes zero.'
    if (vals.length > 1 && rooted) {
      const D = b * b - 4 * a * c
      const pair = (top: number, root: number, under: number) => [(top - root) / under, (top + root) / under]
      const list: [number[], string][] = [
        [pair(-b, Math.sqrt(b * b + 4 * a * c), 2 * a), `Look under the root again. It is b² − 4ac, and here 4ac is ${show(4 * a * c)}.`],
        [[-b - Math.sqrt(D) / (2 * a), -b + Math.sqrt(D) / (2 * a)], 'The whole top is divided by 2a, and that includes −b.'],
        [pair(-b, Math.sqrt(D), 1), 'That’s only the top of the formula. All of it is divided by 2a.'],
        ...(a !== 1 ? [[pair(-b, Math.sqrt(D), 2), `The bottom of the formula is 2a, and a is ${show(a)} here.`], [pair(-b, Math.sqrt(D), a), `The bottom of the formula is 2a, and a is ${show(a)} here.`]] as [number[], string][] : []),
        ...(D > 1 ? [[pair(-b, D, 2 * a), 'The formula takes the square root of b² − 4ac. That root is missing here.']] as [number[], string][] : []),
        [pair(b, Math.sqrt(b * b + 4 * a * c), 2 * a), `The formula starts with −b, and under the root it is b² − 4ac. Look at both signs again. Here b is ${show(b)} and c is ${show(c)}.`],
      ]
      for (const [at, text] of list) if (at.every(Number.isFinite) && !alike(at, roots) && alike(vals, at)) return text
    }
    if (vals.length > 1 && a !== 1) {
      const [right, off] = [vals.filter((v) => roots.some((x) => near(x, v))), vals.filter((v) => !roots.some((x) => near(x, v)))]
      if (right.length && off.length === 1 && roots.some((x) => !right.some((v) => near(x, v)) && [2, 3, 4, 5, 6, Math.abs(a)].some((m) => near(x * m, off[0])))) return 'One of them is right. In the bracket for the other one, x has a number in front of it, so there is one more thing to undo.'
    }
    if (!b && q.parts.every((p) => p.some((n) => isName(n, 'x')))) {
      const k = -c / a
      const v = Math.abs(vals[0])
      if (near(v, k / 2)) return 'x² means x times x, not 2 times x.'
      if (near(v, k * k)) return 'That squares it once more. What undoes a square?'
      if (near(v, k)) return 'That is what x² comes to, and not x.'
    }
  }
  if (q.parts.length !== 1 || q.parts[0].length !== 2) return
  const [u, w] = q.parts[0].map((n) => poly(n))
  if (!u || !w) return
  const all = u.map((v, i) => v - w[i])
  // Completing the square: (x + 3)² brings a 9 with it.
  let h: number[] | null = null
  for (const n of q.parts[0]) walk(n, (m) => { if (m.k === 'bin' && m.op === '^' && bare(m.a).k !== 'var' && same(value(m.b, {}), 2)) { const t = poly(m.a); if (t && t[1] === 1 && !t[0]) h = t } })
  const inner = h as number[] | null
  if (inner && same(all[0], 1) && same(all[1], 2 * inner[2])) {
    const [B, C, H] = [b / a, c / a, inner[2]]
    const K = H * H - all[2]
    if (B && same(2 * H, B)) {
      if (same(K, -C)) return `The bracket is right, but (x ${H < 0 ? '−' : '+'} ${show(Math.abs(H))})² also makes a ${show(H * H)} that wasn’t there before. What keeps the two sides equal?`
      if (same(K, H * H + C)) return `The bracket is right. The ${show(Math.abs(C))} changed sides and kept its sign.`
    }
    if (B && same(H, B)) return `Multiply that bracket out. It has ${term(2 * B)} in the middle, and the problem has ${term(B)}.`
  }
  const side = q.parts[0].findIndex((n) => curved(n))
  if (side >= 0) {
    const [own, other] = side ? [w, u] : [u, w]
    if ([a, b, c].every((v, i) => same(own[i], v)) && other.some((v) => v)) return `Those brackets already multiply out to ${say(a, b, c)}. What does that leave on the other side?`
    return `Your brackets multiply out to ${say(own[0], own[1], own[2])}. ${zero ? `The problem has ${say(a, b, c)}.` : 'Compare that with the problem when one side is 0.'}`
  }
  if (all[0]) {
    const s = all[0] / a
    const [B, C] = [all[1] / s, all[2] / s]
    if (same(B, b) && !same(C, c)) return `The x² and x terms are right. ${L0[2] && R0[2] && same(Math.abs(C), Math.abs(L0[2] + R0[2])) || (same(C, -c) && c) ? kept : 'Check the plain number.'}`
    if (same(C, c) && !same(B, b)) return !B && b && [l, r].some(curved) ? 'Two terms times two terms makes four products. The ones in the middle are missing here.' : `The x² term and the plain number are right. ${(same(B, -b) && b) || (L0[1] && R0[1] && same(Math.abs(B), Math.abs(L0[1] + R0[1]))) ? keptX : 'Check the x terms.'}`
    if (same(B, -b) && same(C, -c) && b && c) return 'Everything changed its sign except the x² term. Look at that one again.'
  }
}

/** x² + 6x is not 7x. Such a line can still be true for one of the answers. */
export function joined(q: Line, { a, b, c }: Curve): string | undefined {
  if (q.parts.length !== 1 || q.parts[0].length !== 2 || !b || q.parts[0].some(curved)) return
  const [u, w] = q.parts[0].map((n) => poly(n))
  if (!u || !w || u[0] || w[0]) return
  const [B, C] = [u[1] - w[1], u[2] - w[2]]
  if (!same(Math.abs(B), Math.abs(a + b)) || !same(Math.abs(C), Math.abs(c)) || a + b === 0 || Math.abs(B) === 1) return
  return `${term(a, 'x²')} and ${term(b)} aren’t alike, so they can’t be joined into one term.`
}

const flat = (l: Line): [number, number, number] | undefined => {
  const [m, n] = l.parts[0]
  const f = (x: number, y: number) => value(m, { x, y }) - value(n, { x, y })
  const k = f(0, 0)
  const [A, B] = [f(1, 0) - k, f(0, 1) - k]
  return [2, -3].every((t) => same(f(t, t + 1), A * t + B * (t + 1) + k)) ? [A, B, -k] : undefined
}

export function systemSlip(l: Line, eqs: number[][]): string | undefined {
  if (l.parts.length !== 1 || l.parts[0].length !== 2) return
  const now = flat(l)
  if (!now) return
  const [A, B, C] = now
  for (const [a, b, c] of eqs) for (const n of [2, 3, 4, 5, 6, 7, 8, 9]) for (const s of [n, -n]) if ([1, -1].some((t) => same(A, t * a * s) && same(B, t * b * s) && same(C, t * c))) return `You multiplied the left side by ${show(s)}. The right side has to be multiplied by ${show(s)} as well.`
  if (!!A === !!B) return
  const got = A ? C / A : C / B
  const letter = A ? 'x' : 'y'
  const [[a1, b1, c1], [a2, b2, c2]] = eqs
  const at = A ? [a1, a2, b1, b2] : [b1, b2, a1, a2]
  const put = () => {
    // One line put into the other, with the number in front reaching only the first term.
    for (const [[p, q, c], [P, Q, D]] of [[eqs[0], eqs[1]], [eqs[1], eqs[0]]].map(([e, f]) => (letter === 'x' ? [[e[1], e[0], e[2]], [f[1], f[0], f[2]]] : [e, f]))) {
      if (!p || !P || P === 1) continue
      const [k, m] = [c / p, -q / p]
      for (const [slope, text] of [[m, P < 0 ? 'A minus in front of a bracket changes the sign of both terms inside it.' : bracketRule], [-P * m, 'A minus in front of a bracket changes the sign of both terms inside it.']] as const) {
        if (text !== bracketRule && P > 0) continue
        if (slope + Q && !same(slope, P * m) && same(got, (D - P * k) / (slope + Q))) return text
      }
    }
  }
  // A line such as 16 + y + 2y = 28 comes from putting one line into the other.
  const spread = (l.raw.match(new RegExp(letter, 'g')) ?? []).length > 1
  const said = spread ? put() : undefined
  if (said) return said
  // One of the plain numbers was not multiplied along with its line.
  for (let m = 1; m < 7; m++) for (const n of [1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]) {
    // Nobody doubles both lines when they could be added as they are, so 2 and 2 is no slip to name.
    if ((m === 1 && Math.abs(n) === 1) || [2, 3, 5].some((k) => m % k === 0 && n % k === 0) || !same(m * at[2] + n * at[3], 0)) continue
    const K = m * at[0] + n * at[1]
    for (const [u, v] of [[1, Math.sign(n)], [1, n], [m, Math.sign(n)]]) if ((u !== m || v !== n) && same(got, (u * c1 + v * c2) / K)) return 'Multiply the whole line, the plain number too. One of them was left as it was.'
  }
}
