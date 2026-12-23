// Shows why a false line cannot be right, by trying the student's own number in the problem.
// It never says what the right line is, so it is free.
import { isName, isPlain, mentions, poly, readLine, same, show, value } from './math.ts'
import type { Env, Node } from './math.ts'
import { plane, xNames } from './pages.ts'
import type { Page } from './pages.ts'

/** The numbers that would make this statement true, or null when that cannot be told. */
function wants(sides: Node[], name: string, known: Env = {}): number[] | null {
  const [l, r] = sides.map((n) => poly(n, name, known))
  if (!l || !r) return null
  const [a, b, c] = l.map((v, i) => v - r[i])
  if (Math.abs(a) < 1e-9) return Math.abs(b) < 1e-9 ? [] : [-c / b]
  const d = b * b - 4 * a * c
  return d < 0 ? [] : [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)]
}
const about = (v: number) => (same(v, Number(v.toFixed(2)), 1e-9) ? show(v) : `about ${show(v)}`)
const money = (v: number) => `$${Number.isInteger(Number(v.toFixed(2))) ? show(v) : v.toFixed(2)}`
const degrees = (r: number) => show((r * 180) / Math.PI, 1)

/** h = √(169 − 25) = 11 goes wrong at its last equals sign, and everything in front of it is fine. */
export function lastSlip(claim: Node[], env: Env) {
  const v = claim.map((n) => value(n, env))
  return claim.length > 2 && v.every(Number.isFinite) && v.slice(0, -1).every((x) => same(x, v[0], 0.004)) ? 'Right up to the last equals sign. Work that part out again.' : undefined
}

