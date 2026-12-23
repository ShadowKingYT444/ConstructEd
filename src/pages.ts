// Every page is a real problem with its own numbers. The same numbers feed the figure, the tutor's
// ink and the checks, so none of the three can disagree.
import { bare, holds, isName, isPlain, mentions, poly, readLine, same, show, value, walk } from './math.ts'
import type { Env, Line, Names, Node } from './math.ts'

export type Pt = [number, number]
export type Family = 'triangle' | 'launch' | 'tangent' | 'ladder' | 'linear' | 'quadratic' | 'percent'
export type Ref = { family: Family; p: Record<string, number | string> }
export type Verdict = { ok: boolean; note: string }

export type Move = {
  id: string
  /** What this step decides. Shown only after the step is on the page. */
  name: string
  /** The retry question. It must not give the decision away. */
  ask: string
  nudge: string
  idea: string
  /** The tutor's line, or 'draw' when the step is a stroke on the figure. */
  ink: string
  why: string
  needs: string[]
  match?: (line: Line) => boolean
}

export type Figure =
  | { kind: 'triangle'; a: Pt; b: Pt; c: Pt; foot: Pt; side: number; base: number }
  | { kind: 'launch'; speed: number; angle: number; tail: Pt; tip: Pt }
  | { kind: 'graph'; a: number; b: number; c: number; x: number }
  | { kind: 'ladder'; length: number; angle: number; want: string }

export type Page = {
  ref: Ref
  title: string
  subject: string
  prompt: string
  names: Names
  units: string[]
  /** Any case may be true (two roots); inside a case every sample must be true (all x). */
  cases: Env[][]
  loose: number
  moves: Move[]
  figure?: Figure
  keys: string[]
  answer: string
  wrong?: (line: Line) => string | undefined
  /** Sums that are right in themselves but rest on a wrong decision. */
  trap?: (line: Line) => string | undefined
  /** Plain words and symbols on this page, for "what is ...?" */
  terms: [RegExp, string][]
  /** What to say about a line that is true but does not finish a step. */
  partly?: (line: Line) => string | undefined
  /** Rewrites a shorthand this kind of page allows, such as "80% = 48". */
  read?: (raw: string) => string
}

const either = (nodes: Node[], test: (n: Node) => boolean) => nodes.some(test)
/** "h = 12": the name alone on one side and a finished value on another. */
const settles = (line: Line, name: string) =>
  line.parts.every((p) => either(p, (n) => isName(n, name)) && either(p, isPlain))
const relates = (line: Line, name: string) =>
  line.parts.some((p) => p.length > 1 && mentions(p, name)) && !settles(line, name)
/** Just the finished number, with no letter in front of it. */
const only = (line: Line, v: number) => line.parts.length === 1 && line.parts[0].length === 1 && isPlain(line.parts[0][0]) && same(value(line.parts[0][0], {}), v, 0.0015)
/** The line uses this letter and would be true if the letter stood for something else. */
const fits = (line: Line, name: string, env: Env, loose: number) => mentions(line.parts[0], name) && holds(line.parts[0], env, loose)
const pick = <T>(list: T[], seed: number) => list[Math.abs(Math.floor(seed)) % list.length]
const letter = (l: string, also = ''): [RegExp, string] => [new RegExp(`^(${also ? also + '|' : ''}${l})`, 'i'), l]

const triples = [[13, 10], [17, 16], [10, 12], [25, 14], [15, 18], [20, 24], [26, 20], [29, 40], [37, 24], [25, 48], [13, 24], [17, 30]]

