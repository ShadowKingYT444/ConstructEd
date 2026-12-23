// Equations that have to be turned into an ordinary one first: x under a root, inside | |, or at the bottom of a fraction.
import { bare, isName, isPlain, mentions, poly, readLine, same, show, value, walk } from './math.ts'
import type { Line, Node } from './math.ts'
import { fixed, linear, neatly, reaches, spell, sum, xNames } from './pages.ts'
import type { Move, Page, Ref } from './pages.ts'

type Shape = {
  kind: 'root' | 'abs' | 'under'
  xs: number[]
  /** What stands under the root, inside the bars or at the bottom: a·x + b. */
  a: number
  b: number
  /** k times the root, plus m, is the other side. `u` is what the root itself comes to. */
  k: number
  m: number
  u: number
  /** The ordinary equation it turns into. */
  flat: string
  /** A single top over a single bottom, for the usual slips. */
  top?: number
}

const inside = (sides: Node[], test: (n: Node) => boolean) => {
  const out: Node[] = []
  for (const s of sides) walk(s, (n) => { if (test(n)) out.push(n) })
  return out
}
const special = (n: Node) => n.k === 'fn' && (n.n === 'sqrt' || n.n === 'abs') && mentions([n.a], 'x')
const below = (n: Node) => n.k === 'bin' && n.op === '/' && mentions([n.b], 'x')
const swap = (n: Node, from: Node, to: Node): Node => (n === from ? to : (Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v && typeof v === 'object' ? swap(v as Node, from, to) : v])) as Node))
/** The line through three points, or nothing when they are not on one. */
const straight = (f: (x: number) => number): [number, number] | undefined => {
  const [p, q, r, s] = [1.37, 2.71, 4.19, 7.43].map((x) => [x, f(x)])
  const a = (q[1] - p[1]) / (q[0] - p[0])
  const b = p[1] - a * p[0]
  return [r, s].every(([x, y]) => same(a * x + b, y, 1e-7)) ? [Number(a.toFixed(9)), Number(b.toFixed(9))] : undefined
}
const whole = (n: number) => Math.abs(n - Math.round(n)) < 1e-9

export function shapeOf(eq: string): Shape | { why: string } | undefined {
  const [l, r] = readLine(eq, xNames).parts[0]
  const [marks, bottoms] = [inside([l, r], special), inside([l, r], below)]
  if (!marks.length && !bottoms.length) return
  if (marks.length && bottoms.length) return { why: 'I can check a root, an absolute value or a fraction in an equation, but one at a time so far.' }
  if (marks.length) {
    const [mark] = marks as { k: 'fn'; n: 'sqrt' | 'abs'; a: Node }[]
    const name = mark.n === 'sqrt' ? 'root' : 'absolute value'
    if (marks.length > 1) return { why: `I can check equations with one ${name} so far.` }
    const [side, other] = mentions([l], 'x') && inside([l], special).length ? [l, r] : [r, l]
    const at = (u: number) => swap(side, mark as Node, { k: 'num', v: u, s: String(u) })
    if (mentions([other, at(1)], 'x')) return { why: `I can check this when x is only ${mark.n === 'sqrt' ? 'under the root' : 'inside the bars'} so far.` }
    const line = straight((u) => value(at(u), {}))
    const under = poly(mark.a)
    if (!line || !line[0] || !under || under[0] || !under[1]) return { why: `I can check this when x is to the first power ${mark.n === 'sqrt' ? 'under the root' : 'inside the bars'} so far.` }
    const [k, m] = line
    const u = Number(((value(other, {}) - m) / k).toFixed(9))
    if (u < 0) return { why: mark.n === 'sqrt' ? 'This one has no answer, because a square root is never negative.' : 'This one has no answer, because an absolute value is never negative.' }
    const [, a, b] = under
    const xs = (mark.n === 'sqrt' ? [u * u] : u ? [u, -u] : [0]).map((v) => (v - b) / a)
    return { kind: mark.n === 'sqrt' ? 'root' : 'abs', xs, a, b, k, m, u, flat: `${sum(a, b)} = ${fixed(mark.n === 'sqrt' ? u * u : u)}` }
  }
  const lines = bottoms.map((n) => poly((n as { b: Node }).b))
  if (lines.some((q) => !q || q[0] || !q[1])) return { why: 'I can check fractions with x to the first power at the bottom so far.' }
  // The same bottom twice, or twice the same bottom, only has to be multiplied away once.
  const kinds = (lines as number[][]).reduce<number[][]>((all, q) => (all.some((w) => same(w[1] * q[2], w[2] * q[1])) ? all : [...all, q]), [])
  const by = (x: number) => kinds.reduce((t, [, a, b]) => t * (a * x + b), 1)
  const flat = [l, r].map((s) => straight((x) => value(s, { x }) * by(x)))
  if (flat.some((q) => !q)) return { why: 'This one turns into a quadratic once the fractions are gone. Multiply them away and type the line you get, and I can check it from there.' }
  let [[a1, b1], [a2, b2]] = flat as [number, number][]
  const times = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 20].find((t) => [a1, b1, a2, b2].every((v) => whole(v * t))) ?? 1
  ;[a1, b1, a2, b2] = [a1, b1, a2, b2].map((v) => v * times)
  if (same(a1, a2)) return { why: 'x cancels out of this one, so there is nothing to solve for.' }
  const x = (b2 - b1) / (a1 - a2)
  if (lines.some((q) => same(q![1] * x + q![2], 0))) return { why: 'This one has no answer. The only number that could work makes a bottom 0, and nothing can be divided by 0.' }
  const [, a, b] = lines[0]!
  // 6/(x − 1) = 3 becomes 6 = 3(x − 1), with the multiplying still to be done.
  const keep = [l, r].map((s, i) => (kinds.length === 1 && times === 1 && isPlain(s) && b ? `${fixed(value(s, {}))}(${sum(a, b)})` : i ? sum(a2, b2) : sum(a1, b1)))
  const lone = bottoms.length === 1 && [l, r].find((s) => bare(s) === bottoms[0])
  const top = lone && isPlain((bottoms[0] as { a: Node }).a) ? value((bottoms[0] as { a: Node }).a, {}) : undefined
  const other = lone === l ? r : l
  return { kind: 'under', xs: [x], a, b, k: 1, m: 0, u: isPlain(other) ? value(other, {}) : NaN, flat: keep.join(' = '), top }
}