/** `claim` is the false statement, `all` is everything on the line, and `done` holds the steps on the page. */
export function evidence(page: Page, claim: Node[], all: Node[][], done: string[]): string | undefined {
  const { family, p } = page.ref
  const env = page.cases[0][0]
  const one = (name: string, known: Env = {}) => {
    if (!mentions(claim, name)) return undefined
    const v = wants(claim, name, known)
    return v?.length ? Math.max(...v) : undefined
  }
  const direct = claim.some((n) => page.names.some(([, x]) => isName(n, x))) && claim.some(isPlain)

  if (family === 'linear' || family === 'quadratic') {
    const [l, r] = readLine(String(p.eq), xNames).parts[0]
    const found = wants(claim, 'x')
    if (!found) return
    if (!found.length) return 'No number can make this line true, so something changed on the way here.'
    const v = found.find((x) => !page.cases.some((c) => same(c[0].x, x, 1e-6)))
    if (v === undefined) return 'This line keeps one answer and loses the other.'
    const [a, b] = [l, r].map((n) => show(value(n, { x: v })))
    if (a === b) return
    return direct ? `Try it: with x = ${show(v)} the problem says ${a} = ${b}.` : `This line needs x to be ${about(v)}. With that, the problem says ${a} = ${b}.`
  }

  if (family === 'percent') {
    const v = one('p')
    if (v === undefined || v <= 0) return
    const up = p.dir === 'up'
    const end = v * (1 + ((up ? 1 : -1) * Number(p.rate)) / 100)
    const test = `${up ? `dd ${p.rate}% to` : `ake ${p.rate}% off`} ${money(v)} and you get ${money(end)}. The story ends at ${money(Number(p.after))}.`
    const [rate, after] = [Number(p.rate) / 100, Number(p.after)]
    const is = (x: number) => same(v, x, 0.0005)
    const more = is(after / rate) ? ` ${show(rate)} is only the part that ${up ? 'was added' : 'came off'}.` : is(up ? after / (1 - rate) : after / (1 + rate)) ? ` Times ${show(up ? 1 - rate : 1 + rate)} is a price that ${up ? 'falls, and this one rose' : 'rises, and this one fell'}.` : is(up ? after - Number(p.rate) : after + Number(p.rate)) || is(up ? after - rate : after + rate) ? ' A percent is a part of the price, not an amount of money.' : ''
    if (more) return `${direct ? `Try it: ${up ? 'a' : 't'}` : `This line makes the price before ${money(v)}. ${up ? 'A' : 'T'}`}${test}${more}`
    return direct ? `Try it: ${up ? 'a' : 't'}${test}` : `This line makes the price before ${money(v)}. ${up ? 'A' : 'T'}${test}`
  }

  if (family === 'right' || family === 'triangle') {
    const half = family === 'triangle'
    const name = half ? 'h' : 'x'
    const leg = half || p.c !== undefined
    const [a, k] = half ? [Number(p.b) / 2, Number(p.s)] : [Number(p.a), Number(leg ? p.c : p.b)]
    if (half && mentions(claim, 'A')) {
      const v = one('A', { h: env.h, b: env.b })
      if (v === undefined) return
      if (same(v, env.A / 2, 0.004)) return 'That is the area of one half of the picture.'
      return done.includes('solve') ? `The box around the triangle is ${p.b} by ${show(env.h)}. How much of that box does it fill?` : 'That does not fit these three sides. Which height did you use?'
    }
    const v = one(name)
    if (v === undefined || v <= 0) return
    const true2 = leg ? k * k - a * a : a * a + k * k
    const sign = leg ? -1 : 1
    if (same(v, true2, 0.002)) return `That is ${name}², the square built on that side. One more step turns it into a length.`
    if (same(v, true2 / 2, 0.002)) return 'Halving does not undo a square. Which number times itself gives it?'
    if (same(v * v, k + sign * a, 0.002)) return `The other two sides have to be squared too, not only ${name}.`
    if (same(v * v, 2 * (k + sign * a), 0.002)) return `Squaring ${k} means ${k} times ${k}, not ${k} times 2.`
    if ([k + a, k - a].some((x) => same(v, Math.abs(x), 0.002))) return 'Lengths do not add or subtract around a corner. Their squares do.'
    if (leg && v >= k) return half ? `The slanted side is ${k} cm and the height is the shortest way to the other side, so it has to be shorter than that.` : `The longest side is ${k} cm, so x has to be shorter than that.`
    if (!leg && v <= Math.max(a, k)) return `x is the longest side, so it has to be more than ${Math.max(a, k)} cm.`
    if (!leg && v >= a + k) return `Going around the corner is ${show(a + k)} cm. x goes straight across, so it has to be shorter.`
    if (done.includes('setup')) return leg ? `Try it: ${show(v)}² + ${show(a)}² is ${show(v * v + a * a)}, and ${k}² is ${k * k}.` : `Try it: ${a}² + ${k}² is ${show(true2)}, and ${show(v)}² is ${show(v * v)}.`
    return half ? `With a height of ${show(v)} cm the slanted sides would be ${show(Math.hypot(v, a))} cm, not ${k}.` : `Sides of ${show(a)}, ${show(k)} and ${show(v)} cm do not fit around a right angle.`
  }

  if (family === 'ladder') {
    const v = one('h')
    const length = Number(p.length)
    if (v === undefined || v <= 0) return
    if (v >= length) return `The ladder is ${length} m long, so h has to be less than that.`
    const lean = p.want === 'foot' ? Math.acos(v / length) : Math.asin(v / length)
    if (same(v, env.h / length, 0.004)) return `That is h for a ladder 1 m long. This one is ${length} m.`
    return `With h = ${show(v)} the ladder would lean at ${degrees(lean)}°, not ${p.angle}°.`
  }

  if (family === 'launch') {
    const [speed, g] = [Number(p.v), Number(p.g ?? 9.8)]
    const known = { v: speed, g, q: Number(p.angle), y: env.y, vx: env.vx }
    if (mentions(claim, 't')) {
      const v = one('t', known)
      if (v === undefined) return
      if (v <= 0) return 'That makes the time zero or less.'
      if (v > 3 * env.t) return `That is ${show(v, 1)} s in the air. Gravity takes ${g} m/s away every second, so a ball that starts at ${speed} m/s cannot stay up that long.`
      return done.includes('part') ? `In ${show(v)} s gravity changes the speed by ${show(v * g, 1)} m/s. This ball leaves going up at ${show(env.y, 1)} and lands going down at ${show(env.y, 1)}.` : `Which upward speed did you use? The ${speed} m/s arrow is slanted.`
    }
    const v = one('y', { v: speed, g, q: Number(p.angle) })
    if (v === undefined || v <= 0) return
    if (v >= speed) return `The whole arrow is ${speed} m/s, so the part that points up has to be less.`
    return `If ${show(v)} of the ${speed} m/s pointed up, the ball would leave at ${degrees(Math.asin(v / speed))}°, not ${p.angle}°.`
  }

  if (family === 'tangent') {
    const [a, b, c, x] = [p.a, p.b, p.c, p.x].map(Number)
    const y = a * x * x + b * x + c
    const again = (m: number) => `A line with slope ${show(m)} at that point crosses the curve again at x = ${show((m - b) / a - x)}, so it does not only touch it.`
    if (mentions(claim, 'y') && mentions(claim, 'x')) {
      const at = [x, x + 1].map((q) => wants(claim, 'y', { x: q, m: env.m })?.[0])
      if (at[0] === undefined || at[1] === undefined) return
      const far = wants(claim, 'y', { x: x + 3, m: env.m })?.[0]
      if (far !== undefined && !same(far - at[0], 3 * (at[1] - at[0]), 1e-6)) return 'That is a curve, and a tangent is a straight line. The slope in it has to be one number, not a rule with x in it.'
      return same(at[0], y, 1e-6) ? again(at[1] - at[0]) : `At x = ${show(x)} this line is at ${show(at[0])}, and the curve is at ${show(y)}.`
    }
    for (const height of ['P', 'y'])
      if (mentions(claim, height) && !mentions(claim, 'm')) {
        const v = wants(claim, height)?.[0]
        return v === undefined ? undefined : `Put x = ${show(x)} into the curve again. It does not come out at ${show(v)}.`
      }
    const v = mentions(claim, 'D') ? wants(claim, 'D', { x })?.[0] : one('m', { x, y })
    if (v === undefined || same(v, env.m, 1e-6)) return
    return !mentions(claim, 'D') && same(v, 2 * a * y + b, 1e-6) ? `That puts ${show(y)} in for x. The point is at x = ${show(x)}.` : again(v)
  }

  if (family === 'slope') {
    const [x1, y1, x2, y2] = [p.x1, p.y1, p.x2, p.y2].map(Number)
    const m = (y2 - y1) / (x2 - x1)
    if (mentions(claim, 'y') && mentions(claim, 'x')) {
      for (const [x, y] of [[x1, y1], [x2, y2]]) {
        const v = wants(claim, 'y', { x, m, b: env.b })?.[0]
        if (v !== undefined && !same(v, y, 1e-6)) return `At x = ${show(x)} this line is at ${show(v)}, and the point is at ${show(y)}.`
      }
      return 'It passes through both points, but it is not a straight line.'
    }
    if (mentions(claim, 'b')) {
      const v = one('b', { m })
      if (v === undefined) return
      if ([[x1, y1], [x2, y2]].some(([x, y]) => same(v, x - m * y, 1e-6))) return `In (${show(x1)}, ${show(y1)}) the first number is x and the second is y.`
      return `If b were ${show(v)}, the line would be at ${show(m * x1 + v)} when x is ${show(x1)}. The point is at ${show(y1)}.`
    }
    const v = one('m')
    if (v === undefined) return
    if (direct && !same(Math.abs(Number(p.x2) - Number(p.x1)), 1) && same(v, Number(p.y2) - Number(p.y1))) return 'That is how far up the line goes from one point to the other. Slope is how far up it goes for one step across.'
    if (same(v, 1 / m, 0.004) && !same(Math.abs(m), 1)) return 'That is the steps across divided by the steps up. Slope says how far up the line goes for each step across.'
    if (same(v, -m, 0.004)) return 'The size is right. Take the two points in the same order on top and underneath.'
    return `Start at (${show(x1)}, ${show(y1)}) and go to x = ${show(x2)} with slope ${show(v)}. You end at y = ${show(y1 + v * (x2 - x1))}, and the point is at ${show(y2)}.`
  }

  if (family === 'system') {
    const [e, f] = [plane(String(p.e1))!, plane(String(p.e2))!]
    const says = (q: number[], x: number, y: number) => `${show(q[0] * x + q[1] * y)} = ${show(q[2])}`
    const [x, y] = ['x', 'y'].map((n) => all.map((s) => (mentions(s, n) ? wants(s, n)?.[0] : undefined)).find((v) => v !== undefined))
    if (x !== undefined && y !== undefined) {
      const i = [e, f].findIndex((q) => !same(q[0] * x + q[1] * y, q[2], 1e-6))
      return i < 0 ? undefined : `Try it: with x = ${show(x)} and y = ${show(y)} the ${i ? 'second' : 'first'} equation says ${says(i ? f : e, x, y)}.`
    }
    if (x !== undefined) return `If x is ${about(x)}, the first equation makes y ${about((e[2] - e[0] * x) / e[1])}. Then the second one says ${says(f, x, (e[2] - e[0] * x) / e[1])}.`
    if (y !== undefined) return `If y is ${about(y)}, the first equation makes x ${about((e[2] - e[1] * y) / e[0])}. Then the second one says ${says(f, (e[2] - e[1] * y) / e[0], y)}.`
    const at = (q: Env) => value(claim[0], q) - value(claim[1], q)
    const zero = at({ x: 0, y: 0 })
    const mine = [at({ x: 1, y: 0 }) - zero, at({ x: 0, y: 1 }) - zero, -zero]
    if (!mine.every(Number.isFinite)) return
    const from: [string, number[]][] = [['the first equation', e], ['the second equation', f], ['the two equations added', e.map((v, i) => v + f[i])], ['the second equation taken from the first', e.map((v, i) => v - f[i])]]
    for (const [what, q] of from)
      for (const i of [0, 1, 2]) {
        if (!q[i] || !mine[i]) continue
        const off = [0, 1, 2].filter((k) => !same(q[k] * (mine[i] / q[i]), mine[k], 1e-6))
        if (off.length !== 1) continue
        const flipped = same(q[off[0]] * (mine[i] / q[i]), -mine[off[0]], 1e-6)
        return `Compare it with ${what}. Only the ${['x term', 'y term', 'plain number'][off[0]]} is off${flipped ? ', and it is a matter of its sign' : ''}.`
      }
  }
}