function triangle(p: Ref['p']): Page {
  const s = Number(p.s)
  const b = Number(p.b)
  const h = Math.sqrt(s * s - (b * b) / 4)
  const turn = (Number(p.turn ?? 0) * Math.PI) / 180
  const spin = ([x, y]: Pt): Pt => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]
  return {
    ref: { family: 'triangle', p },
    title: 'Area of a triangle',
    subject: 'Geometry',
    prompt: `Two sides of a triangle are ${s} cm and the third is ${b} cm. Find its area.`,
    names: [letter('h', 'height|altitude'), letter('A', 'area'), letter('b', 'base'), letter('s')],
    units: [],
    cases: [[{ h, A: (b * h) / 2, b, s: s + b / 2 }]],
    loose: Number.isInteger(h) ? 0 : 0.0015,
    keys: ['h', 'A'],
    figure: { kind: 'triangle', a: spin([0, h * 0.62]), b: spin([-b / 2, -h * 0.38]), c: spin([b / 2, -h * 0.38]), foot: spin([0, -h * 0.38]), side: s, base: b },
    answer: `${show((b * h) / 2)} cm²`,
    moves: [
      {
        id: 'draw',
        name: 'Draw the height',
        ask: 'You want the area. Draw the one line that makes it possible.',
        nudge: 'You know three sides, and area needs two lengths that meet at a right angle. Is there a right angle on the page yet?',
        idea: `Draw the height: from the corner where the two ${s} cm sides meet to the ${b} cm side, meeting it at a right angle.`,
        ink: 'draw',
        why: 'The height meets the base at a right angle, and in a triangle with two equal sides it lands exactly halfway along.',
        needs: [],
      },
      {
        id: 'setup',
        name: 'Set up the equation for the height',
        ask: 'The height h is drawn. Write an equation that would give you h.',
        nudge: 'Look at only one half of the picture. What kind of triangle is it, and which of its sides do you already know?',
        idea: `Use Pythagoras on one half. The bottom of that half is ${show(b / 2)}, not ${b}.`,
        ink: `h^2 + ${show(b / 2)}^2 = ${s}^2`,
        why: `The height cuts the base into two equal parts of ${show(b / 2)}. Each half is a right triangle with ${s} as its longest side.`,
        needs: ['draw'],
        match: (l) => relates(l, 'h') && !mentions(l.parts[0], 'A'),
      },
      {
        id: 'solve',
        name: 'Solve for the height',
        ask: 'The equation is written. Find h.',
        nudge: 'What is left if you move the number that has no h to the other side?',
        idea: 'Subtract the smaller square from the larger one, then take the square root.',
        ink: `h = ${show(h)}`,
        why: `${s}² − ${show(b / 2)}² = ${show(h * h)}, and the square root of ${show(h * h)} is ${show(h)}.`,
        needs: ['setup'],
        match: (l) => settles(l, 'h') || only(l, h),
      },
      {
        id: 'area',
        name: 'Use the height to get the area',
        ask: `You know h = ${show(h)}. Finish: what is the area?`,
        nudge: 'Two of these triangles would make a rectangle or a parallelogram. How big would that be?',
        idea: 'Area is half of base times height, and the base is the whole third side.',
        ink: `A = 1/2 * ${b} * ${show(h)} = ${show((b * h) / 2)}`,
        why: 'A triangle is half of the box with the same base and height.',
        needs: ['solve'],
        match: (l) => l.parts.some((x) => (mentions(x, 'A') || !mentions(x, 'h')) && either(x, (n) => isPlain(n) && same(value(n, {}), (b * h) / 2, 0.006))),
      },
    ],
    terms: [[/\bh\b|height|altitude/, 'h is the height: the line from a corner to the opposite side that meets it at 90°.'], [/area|(is|does) a( mean)?\??$/, 'A is the area: how much flat space the triangle covers.'], [/\bb\b|base/, `The base is the side the height stands on. Here that is the ${b} cm side.`]],
    trap: (l) => {
      if (either(l.parts[0], (n) => same(value(n, { h, b }), (s * h) / 2, 0.006))) return `The height stands on the ${b} cm side, so that side is the base to use.`
      if (either(l.parts[0], (n) => same(value(n, { h, b }), (b * s) / 2, 0.006))) return `${s} is a slanted side. Area needs a length at a right angle to the base.`
    },
    partly: (l) => (mentions(l.parts[0], 'A') ? (either(l.parts[0], (n) => Number.isFinite(value(n, {}))) ? 'True. Now work it out to one number.' : 'True. Put the numbers in and work it out.') : undefined),
    wrong: (l) => {
      const text = l.raw.replace(/\s/g, '')
      if (mentions(l.parts[0], 'h') && holds(l.parts[0], { h: Math.sqrt(Math.abs(s * s - b * b)) }, 0.01))
        return `That uses the whole ${b} cm side. The height splits it, so each half has less.`
      if (mentions(l.parts[0], 'h') && holds(l.parts[0], { h: Math.sqrt(s * s + (b * b) / 4) }, 0.01))
        return `${s} is the longest side of the half triangle, so its square stands alone.`
      if (either(l.parts[0], (n) => same(value(n, { h, b }), b * h, 0.006)) && /a|\d/i.test(text)) return 'That is the whole box around the triangle. The triangle fills part of it.'
    },
  }
}