const read = (t: string) => { try { return readLine(t, xNames) } catch { return undefined } }
const claims = (q: Line) => q.parts.filter((p) => p.length > 1)
const free = (q: Line) => mentions(q.parts.flat(), 'x') && !inside(q.parts.flat(), (n) => special(n) || below(n)).length
/** The number a line of the first power allows. */
const allows = (sides: Node[]) => {
  const [p, q] = sides.map((n) => poly(n))
  return p && q && !p[0] && !q[0] && !same(p[1], q[1]) ? (q[2] - p[2]) / (p[1] - q[1]) : undefined
}

export function turn(p: Ref['p']): Page {
  const eq = String(p.eq)
  const s = shapeOf(eq) as Shape
  const { kind, xs, a, b, k, m, u } = s
  const base = linear({ eq: s.flat })
  const [l, r] = readLine(eq, xNames).parts[0]
  const mark = kind === 'root' ? `sqrt(${sum(a, b)})` : `|${sum(a, b)}|`
  const n = (v: number) => show(v).replace('−', '-')
  const nice = (t: string) => t.replace(/sqrt\(([^()]*)\)/g, '√($1)').replace(/-/g, '−')
  const bottom = b ? sum(a, b) : sum(a, 0)
  const alone: Move[] = k === 1 && m === 0 ? [] : [{
    id: 'alone',
    name: kind === 'root' ? 'Get the root on its own' : 'Get the bars on their own',
    ask: `Write a line with ${nice(mark)} alone on one side.`,
    nudge: `Cover ${nice(mark)} with your thumb. What is being done to it, and how do you undo that?`,
    idea: `${m ? `${m > 0 ? 'Take away' : 'Add'} ${n(Math.abs(m))} on both sides${k === 1 ? '' : ', then divide'}` : 'Divide'}${k === 1 ? '' : ` ${m ? '' : 'both sides '}by ${n(k)}`}, so that ${kind === 'root' ? 'the root' : 'the part in bars'} stands alone.`,
    ink: `${mark} = ${n(u)}`,
    why: kind === 'root' ? 'A root can be undone in one go, but only when nothing else is on its side.' : 'The bars can be opened only when nothing else is on their side.',
    needs: [],
    match: (q) => claims(q).some((c) => c.some((t) => special(bare(t))) && c.some((t) => !mentions([t], 'x'))),
  }]
  const covers = (q: Line, seen: string[]) => {
    const all = [q, ...seen.map(read).filter((t): t is Line => !!t && free(t))].flatMap(claims).map(allows)
    return xs.every((x) => all.some((v) => v !== undefined && same(v, x, 0.004)))
  }
  const settled = (q: Line) => q.parts.every((c) => c.some((t) => isName(t, 'x')) && c.some(isPlain))
  const moves: Move[] =
    kind === 'abs'
      ? [
          ...alone,
          {
            id: 'split',
            name: 'Open the bars',
            ask: `You have ${nice(mark)} = ${n(u)}. Write what ${nice(sum(a, b))} can be.`,
            nudge: `The bars tell you how far a number is from zero. Which numbers are ${n(u)} away from zero?`,
            idea: u ? `What is inside the bars can be ${n(u)} or −${n(u)}. Write one equation for each.` : 'Only 0 is no distance from zero, so what is inside the bars is 0.',
            ink: u ? `${sum(a, b)} = ${n(u)} or ${sum(a, b)} = -${n(u)}` : `${sum(a, b)} = 0`,
            why: u ? 'Two numbers are the same distance from zero, one on each side.' : 'Every other number has some distance from zero.',
            needs: alone.map((q) => q.id),
            match: (q, seen = []) => free(q) && !settled(q) && covers(q, seen),
          },
          {
            id: 'roots',
            name: xs.length > 1 ? 'Find both answers' : 'Find x',
            ask: xs.length > 1 ? `You have ${nice(sum(a, b))} = ${n(u)} or ${nice(sum(a, b))} = −${n(u)}. Write every value of x.` : 'Finish: x =',
            nudge: xs.length > 1 ? 'These are two short equations. What does x come to in each of them?' : 'What makes the inside 0?',
            idea: xs.length > 1 ? 'Solve each equation on its own, and keep both answers.' : 'Undo what is done to x.',
            ink: xs.map((x) => `x = ${n(x)}`).join(' or '),
            why: `Put ${xs.length > 1 ? 'each one' : 'it'} back into the first line, and the bars give ${n(u)}${xs.length > 1 ? ' both times' : ''}.`,
            needs: ['split'],
            match: (q, seen = []) => free(q) && settled(q) && covers(q, seen.filter((t) => { const c = read(t); return !!c && settled(c) })),
          },
        ]
      : [
          ...alone,
          kind === 'root'
            ? {
                id: 'undo',
                name: 'Undo the root',
                ask: `You have ${nice(mark)} = ${n(u)}. Write the next line without a root.`,
                nudge: 'What undoes a square root?',
                idea: 'Square both sides. That takes the root sign away on one side, and the number on the other side gets squared.',
                ink: `${sum(a, b)} = ${n(u * u)}`,
                why: 'Squaring undoes the root and leaves what was under it, just as it was.',
                needs: alone.map((q) => q.id),
                match: (q) => free(q) && !reaches(q, 'x'),
              }
            : {
                id: 'clear',
                name: 'Clear the fraction',
                ask: 'Write the next line, with no x at the bottom of a fraction.',
                nudge: 'x is at the bottom. What could you multiply both sides by, so that nothing is left at the bottom?',
                idea: `Multiply both sides by ${inside([l, r], below).length > 1 && s.top === undefined ? 'everything that stands at a bottom' : nice(bottom)}.`,
                ink: s.flat,
                why: 'Multiplying by the bottom cancels it. The whole other side has to be multiplied too.',
                needs: [],
                match: (q) => free(q) && !reaches(q, 'x'),
              },
          ...base.moves.map((q, i): Move => ({
            ...q,
            needs: i ? q.needs : [kind === 'root' ? 'undo' : 'clear'],
            ask: q.ask === 'Write the next line.' ? `You have ${nice(s.flat)}. Write the next line.` : q.ask,
            match: (t, seen) => free(t) && !!q.match?.(t, seen),
            ...(q.id === 'value' ? { why: kind === 'root' ? `Check it in the first line: the root of ${n(u * u)} is ${n(u)}.` : `Check it in the first line. The bottom isn’t 0 with x = ${n(xs[0])}, so the answer counts.` } : {}),
          })),
        ]
  // With only x under the root or in the bars, opening it is the answer already.
  if (kind !== 'under' && a === 1 && b === 0) {
    const open = moves.find((q) => q.id === 'undo' || q.id === 'split')!
    moves.splice(moves.indexOf(open), 9, { ...open, name: kind === 'root' ? 'Undo the root' : xs.length > 1 ? 'Find both answers' : 'Find x', ask: kind === 'root' ? 'Finish: x =' : xs.length > 1 ? 'Write every value of x.' : 'Finish: x =', match: (q, seen = []) => free(q) && covers(q, seen) })
  }
  const slip = (q: Line): string | undefined => {
    const all = claims(q).map(allows).filter((v): v is number => v !== undefined)
    const says = (v: number) => all.some((w) => same(w, v, 0.004)) && !xs.some((x) => same(x, v, 0.004))
    const rooted = inside(q.parts.flat(), special).length > 0
    const stands = claims(q).flatMap((c) => (c.some((t) => special(bare(t))) ? c.filter(isPlain).map((t) => value(t, {})) : []))[0]
    if (k !== 1 && !m && stands !== undefined && same(stands, k * u - k)) return `${n(k)} multiplies the ${kind === 'root' ? 'root' : 'bars'}, so dividing both sides by ${n(k)} undoes it. You subtracted.`
    if (kind === 'root') {
      if (rooted) return m && k === 1 && claims(q).some((c) => c.some((t) => special(bare(t))) && c.some((t) => isPlain(t) && same(value(t, {}), u + 2 * m))) ? `The ${n(Math.abs(m))} went the wrong way. Do the opposite on both sides.` : undefined
      if (says((u - b) / a)) return 'The root is gone on one side, but the other side stayed the same. Square both sides.'
      if (says((2 * u - b) / a)) return `Squaring ${n(u)} means ${n(u)} times ${n(u)}, not ${n(u)} times 2.`
      if (m && says(((value(l, { x: xs[0] }) ** 2) - m * m - b) / a)) return 'Get the root on its own before you square. Squaring a sum doesn’t square each part by itself.'
      if (says((u * u + b) / a)) return `${b > 0 ? 'Take away' : 'Add'} ${n(Math.abs(b))} on both sides. You did the opposite.`
    }
    if (kind === 'abs' && !rooted) {
      const [x, y] = xs
      if (xs.length > 1 && all.length > 1 && [x, y].some((v) => all.some((w) => same(w, v)) && all.some((w) => same(w, -v)))) return `The second answer isn’t the first one with a minus sign. Solve ${nice(sum(a, b))} = −${n(u)} for it.`
      if (says((u + b) / a) || says((-u + b) / a)) return `The inside of the bars stays as it is. Only the ${n(u)} on the other side can be ${n(u)} or −${n(u)}.`
    }
    if (kind === 'under' && s.top !== undefined && Number.isFinite(u)) {
      if (b && says((s.top - b) / (u * a))) return `Everything at the bottom gets multiplied by ${n(u)}, so that’s ${n(u)} times both parts of ${nice(bottom)}.`
      if (says((s.top * u - b) / a)) return `You multiplied ${n(s.top)} by ${n(u)}. Ask it this way: ${n(s.top)} divided by what gives ${n(u)}?`
      if (says((u / s.top - b) / a)) return `That’s upside down. The bottom is what ${n(s.top)} gets divided by.`
    }
    // The student's own number, tried in the problem.
    const w = all.find((v) => !xs.some((x) => same(x, v, 0.004)))
    if (w === undefined) return
    const [left, right] = [l, r].map((t) => value(t, { x: w }))
    const from = settled(q) ? `With x = ${show(w)},` : `This line gives x = ${show(w)}. With that,`
    return Number.isFinite(left) && Number.isFinite(right) ? `${from} the problem says ${show(left)} = ${show(right)}.` : `${from} ${kind === 'root' ? 'there’s a negative number under the root' : 'something is divided by 0'}.`
  }
  const word = kind === 'root' ? 'root' : kind === 'abs' ? 'absolute value' : 'fraction'
  return spell(
    {
      ...base,
      ref: { family: 'turn', p },
      title: kind === 'root' ? 'Equation with a root' : kind === 'abs' ? 'Absolute value equation' : 'Equation with x in a fraction',
      subject: 'Algebra',
      prompt: `Solve ${neatly(eq).replace(/sqrt/g, '√')}`,
      names: xNames,
      cases: xs.map((x) => [{ x }]),
      loose: xs.every((x) => whole(x * 100)) ? 0 : 0.004,
      keys: ['x', '(', ')', ...(kind === 'root' ? ['√', '²'] : kind === 'abs' ? ['|', 'or', '±'] : ['/'])],
      // Two equations with a comma between them, and {8, −2}, are both ways to write two answers.
      read: (raw) => raw.replace(/^\s*(?:x\s*(?:=|∈|in)\s*)?\{([^{}]+)\}\s*$/i, 'x = $1').replace(/\s*[,;]\s*(?=[^,;=]*[a-z][^,;=]*=)/gi, ' or '),
      half: () => 'That’s half of an equation. Add an equals sign and the other side.',
      wrong: slip,
      instead: undefined,
      facts:
        kind === 'root'
          ? [
              [/square|squar|root|undo|power/, 'Squaring and taking a root undo each other. Whatever is under the root comes out unchanged when you square it.'],
              [/check|both sides|work/, 'Squaring can turn a false line into a true one, because (−3)² and 3² are the same. So put your answer back into the first line.'],
              ...base.facts,
            ]
          : kind === 'abs'
            ? [
                [/two|both|second|negative|minus|other/, `The bars measure distance from zero. ${n(u)} and −${n(u)} are equally far away, so either one can be inside.`],
                [/bars|absolute|distance|\|/, 'The bars ask how far a number is from zero, and a distance is never negative.'],
                ...base.facts,
              ]
            : [
                [/bottom|multipl|clear|fraction|denominator/, 'Dividing by something and then multiplying by the same thing leaves you where you started. That’s how the bottom goes away.'],
                [/zero|0|check/, 'Nothing can be divided by 0. If an answer makes a bottom 0, it doesn’t count.'],
                ...base.facts,
              ],
      terms: [
        [/\bx\b/, `x is the number you are looking for.${xs.length > 1 ? ' Here two numbers work.' : ''}`],
        kind === 'root' ? [/root/, 'The square root of a number is what you multiply by itself to get it. √16 is 4.'] : kind === 'abs' ? [/absolute|bars/, 'An absolute value is a distance from zero. |−5| is 5, and |5| is 5 too.'] : [/denominator|bottom/, 'The denominator is the bottom of a fraction. It says what you divide by.'],
      ],
      partly: (q, done, seen = []) => {
        if (kind !== 'abs' || xs.length < 2 || !free(q)) return base.partly?.(q, done, seen)
        return settled(q) ? 'That’s one answer. Another number is just as far from zero, so there is a second one.' : 'True for one of the two answers. What else could be inside the bars?'
      },
      hint: (q) => (free(q) && kind !== 'abs' ? base.hint?.(q) : undefined),
      moves,
      answer: moves[moves.length - 1].ink.replace(/-/g, '−'),
      aside: undefined,
      follow: undefined,
      way: undefined,
      skips: undefined,
      first: [[new RegExp(`(?:what|why).*${word}`), kind === 'root' ? 'A root asks which number, times itself, gives what is under it. Get it alone on one side, then square both sides.' : kind === 'abs' ? 'Bars turn every number into its distance from zero. So look for both numbers that have that distance.' : 'A fraction is a division. Multiply both sides by the bottom and the division is gone.']],
    },
    p.v,
  )
}

/** The same equation with other numbers, as long as it needs the same steps and comes out whole. */
export function another(eq: string, pick: (lo: number, hi: number, salt: number) => number): string | undefined {
  const was = shapeOf(eq) as Shape
  const steps = turn({ eq }).moves.map((q) => q.id).join()
  for (let i = 0; i < 900; i++) {
    const next = eq.replace(/\d+(?:\.\d+)?/g, (_, at: number) => String(pick(was.kind === 'under' ? 2 : 1, i < 500 ? 12 : 24, i * 31 + at * 7 + 3)))
    if (next === eq) continue
    try {
      const s = shapeOf(next)
      if (!s || 'why' in s || s.kind !== was.kind || !s.xs.every((x) => whole(x) && Math.abs(x) < 60) || (s.u === 0) !== (was.u === 0) || (s.kind === 'root' && (!whole(s.u) || s.u > 12)) || (s.kind !== 'under' && !whole(s.u))) continue
      if (turn({ eq: next }).moves.map((q) => q.id).join() === steps) return next
    } catch {
      continue
    }
  }
}