function launch(p: Ref['p']): Page {
  const v = Number(p.v)
  const angle = Number(p.angle)
  const g = Number(p.g ?? 9.8)
  const vy = v * Math.sin((angle * Math.PI) / 180)
  const up = vy / g
  const tip: Pt = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
  const vyText = show(vy, 1)
  const env = (t: number): Env => ({ y: vy, t, v, g, q: angle })
  return {
    ref: { family: 'launch', p },
    title: 'Time in the air',
    subject: 'Physics',
    prompt: `A ball leaves level ground at ${v} m/s, ${angle}° above the horizontal. How long is it in the air? Use g = ${g} m/s² and ignore drag.`,
    names: [
      [/^(v_?y0?|vertical velocity|vertical speed)(?![a-z])/i, 'y'],
      [/^(v_?x)(?![a-z])/i, 'vx'],
      [/^(total time|time|t_?up|t)(?![a-z])/i, 't'],
      letter('v'),
      letter('g'),
      [/^(θ|theta)/i, 'q'],
    ],
    units: ['s', 'm'],
    cases: [[{ ...env(2 * up), vx: v * tip[0] }], [{ ...env(up), vx: v * tip[0] }]],
    loose: 0.011,
    keys: ['vy', 't', 'sin', '°'],
    read: (raw) => raw.replace(/\bt ?= ?0 ?(or|and|,) ?/i, '').replace(/ ?(or|and|,) ?t ?= ?0$/i, ''),
    partly: (l) => (mentions(l.parts[0], 't') && !holds(l.parts[0], env(2 * up), 0.011) ? 'True for the way up. The question asks for the whole flight.' : undefined),
    terms: [[/v_?y|vertical|upward/, 'vy is the upward part of the launch speed. It is the part gravity works against.'], [/v_?x|horizontal|sideways/, 'vx is the sideways part of the launch speed. Nothing changes it during the flight.'], [/\bt\b|time/, 't is time in seconds, counted from the launch.'], [/\bg\b|gravity/, `g is how much speed gravity takes away each second: ${g} m/s every second.`], [/sine?\b/, 'The sine of an angle is the side across from it divided by the longest side.']],
    figure: { kind: 'launch', speed: v, angle, tail: [0, 0], tip },
    answer: `${show(2 * up)} s`,
    moves: [
      {
        id: 'draw',
        name: 'Split off the upward part',
        ask: 'Gravity only pulls down. Draw the part of this launch arrow that gravity works against.',
        nudge: 'Gravity never touches the sideways motion. Which part of this arrow does it work on?',
        idea: 'Drop a vertical line from the tip of the arrow to the ground line. Its length is the upward speed.',
        ink: 'draw',
        why: 'Sideways and up are separate. Only the upward part decides how long the ball stays up.',
        needs: [],
      },
      {
        id: 'part',
        name: 'Find the upward speed',
        ask: 'The upward part is drawn. Write it as a number or a formula, starting vy =',
        nudge: 'In the right triangle you have, is the upright side next to the angle or across from it?',
        idea: 'The upright side is across from the angle, so use sine.',
        ink: `vy = ${v} sin(${angle}) = ${vyText}`,
        why: 'Sine is the side across from the angle over the longest side.',
        needs: ['draw'],
        match: (l) => l.parts.some((x) => (mentions(x, 'y') && !mentions(x, 't')) || (x.length === 1 && same(value(x[0], { v, q: angle }), vy, 0.011))),
      },
      {
        id: 'time',
        name: 'Set up the time equation',
        ask: `The upward speed is ${vyText} m/s. Write an equation for t, the whole time in the air.`,
        nudge: 'What is the upward speed at the very top, and how much of it does gravity remove each second?',
        idea: 'Gravity removes 9.8 m/s every second until the upward speed is zero, and the way down takes as long as the way up.',
        ink: `t = 2 * ${vyText} / ${g}`,
        why: 'Dividing the upward speed by g gives the time to the top. The trip down is the same again.',
        needs: ['part'],
        match: (l) => relates(l, 't') && l.parts.every((x) => holds(x, env(2 * up), 0.011)),
      },
      {
        id: 'total',
        name: 'Work out the full time',
        ask: `You have t = 2 · ${vyText} / ${g}. Finish: how long is the ball in the air?`,
        nudge: 'Does your time run to the top, or all the way back to the ground?',
        idea: 'Do the division, and make sure it covers the way up and the way down.',
        ink: `t = ${show(2 * up)}`,
        why: `Up takes ${show(up)} s and down takes ${show(up)} s.`,
        needs: ['time'],
        match: (l) => (settles(l, 't') && holds(l.parts[0], env(2 * up), 0.011)) || (l.parts[0].length === 1 && same(value(l.parts[0][0], {}), 2 * up, 0.011)),
      },
    ],
    wrong: (l) => {
      const c = v * tip[0]
      if (fits(l, 'y', { ...env(up), y: c }, 0.011) || fits(l, 't', env((2 * c) / g), 0.011) || fits(l, 't', env(c / g), 0.011)) return 'That is the sideways part. Cosine goes with the side next to the angle.'
      if (fits(l, 't', env((2 * v) / g), 0.011) || fits(l, 't', env(v / g), 0.011)) return `${v} m/s is the speed along the slanted arrow. Only part of it points up.`
    },
  }
}

const curve = (a: number, b: number, c: number) => {
  const term = (k: number, t: string, first = false) => (k === 0 ? '' : `${k < 0 ? (first ? '−' : ' − ') : first ? '' : ' + '}${Math.abs(k) === 1 && t ? '' : show(Math.abs(k))}${t}`)
  return term(a, 'x²', true) + term(b, 'x', !a) + term(c, '', !a && !b) || '0'
}

function tangent(p: Ref['p']): Page {
  const [a, b, c, x0] = [p.a, p.b, p.c, p.x].map(Number)
  const f = (x: number) => a * x * x + b * x + c
  const m = 2 * a * x0 + b
  const y0 = f(x0)
  const at = (x: number): Env => ({ x, D: 2 * a * x + b, y: m * (x - x0) + y0, m, f: f(x), P: y0, i: y0 - m * x0 })
  const near = (k: number) => (k < 0 ? `+ ${show(-k)}` : `- ${show(k)}`)
  return {
    ref: { family: 'tangent', p },
    title: 'Tangent to a curve',
    subject: 'Calculus',
    prompt: `Find the equation of the line that touches y = ${curve(a, b, c)} at x = ${show(x0)}.`,
    names: [
      [new RegExp(`^(f'\\(${x0 < 0 ? '\\s*-\\s*' : ''}${Math.abs(x0)}\\)|slope|gradient|m)`, 'i'), 'm'],
      [/^(f'\(x\)|f'|y'|dy\/dx)/i, 'D'],
      [new RegExp(`^(f\\(${x0 < 0 ? '\\s*-\\s*' : ''}${Math.abs(x0)}\\))`, 'i'), 'P'],
      [/^f\(x\)/i, 'f'],
      [/^[bc]/i, 'i'],
      letter('x'),
      letter('y'),
    ],
    units: [],
    cases: [[at(0.4), at(1.7), at(-2.3)]],
    loose: 0,
    keys: ["f'(x)", 'm', 'x', 'y'],
    terms: [[/f'|y'|dy|derivative/, "f'(x) is the derivative: a rule that gives the steepness of the curve at any x."], [/\bm\b|slope|gradient/, 'm is the slope of the line: how far it rises for each step to the right.'], [/\bb\b|intercept/, 'b is where the line crosses the y-axis.'], [/tangent/, 'A tangent touches a curve at one point and has the same steepness there.']],
    figure: { kind: 'graph', a, b, c, x: x0 },
    answer: `y = ${curve(0, m, y0 - m * x0)}`,
    moves: [
      {
        id: 'draw',
        name: 'Sketch the tangent',
        ask: 'Draw the line the question is asking for.',
        nudge: 'Zoom in on the marked point until the curve looks straight. Which way does it lean?',
        idea: 'Draw a straight line through the marked point that leans exactly as much as the curve does there.',
        ink: 'draw',
        why: 'The tangent shares one point and one steepness with the curve.',
        needs: [],
      },
      {
        id: 'derive',
        name: 'Differentiate the curve',
        ask: "You need the steepness anywhere on the curve. Write it, starting f'(x) =",
        nudge: 'Which operation turns a curve into a rule for its steepness?',
        idea: 'Differentiate: bring each power down in front and lower the power by one.',
        ink: `f'(x) = ${curve(0, 2 * a, b).replace('−', '-')}`,
        why: 'The derivative gives the steepness of the curve at every x.',
        needs: [],
        match: (l) => mentions(l.parts[0], 'D'),
      },
      {
        id: 'slope',
        name: 'Use the point to get the slope',
        ask: `f′(x) = ${curve(0, 2 * a, b)}. Write the slope of the line, starting m =`,
        nudge: 'Your rule works for every x. Which x does the question care about?',
        idea: `Put x = ${show(x0)} into the derivative.`,
        ink: `m = ${show(m).replace('−', '-')}`,
        why: 'The derivative at the touching point is the slope of the tangent.',
        needs: ['derive'],
        match: (l) => mentions(l.parts[0], 'm') && !mentions(l.parts[0], 'y'),
      },
      {
        id: 'line',
        name: 'Write the line',
        ask: `The slope is ${show(m)} and the point is (${show(x0)}, ${show(y0)}). Write the equation of the line.`,
        nudge: 'A line is fixed by its slope and one point on it. Do you have both?',
        idea: `Find the height of the curve at x = ${show(x0)}, then use y − y₀ = m(x − x₀).`,
        ink: `y ${near(y0)} = ${show(m).replace('−', '-')}(x ${near(x0)})`,
        why: 'Every point on the line keeps the same slope back to the touching point.',
        needs: ['slope'],
        match: (l) => mentions(l.parts[0], 'y') && (mentions(l.parts[0], 'x') || m === 0) && !mentions(l.parts[0], 'm') && !mentions(l.parts[0], 'i'),
      },
    ],
    partly: (l) => (mentions(l.parts[0], 'y') ? 'True for every line. Put this line’s own numbers in.' : undefined),
    wrong: (l) => {
      if (mentions(l.parts[0], 'm') && holds(l.parts[0], { m: y0 })) return 'That is the height of the curve at that point. The slope comes from the derivative.'
      if (mentions(l.parts[0], 'y') && [0.4, 2.2].every((x) => holds(l.parts[0], { ...at(x), y: f(x) }))) return 'That is the curve itself. Here y stands for the straight line that touches it.'
      if (mentions(l.parts[0], 'y') && [0.4, 2.2].every((x) => holds(l.parts[0], { ...at(x), y: m * x + y0 }))) return `The slope is right, but that line misses the point (${show(x0)}, ${show(y0)}).`
    },
  }
}

function ladder(p: Ref['p']): Page {
  const length = Number(p.length)
  const angle = Number(p.angle)
  const foot = p.want === 'foot'
  const fn = foot ? 'cos' : 'sin'
  const h = length * (foot ? Math.cos((angle * Math.PI) / 180) : Math.sin((angle * Math.PI) / 180))
  return {
    ref: { family: 'ladder', p },
    title: 'Ladder on a wall',
    subject: 'Trigonometry',
    prompt: `A ${length} m ladder leans on a wall and makes an angle of ${angle}° with the ground. ${foot ? 'How far is its foot from the wall?' : 'How high up the wall does it reach?'} Call that length h.`,
    names: [letter('h', 'height|distance')],
    units: ['m'],
    cases: [[{ h }]],
    loose: 0.0015,
    keys: ['h', 'sin', 'cos', 'tan'],
    terms: [[/\bh\b|height/, `h is the length the question asks for: ${foot ? 'along the ground, from the wall to the foot of the ladder' : 'up the wall, from the ground to the top of the ladder'}.`], [/sine?\b/, 'The sine of an angle is the side across from it divided by the longest side.'], [/cos/, 'The cosine of an angle is the side next to it divided by the longest side.'], [/tan/, 'The tangent of an angle is the side across from it divided by the side next to it.']],
    figure: { kind: 'ladder', length, angle, want: foot ? 'foot' : 'top' },
    answer: `${show(h)} m`,
    moves: [
      {
        id: 'ratio',
        name: 'Choose sine or cosine',
        ask: 'Write an equation that connects h, the angle and the ladder.',
        nudge: 'Stand at the marked angle. Is h the side beside you or the side across from you?',
        idea: `h is ${foot ? 'next to' : 'across from'} the angle and the ladder is the longest side, so use ${foot ? 'cosine' : 'sine'}.`,
        ink: `${fn}(${angle}) = h / ${length}`,
        why: `${foot ? 'Cosine' : 'Sine'} compares the side ${foot ? 'next to' : 'across from'} the angle with the longest side.`,
        needs: [],
        match: (l) => relates(l, 'h'),
      },
      {
        id: 'value',
        name: 'Work out the length',
        ask: `You have ${fn}(${angle}°) = h / ${length}. Find h to two decimals.`,
        nudge: 'h is being divided. What undoes that?',
        idea: `Multiply both sides by ${length}.`,
        ink: `h = ${show(h)}`,
        why: `Multiplying by ${length} leaves h alone.`,
        needs: ['ratio'],
        match: (l) => settles(l, 'h') || (!mentions(l.parts[0], 'h') && either(l.parts[0], (n) => isPlain(n) && same(value(n, {}), h, 0.0015))),
      },
    ],
    wrong: (l) => {
      const o = length * (foot ? Math.sin((angle * Math.PI) / 180) : Math.cos((angle * Math.PI) / 180))
      if (fits(l, 'h', { h: o }, 0.006)) return `That finds the ${foot ? 'height on the wall' : 'distance along the ground'}. Look at where h sits compared with the angle.`
    },
  }
}

const fixed = (n: number) => show(n, 4).replace('−', '-')
const sum = (a: number, b: number, name = 'x') => a === 0 ? fixed(b) : `${a === 1 ? '' : a === -1 ? '-' : fixed(a)}${a ? name : ''}${b ? (a ? (b < 0 ? ` - ${fixed(-b)}` : ` + ${fixed(b)}`) : fixed(b)) : a ? '' : '0'}`
export const xNames: Names = [letter('x')]

function linear(p: Ref['p']): Page {
  const eq = String(p.eq)
  const [l, r] = readLine(eq, xNames).parts[0]
  const [, a1, b1] = poly(l)!
  const [, a2, b2] = poly(r)!
  const x = (b2 - b1) / (a1 - a2)
  const flip = a1 - a2 < 0
  const a = flip ? a2 - a1 : a1 - a2
  const d = flip ? b1 - b2 : b2 - b1
  let bracket = false
  for (const n of [l, r]) walk(n, (q) => (bracket ||= q.k === 'par' && mentions([q], 'x')))
  const whole = Number.isInteger(x * 100) ? fixed(x) : `${fixed(d)}/${fixed(a)}`
  const moves: Move[] = []
  if (bracket)
    moves.push({
      id: 'open',
      name: 'Clear the brackets',
      ask: 'Write the next line. Get rid of the brackets.',
      nudge: 'The number in front of the bracket multiplies something. How many things are inside?',
      idea: 'Multiply everything inside each bracket by the number in front of it.',
      ink: `${sum(a1, b1)} = ${sum(a2, b2)}`,
      why: 'The number outside belongs to every term inside, not only the first.',
      needs: [],
      match: (q) => q.parts[0].length > 1 && !/\(/.test(q.raw) && !settles(q, 'x') && q.parts[0].every((n) => poly(n)?.[0] === 0) && mentions([q.parts[0][0]], 'x') && (a2 === 0 || mentions([q.parts[0][1]], 'x')) && !(b1 !== 0 && bare(q.parts[0][0]).k === 'bin' && poly(q.parts[0][0])![2] === 0 && !mentions([q.parts[0][1]], 'x')),
    })
  if (![l, r].some((n) => bare(n).k === 'num' || isPlain(n)) || ![poly(l)!, poly(r)!].some((q) => q[1] !== 0 && q[2] === 0))
    moves.push({
      id: 'gather',
      name: a1 && a2 ? 'Gather x on one side' : 'Move the loose number',
      ask: 'Write a line with x on one side only and plain numbers on the other.',
      nudge: 'What could you do to both sides so that x appears only once?',
      idea: a1 && a2 ? 'Take the smaller x term away from both sides, then move the plain numbers the other way.' : 'Undo the plain number next to the x term on both sides.',
      ink: a === 1 ? `x = ${fixed(flip ? b1 : b2)} ${(flip ? b2 : b1) < 0 ? '+' : '-'} ${fixed(Math.abs(flip ? b2 : b1))}` : `${sum(a, 0)} = ${fixed(d)}`,
      why: 'Doing the same thing to both sides keeps the balance and leaves one x term.',
      needs: bracket ? ['open'] : [],
      match: (q) => !settles(q, 'x') && q.parts[0].length > 1 && q.parts[0].some((n) => mentions([n], 'x') && poly(n)?.[2] === 0 && poly(n)?.[0] === 0 && !/\(/.test(q.raw)) && q.parts[0].some((n) => !mentions([n], 'x')),
    })
  moves.push({
    id: 'value',
    name: 'Find x',
    ask: a === 1 ? 'Finish: x =' : `You have ${sum(a, 0).replace('-', '−')} = ${fixed(d).replace('-', '−')}. Finish: x =`,
    nudge: 'What is x being multiplied by, and what undoes that?',
    idea: a === 1 ? 'Work out the plain numbers.' : `Divide both sides by ${fixed(a)}.`,
    ink: `x = ${whole}`,
    why: `Put ${whole} back into the first line and both sides agree.`,
    needs: moves.length ? [moves[moves.length - 1].id] : [],
    match: (q) => settles(q, 'x') || only(q, x),
  })
  return {
    ref: { family: 'linear', p },
    title: 'Solve for x',
    subject: 'Algebra',
    prompt: `Solve ${eq.replace(/-/g, '−').replace(/\*/g, '·')}`,
    names: xNames,
    units: [],
    cases: [[{ x }]],
    loose: 0,
    keys: ['x', '(', ')'],
    terms: [[/\bx\b/, 'x is the number you are looking for. Every line has to stay true for it.'], [/bracket/, 'A number in front of a bracket multiplies everything inside.']],
    answer: `x = ${whole.replace('-', '−')}`,
    moves,
    wrong: (q) => {
      const sides = q.parts[0].map((n) => value(n, { x }))
      if (sides.length > 1 && sides.every(Number.isFinite)) {
        const [u, w] = q.parts[0].map((n) => poly(n))
        if (!u || !w || !mentions(q.parts[0], 'x')) return
        const [left, right] = [same(u[1], a1) && same(u[2], b1), same(w[1], a2) && same(w[2], b2)]
        if (left && !right) return 'The left side is right. Something changed on the right side that should not have.'
        if (right && !left && !bracket) return 'The right side is right. Something changed on the left side that should not have.'
        const xs = u[1] - w[1]
        const xRight = (same(u[1], a1) && same(w[1], a2)) || same(Math.abs(xs), Math.abs(a1 - a2))
        if (xRight && bracket && same(u[1], a1) && same(w[1], a2)) return 'The x terms are right. The number in front of a bracket has to reach every term inside it, including the plain one.'
        if (xRight) return 'The x terms are right. Check what happened to the plain numbers on each side.'
        if (same(Math.abs(u[2] - w[2]), Math.abs(b2 - b1))) return 'The plain numbers are right. Check what happened to the x terms on each side.'
        if (same(sides[0], -sides[1])) return 'One sign has flipped. Check what happens to a minus when a term changes sides.'
      }
    },
  }
}

function quadratic(p: Ref['p']): Page {
  const eq = String(p.eq)
  const [l, r] = readLine(eq, xNames).parts[0]
  const [L, R] = [poly(l)!, poly(r)!]
  const [a, b, c] = L.map((v, i) => v - R[i])
  const disc = b * b - 4 * a * c
  const roots = [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)].sort((m, n) => m - n)
  const neat = roots.every((x) => Number.isInteger(x))
  const factor = (x: number) => (x === 0 ? 'x' : `(x ${x < 0 ? '+' : '-'} ${fixed(Math.abs(x))})`)
  const standard = `${a === 1 ? '' : a === -1 ? '-' : fixed(a)}x^2${b ? ` ${b < 0 ? '-' : '+'} ${sum(Math.abs(b), 0)}` : ''}${c ? ` ${c < 0 ? '-' : '+'} ${fixed(Math.abs(c))}` : ''} = 0`
  const surd = (sign: string) => `x = (${fixed(-b)} ${sign} sqrt(${fixed(disc)}))/${fixed(2 * a)}`
  const zeroed = R.every((v) => v === 0)
  const product = (n: Node): boolean => {
    const q = bare(n)
    return q.k === 'bin' && ((q.op === '*' && mentions([q.a], 'x') && mentions([q.b], 'x')) || (q.op === '^' && bare(q.a).k !== 'var') || (q.op === '*' && product(q.b)))
  }
  const moves: Move[] = []
  if (!zeroed)
    moves.push({
      id: 'zero',
      name: 'Make one side zero',
      ask: 'Write the next line so the equation is ready to be solved.',
      nudge: 'If two things multiply to make a number, when can you be certain about one of them?',
      idea: 'Move everything to one side so the other side is 0.',
      ink: standard,
      why: 'Only a product of zero tells you something about each factor.',
      needs: [],
      match: (q) => q.parts[0].some((n) => bare(n).k === 'num' && value(n, {}) === 0) && q.parts[0].some((n) => poly(n)?.[0]) && !q.parts[0].some(product),
    })
  moves.push({
    id: 'split',
    name: neat ? 'Factor it, or use the formula' : 'Use the quadratic formula',
    ask: `You have ${curve(a, b, c)} = 0. Write the next line.`,
    nudge: neat ? `You need two numbers that multiply to ${show(c / a)}. What must they add up to?` : 'Do any two whole numbers multiply and add to fit? If none do, which method always works?',
    idea: neat ? `Find two numbers that multiply to ${show(c / a)} and add to ${show(b / a)}, then write two brackets.` : 'Put the three coefficients into the quadratic formula.',
    ink: neat ? `${a === 1 ? '' : fixed(a)}${roots[0] === roots[1] ? `${factor(roots[0])}^2` : factor(roots[0]) + factor(roots[1])} = 0` : `${surd('+')} or ${surd('-')}`,
    why: neat ? 'If the brackets multiply to zero, one of them is zero.' : 'The formula solves every quadratic, including the ones that do not factor.',
    needs: zeroed ? [] : ['zero'],
    match: (q) => (q.parts[0].some(product) && (q.parts[0].some((n) => bare(n).k === 'num' && value(n, {}) === 0) || q.parts[0].some((n) => { const w = bare(n); return w.k === 'bin' && w.op === '^' }))) || (q.parts.length > 1 && !q.parts.every((x) => x.some((n) => isPlain(n) && value(n, {}) !== 0))),
  })
  moves.push({
    id: 'roots',
    name: 'Read off both answers',
    ask: neat ? `You have ${roots[0] === roots[1] ? `${factor(roots[0])}²` : factor(roots[0]) + factor(roots[1])} = 0. Write every value of x.`.replace(/-/g, '−') : 'Work out both answers to two decimals.',
    nudge: 'Each factor gets its own turn at being zero. How many answers does that make?',
    idea: 'Set each factor equal to zero and solve both.',
    ink: roots[0] === roots[1] ? `x = ${fixed(roots[0])}` : `x = ${show(roots[0]).replace('−', '-')} or x = ${show(roots[1]).replace('−', '-')}`,
    why: 'A quadratic can cross zero twice, so check for a second answer every time.',
    needs: ['split'],
    match: (q) => {
      // ±√3 and 1 ± √2 are finished answers. (2 ± √8)/2 is still the formula.
      const exact = (n: Node) => !neat && !mentions([n], 'x') && bare(n).k !== 'num' && !(bare(n).k === 'bin' && (bare(n) as { op: string }).op === '/')
      const got = q.parts.flatMap((x) => x.filter((n) => isPlain(n) || exact(n)).map((n) => value(n, {})))
      return (q.parts.some((x) => x.some((n) => isName(n, 'x'))) || q.parts.every((x) => x.length === 1 && isPlain(x[0]))) && roots.every((x) => got.some((v) => same(v, x, 0.006) || Math.abs(v - x) < 0.0051))
    },
  })
  return {
    ref: { family: 'quadratic', p },
    title: 'Solve a quadratic',
    subject: 'Algebra',
    prompt: `Solve ${eq.replace(/\^2/g, '²').replace(/-/g, '−').replace(/\*/g, '·')}`,
    names: xNames,
    units: [],
    cases: roots.map((x) => [{ x }]),
    loose: neat ? 0 : 0.004,
    keys: ['x', '(', ')', '±', 'or'],
    terms: [[/\bx\b/, 'x is the number you are looking for. A quadratic can have two.'], [/factor/, 'Factors are things that multiply together. In (x − 2)(x − 3) there are two.'], [/root|solution/, 'A root is a value of x that makes the equation true.']],
    answer: moves[moves.length - 1].ink.replace(/-/g, '−'),
    moves,
    partly: (q) => q.parts[0].some(product) ? 'True, but a product only tells you something when it equals 0.' : (roots[0] !== roots[1] && q.parts.length === 1 && q.parts[0].some((n) => isName(n, 'x')) ? 'True, but this equation has another answer too. Write both on one line, with “or”.' : undefined),
    wrong: (q) => {
      if (q.parts.length === 1 && roots.some((x) => holds(q.parts[0], { x: -x }))) return 'The sign is the wrong way round. Put your value back into the bracket and see if it makes zero.'
      if (q.parts[0].some(product)) return `Multiply your brackets out again. They do not give ${curve(a, b, c)}.`
    },
  }
}

function percent(p: Ref['p']): Page {
  const after = Number(p.after)
  const rate = Number(p.rate)
  const up = p.dir === 'up'
  const k = up ? 1 + rate / 100 : 1 - rate / 100
  const was = after / k
  return {
    ref: { family: 'percent', p },
    title: up ? 'Before the rise' : 'Before the sale',
    subject: 'Word problem',
    prompt: up ? `A ${p.item} costs $${show(after)} after its price went up by ${rate}%. What did it cost before? Call that price p.` : `A ${p.item} costs $${show(after)} after ${rate}% off. What was the price before the sale? Call it p.`,
    names: [letter('p', 'price|original'), [/^x(?![a-z])/i, 'p']],
    units: [],
    cases: [[{ p: was }]],
    loose: 0.0002,
    keys: ['p', '%', '$'],
    answer: `$${show(was)}`,
    moves: [
      {
        id: 'setup',
        name: 'Turn the story into an equation',
        ask: 'Write an equation for this story, using p.',
        nudge: `The ${rate}% was taken of which price: the one you know, or the one you want?`,
        idea: `The price now is ${up ? `${100 + rate}%` : `${100 - rate}%`} of the price before.`,
        ink: `${fixed(k)}p = ${fixed(after)}`,
        why: `${up ? 'Adding' : 'Taking off'} ${rate}% leaves ${show(k * 100)}% of the first price, whatever that was.`,
        needs: [],
        match: (l) => relates(l, 'p'),
      },
      {
        id: 'solve',
        name: 'Undo the multiplication',
        ask: `You have ${fixed(k)}p = ${fixed(after)}. Finish: p =`,
        nudge: `p has been multiplied by ${fixed(k)}. What undoes that?`,
        idea: `Divide both sides by ${fixed(k)}.`,
        ink: `p = ${show(was)}`,
        why: `${fixed(k)} of $${show(was)} is $${show(after)}, so it fits the story.`,
        needs: ['setup'],
        match: (l) => settles(l, 'p') || either(l.parts[0], (n) => isPlain(n) && same(value(n, {}), was, 0.0002)),
      },
    ],
    read: (raw) => raw.replace(/([\dp%)]) x (?=[\dp$(])/gi, '$1 · ').replace(/^\s*(\d+(?:\.\d+)?) ?% ?(?==)/, '$1% p ').replace(/^([^%p]*)= ?(\d+(?:\.\d+)?) ?% ?$/i, '$1= $2% p'),
    wrong: (l) => {
      if (/[+-] ?\d+(\.\d+)? ?%(?! ?[p·*(x])/.test(l.raw) && l.parts[0].some((n) => mentions([n], 'p')) ) return `${rate}% of what? A percent needs a price to be a part of, and here that is the price before.`
      if (fits(l, 'p', { p: after * (up ? 1 - rate / 100 : 1 + rate / 100) }, 0.0002)) return `That takes ${rate}% of the price now. The story took ${rate}% of the price before.`
      if (fits(l, 'p', { p: after * k }, 0.0002)) return `That changes $${show(after)} by ${rate}% again. $${show(after)} is already the price after the change.`
    },
    trap: (l) => (either(l.parts[0], (n) => same(value(n, {}), after * (up ? 1 - rate / 100 : 1 + rate / 100), 0.0002)) ? `That takes ${rate}% of the price now. The story took ${rate}% of the price before.` : undefined),
    terms: [[/\bp\b|price/, 'p is the price before anything changed.'], [/percent|%/, 'A percent is a part of 100, and it is always a percent of something.']],
  }
}

const makers = { triangle, launch, tangent, ladder, linear, quadratic, percent }
export const build = (ref: Ref): Page => makers[ref.family](ref.p)

/** A new problem of the same kind. The seed is stored with the attempt, so it can be rebuilt. */
export function fresh(ref: Ref, seed: number): Ref {
  const { family, p } = ref
  const n = (lo: number, hi: number, salt = 1) => lo + Math.floor(Math.abs(Math.sin(seed * 12.9898 * salt + salt) * 43758.5453) % 1 * (hi - lo + 1))
  const make = (): Ref => {
    switch (family) {
      case 'triangle': {
        const [s, b] = pick(triples, n(0, 99))
        return { family, p: { s, b, turn: pick([-68, 38, 142, -34, 74, 180], n(0, 99, 2)) } }
      }
      case 'launch':
        return { family, p: { v: n(12, 32), angle: pick([25, 30, 40, 50, 55, 60, 65], n(0, 99, 2)) } }
      case 'tangent': {
        const x = pick([-1, 1, 2, 3], n(0, 99))
        const a = pick([1, 1, -1, 2], n(0, 99, 2))
        const m = pick([-2, 1, 2, 3, -1], n(0, 99, 3))
        const b = m - 2 * a * x
        return { family, p: { a, b, c: n(-2, 2, 4) - a * x * x - b * x, x } }
      }
      case 'ladder':
        return { family, p: { length: n(3, 12), angle: n(52, 76, 2), want: pick(['foot', 'top'], n(0, 99, 3)) } }
      case 'linear': {
        const src = readLine(String(p.eq), xNames).parts[0]
        const x = n(2, 9)
        const k = n(3, 7, 2)
        const c = n(2, k - 1, 3)
        const d = n(1, 8, 4) * (n(0, 1, 5) ? 1 : -1)
        const sided = src.every((s) => mentions([s], 'x'))
        if (/\(/.test(String(p.eq))) return { family, p: { eq: `${k}(${sum(1, d)}) = ${sided ? sum(c, (k - c) * x + k * d) : k * (x + d)}` } }
        return { family, p: { eq: `${sum(k, d)} = ${sided ? sum(c, (k - c) * x + d) : k * x + d}` } }
      }
      case 'quadratic': {
        const r = n(1, 6) * (n(0, 1, 5) ? 1 : -1)
        const s = r + n(1, 5, 2)
        const zero = /=\s*0\s*$/.test(String(p.eq))
        const mv = zero ? 0 : n(1, 9, 3)
        const eq = `x^2${r + s ? ` ${-(r + s) < 0 ? '-' : '+'} ${sum(Math.abs(r + s), 0)}` : ''}${r * s + mv ? ` ${r * s + mv < 0 ? '-' : '+'} ${Math.abs(r * s + mv)}` : ''} = ${mv}`
        return { family, p: { eq } }
      }
      case 'percent': {
        const dir = pick(['up', 'down'], n(0, 99))
        const rate = pick([10, 15, 20, 25, 30, 40], n(0, 99, 2))
        const was = 20 * n(2, 12, 3)
        return { family, p: { after: Number(((was * (dir === 'up' ? 100 + rate : 100 - rate)) / 100).toFixed(2)), rate, dir, item: pick(['bike', 'phone', 'coat', 'game', 'desk', 'guitar'], n(0, 99, 4)) } }
      }
    }
  }
  const next = make()
  return JSON.stringify(next.p) === JSON.stringify(p) || (family === 'triangle' && next.p.s === p.s && next.p.b === p.b) ? fresh(ref, seed + 1) : next
}

export const starters: Ref[] = [
  { family: 'triangle', p: { s: 13, b: 10 } },
  { family: 'linear', p: { eq: '3(x - 4) = x + 6' } },
  { family: 'percent', p: { after: 48, rate: 20, dir: 'down', item: 'jacket' } },
  { family: 'launch', p: { v: 20, angle: 35 } },
  { family: 'quadratic', p: { eq: 'x^2 - 5x + 10 = 4' } },
  { family: 'ladder', p: { length: 5, angle: 65, want: 'top' } },
  { family: 'tangent', p: { a: 1, b: -4, c: 3, x: 3 } },
]
