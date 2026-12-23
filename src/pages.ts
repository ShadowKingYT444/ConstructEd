// Every page is a real problem with its own numbers. The same numbers feed the figure, the tutor's
// ink and the checks, so none of the three can disagree.
import { bare, holds, isName, isPlain, mentions, poly, putInto, readLine, same, show, value, walk } from './math.ts'
import type { Env, Line, Names, Node } from './math.ts'
import { derive, expand, factor, fraction } from './more.ts'
import { formula, rules, solve } from './formula.ts'
import { another, turn } from './turn.ts'
import { chance, otherChance } from './chance.ts'
import { badFraction, joined, leftOut, linearHint, quadraticSlip, sidesOf, systemSlip } from './mistakes.ts'
import { otherStory, story } from './story.ts'
import { fairNumber, number, otherNumber } from './number.ts'
import { collected, isMono, pieces } from './whole.ts'
import type { Whole } from './whole.ts'

export type Pt = [number, number]
export type Family = 'number' | 'story' | 'triangle' | 'launch' | 'tangent' | 'ladder' | 'linear' | 'quadratic' | 'percent' | 'system' | 'right' | 'inequality' | 'slope' | 'expand' | 'factor' | 'derive' | 'fraction' | 'formula' | 'turn' | 'chance'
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
  /** `seen` is every line already on the page. */
  match?: (line: Line, seen?: string[]) => boolean
}

export type Figure =
  | { kind: 'triangle'; a: Pt; b: Pt; c: Pt; foot: Pt; side: number; base: number }
  | { kind: 'launch'; speed: number; angle: number; tail: Pt; tip: Pt }
  | { kind: 'graph'; a: number; b: number; c: number; x: number }
  | { kind: 'ladder'; length: number; angle: number; want: string }
  | { kind: 'points'; p: Pt; q: Pt }
  | { kind: 'shape'; pts: Pt[]; round?: number; inner?: [Pt, Pt]; labels: [Pt, string, number, number][] }
  | { kind: 'right'; a: Pt; b: Pt; c: Pt; labels: [string, string, string] }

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
  /** Names the mistake. `done` tells a slip in this step from one in an earlier step. */
  wrong?: (line: Line, done?: string[], seen?: string[]) => string | undefined
  /** The likely mistake, said after the number that shows the line is wrong. */
  hint?: (line: Line) => string | undefined
  /** Sums that are right in themselves but rest on a wrong decision. */
  trap?: (line: Line) => string | undefined
  /** The usual mistake behind a number that is a right sum and a wrong way. */
  stray?: (v: number) => string | undefined
  /** A right answer in another unit, or something else that is neither wrong nor finished. It stays in the box. */
  odd?: (line: Line) => string | undefined
  /** What a number on its own stands for, when it is a fair step on the way. */
  bare?: (v: number) => string | undefined
  /** Plain words and symbols on this page, for "what is ...?" */
  terms: [RegExp, string][]
  /** Answered before anything else, because a word in them also means something on this page. */
  first?: [RegExp, string][]
  /** Things students ask "why" about here. The first pattern found in the question answers it. */
  facts: [RegExp, string][]
  /** What a finished page says about checking the answer. */
  done?: string
  /** A complete method that does not need every step on this page, named in a sentence. */
  way?: (line: Line) => string | undefined
  /** The steps that this other method has no use for. */
  skips?: string[]
  /** The step that this line does in another way than the tutor's line. What comes after it rests on this line. */
  instead?: (text: string) => string | undefined
  /** What to say about an expression with no equals sign. */
  half?: (line: Line) => string
  /** Puts the letter of the homework into a sentence written for x. */
  say?: (text: string) => string
  /** What to say about a line that is true but does not finish a step. */
  partly?: (line: Line, done?: string[], seen?: string[]) => string | undefined
  /** The same step, put in the terms of the method the student has started. */
  follow?: (next: Move, seen: string[]) => Move
  /** Said beside the help when the student is on a route the help does not follow. */
  aside?: (seen: string[]) => string | undefined
  /** Set on a page about an expression, where every line has to say the same as the problem. */
  whole?: Whole
  /** The letter the problem asks for, so "is it 60?" has something to be about. */
  asks?: string
  /** Says if a number works as the shared bottom of two fractions. */
  common?: (n: number) => string
  /** Names an answer that a true line has thrown away. */
  loses?: (line: Line) => string | undefined
  /** Adds what a unit was turned into to the reason a line is wrong. */
  turned?: (raw: string, note: string) => string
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
export const has = (l: Line, ...names: string[]) => names.some((n) => mentions(l.parts.flat(), n))
export const only = (line: Line, v: number) => line.parts.length === 1 && line.parts[0].length === 1 && isPlain(line.parts[0][0]) && same(value(line.parts[0][0], {}), v, 0.0015)
/** The line uses this letter and would be true if the letter stood for something else. */
const fits = (line: Line, name: string, env: Env, loose: number) => mentions(line.parts[0], name) && holds(line.parts[0], env, loose)
export const pick = <T>(list: T[], seed: number) => list[Math.abs(Math.floor(seed)) % list.length]
/** The line works from something the problem gives, and not only from its answer: h + 0 = 12 decides nothing. */
/** Text without spaces and times signs, for looking at how a line is written. */
export const tight = (text: string) => text.toLowerCase().replace(/[−–]/g, '-').replace(/[\s*·×]/g, '')

export const uses = (line: Line, ...given: number[]) => {
  let hit = false
  for (const p of line.parts) for (const n of p) walk(n, (m) => (hit ||= m.k === 'fn' || (m.k === 'bin' && m.op === '/' && given.some((g) => same(value(m, {}), g, 0.006))) || (m.k === 'num' && given.some((g) => same(m.v, g, 0.006)))))
  return hit
}
/** At least one of the statements on the line ends with the finished value. */
export const reaches = (line: Line, name: string) => line.parts.some((p) => either(p, (n) => isName(n, name)) && either(p, isPlain))
const squared = (line: Line) => /\^|²/.test(line.raw)
const unused = 'True, but it doesn’t use the numbers in the problem, so it doesn’t show where the answer comes from.'
/** This number on its own, so 13 is not found inside 130 or 1.13. */
const digit = (v: number) => new RegExp(`(?<![\\d.])${String(v).replace('.', '\\.')}(?!\\.?\\d)`)
export const letter = (l: string, also = ''): [RegExp, string] => [new RegExp(`^(${also ? also + '|' : ''}${l})`, 'i'), l]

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
    names: [letter('h', 'height|altitude'), letter('A', 'area'), [/^([Bb]ase|b)/, 'b'], letter('s')],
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
        match: (l) => relates(l, 'h') && !mentions(l.parts[0], 'A') && (squared(l) || uses(l, s * s, (b * b) / 4, h * h)),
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
        match: (l) => (reaches(l, 'h') && !mentions(l.parts[0], 'A')) || only(l, h),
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
    facts: [
      [/(?:base|bottom|third side).*(?:half|halv|\btwo\b|\bcut\b|split|middle)|(?:half|halv|\bcut\b|split)\w* (?:of )?(?:the )?(?:base|bottom|third)/, 'The two slanted sides are the same length, so the left half of the picture is a mirror of the right half. The height is the fold line, and that puts it in the middle of the base.'],
      [digit(s), `${s} is a slanted side. The height has to meet the base at a right angle, and neither slanted side does.`],
      [digit(b), `${b} is the whole third side. The height lands on it and splits it, so half of the picture only has part of it.`],
      [/split|middle|halfway|bisect|cent(er|re)/, 'In a triangle with two equal sides, the height lands exactly in the middle of the third side.'],
      [/half|1\/2|by 2|by two/, 'Two copies of the triangle fill a box with the same base and height, so one copy is half of that box.'],
      [/heron/, 'Heron’s formula works here too, and it needs no height. Write it and it will be checked.'],
      [/square|root/, 'Pythagoras compares squares built on the sides. The square root turns the last square back into a length.'],
      [/right angle|90|perpendicular/, 'Area measures straight across, so it needs two lengths that meet at 90°.'],
    ],
    aside: (seen) => {
      const text = seen.join(' ; ')
      if (/(^|[^a-z])s ?=|\bs ?\(/i.test(text)) return 'You’re using Heron’s formula. It needs no height, and each line of it gets checked. The help here goes by the height instead, so only borrow it if you want to change route.'
      if (/cos|sin/i.test(text)) return 'You’re using an angle. That works without a height, and each line gets checked. The help here goes by the height instead, so only borrow it if you want to change route.'
    },
    skips: ['draw', 'setup', 'solve'],
    way: (l) => {
      const area = !mentions(l.parts[0], 'h') && l.parts[0].some((n) => same(value(n, {}), (b * h) / 2, 0.01))
      return area && /sqrt|√/i.test(l.raw) && (new RegExp(`(^|[^\\d.])${Number(p.s) + Number(p.b) / 2}([^\\d.]|$)`).test(l.raw) || /s/.test(l.raw.replace(/sqrt|sin/gi, ''))) ? 'Heron’s formula needs no height, so nothing is missing.' : area && /sin/i.test(l.raw) ? 'Two sides and the angle between them are enough, so nothing is missing.' : undefined
    },
    first: [[/heron/, 'Heron’s formula works here too, and it needs no height. Write it and it will be checked.'], [/why.*(right angle|90)/, 'The height is the shortest way from the corner to the other side. The shortest way always meets it at 90°.']],
    terms: [[/\bh\b|height|altitude/, 'h is the height: the line from a corner to the opposite side that meets it at 90°.'], [/area|(is|does) a( mean)?\??$/, 'A is the area: how much flat space the triangle covers.'], [/\bb\b|base/, `The base is the side the height stands on. Here that is the ${b} cm side.`]],
    trap: (l) => {
      if (either(l.parts[0], (n) => same(value(n, { h, b }), (s * h) / 2, 0.006))) return `The height stands on the ${b} cm side, so that side is the base to use.`
      if (either(l.parts[0], (n) => same(value(n, { h, b }), (b * s) / 2, 0.006))) return `${s} is a slanted side. Area needs a length at a right angle to the base.`
    },
    partly: (l) => (mentions(l.parts[0], 'A') ? (either(l.parts[0], (n) => Number.isFinite(value(n, {}))) ? 'True. Now work it out to one number.' : 'True. Put the numbers in and work it out.') : relates(l, 'h') ? unused : undefined),
    wrong: (l) => {
      const text = l.raw.replace(/\s/g, '')
      if (mentions(l.parts[0], 'h') && holds(l.parts[0], { h: Math.sqrt(Math.abs(s * s - b * b)) }, 0.01))
        return `That uses the whole ${b} cm side. The height splits it, so each half has less.`
      if (mentions(l.parts[0], 'h') && holds(l.parts[0], { h: Math.sqrt(s * s + (b * b) / 4) }, 0.01))
        return `${s} is the longest side of the half triangle, so its square stands alone.`
      if (either(l.parts[0], (n) => same(value(n, { h, b }), b * h, 0.006)) && /a|\d/i.test(text)) return 'That’s the whole box around the triangle. The triangle fills part of it.'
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
      [/^(v_?[0oi]|v₀|u)(?![a-z\d])/i, 'v'],
      [/^(v_?[0oi₀]?_?,?y_?[0oi₀]?|vertical velocity|vertical speed)(?![a-z])/i, 'y'],
      [/^(v_?[0oi₀]?_?,?x_?[0oi₀]?)(?![a-z])/i, 'vx'],
      [/^(total time|total|time|t_?total|t_?up|t)(?![a-z])/i, 't'],
      letter('v'),
      letter('g'),
      [/^(θ|theta)/i, 'q'],
    ],
    units: ['s', 'm'],
    cases: [[{ ...env(2 * up), vx: v * tip[0] }], [{ ...env(up), vx: v * tip[0] }]],
    loose: 0.011,
    keys: ['vy', 't', 'sin', '°'],
    // T is the whole flight and t the way up: "T = 2t" is twice the time to the top.
    read: (typed) => {
      // "2 × 1.17 = 2.34" is about the time, although it names no letter.
      const plain = typed.replace(/\b(?:sin|s|sec|seconds?)\b|°/gi, '')
      let raw = typed
      if (!/[a-zθ]/i.test(plain) && /=/.test(typed)) {
        try {
          const first = value(readLine(typed.replace(/(?<=\d)\s*(?:s|sec|seconds?)\b/gi, ''), []).parts[0][0], {})
          if (same(first, up, 0.011) || same(first, 2 * up, 0.011)) raw = `t = ${typed}`
        } catch {
          // It stays as it was typed.
        }
      }
      return raw.replace(/^(\s*(?:T|t_?total|total(?: time)?)\s*=\s*2\s*[*·×]?\s*)t(?:_?up)?(?![a-z_])/, '$1vy/g').replace(/\bt ?= ?0 ?(or|and|,) ?/i, '').replace(/ ?(or|and|,) ?t ?= ?0$/i, '')
    },
    partly: (l) => (mentions(l.parts[0], 't') && !holds(l.parts[0], env(2 * up), 0.011) ? 'True for the way up. The question asks for the whole flight.' : relates(l, 't') ? unused : undefined),
    facts: [
      [digit(v), `${v} m/s is the speed along the slanted arrow. Only part of it points up.`],
      [/cos/, 'Cosine gives the side next to the angle. Here that is the sideways part, and gravity leaves it alone.'],
      [/\bsin/, 'Sine gives the side across from the angle. Here that is the upward part.'],
      [/mass|heav|weigh|light/, 'Mass doesn’t matter here. Without drag, gravity changes the speed of everything by the same amount each second.'],
      [/twice|double|\b2\b|two|down/, 'Falling from the top takes exactly as long as rising to it, so the time to the top counts twice.'],
      [/top|zero|\b0\b/, 'At the very top the ball is neither rising nor falling, so its upward speed is 0 for an instant.'],
      [/gravity|9\.8|\bg\b|divid/, `Gravity takes ${g} m/s from the upward speed every second. Dividing by it counts how many seconds that lasts.`],
      [/sideways|horizontal/, 'Gravity only pulls down, so the sideways speed never changes and doesn’t decide the time.'],
    ],
    first: [[/how far|distance|\brange\b/, 'The question only asks for the time. How far it goes would need the sideways speed as well.']],
    terms: [[/v_?y|vertical|upward/, 'vy is the upward part of the launch speed. It’s the part gravity works against.'], [/v_?x|horizontal|sideways/, 'vx is the sideways part of the launch speed. Nothing changes it during the flight.'], [/\bt\b|time/, 't is time in seconds, counted from the launch.'], [/\bg\b|gravity/, `g is how much speed gravity takes away each second: ${g} m/s every second.`], [/sine?\b/, 'The sine of an angle is the side across from it divided by the longest side.']],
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
        match: (l) => l.parts.some((x) => (x.length > 1 && mentions(x, 'y') && !mentions(x, 't')) || (x.length === 1 && same(value(x[0], { v, q: angle }), vy, 0.011))),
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
        match: (l) => relates(l, 't') && (uses(l, g, g / 2, vy, 2 * vy, up, v) || mentions(l.parts[0], 'g')) && l.parts.every((x) => holds(x, env(2 * up), 0.011)),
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
      if (l.parts[0].some((n) => isName(n, 'v'))) return `v is the speed along the arrow, ${v} m/s. Call the part that points up vy.`
      if (/-|−/.test(l.raw) && fits(l, 't', env(vy - g), 0.02)) return 'One is a speed, and the other is how much speed goes away each second. Taking one from the other gives no time.'
      if (fits(l, 'y', { ...env(up), y: c }, 0.011) || fits(l, 't', env((2 * c) / g), 0.011) || fits(l, 't', env(c / g), 0.011)) return 'That’s the sideways part. Cosine goes with the side next to the angle.'
      if (l.parts[0].some((n) => isName(n, 'vx')) && l.parts[0].some((n) => same(value(n, {}), vy, 0.02))) return 'That’s the part that points up. Sine goes with the side across from the angle.'
      const tan = v * Math.tan((angle * Math.PI) / 180)
      if (fits(l, 'y', { ...env(up), y: tan }, 0.004)) return 'Tangent compares the two short sides. The speed is along the longest side, so tangent can’t use it.'
      if (fits(l, 't', env(g / vy), 0.011) || fits(l, 't', env((2 * g) / vy), 0.011)) return `That’s upside down. Gravity takes ${g} m/s each second, so ask how many times ${g} fits into the upward speed.`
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
    read: (raw) => {
      if (putInto(raw, [2 * a * x0, b], x0)) return `m = ${raw}`
      const t = raw.replace(/\by['’] ?\((?=\s*-?\d)/gi, "f'(").replace(/\bdy ?\/ ?dx\b|\by'(?!\()/gi, "f'(x)").replace(/(\d) x (?=\d)/gi, '$1 · ')
      // "y = 3² − 4·3 + 3" and "dy/dx = 2" have no x left in them, so they speak about the touching point.
      if (/x/i.test(t.replace(/f'? ?\(x\)/gi, ''))) return t
      const at = t.replace(/f' ?\(x\)/gi, 'm')
      return m === 0 ? at : at.replace(/\by\b/gi, `f(${x0})`)
    },
    facts: [
      [/deriv|differentiat|f'/, 'A curve has a different steepness at every x. The derivative gives the steepness for whichever x you put in.'],
      [/constant|disappear|vanish|plain number/, 'Moving a curve up or down doesn’t make it steeper, so the plain number leaves nothing behind in the derivative.'],
      [/point|height|y.?value|f\(|both/, 'Many parallel lines share one slope. The point picks out the one that touches the curve.'],
      [/two points|rise|secant/, 'Two points on the curve give the slope of a line that cuts through it. The tangent needs the slope at a single point.'],
    ],
    first: [[/power rule/, 'The power rule is a quick way to write a derivative. It is what this step is about, so to see it, borrow the idea.'], [/(what|which|where).*(point|touch)/, 'The problem gives you x at that point. The curve itself tells you how high it is there.']],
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
        match: (l) => l.parts[0].length > 1 && mentions(l.parts[0], 'D'),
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
        match: (l) => l.parts[0].length > 1 && mentions(l.parts[0], 'm') && !mentions(l.parts[0], 'y'),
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
        match: (l) => l.parts[0].length > 1 && mentions(l.parts[0], 'y') && (mentions(l.parts[0], 'x') || m === 0) && !mentions(l.parts[0], 'm') && !mentions(l.parts[0], 'i'),
      },
    ],
    partly: (l) => (mentions(l.parts[0], 'P') && m !== 0 ? 'True. That is the height of the touching point.' : mentions(l.parts[0], 'y') ? 'True for every line. Put this line’s own numbers in.' : undefined),
    wrong: (l) => {
      const rule = mentions(l.parts[0], 'D') ? l.parts[0].map((n) => poly(n)).find((q) => q) : null
      const is = (...q: number[]) => !!rule && q.every((k, i) => same(k, rule[i]))
      if (b && is(0, 2 * a, 0)) return `The ${curve(0, b, 0)} term has a slope of its own. What does it leave behind?`
      if (b && is(0, 2 * a, -b)) return 'Each term keeps its own sign when you take the derivative.'
      if (c && is(0, 2 * a, b + c)) return 'A plain number is flat, so nothing is left of it in the derivative.'
      if (is(0, a, b)) return 'When the power goes down by one, it also comes down in front as a multiplier.'
      if (is(2 * a, b, 0) || is(2 * a, b, c) || is(a, b, 0)) return 'The power has to go down by one in every term.'
      if (mentions(l.parts[0], 'D') && holds(l.parts[0], at(x0))) return `That’s only true at x = ${show(x0)}. Once you put the number in, write f′(${show(x0)}) or m.`
      if (mentions(l.parts[0], 'i') && holds(l.parts[0], { ...at(x0), i: c })) return 'That number belongs to the curve. Here it stands for where the straight line crosses the y-axis.'
      if (mentions(l.parts[0], 'm') && holds(l.parts[0], { m: y0 })) return 'That is the height of the curve at that point. The slope comes from the derivative.'
      if (mentions(l.parts[0], 'y') && [0.4, 2.2].every((x) => holds(l.parts[0], { ...at(x), y: f(x) }))) return 'That’s the curve itself. Here y stands for the straight line that touches it.'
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
    prompt: `${/^(8|11|18)/.test(String(length)) ? 'An' : 'A'} ${length} m ladder leans on a wall and makes an angle of ${angle}° with the ground. ${foot ? 'How far is its foot from the wall?' : 'How high up the wall does it reach?'} Call that length h.`,
    names: [letter('h', 'height|distance')],
    units: ['m'],
    cases: [[{ h }]],
    loose: 0.0015,
    keys: ['h', 'sin', 'cos', 'tan'],
    facts: [
      [digit(length), `${length} m is the ladder itself, the longest side. h is one of the two short sides, so it has to be less.`],
      [/cos/, 'Cosine compares the side next to the angle with the longest side.'],
      [/\bsin/, 'Sine compares the side across from the angle with the longest side.'],
      [/tan/, 'Tangent compares the two short sides, and you know neither of them yet.'],
      [/multipl|divid/, `h is divided by ${length} in the equation, and multiplying both sides by ${length} undoes that.`],
    ],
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
        match: (l) => relates(l, 'h') && (squared(l) || uses(l, h / length, Math.sqrt(1 - (h / length) ** 2))),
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
        match: (l) => reaches(l, 'h') || (!mentions(l.parts[0], 'h') && either(l.parts[0], (n) => isPlain(n) && same(value(n, {}), h, 0.0015))),
      },
    ],
    partly: (l) => (relates(l, 'h') ? unused : undefined),
    wrong: (l) => {
      const o = length * (foot ? Math.sin((angle * Math.PI) / 180) : Math.cos((angle * Math.PI) / 180))
      const rad = (angle * Math.PI) / 180
      if ([Math.tan(rad), 1 / Math.tan(rad)].some((k) => fits(l, 'h', { h: length * k }, 0.004))) return 'Tangent compares the two short sides. The ladder is the longest side, so tangent can’t use it.'
      if ([Math.sin(rad), Math.cos(rad)].some((k) => fits(l, 'h', { h: length / k }, 0.004))) return `That makes h longer than the ${length} m ladder. Check what is divided by what.`
      if (fits(l, 'h', { h: o }, 0.006)) return `That finds the ${foot ? 'height on the wall' : 'distance along the ground'}. Look at where h sits compared with the angle.`
    },
  }
}

/** A value as a fraction with the smallest number underneath: 1/3 gives [1, 3]. */
export const ratio = (v: number): [number, number] => {
  for (let q = 1; q <= 400; q++) if (Math.abs(v * q - Math.round(v * q)) < 1e-9 * q) return [Math.round(v * q), q]
  return [v, 1]
}
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)
/** True when four decimals say it exactly, so 0.3333 is never written for 1/3. */
const short = (v: number) => Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-6
export const fixed = (n: number, frac = false) => {
  const [p, q] = ratio(n)
  return q > 1 && (frac || !short(n)) ? `${p}/${q}` : show(n, 4).replace('−', '-')
}
const coef = (a: number, name: string, frac = false) => {
  const [p, q] = ratio(Math.abs(a))
  const size = q > 1 && (frac || !short(a)) ? `${p === 1 ? '' : p}${name}/${q}` : `${Math.abs(a) === 1 ? '' : fixed(Math.abs(a))}${name}`
  return (a < 0 ? '-' : '') + size
}
export const sum = (a: number, b: number, name = 'x', frac = false) => (a === 0 ? fixed(b, frac) : `${coef(a, name, frac)}${b ? (b < 0 ? ` - ${fixed(-b, frac)}` : ` + ${fixed(b, frac)}`) : ''}`)
/** Homework typed in a hurry, set the way a book would print it. */
export const neatly = (eq: string) =>
  eq
    .replace(/<=|=</g, '≤')
    .replace(/>=|=>/g, '≥')
    .replace(/\^2/g, '²')
    .replace(/\*/g, '·')
    .replace(/\s*([=<>≤≥])\s*/g, ' $1 ')
    .replace(/(?<=[\w)²])\s*([-+−–])\s*(?=[\w(√])/g, ' $1 ')
    .replace(/-/g, '−')
    .trim()
export const xNames: Names = [letter('x')]

/** The same page about another letter, so homework about n stays about n. */
export function spell(page: Page, v: unknown): Page {
  if (typeof v !== 'string' || v === 'x') return page
  const say = (t: string) => t.replace(/(?<![a-z])x(?![a-z])/g, v)
  return {
    ...page,
    say,
    title: say(page.title),
    prompt: say(page.prompt),
    answer: say(page.answer),
    keys: page.keys.map(say),
    names: [[new RegExp(`^${v}`, 'i'), 'x']],
    moves: page.moves.map((m) => ({ ...m, name: say(m.name), ask: say(m.ask), nudge: say(m.nudge), idea: say(m.idea), ink: say(m.ink), why: say(m.why) })),
    terms: page.terms.map(([t, text]) => [new RegExp(t.source.replace('\\bx\\b', `\\b${v}\\b`)), say(text)]),
    facts: page.facts.map(([t, text]) => [t, say(text)]),
  }
}
const halfOf = (l: Node, r: Node) => (q: Line) => {
  const u = poly(q.parts[0][0])
  const is = (n: Node) => !!u && u.every((k, i) => same(k, poly(n)![i]))
  const side = is(l) ? ['left', 'right'] : is(r) ? ['right', 'left'] : null
  return side ? `That’s the ${side[0]} side. Write the ${side[1]} side too, with an equals sign between them.` : 'This is half a line. Add an equals sign and the other side, so there is something to check.'
}

export function linear(p: Ref['p']): Page {
  const eq = String(p.eq)
  const [l, r] = readLine(eq, xNames).parts[0]
  const frac = eq.includes('/')
  const was = [...poly(l)!.slice(1), ...poly(r)!.slice(1)]
  // (x + 1)/2 = 4 loses its fraction before its bracket, so the bracket comes out whole.
  const over = /\)\s*\/|\/\s*\(/.test(eq)
  const clear = over ? was.reduce((m, v) => lcm(m, ratio(v)[1]), 1) : 1
  const [a1, b1, a2, b2] = was.map((v) => Number((v * clear).toFixed(9)))
  const x = (b2 - b1) / (a1 - a2)
  const flip = a1 - a2 < 0
  const a = flip ? a2 - a1 : a1 - a2
  const d = flip ? b1 - b2 : b2 - b1
  const [top, under] = ratio(a)
  let bracket = false
  for (const n of [l, r]) walk(n, (q) => (bracket ||= q.k === 'par' && mentions([q], 'x')))
  const whole = Math.abs(x * 100 - Math.round(x * 100)) < 1e-6 ? show(x).replace('−', '-') : fixed(x, true)
  // x = 18/2 and x = 8 − 1 show the work. x = 6 + 3 is only the answer in disguise.
  const shown = (q: Line) => !q.parts[0].some((n) => isName(n, 'x')) || (a === 1 ? uses(q, Math.abs(b1), Math.abs(b2)) : /[/÷]/.test(q.raw) || uses(q, Math.abs(d)))
  const moves: Move[] = []
  if (over)
    moves.push({
      id: 'open',
      name: 'Clear the fraction',
      ask: 'Write the next line.',
      nudge: 'A whole side is divided by something. What could you do to both sides to undo that?',
      idea: `Multiply the whole of both sides by ${clear}.`,
      ink: `${sum(a1, b1)} = ${sum(a2, b2)}`,
      why: 'Multiplying by the number underneath cancels it, as long as every term on both sides is multiplied.',
      needs: [],
      match: (q) => q.parts[0].length > 1 && !/\//.test(q.raw) && !settles(q, 'x') && q.parts[0].every((n) => poly(n)?.[0] === 0) && mentions(q.parts[0], 'x'),
    })
  else if (bracket)
    moves.push({
      id: 'open',
      name: 'Clear the brackets',
      ask: 'Write the next line.',
      nudge: 'The number in front of the bracket multiplies something. How many things are inside?',
      idea: 'Multiply everything inside each bracket by the number in front of it.',
      ink: `${sum(a1, b1)} = ${sum(a2, b2)}`,
      why: 'The number outside belongs to every term inside, not only the first.',
      needs: [],
      match: (q) => q.parts[0].length > 1 && !/\(/.test(q.raw) && !settles(q, 'x') && q.parts[0].every((n) => poly(n)?.[0] === 0) && mentions(q.parts[0], 'x') && (a1 === 0 || a2 === 0 || q.parts[0].slice(0, 2).every((n) => mentions([n], 'x')) || q.parts[0].some((n) => mentions([n], 'x') && poly(n)?.[2] !== 0)),
    })
  // x/2 + x/3 = 10 has its numbers in place, but its x terms are still apart.
  const apart = (eq.match(/x/g) ?? []).length > 1 && !moves.length
  if (apart || !((a2 === 0 && b1 === 0) || (a1 === 0 && b2 === 0)))
    moves.push({
      id: 'gather',
      name: a1 && a2 ? 'Gather x on one side' : b1 && b2 || (a1 ? b1 : b2) ? 'Move the loose number' : 'Collect the x terms',
      ask: 'Write a line with x on one side only and plain numbers on the other.',
      nudge: 'What could you do to both sides so that x appears only once?',
      idea: a1 && a2 ? 'Take the smaller x term away from both sides, then move the plain numbers the other way.' : (a1 ? b1 : b2) ? 'Undo the plain number next to the x term on both sides.' : 'Add the x terms together.',
      ink: a === 1 ? `x = ${fixed(flip ? b1 : b2)} ${(flip ? b2 : b1) < 0 ? '+' : '-'} ${fixed(Math.abs(flip ? b2 : b1))}` : `${sum(a, 0, 'x', frac)} = ${fixed(d, frac)}`,
      why: 'Doing the same thing to both sides keeps the balance and leaves one x term.',
      needs: moves.length ? ['open'] : [],
      match: (q) => !settles(q, 'x') && q.parts[0].length > 1 && shown(q) && q.parts[0].some((n) => mentions([n], 'x') && poly(n)?.[2] === 0 && poly(n)?.[0] === 0 && (!apart || (q.raw.match(/x/gi) ?? []).length === 1) && !/\(/.test(q.raw)) && q.parts[0].some((n) => !mentions([n], 'x')),
    })
  moves.push({
    id: 'value',
    name: 'Find x',
    ask: a === 1 ? 'Finish: x =' : `You have ${sum(a, 0, 'x', frac).replace('-', '−')} = ${fixed(d, frac).replace('-', '−')}. Finish: x =`,
    nudge: under > 1 && top === 1 ? 'x is being divided. What undoes that?' : 'What is x being multiplied by, and what undoes that?',
    idea: a === 1 ? 'Work out the plain numbers.' : under > 1 && (frac || !short(a)) ? `Multiply both sides by ${under}${top === 1 ? '' : `, then divide by ${top}`}.` : `Divide both sides by ${fixed(a)}.`,
    ink: `x = ${whole}`,
    why: `Put ${whole} back into the first line and both sides agree.`,
    needs: moves.length ? [moves[moves.length - 1].id] : [],
    match: (q) => reaches(q, 'x') || only(q, x),
  })
  return spell({
    ref: { family: 'linear', p },
    title: 'Solve for x',
    subject: 'Algebra',
    prompt: `Solve ${neatly(eq)}`,
    names: xNames,
    units: [],
    cases: [[{ x }]],
    loose: 0,
    keys: ['x', '(', ')'],
    half: halfOf(l, r),
    facts: [
      [bracket && !over ? /bracket|every|distribut|inside|both terms|expand|multipl|\btoo\b|\balso\b/ : /bracket|every|distribut|inside|both terms|expand|\btoo\b|\balso\b/, 'A number in front of a bracket means that many copies of everything inside, so it multiplies each term.'],
      [/sign|minus|plus|negative|flip|positive/, 'A term doesn’t jump across. You take it away from both sides, so it vanishes on one side and shows up on the other with the opposite sign.'],
      [/divid|multipl/, 'Dividing undoes multiplying. Do it to the whole of both sides and they stay equal.'],
      [/side|subtract|take|add|move/, 'An equation is a balance. Whatever you do to one side, do to the other, and it stays level.'],
    ],
    terms: [[/\bx\b/, 'x is the number you are looking for. Every line has to stay true for it.'], [/bracket/, 'A number in front of a bracket multiplies everything inside.']],
    // 4(x + 3) = 20 can be divided by 4 first, and then no bracket has to be opened.
    instead: (text) => { const inside = tight(eq).match(/^-?\d+\(([^()]+)\)=-?[\d.]+$|^-?[\d.]+=-?\d+\(([^()]+)\)$/); const [u, v] = tight(text).split('='); return inside && [u, v].some((t) => t?.replace(/^\(|\)$/g, '') === (inside[1] ?? inside[2])) ? 'open' : undefined },
    answer: `x = ${whole.replace('-', '−')}`,
    moves,
    hint: (q) => {
      const found = q.parts.length === 1 && q.parts[0].some((n) => isName(n, 'x')) ? q.parts[0].find((n) => !mentions([n], 'x')) : undefined
      return found && linearHint(value(found, {}), [a1, b1, a2, b2], true, over ? undefined : [l, r])
    },
    wrong: (q, done = []) => {
      const solved = q.parts[0].some((n) => isName(n, 'x')) && q.parts[0].some(isPlain)
      const sides = q.parts[0].map((n) => value(n, { x }))
      if (sides.length > 1 && sides.every(Number.isFinite)) {
        const [u, w] = q.parts[0].map((n) => poly(n))
        if (!u || !w || !mentions(q.parts[0], 'x')) return
        // What the problem said, before any fraction was cleared.
        const [t1, t2] = [poly(l)!, poly(r)!]
        const times = (q: number[], t: number[]) => [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 20, 24, 30].find((k) => same(q[1], k * t[1]) && same(q[2], k * t[2]) && (t[1] || t[2]))
        const is = (q: number[], t: number[]) => same(q[1], t[1]) && same(q[2], t[2])
        const [up, down] = [times(u, t1), times(w, t2)]
        if (up && is(w, t2)) return `You multiplied the left side by ${up}. The right side has to be multiplied by ${up} as well.`
        if (down && is(u, t1)) return `You multiplied the right side by ${down}. The left side has to be multiplied by ${down} as well.`
        // 7 − 2(x + 1) is not 5(x + 1), and 4 + 3x is not 7x.
        for (const [n, q] of [[l, u], [r, w]] as const) {
          const m = bare(n)
          if (m.k !== 'bin' || !/[+-]/.test(m.op)) continue
          for (const [k, other, first] of [[m.a, m.b, true], [m.b, m.a, false]] as const) {
            const o = bare(other)
            if (mentions([k], 'x') || !mentions([o], 'x')) continue
            const [times, inside] = o.k === 'bin' && o.op === '*' && !mentions([o.a], 'x') ? [value(o.a, {}), o.b] : [1, o]
            if (times === 1 && o.k !== 'var') continue
            const plain = value(k, {})
            const joined = m.op === '+' ? plain + times : first ? plain - times : times - plain
            const wrong = poly(inside)!.map((v) => v * joined)
            // "x = 7" is a finished answer, and not two terms joined into one x.
            if (solved) continue
            // 9x − 3 = 3x + 4 turned into 6x = 1 is a sign that was kept, although 9 − 3 is 6 too.
            const rest = n === l ? is(w, t2) : is(u, t1)
            const [dx, dn] = [Math.abs(u[1] - w[1]), Math.abs(u[2] - w[2])]
            if (!rest && ((same(dx, Math.abs(t1[1] - t2[1])) && same(dn, Math.abs(t1[2] + t2[2]))) || (same(dx, Math.abs(t1[1] + t2[1])) && same(dn, Math.abs(t1[2] - t2[2]))))) continue
            if (is(q, wrong) && !is(q, poly(n)!)) return inside.k === 'par' ? `Multiplying comes before ${m.op === '+' ? 'adding' : 'subtracting'}. The ${show(times)} belongs to the bracket, so it can’t be joined with the ${show(plain)} first.` : `${show(plain)} and ${sum(times, 0).replace('-', '−')} aren’t alike. One has an x and the other has none, so they can’t be joined.`
          }
        }
        // A number that stayed where it was, but lost or gained its minus sign.
        for (const [q, t, mate, was] of [[w, t2, u, t1], [u, t1, w, t2]] as const)
          if (t[2] && same(q[2], -t[2]) && same(mate[2], was[2]) && same(Math.abs(u[1] - w[1]), Math.abs(t1[1] - t2[1]))) return `The x terms are right. ${show(t[2])} ${t[2] < 0 ? 'has lost its minus sign' : 'has picked up a minus sign'}.`
        const now = q.parts[0].length === 2 ? sidesOf(q.parts[0][0], q.parts[0][1]) : undefined
        const out = now && !solved ? (leftOut(now, [t1[1], t1[2], t2[1], t2[2]], [l, r]) ?? (over ? leftOut(now, [a1, b1, a2, b2]) : undefined)) : undefined
        if (out) return out
        if (over && b1 && same(u[1], a1) && same(u[2], b1 * clear) && same(w[1], a2) && same(w[2], b2)) return `Multiplying by ${clear} takes away the ${clear} under the whole top. The ${show(Math.abs(b1))} stays as it is.`
        if (over && b1 && b2 && same(Math.abs(u[1] - w[1]), Math.abs(a1 - a2)) && same(Math.abs(u[2] - w[2]), Math.abs(b1 + b2))) return 'The x terms are right. A plain number changed sides and kept its sign.'
        if (over && (same(u[1], a1) || same(w[1], a2))) return `Multiply every term on both sides by ${clear}, not only the one with the fraction.`
        const [left, right] = [same(u[1], a1) && same(u[2], b1), same(w[1], a2) && same(w[2], b2)]
        if (left && !right) return 'The left side is right. Something changed on the right side that should not have.'
        const mixed = badFraction(l, u[1]) ?? (down ? badFraction(l, u[1], down) : undefined)
        if (mixed && (right || down)) return mixed
        if (right && !left && !bracket) return 'The right side is right. Something changed on the left side that should not have.'
        const xs = u[1] - w[1]
        const xRight = (same(u[1], a1) && same(w[1], a2)) || same(Math.abs(xs), Math.abs(a1 - a2))
        if (xRight && bracket && !done.includes('open') && b1 && same(u[1], a1) && same(w[1], a2) && same(u[2], -b1)) return 'The x terms are right. Look at the sign inside the bracket. It gets multiplied too.'
        const [gap, slip] = [Math.abs(u[2] - w[2]), Math.abs(b1 + b2)]
        const still = bracket && !done.includes('open') && same(u[1], a1) && same(w[1], a2) && (same(u[2], b1) || same(w[2], b2))
        if (xRight && !still && b1 && b2 && same(gap, slip) && !same(slip, Math.abs(b1 - b2))) return 'The x terms are right. A plain number changed sides and kept its sign.'
        if (xRight && bracket && !done.includes('open') && same(u[1], a1) && same(w[1], a2)) {
          // Twice a product away from the right total means that its sign was lost, not the product itself.
          let lost = ''
          for (const n of [l, r]) walk(n, (m) => { if (m.k === 'bin' && m.op === '*') { const [k, inside] = mentions([m.b], 'x') ? [m.a, m.b] : [m.b, m.a]; const q = bare(inside).k === 'var' ? null : poly(inside); const kd = q ? Math.abs(value(k, {}) * q[2]) : 0; const off = [u[2] - b1, w[2] - b2].find((e) => kd > 0 && same(Math.abs(e), 2 * kd)); if (off) lost ||= off < 0 ? 'A minus times a minus is a plus.' : q![2] > 0 ? 'The bracket is taken away, so both terms in it are taken away.' : 'A positive number times a negative one is negative.' } })
          return lost ? `The x terms are right. Look at the signs, both in front of the bracket and inside it. ${lost}` : 'The x terms are right. The number in front of a bracket has to reach every term inside it, including the plain one.'
        }
        const [lone, plain] = q.parts[0].length === 2 ? [q.parts[0].some((n) => { const m = poly(n); return m && m[1] && !m[2] }), q.parts[0].some(isPlain)] : [false, false]
        if (lone && plain && same(sides[0], -sides[1])) return solved ? 'One sign has flipped. Check what happens to a minus when a term changes sides.' : 'One side changed its sign and the other side didn’t.'
        if (xRight) return 'The x terms are right. Check what happened to the plain numbers on each side.'
        if (solved) return
        if (same(Math.abs(u[2] - w[2]), Math.abs(b2 - b1)) && a1 && a2 && same(Math.abs(xs), Math.abs(a1 + a2))) return 'The plain numbers are right. An x term changed sides and kept its sign.'
        if (same(Math.abs(u[2] - w[2]), Math.abs(b2 - b1))) return 'The plain numbers are right. Check what happened to the x terms on each side.'
        if (same(sides[0], -sides[1])) return 'One sign has flipped. Check what happens to a minus when a term changes sides.'
      }
    },
  }, p.v)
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
  const zeroed = [L, R].some((q) => q.every((v) => v === 0))
  const product = (n: Node): boolean => {
    const q = bare(n)
    return q.k === 'bin' && ((q.op === '*' && mentions([q.a], 'x') && mentions([q.b], 'x')) || (q.op === '^' && bare(q.a).k !== 'var') || (q.op === '*' && product(q.b)))
  }
  const page = { l, r, a, b, c, roots, names: xNames }
  const moves: Move[] = []
  const factored = zeroed && [l, r].some(product)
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
  if (!factored) moves.push({
    id: 'split',
    name: neat ? 'Factor it, or use the formula' : 'Use the quadratic formula',
    ask: `You have ${curve(a, b, c)} = 0. Write the next line.`,
    nudge: neat ? `You need two numbers that multiply to ${show(c / a)}. What must they add up to?` : 'Do any two whole numbers multiply and add to fit? If none do, which method always works?',
    idea: neat ? `Find two numbers that multiply to ${show(c / a)} and add to ${show(b / a)}, then write two brackets.` : 'Put the three coefficients into the quadratic formula.',
    ink: neat ? `${a === 1 ? '' : fixed(a)}${roots[0] === roots[1] ? `${factor(roots[0])}^2` : factor(roots[0]) + factor(roots[1])} = 0` : surd('±'),
    why: neat ? 'If the brackets multiply to zero, one of them is zero.' : 'The formula solves every quadratic, including the ones that don’t factor.',
    needs: zeroed ? [] : ['zero'],
    match: (q) => (q.parts[0].some(product) && (q.parts[0].some((n) => bare(n).k === 'num' && value(n, {}) === 0) || q.parts[0].some((n) => { const w = bare(n); return w.k === 'bin' && w.op === '^' }))) || (q.parts.length > 1 && roots.every((x) => q.parts.some((y) => holds(y, { x }, 0.004))) && !q.parts.every((x) => x.some((n) => isPlain(n) && value(n, {}) !== 0))),
  })
  moves.push({
    id: 'roots',
    name: 'Read off both answers',
    ask: factored ? 'Write every value of x.' : neat ? `You have ${roots[0] === roots[1] ? `${factor(roots[0])}²` : factor(roots[0]) + factor(roots[1])} = 0. Write every value of x.`.replace(/-/g, '−') : 'Work out both answers to two decimals.',
    nudge: 'Each factor gets its own turn at being zero. How many answers does that make?',
    idea: 'Set each factor equal to zero and solve both.',
    ink: roots[0] === roots[1] ? `x = ${fixed(roots[0])}` : `x = ${show(roots[0]).replace('−', '-')} or x = ${show(roots[1]).replace('−', '-')}`,
    why: 'A quadratic can cross zero twice, so check for a second answer every time.',
    needs: factored ? [] : ['split'],
    match: (q, seen = []) => {
      // ±√3 and 1 ± √2 are finished answers, and so are (−3 + √65)/4 and (−3 − √65)/4. (2 ± √8)/2 is still the formula.
      const least = (n: Node) => {
        const roots: Node[] = []
        let times = false
        walk(n, (m) => { if (m.k === 'fn') roots.push(m.a); times ||= m.k === 'bin' && m.op === '*' })
        return !times && roots.length === 1 && isPlain(roots[0]) && [4, 9, 25, 49, 121, 169].every((k) => value(roots[0], {}) % k)
      }
      const exact = (n: Node) => !neat && !mentions([n], 'x') && bare(n).k !== 'num' && !((q.both || !least(n)) && bare(n).k === 'bin' && (bare(n) as { op: string }).op === '/')
      // x = 4 on one line and x = −4 on the next say the same as both on one line.
      const before = seen.flatMap((t) => { try { return readLine(t, xNames).parts } catch { return [] } }).filter((x) => x.some((n) => isName(n, 'x')))
      const got = [...q.parts, ...before].flatMap((x) => x.filter((n) => isPlain(n) || exact(n)).map((n) => value(n, {})))
      return (q.parts.some((x) => x.some((n) => isName(n, 'x'))) || q.parts.every((x) => x.length === 1 && isPlain(x[0]))) && roots.every((x) => got.some((v) => same(v, x, 0.006) || Math.abs(v - x) < 0.0051))
    },
  })
  return spell({
    ref: { family: 'quadratic', p },
    title: 'Solve a quadratic',
    subject: 'Algebra',
    prompt: `Solve ${neatly(eq)}`,
    // {2, 3} is the set of both answers.
    read: (raw) => raw.replace(/^\s*(?:x\s*(?:=|∈|in)\s*)?\{([^{}]+)\}\s*$/i, 'x = $1'),
    names: [[/^x_?[12](?= ?=)/i, 'x'], ...xNames],
    units: [],
    cases: roots.map((x) => [{ x }]),
    loose: neat ? 0 : 0.004,
    keys: ['x', '(', ')', '±', 'or'],
    half: halfOf(l, r),
    facts: [
      [/zero|= ?0|\b0\b/, 'If two things multiply to 0, one of them has to be 0. With any other number you can’t tell what each one is.'],
      [/two|both|second|another|2 answers/, 'A square hides a sign, so two different numbers can make the same equation true.'],
      [/divid/, 'x could be 0, and dividing by it would throw that answer away.'],
      [/root|formula/, 'Taking a root works once x appears only inside one square. Completing the square gets you there, and the formula does it for you.'],
    ],
    way: (q) => (/±|\+\/?-/.test(q.raw) && !/√|sqrt/i.test(q.raw) ? /\/\s*\(?\d/.test(q.raw) ? 'The quadratic formula is a full method, so nothing is missing.' : 'Taking the root of both sides is a full method, so nothing is missing.' : q.parts[0].some((n) => { const w = bare(n); return w.k === 'bin' && w.op === '^' && bare(w.a).k !== 'var' }) && roots[0] !== roots[1] ? 'Completing the square is a full method, so nothing is missing.' : undefined),
    skips: ['split'],
    instead: (text) => (roots[0] !== roots[1] && /√|sqrt|±|\+\/?-|\([a-z][-+][\d./]+\)(\^2|²)|^(?:d|δ|delta|disc[a-z]*|b(?:\^2|²)-4ac)=/i.test(tight(text)) ? 'split' : undefined),
    first: [[/discriminant/, 'The discriminant is b² − 4ac, the part under the root in the quadratic formula. Its sign tells you how many answers there are.'], [/complet\w* the square/, 'Completing the square means writing x² + bx as (x + b/2)² minus the extra (b/2)².'], [/formula/, 'For ax² + bx + c = 0 the formula gives x = (−b ± √(b² − 4ac)) / (2a). It only works when one side is 0. Factoring works too, and I check both.'], [/how many (answers|solutions|roots)/, 'A quadratic has two answers, one or none.']],
    terms: [[/\bx\b/, 'x is the number you are looking for. A quadratic can have two.'], [/factor/, 'Factors are things that multiply together. 3 and 4 are factors of 12, and a whole bracket can be a factor too.'], [/root|solution/, 'A root is a value of x that makes the equation true.']],
    answer: moves[moves.length - 1].ink.replace(/-/g, '−'),
    moves,
    loses: (q) => {
      const unlike = joined(q, page)
      if (unlike) return unlike
      const [sides, other] = [q.parts[0], roots.find((x) => x)]
      const done = sides.some((n) => isName(n, 'x')) && sides.some(isPlain)
      if (!other || !roots.includes(0) || q.parts.length > 1 || done || !mentions(sides, 'x') || sides.some((n) => isPlain(n) && !value(n, {})) || holds(sides, { x: 0 }) || !holds(sides, { x: other })) return
      return 'x = 0 solves the problem too, and this line has lost it. That happens when both sides are divided by x. Bring everything to one side instead.'
    },
    partly: (q, done = []) => {
      const one = roots[0] !== roots[1] && q.parts.length === 1 && q.parts[0].length === 2 && !q.parts[0].some((n) => isName(n, 'x')) ? q.parts[0].map((n) => poly(n)) : []
      if (one.length && one.every((m) => m && !m[0]) && one[0]![1] !== one[1]![1]) {
        const x = (one[1]![2] - one[0]![2]) / (one[0]![1] - one[1]![1])
        if (q.parts[0].some((n) => isPlain(n) && !value(n, {}))) return done.includes('split') ? undefined : x && roots.includes(0) ? 'True, but x = 0 solves the problem too. Dividing both sides by x loses it.' : 'True for one of the answers. There’s another one.'
        return 'True, but this keeps only one of the two answers. A square can come from a positive or a negative number.'
      }
      return q.parts[0].some(product) ? 'True, but a product only tells you something when it equals 0.' : (roots[0] !== roots[1] && q.parts.length === 1 && q.parts[0].some((n) => isName(n, 'x')) ? 'True, but this equation has another answer too. Write that one as well.' : undefined)
    },
    wrong: (q, done = [], seen = []) => {
      const slip = joined(q, page) ?? quadraticSlip(q, page, done.includes('zero') || zeroed, seen)
      if (slip) return slip
      if (q.parts.length === 1 && roots.some((x) => !roots.includes(-x) && holds(q.parts[0], { x: -x }))) return 'The sign is the wrong way round. Put your value back into the bracket and see if it makes zero.'
      if (q.parts[0].some(product)) return done.includes('zero') || zeroed ? `Multiply your brackets out again. They don’t give ${curve(a, b, c)}.` : 'Multiply your brackets out again. They don’t give the equation you started from.'
    },
  }, p.v)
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
    prompt: up ? `${/^[aeiou]/i.test(String(p.item)) ? 'An' : 'A'} ${p.item} costs $${show(after)} after its price went up by ${rate}%. What did it cost before? Call that price p.` : `${/^[aeiou]/i.test(String(p.item)) ? 'An' : 'A'} ${p.item} costs $${show(after)} after ${rate}% off. What was the price before the sale? Call it p.`,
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
        match: (l) => relates(l, 'p') && (/%/.test(l.raw) || uses(l, rate, 100 - rate, 100 + rate, k, 1 / k, rate / 100, 100, 100 / rate)),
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
        match: (l) => reaches(l, 'p') || either(l.parts[0], (n) => isPlain(n) && same(value(n, {}), was, 0.0002)),
      },
    ],
    read: (raw) => raw.replace(/([\dp%)]) x (?=[\dp$(])/gi, '$1 · ').replace(/^\s*(\d+(?:\.\d+)?) ?% ?(?==)/, '$1% p ').replace(/^([^%p]*)= ?(\d+(?:\.\d+)?) ?% ?$/i, '$1= $2% p'),
    wrong: (l) => {
      if (/[+-] ?\d+(\.\d+)? ?%(?! ?(?:of )?(?:the )?[p·*(xob])/.test(l.raw) && l.parts[0].some((n) => mentions([n], 'p')) ) return `${rate}% of what? A percent needs a price to be a part of, and here that is the price before.`
      if (fits(l, 'p', { p: after * (up ? 1 - rate / 100 : 1 + rate / 100) }, 0.0002)) return `That takes ${rate}% of the price now. The story took ${rate}% of the price before.`
      if (fits(l, 'p', { p: after * k }, 0.0002)) return `That changes $${show(after)} by ${rate}% again. $${show(after)} is already the price after the change.`
    },
    trap: (l) => (either(l.parts[0], (n) => same(value(n, {}), after * (up ? 1 - rate / 100 : 1 + rate / 100), 0.0002)) ? `That takes ${rate}% of the price now. The story took ${rate}% of the price before.` : undefined),
    facts: [
      [/divid/, `The price before was multiplied to get $${show(after)}. Dividing undoes that.`],
      [/add|subtract|minus|plus|back|just|\d+ ?%/, `${rate}% of $${show(after)} isn’t the amount that ${up ? 'was added' : 'came off'}. That was ${rate}% of the price before, which is a different number.`],
      [/100|whole/, 'The price before is the whole, so it counts as 100%.'],
    ],
    partly: (l) => (relates(l, 'p') ? unused : undefined),
    skips: ['setup'],
    way: (l) => (/\d ?%? ?(?:p ?)?=/.test(l.raw) && l.parts[0].some((n) => [100, 20, 10, 5].some((d) => same(value(n, {}), was / d, 0.0002))) ? 'Finding a small percent first is a full method, so nothing is missing.' : undefined),
    terms: [[/\bp\b|price/, 'p is the price before anything changed.'], [/percent|%/, 'A percent is a part of 100, and it is always a percent of something.']],
  }
}

const xyNames: Names = [letter('x'), letter('y')]
/** Reads "2x + y = 11" as [2, 1, 11], or null when it is not a straight-line equation in x and y. */
export function plane(eq: string): [number, number, number] | null {
  const [side] = readLine(eq, xyNames).parts
  if (side.length !== 2) return null
  const f = (x: number, y: number) => value(side[0], { x, y }) - value(side[1], { x, y })
  const c = f(0, 0)
  const [a, b] = [f(1, 0) - c, f(0, 1) - c]
  return same(f(2, -3), 2 * a - 3 * b + c) && same(f(-5, 7), -5 * a + 7 * b + c) ? [a, b, -c] : null
}

function system(p: Ref['p']): Page {
  const eqs = [String(p.e1), String(p.e2)]
  const [[a1, b1, c1], [a2, b2, c2]] = eqs.map((e) => plane(e)!)
  const det = a1 * b2 - a2 * b1
  const at: Env = { x: (c1 * b2 - c2 * b1) / det, y: (a1 * c2 - a2 * c1) / det }
  // Drop whichever letter needs the smaller multipliers.
  const times = (u: number, v: number) => [lcm(u, v) / Math.abs(u), lcm(u, v) / Math.abs(v)]
  const [kx, ky] = [times(a1, a2), times(b1, b2)]
  const dropX = kx[0] + kx[1] < ky[0] + ky[1]
  const [drop, keep] = dropX ? ['x', 'y'] : ['y', 'x']
  const [k1, k2] = dropX ? kx : ky
  const [g1, g2, d1, d2] = dropX ? [b1, b2, a1, a2] : [a1, a2, b1, b2]
  const add = d1 * d2 < 0
  const s2 = add ? 1 : -1
  const turn = k1 * g1 + s2 * k2 * g2 < 0 ? -1 : 1
  const [K, C] = [turn * (k1 * g1 + s2 * k2 * g2), turn * (k1 * c1 + s2 * k2 * c2)]
  const nice = (t: string) => t.replace(/-/g, '−').replace(/\*/g, '·')
  const val = (n: string) => fixed(at[n], true)
  const scaled = k1 > 1 || k2 > 1
  const settled = (l: Line) => ['x', 'y'].filter((n) => l.parts.some((q) => either(q, (m) => isName(m, n)) && either(q, isPlain)))
  const known = (seen: string[] = []) => seen.flatMap((t) => { try { return settled(readLine(t, xyNames)) } catch { return [] } })
  const both = (l: Line, seen?: string[]) => {
    const [now, old] = [settled(l), known(seen)]
    return now.length === 2 || (now.length === 1 && !old.includes(now[0]) && old.length > 0)
  }
  const twist = (u: number, v: number) => (l: Line) => {
    const n = ['x', 'y'].filter((m) => mentions(l.parts[0], m))
    return n.length === 1 && Math.abs(u) > 1e-9 && holds(l.parts[0], { [n[0]]: v / u }) && n[0] === keep
  }
  return {
    ref: { family: 'system', p },
    title: 'Two equations',
    subject: 'Algebra',
    prompt: `Solve ${nice(eqs[0])} and ${nice(eqs[1])}.`,
    names: xyNames,
    units: [],
    cases: [[at]],
    loose: 0,
    keys: ['x', 'y', '(', ')'],
    read: (raw) => raw.replace(/^\s*(?:\(\s*x\s*,\s*y\s*\)\s*=\s*)?\(\s*([-−\d./]+)\s*,\s*([-−\d./]+)\s*\)\s*$/i, 'x = $1, y = $2'),
    follow: (next, seen) => {
      const lines = seen.flatMap((t) => { try { return readLine(t, xyNames).parts } catch { return [] } })
      // x = y + 1 is the start of substitution, so the help should not ask for the lines to be added.
      if (next.id === 'combine')
        for (const q of [...lines].reverse())
          for (const [one, two] of [['x', 'y'], ['y', 'x']]) {
            const k = q.length === 2 ? q.findIndex((n) => isName(n, one)) : -1
            if (k < 0 || !mentions([q[1 - k]], two) || mentions([q[1 - k]], one)) continue
            const at0 = (v: number) => value(q[1 - k], { [two]: v })
            const [b0, m0] = [at0(0), at0(1) - at0(0)]
            const same1 = [1, 2, 5].every((v) => { const [i1, j1, c0] = plane(eqs[0])!; const env = { [one]: at0(v), [two]: v }; return same(i1 * env.x + j1 * env.y, c0, 1e-6) })
            const other = eqs[same1 ? 1 : 0]
            const put = sum(m0, b0, two, !short(m0) || !short(b0))
            return { ...next, nudge: `You have ${one} on its own. Where else does ${one} appear?`, idea: nice(`Put ${put} in place of ${one} in the other equation, ${other}.`), ink: other.replace(new RegExp(`(\\d) ?\\* ?${one}`, 'g'), `$1${one}`).replace(new RegExp(one, 'g'), `(${put})`), why: `${one} stands for the same number in both equations, so what it equals in one can take its place in the other.` }
          }
      if (next.id === 'first') {
        const q = [...lines].reverse().find((n) => n.length > 1 && mentions(n, 'x') !== mentions(n, 'y'))
        const one = q && (mentions(q, 'x') ? 'x' : 'y')
        if (one && one !== keep) return { ...next, idea: `Collect the ${one} terms and the plain numbers, then divide.`, ink: `${one} = ${val(one)}`, why: `That’s the only number for ${one} that makes your line true.` }
      }
      return next
    },
    // Substitution: one letter is left, inside a bracket and outside it, or in two terms next to a number.
    instead: (text) => {
      const t = tight(text), [letter, ...more] = new Set(t.match(/[a-z]/g) ?? [])
      if (!letter || more.length) return
      const inside = t.match(/\([^()]*\)/)?.[0]
      const put = inside ? /[a-z]/.test(inside) && /.[-+]/.test(inside.slice(1)) && t.replace(inside, '').includes(letter) : t.split('=').some((q) => q.split(letter).length > 2 && /(^|[-+])[\d.]+($|[-+])/.test(q))
      return put ? 'combine' : undefined
    },
    answer: nice(`x = ${val('x')}, y = ${val('y')}`),
    facts: [
      [/substitut|replace|put/, 'A letter stands for the same number in both lines, so what it equals in one line can take its place in the other.'],
      [/add|subtract|eliminat|combin/, 'Both lines are true, so adding or subtracting equal things to both sides keeps the result true. The point is to make one letter vanish.'],
      [/both|check|second|two/, 'One line alone has endless answers. Only one pair fits both lines at once.'],
    ],
    terms: [[/eliminat/, 'Eliminating means adding or subtracting whole lines so that one letter vanishes.'], [/substitut/, 'Substituting means putting what a letter equals in the place of that letter.'], [/\b[xy]\b/, 'x and y are the two numbers that make both lines true at the same time.']],
    moves: [
      {
        id: 'combine',
        name: 'Get down to one letter',
        ask: 'Write an equation that has only one of the two letters in it.',
        nudge: 'Two unknowns are too many for one line. What could you do with the two lines so that one letter vanishes?',
        idea: `${scaled ? `Multiply ${[k1 > 1 ? `the first line by ${k1}` : '', k2 > 1 ? `the second line by ${k2}` : ''].filter(Boolean).join(' and ')}, then ${add ? 'add' : 'subtract'} the lines.` : `${add ? 'Add' : 'Subtract'} the two lines.`} The ${drop} terms cancel.`,
        ink: K === 1 ? `${keep} = ${fixed(turn * k1 * c1)} ${turn * s2 * k2 * c2 < 0 ? '-' : '+'} ${fixed(Math.abs(k2 * c2))}` : `${coef(K, keep)} = ${fixed(C)}`,
        why: `The ${drop} terms cancel, so one line is left with one unknown in it.`,
        needs: [],
        match: (l) => {
          const n = ['x', 'y'].filter((m) => mentions(l.parts[0], m))
          return l.parts.length === 1 && l.parts[0].length > 1 && n.length === 1 && !settled(l).length && (!l.parts[0].some((m) => isName(m, n[0])) || /[/÷]/.test(l.raw) || uses(l, Math.abs(c1), Math.abs(c2), Math.abs(k1 * c1), Math.abs(k2 * c2))) && ![0.37, 5.21, -8.4].every((v) => holds(l.parts[0], { [n[0]]: v }))
        },
      },
      {
        id: 'first',
        name: `Find the first letter`,
        ask: K === 1 ? `Finish: ${keep} =` : nice(`You have ${coef(K, keep)} = ${fixed(C)}. Finish: ${keep} =`),
        nudge: `Only ${keep} is left. What undoes the number in front of it?`,
        idea: K === 1 ? 'Work out the plain numbers.' : `Divide both sides by ${fixed(K)}.`,
        ink: `${keep} = ${val(keep)}`,
        why: `Dividing both sides by ${fixed(K)} leaves ${keep} alone.`,
        needs: ['combine'],
        match: (l, seen) => settled(l).length > 0 && !both(l, seen),
      },
      {
        id: 'both',
        name: 'Go back for the other letter',
        ask: nice(`You know ${keep} = ${val(keep)}. Use one of the two lines. What is ${drop}?`),
        nudge: `You know ${keep}. Which of the two lines gives ${drop} with the least work?`,
        idea: nice(`Put ${val(keep)} in place of ${keep} in ${eqs[0]}, then solve for ${drop}.`),
        ink: `x = ${val('x')}, y = ${val('y')}`,
        why: 'The answer is a pair. It has to fit both lines, so the second line is a free check.',
        needs: ['first'],
        match: both,
      },
    ],
    partly: (l) => (mentions(l.parts[0], 'x') && mentions(l.parts[0], 'y') ? (l.parts[0].some((n) => isName(n, 'x') || isName(n, 'y')) ? 'True. Now put that into the other line, so only one letter is left.' : 'True. There are still two letters in it.') : undefined),
    wrong: (l, _done, seen) => {
      // One letter is right already, so the other is tried together with it.
      const [, n, v] = l.raw.match(/^\s*([xy])\s*=\s*([-−]?\d+(?:\.\d+)?)\s*$/) ?? []
      const has = n === 'x' ? 'y' : 'x'
      if (n && (seen ?? []).some((t) => new RegExp(`(?:^|[^\\w])${has}\\s*=\\s*${show(at[has]).replace('−', '[-−]').replace('.', '\\.')}(?![\\d.])`).test(t))) {
        const put = { [n]: Number(v.replace('−', '-')), [has]: at[has] } as { x: number; y: number }
        const off = [[a1, b1, c1], [a2, b2, c2]].findIndex(([a, b, c]) => !same(a * put.x + b * put.y, c))
        const [a, b, c] = [[a1, b1, c1], [a2, b2, c2]][off]
        return `You have ${has} = ${show(at[has])}. Put ${n} = ${show(put[n as 'x'])} next to it, and the ${off ? 'second' : 'first'} equation says ${show(a * put.x + b * put.y)} = ${show(c)}.`
      }
      const early = ['x', 'y'].some((n) => (l.raw.match(new RegExp(n, 'g')) ?? []).length > 1) ? systemSlip(l, [[a1, b1, c1], [a2, b2, c2]]) : undefined
      if (early) return early
      if (twist(k1 * g1 + s2 * k2 * g2, k1 * c1 - s2 * k2 * c2)(l)) return `Do the same thing on both sides: if you ${add ? 'add' : 'subtract'} the left sides, ${add ? 'add' : 'subtract'} the right sides too.`
      if (twist(k1 * g1 - s2 * k2 * g2, k1 * c1 - s2 * k2 * c2)(l)) return `Look at the ${drop} terms again. ${add ? 'Subtracting' : 'Adding'} the lines doesn’t make them cancel.`
      if (scaled && (twist(g1 + g2, c1 + c2)(l) || twist(g1 - g2, c1 - c2)(l))) return `The ${drop} terms don’t cancel yet. The numbers in front of them have to match first.`
      const slip = systemSlip(l, [[a1, b1, c1], [a2, b2, c2]])
      if (slip) return slip
      if (at.x !== at.y && l.parts.some((q) => holds(q, { x: at.y, y: at.x })) && settled(l).length) return 'Right number, wrong letter. Check which one you solved for.'
    },
  }
}

const rights = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [6, 8, 10], [20, 21, 29], [12, 16, 20], [10, 24, 26], [15, 20, 25], [9, 40, 41]]
function right(p: Ref['p']): Page {
  const leg = p.c !== undefined
  const a = Number(p.a)
  const k = Number(leg ? p.c : p.b)
  const x = leg ? Math.sqrt(k * k - a * a) : Math.hypot(a, k)
  const [w, h] = leg ? [x, a] : [Math.max(a, k), Math.min(a, k)]
  return {
    ref: { family: 'right', p },
    title: 'Side of a right triangle',
    subject: 'Geometry',
    prompt: leg ? `The longest side of a right triangle is ${k} cm and a short side is ${a} cm. How long is the other short side? Call it x.` : `The two short sides of a right triangle are ${a} cm and ${k} cm. How long is the longest side? Call it x.`,
    // With both known sides in the line, any one letter stands for the side we want. So does √(169 − 25) on its own.
    read: (raw) => {
      const bare1 = raw.replace(/sqrt|\b(?:cm|mm|km|ft|in|m|or|and)\b/gi, ' ')
      const ls = [...new Set((bare1.match(/[a-z]/gi) ?? []).map((q) => q.toLowerCase()))]
      const has = (v: number) => new RegExp(`(?<![\\d.])(?:${v}|${v * v})(?![\\d.])`).test(raw)
      if (ls.length === 1 && ls[0] !== 'x' && !/[a-z]{2}/i.test(bare1) && has(a) && has(k)) return raw.replace(new RegExp(`(?<![a-z])${ls[0]}(?![a-z])`, 'gi'), 'x')
      if (!ls.length && !/[=<>≈]/.test(raw) && /√|sqrt/i.test(raw) && has(a) && has(k)) return `x = ${raw}`
      return raw
    },
    stray: (w) => (same(w, a + k) || same(w, Math.abs(a - k)) ? 'Lengths don’t add or subtract around a corner. Their squares do.' : undefined),
    names: [leg ? letter('x', 'b|(?:other |missing |short |unknown |third )?(?:leg|side)') : letter('x', 'hypotenuse|c|(?:missing |long |longest |third )?side')],
    units: [],
    cases: [[{ x }]],
    loose: Number.isInteger(x) ? 0 : 0.0015,
    keys: ['x', '(', ')'],
    figure: { kind: 'right', a: [0, 0], b: [w, 0], c: [w, h], labels: leg ? ['x', `${a}`, `${k}`] : [`${w}`, `${h}`, 'x'] },
    // 5, 12, 13 is a triangle that many people know by heart.
    instead: (text) => (/^\(?[\d.]+[,:-][\d.]+[,:-][\d.]+\)?$/.test(tight(text)) ? 'setup' : undefined),
    answer: `${show(x)} cm`,
    facts: [
      [/add|\+|plus|sum|just|subtract|minus/, 'Lengths don’t add up around a corner. Walking two sides is always longer than going straight across.'],
      [digit(k), leg ? `${k} is the longest side. It sits across from the right angle.` : `${k} is one of the two sides that meet at the right angle.`],
      [/square|root|pythag/, 'The squares built on the two short sides fill the square on the longest side exactly. The root turns that square back into a length.'],
    ],
    terms: [[/hypotenuse|longest/, 'The hypotenuse is the longest side. It sits across from the right angle.'], [/\bx\b/, `x is the side with no number yet: ${leg ? 'one of the two that meet at the right angle' : 'the one across from the right angle'}.`]],
    moves: [
      {
        id: 'setup',
        name: 'Set up Pythagoras',
        ask: 'Write an equation that connects x with the two sides you know.',
        nudge: 'Which side is across from the right angle: one that you know, or the one you want?',
        idea: leg ? `The longest side is ${k}, so ${k}² is the total and the two short sides make it up.` : 'x is the longest side, so x² is the total of the other two squares.',
        ink: leg ? `x^2 + ${fixed(a)}^2 = ${fixed(k)}^2` : `x^2 = ${fixed(a)}^2 + ${fixed(k)}^2`,
        why: 'In a right triangle the squares of the two short sides add up to the square of the longest side.',
        needs: [],
        match: (l) => relates(l, 'x') && (squared(l) || uses(l, a * a, k * k, x * x)),
      },
      {
        id: 'solve',
        name: 'Undo the square',
        ask: leg ? `You have x² + ${show(a)}² = ${show(k)}². Find x.` : `You have x² = ${show(a)}² + ${show(k)}². Find x.`,
        nudge: 'What is x² on its own? What undoes a square?',
        idea: leg ? 'Subtract the smaller square, then take the square root.' : 'Add the squares, then take the square root.',
        ink: `x = ${show(x)}`,
        why: `x² is ${show(x * x)}, and the square root of that is ${show(x)}.`,
        needs: ['setup'],
        match: (l) => reaches(l, 'x') || only(l, x),
      },
    ],
    // 6 + 8 = 14 is a right sum and a wrong way to a third side.
    trap: (l) =>
      either(l.parts[0], (n) => !isPlain(n) && same(value(n, {}), leg ? k - a : a + k, 1e-6))
        ? leg
          ? `The sum is right, but the missing side isn’t one length minus the other. What does Pythagoras do to each side before it subtracts?`
          : `${show(a + k)} is how far you walk along both short sides. Going straight across is shorter. What does Pythagoras do to each side before it adds?`
        : undefined,
    partly: (l) => (relates(l, 'x') ? unused : undefined),
    wrong: (l) => {
      if ([a + k, Math.abs(k - a)].some((v) => fits(l, 'x', { x: v }, 0.0015))) return 'Lengths don’t add or subtract around a corner. Their squares do.'
      if (fits(l, 'x', { x: leg ? Math.hypot(a, k) : Math.sqrt(Math.abs(k * k - a * a)) }, 0.0015)) return leg ? `${k} is the longest side, so its square is the total and not one of the parts.` : 'x is the longest side here, so its square is the total and not one of the parts.'
      if (fits(l, 'x', { x: x * x }, 0.0015)) return 'That’s x², the square built on that side. One more step turns it into a length.'
      if (fits(l, 'x', { x: (x * x) / 2 }, 0.0015)) return 'Halving doesn’t undo a square. Which number times itself gives it?'
    },
  }
}

const turned: Record<string, string> = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
function inequality(p: Ref['p']): Page {
  const eq = String(p.eq)
  const { parts: [[l, r]], rel: [sign] } = readLine(eq, xNames)
  const [[, a1, b1], [, a2, b2]] = [poly(l)!, poly(r)!]
  // 6 > 3x is read from the x side.
  const back = a1 === 0
  const a = back ? a2 : a1 - a2
  const d = back ? b1 - b2 : b2 - b1
  const rel = back ? turned[sign] : sign
  const edge = d / a
  const way = a < 0 ? turned[rel] : rel
  const frac = eq.includes('/')
  let bracket = false
  for (const n of [l, r]) walk(n, (q) => (bracket ||= q.k === 'par' && mentions([q], 'x')))
  const end = short(edge) ? fixed(edge) : fixed(edge, true)
  const have = `${sum(a, 0, 'x', frac)} ${rel} ${fixed(d, frac)}`
  const settled = (q: Line) => q.parts[0].some((n) => isName(n, 'x')) && q.parts[0].some(isPlain)
  const shown = (q: Line) => !q.parts[0].some((n) => isName(n, 'x')) || /[/÷]/.test(q.raw) || uses(q, Math.abs(b1), Math.abs(b2), Math.abs(d))
  const moves: Move[] = []
  if (bracket)
    moves.push({
      id: 'open',
      name: 'Clear the brackets',
      ask: 'Write the next line.',
      nudge: 'The number in front of the bracket multiplies something. How many things are inside?',
      idea: 'Multiply everything inside the bracket by the number in front of it.',
      ink: `${sum(a1, b1, 'x', frac)} ${sign} ${sum(a2, b2, 'x', frac)}`,
      why: 'The number outside belongs to every term inside, not only the first.',
      needs: [],
      match: (q) => !/\(/.test(q.raw) && !settled(q) && (a1 === 0 || a2 === 0 || q.parts[0].every((n) => mentions([n], 'x'))),
    })
  if (!(back ? b2 === 0 : a2 === 0 && b1 === 0))
    moves.push({
      id: 'gather',
      name: 'Leave the x term on its own',
      ask: 'Write a line with x on one side only and plain numbers on the other.',
      nudge: 'What could you do to both sides so that only the x term is left on one of them?',
      idea: a1 && a2 ? 'Take one x term away from both sides, then move the plain numbers the other way.' : 'Undo the plain number next to the x term on both sides.',
      ink: a === 1 ? `x ${rel} ${fixed(back ? b1 : b2)} ${(back ? b2 : b1) < 0 ? '+' : '-'} ${fixed(Math.abs(back ? b2 : b1))}` : have,
      why: 'Adding or subtracting the same number moves both sides equally, so the bigger side stays bigger.',
      needs: moves.length ? ['open'] : [],
      match: (q) => !settled(q) && !/\(/.test(q.raw) && shown(q) && q.parts[0].some((n) => !mentions([n], 'x')) && q.parts[0].some((n) => mentions([n], 'x') && poly(n)?.[2] === 0),
    })
  moves.push({
    id: 'value',
    name: a < 0 ? 'Divide by a negative number' : 'Find what x can be',
    ask: a === 1 ? 'Finish: write what x can be.' : `You have ${have.replace(/-/g, '−')}. Finish: write what x can be.`,
    nudge: a === 1 ? 'What do the plain numbers come to?' : `Try two numbers in ${have.replace(/-/g, '−')}, one large and one small. Which of them works?`,
    idea: a === 1 ? 'Work out the plain numbers. The sign stays as it is.' : a < 0 ? `Divide both sides by ${fixed(a).replace('-', '−')}. Dividing by a negative number turns the sign around.` : `Divide both sides by ${fixed(a, frac)}. That number is positive, so the sign stays as it is.`,
    ink: `x ${way} ${end}`,
    why: a < 0 ? '2 < 5, but −2 > −5. Multiplying or dividing by a negative number swaps which side is bigger.' : 'Dividing both sides by a positive number keeps the bigger side bigger.',
    needs: moves.length ? [moves[moves.length - 1].id] : [],
    match: settled,
  })
  return spell({
    ref: { family: 'inequality', p },
    title: 'Solve an inequality',
    subject: 'Algebra',
    prompt: `Solve ${neatly(eq)}. Which numbers can x be?`,
    read: interval,
    names: xNames,
    units: [],
    cases: [[{ x: edge }]],
    loose: 0,
    keys: ['x', '<', '>', '≤', '≥', '(', ')'],
    half: () => 'This is half a line. Add a sign such as < or ≥, and the other side.',
    facts: [
      [/flip|turn|swap|round|direction|negative|minus|sign/, '2 < 5, but −2 > −5. Multiplying or dividing by a negative number swaps which side is bigger. Adding and subtracting never do.'],
      [/edge|equal|includ|exact|≤|≥/, '≤ and ≥ let the two sides be equal. < and > do not.'],
      [/bracket|every|distribut|inside|expand/, 'A number in front of a bracket means that many copies of everything inside, so it multiplies each term.'],
      [/side|subtract|take|add|move|divid|multipl/, 'Whatever you do to one side, do to the other. Then check whether the bigger side is still the bigger one.'],
    ],
    terms: [[/inequality/, 'An inequality says which of two amounts is bigger. Its answer is a whole range of numbers.'], [/\bx\b/, 'x stands for every number that makes the line true.'], [/≤|≥|<|>|sign/, '< means less than and > means more than. ≤ and ≥ allow equal as well.']],
    answer: `x ${way} ${end.replace('-', '−')}`,
    moves,
  }, p.v)
}

function slope(p: Ref['p']): Page {
  const [x1, y1, x2, y2] = [p.x1, p.y1, p.x2, p.y2].map(Number)
  const m = (y2 - y1) / (x2 - x1)
  const b = y1 - m * x1
  const frac = !short(m)
  const mm = fixed(m, frac)
  const minus = (u: number, v: number) => `${fixed(u)} ${v < 0 ? '+' : '-'} ${fixed(Math.abs(v))}`
  const point = (x: number, y: number) => `(${show(x)}, ${show(y)})`
  const times = x1 < 0 ? `(${fixed(x1)})` : fixed(x1)
  const all = p.want !== 'slope'
  /** The change in y over the change in x, written without the m in front. */
  const over = (l: Line) => !has(l, 'm') && l.parts.some((q) => q.some((n) => !isPlain(n) && bare(n).k === 'bin' && (bare(n) as { op?: string }).op === '/' && same(value(n, {}), m)))
  const moves: Move[] = [
    {
      id: 'setup',
      name: 'Set up the slope',
      ask: 'Write a line that would give you the slope m.',
      nudge: 'Walk from one point to the other. How far across is it, how far up, and what does steepness compare?',
      idea: 'Slope is the change in y divided by the change in x. Use the points in the same order both times.',
      ink: `m = (${minus(y2, y1)})/(${minus(x2, x1)})`,
      why: 'Steepness is how far up you go for each step across, so the change in y goes on top.',
      needs: [],
      match: (l) => (relates(l, 'm') || over(l)) && !has(l, 'b', 'x', 'y') && uses(l, ...[y1, y2, x1, x2, y2 - y1, x2 - x1].map(Math.abs)) && !(reaches(l, 'm') && l.parts[0].length === 2),
    },
    {
      id: 'slope',
      name: 'Work out the slope',
      ask: `You have m = (${minus(y2, y1)})/(${minus(x2, x1)}). Finish: m =`.replace(/-/g, '−'),
      nudge: 'What does the top come to, and what does the bottom come to? Watch the minus signs.',
      idea: 'Work out the top and the bottom on their own, then divide.',
      ink: `m = ${mm}`,
      why: `From ${point(x1, y1)} to ${point(x2, y2)} the line goes ${show(Math.abs(x2 - x1))} across and ${show(Math.abs(y2 - y1))} ${m < 0 ? 'down' : 'up'}.`,
      needs: ['setup'],
      match: (l) => !has(l, 'b', 'x', 'y') && (reaches(l, 'm') || only(l, m)),
    },
  ]
  if (all)
    moves.push(
      {
        id: 'place',
        name: 'Put a point in to find b',
        ask: `The slope is ${show(m)}. Write an equation that would give you b.`,
        nudge: 'Both points are on the line. What does that tell you about y = mx + b when you use one of them?',
        idea: `Put the slope and one point into y = mx + b. In ${point(x1, y1)} the first number is x.`,
        ink: `${fixed(y1)} = ${frac ? `(${mm})` : mm}*${times} + b`,
        why: 'A point is on a line when its two numbers make the equation true.',
        needs: ['slope'],
        match: (l) => mentions(l.parts.flat(), 'b') && !has(l, 'x', 'y', 'm') && (reaches(l, 'b') || uses(l, ...[x1, y1, x2, y2, m * x1, m * x2].map(Math.abs))),
      },
      {
        id: 'line',
        name: 'Write the equation',
        ask: `The slope is ${show(m)}, and the line goes through ${point(x1, y1)}. Write its equation.`,
        nudge: 'You know how steep the line is. Where does it cross the y-axis?',
        idea: 'Solve for b, then put m and b into y = mx + b.',
        ink: `y = ${sum(m, b, 'x', frac)}`,
        why: `Put ${show(x1)} in for x and you get ${show(y1)}. Put ${show(x2)} in and you get ${show(y2)}.`,
        needs: ['place'],
        // y − 2 = 3(x − 1) is the same line, but the problem asks for y = mx + b.
        match: (l) => !has(l, 'm', 'b') && l.parts.some((q) => q.some((n) => isName(n, 'y')) && q.some((n) => (m === 0 || mentions([n], 'x')) && collected(n))),
      },
    )
  return {
    ref: { family: 'slope', p },
    title: all ? 'Equation of a line' : 'Slope of a line',
    subject: 'Algebra',
    prompt: `${all ? 'Write the equation' : 'What is the slope'} of the line through ${point(x1, y1)} and ${point(x2, y2)}${all ? ', as y = mx + b.' : '? Call it m.'}`,
    names: [[/^f\(x\)/i, 'y'], letter('m', 'slope|gradient'), letter('b', 'intercept|c'), letter('x'), letter('y')],
    units: [],
    // The third point is there because a curve can pass through the first two.
    cases: [[x1, x2, x1 + 0.37 * (x2 - x1), x2 + 2.6].map((x) => ({ m, b, x, y: m * x + b }))],
    loose: 0,
    keys: all ? ['m', 'b', 'x', 'y', '(', ')'] : ['m', '(', ')'],
    figure: { kind: 'points', p: [x1, y1], q: [x2, y2] },
    answer: all ? `y = ${sum(m, b, 'x', frac)}`.replace(/-/g, '−') : `m = ${show(m)}`,
    facts: [
      [/order|same|swap|first|matter/, 'You may start from either point, as long as you start from the same one on top and underneath.'],
      [/divid|over|top|up\b|across|run|rise/, 'Steepness is how far up you go for each step across, so the change in y goes on top.'],
      [/\bb\b|intercept|cross/, 'b is the height of the line where x is 0, so it is where the line crosses the y-axis.'],
      [/point|put|plug|substitut/, 'A point is on a line when its two numbers make the equation true.'],
      [/minus|negative|sign/, 'Taking away a negative number is the same as adding it. A line that goes down to the right has a negative slope.'],
    ],
    terms: [[/slope|gradient|\bm\b/, 'm is the slope: how far up the line goes for each step across.'], [/intercept|\bb\b/, 'b is the height of the line where x is 0.'], [/\bx\b/, 'x is how far across a point is. It’s the first number in (x, y).'], [/\by\b/, 'y is how far up a point is. It’s the second number in (x, y).']],
    moves,
    skips: ['place'],
    way: (l) => (/\(\s*x|x\s*[-+−]\s*\d+\s*\)/.test(l.raw) && mentions(l.parts[0], 'y') && !has(l, 'b', 'm') ? 'This form uses the slope and one point, so it needs no b.' : undefined),
    partly: (l) => (!all && has(l, 'x', 'y') && !has(l, 'b') ? 'True, that’s the whole line, and its slope is in there. Write the slope on its own, as m = a number.' : has(l, 'x', 'y') && !has(l, 'b', 'm') ? 'True for this line. The problem asks for it as y = mx + b, so get y on its own and tidy up the other side.' : has(l, 'b') && has(l, 'x', 'y') ? 'True. Now put one of the two points in for x and y.' : has(l, 'b') && has(l, 'm') ? 'True. One point gives one equation. The slope, or the other point, gives you the next one.' : relates(l, 'm') || relates(l, 'b') ? unused : undefined),
  }
}

const makers = { number, story, inequality, slope, triangle, launch, tangent, ladder, linear, quadratic, percent, system, right, expand, factor, derive, fraction, formula, turn, chance }
export const build = (ref: Ref): Page => (ref.p.u ? measured(makers[ref.family](ref.p), String(ref.p.u)) : makers[ref.family](ref.p))

/** The same page in the unit of the homework, so a 10 ft ladder stays 10 ft long. */
function measured(page: Page, u: string): Page {
  const say = (t: string) => t.replace(/\b(?:cm|m)(?=²|\b)(?!\/s)/g, u)
  return {
    ...page,
    say,
    prompt: say(page.prompt),
    answer: say(page.answer),
    units: [...page.units, `${u}²`, u, ...(u === 'ft' ? ['feet', 'foot'] : u === 'in' ? ['inches', 'inch'] : [])],
    moves: page.moves.map((m) => ({ ...m, ask: say(m.ask), nudge: say(m.nudge), idea: say(m.idea), why: say(m.why) })),
    terms: page.terms.map(([t, text]) => [t, say(text)]),
    facts: page.facts.map(([t, text]) => [t, say(text)]),
  }
}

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
      case 'expand': {
        // One term: other exponents too, or the last answer could be copied.
        const e = String(p.e)
        if (isMono(readLine(e, xNames).parts[0][0]))
          for (let i = 0; i < 60; i++) {
            const out = e.replace(/\^(\d+)|\d+/g, (_, up, i0) => (up ? `^${n(2, 5, Number(i0) + 3 + i * 7)}` : String(n(2, 6, Number(i0) + 2 + i * 5))))
            const t = pieces(readLine(out, xNames).parts[0][0])
            if (out !== e && t?.length === 1 && t[0][1] >= 2 && t[0][1] <= 12 && Number.isInteger(t[0][0]) && Math.abs(t[0][0]) <= 1000 && isMono(readLine(out, xNames).parts[0][0])) return { family, p: { ...p, e: out } }
          }
      }
      // falls through
      case 'derive':
        // The same shape with other numbers in it, so it needs the same steps and the same care with signs.
        return { family, p: { ...p, e: /(?<![\^\d.])\d/.test(String(p.e)) ? String(p.e).replace(/(?<![\^\d.])\d+(?:\.\d+)?/g, (_, i) => String(n(2, 9, Number(i) + 2))) : String(p.e).replace(/\^\d/g, () => `^${n(2, 6)}`), ...(p.x === undefined ? {} : { x: pick([1, 2, 3, -1, -2], n(0, 99)) }) } }
      case 'factor': {
        const [a, b, c] = [p.a, p.b, p.c].map(Number)
        const g = a * b * c ? gcd(gcd(a, b), c) : 1
        if (!a || !c) {
          const G = n(2, 6, 7)
          const top = a || b
          return { family, p: { ...p, ...(a ? { a: Math.sign(a) * (Math.abs(a) === 1 ? 1 : G), b: Math.sign(b) * (Math.abs(a) === 1 ? n(2, 9, 2) : G * n(2, 5, 3) + (Math.abs(gcd(a, b)) === 1 ? 1 : 0)), c: 0 } : { a: 0, b: Math.sign(top) * G * pick([2, 3], n(0, 9, 2)), c: Math.sign(c) * G * pick([5, 7], n(0, 9, 4)) }) } }
        }
        if (!b) {
          const r = n(2, 11)
          return { family, p: { ...p, a, b: 0, c: -a * r * r } }
        }
        // Two numbers with the same pair of signs as before.
        const root = Math.sqrt(b * b - 4 * a * c)
        const [s1, s2] = [b + root, b - root].map((r) => Math.sign(a) * Math.sign(r))
        const A = Math.abs(a / g) === 1 ? 1 : pick([2, 3], n(0, 9, 5))
        const [u, w] = [n(1, 8, 2) * s1, n(1, 8, 3) * s2]
        const G = (Math.abs(g) === 1 ? 1 : n(2, 4, 4)) * Math.sign(a)
        return { family, p: { ...p, a: G * A, b: G * (A * u + w), c: G * u * w } }
      }
      case 'fraction': {
        const [b, d] = [pick([2, 3, 4, 5, 6, 8], n(0, 99)), pick([2, 3, 4, 5, 6, 8, 10], n(0, 99, 2))]
        return { family, p: { a: n(1, b - 1, 3), b, op: p.op, c: n(1, d - 1, 4), d } }
      }
      case 'turn':
        return { family, p: { ...p, eq: another(String(p.eq), n) ?? String(p.eq) } }
      case 'story':
        return { family, p: otherStory(p, n) }
      case 'chance':
        return { family, p: otherChance(p, n) }
      case 'number':
        return { family, p: otherNumber(p, n) }
      case 'formula': {
        const [row, k] = [rules[String(p.k)], String(p.k)]
        const all = Object.keys(row.letters)
        const v: Env = {}
        for (const l of Object.keys(row.size)) v[l] = n(row.size[l][0], row.size[l][1], l.charCodeAt(0)) * (row.size[l][2] ?? 1)
        if (v[all[0]] === undefined) v[all[0]] = solve(k, all[0], v)
        else for (const l of all) if (v[l] === undefined) v[l] = solve(k, l, v)
        const round = (l: string) => l === 'r' && p.dia !== undefined
        const want = all.find((l) => p[l] === undefined && !round(l))!
        const kept = Object.fromEntries(['k', 'u', 'du', 'tu'].filter((q) => p[q] !== undefined).map((q) => [q, p[q]]))
        return { family, p: { ...kept, ...Object.fromEntries(all.filter((l) => l !== want && !round(l)).map((l) => [l, Number(v[l].toFixed(2))])), ...(p.dia === undefined ? {} : { dia: 2 * v.r }) } }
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
        // At least 2x has to be left, or the last step would need no division.
        const c = n(1, k - 2, 3)
        const d = n(1, 8, 4) * (n(0, 1, 5) ? 1 : -1)
        const sided = src.every((s) => mentions([s], 'x'))
        const v: Ref['p'] = p.v ? { v: p.v } : {}
        const slash = String(p.eq).includes('/')
        // The same step in another shape, so that the pattern of the page is no help.
        const shape = n(0, 4, 9)
        const eq = (l: string, r: string | number) => (shape === 1 ? `${r} = ${l}` : `${l} = ${r}`)
        if (slash && /\(/.test(String(p.eq))) return { family, p: { eq: `(${sum(1, d)})/${c + 1} = ${x}`, ...v } }
        if (slash) return { family, p: { eq: `${sum(1 / (c + 1), d, 'x', true)} = ${x + d}`, ...v } }
        if (/\(/.test(String(p.eq))) {
          const m = shape === 2 ? 2 : 1
          const inside = shape === 3 && d > 0 ? `${d} + x` : sum(m, d)
          return { family, p: { eq: eq(`${k}(${inside})`, sided ? sum(c, (m * k - c) * x + k * d) : k * (m * x + d)), ...v } }
        }
        return { family, p: { eq: eq(shape === 3 && d > 0 ? `${d} + ${k}x` : sum(k, d), sided ? sum(c, (k - c) * x + d) : k * x + d), ...v } }
      }
      case 'quadratic': {
        const src = readLine(String(p.eq), xNames).parts[0].map((q) => poly(q)!)
        const square = (v: number) => Number.isInteger(Math.sqrt(v))
        const [A, B, C] = src[0].map((q, i) => q - src[1][i])
        if (!square(B * B - 4 * A * C)) {
          // The formula was the step, so the new problem must not factor either.
          const b = n(3, 8) * (n(0, 1, 5) ? 1 : -1)
          let c = n(1, Math.floor((b * b - 1) / 4), 2)
          while (square(b * b - 4 * c)) c--
          return { family, p: { eq: `x^2 ${b < 0 ? '-' : '+'} ${sum(Math.abs(b), 0)}${c ? ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}` : ''} = 0`, ...(p.v ? { v: p.v } : {}) } }
        }
        const r = n(1, 6) * (n(0, 1, 5) ? 1 : -1)
        const s = r + n(1, 5, 2)
        const v: Ref['p'] = p.v ? { v: p.v } : {}
        if (/\)\s*\(|x\s*\(/.test(String(p.eq)) && /=\s*0\s*$|^\s*0\s*=/.test(String(p.eq))) return { family, p: { eq: `${[r, s].map((q) => (q ? `(x ${q < 0 ? '+' : '-'} ${Math.abs(q)})` : 'x')).join('')} = 0`, ...v } }
        const zero = /=\s*0\s*$/.test(String(p.eq))
        const mv = zero ? 0 : n(1, 9, 3)
        const eq = `x^2${r + s ? ` ${-(r + s) < 0 ? '-' : '+'} ${sum(Math.abs(r + s), 0)}` : ''}${r * s + mv ? ` ${r * s + mv < 0 ? '-' : '+'} ${Math.abs(r * s + mv)}` : ''} = ${mv}`
        return { family, p: { eq, ...v } }
      }
      case 'system': {
        // When a whole line had to be multiplied first, the new pair needs that too.
        const [e, f] = [plane(String(p.e1))!, plane(String(p.e2))!]
        const apart = (q: number[]) => Math.abs(q[0]) !== Math.abs(q[2]) && Math.abs(q[1]) !== Math.abs(q[3])
        const [a, b, c, d] = pick([[2, 1, 1, -1], [3, 1, 1, 1], [1, 2, 1, -1], [3, 2, 1, 2], [2, 3, 2, 1], [4, 1, 2, -1], [2, -1, 1, 1], [5, 2, 3, -2], [2, 3, 3, -1], [3, 2, 2, 5], [4, 3, 3, -2]].filter((q) => apart(q) === apart([e[0], e[1], f[0], f[1]])), n(0, 99))
        const [x, y] = [n(1, 8, 2), n(1, 8, 3)]
        const row = (i: number, j: number) => `${coef(i, 'x')} ${j < 0 ? '-' : '+'} ${coef(Math.abs(j), 'y')} = ${i * x + j * y}`
        return { family, p: { e1: row(a, b), e2: row(c, d) } }
      }
      case 'inequality': {
        const text = String(p.eq)
        const src = readLine(text, xNames).parts[0]
        // Turning the sign around is the skill, so a page that needs it is followed by one that needs it.
        const [f, g] = src.map((q) => poly(q)![1])
        const k = n(2, 6) * ((f === 0 ? g : f - g) < 0 ? -1 : 1)
        const x = n(-4, 7, 3) || 8
        const c = n(1, 9, 4) * (n(0, 1, 5) ? 1 : -1)
        const s = pick(['<', '>', '≤', '≥'], n(0, 99, 6))
        const v: Ref['p'] = p.v ? { v: p.v } : {}
        const extra = n(2, 5, 7)
        const eq = /\(/.test(text) ? `${fixed(k)}(${sum(1, c)}) ${s} ${fixed(k * (x + c))}` : src.every((q) => mentions([q], 'x')) ? `${sum(k + extra, c)} ${s} ${sum(extra, k * x + c)}` : `${sum(k, c)} ${s} ${fixed(k * x + c)}`
        return { family, p: { eq: k + extra === 0 ? `${sum(k, c)} ${s} ${fixed(k * x + c)}` : eq, ...v } }
      }
      case 'slope': {
        const m = n(1, 4) * (n(0, 1, 2) ? 1 : -1)
        const [x1, dx] = [n(-3, 3, 3), n(2, 4, 4)]
        const b = n(-4, 5, 5)
        const [q, r] = [[x1, m * x1 + b], [x1 + dx, m * (x1 + dx) + b]]
        const [f, g] = n(0, 1, 6) ? [q, r] : [r, q]
        return { family, p: { x1: f[0], y1: f[1], x2: g[0], y2: g[1], ...(p.want ? { want: p.want } : {}) } }
      }
      case 'right': {
        const [a, b, c] = pick(rights, n(0, 99))
        return { family, p: p.c !== undefined ? { a: n(0, 1, 2) ? a : b, c } : { a, b } }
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
  if (p.u) next.p.u = p.u
  // An expression has to need the same steps again, or the borrowed one might not come up.
  if (family === 'number' && !fairNumber(next.p)) return fresh(ref, seed + 1)
  if (/expand|factor|derive|fraction|number/.test(family)) {
    const steps = (r: Ref) => build(r).moves.map((m) => m.id).join()
    const q = next.p as Record<string, number>
    const fair = family !== 'fraction' || (gcd(q.a, q.b) === 1 && gcd(q.c, q.d) === 1 && (q.op as unknown) === p.op && (p.op !== '-' || q.a / q.b > q.c / q.d))
    if (!fair || steps(next) !== steps(ref)) return fresh(ref, seed + 1)
  }
  return JSON.stringify(next.p) === JSON.stringify(p) || (family === 'triangle' && next.p.s === p.s && next.p.b === p.b) ? fresh(ref, seed + 1) : next
}

/** (−∞, 3) and {x | x < 3} say the same as x < 3. */
function interval(raw: string) {
  const t = raw.replace(/[−–]/g, '-').replace(/\s/g, '').replace(/infinity|inf|oo/gi, '∞').replace(/^x?(?:∈|in(?=[([]))/i, '')
  const set = t.match(/^\{x[|:](.+)\}$/i)
  const low = t.match(/^\(-∞,(.+)([)\]])$/)
  const up = t.match(/^([([])(.+),\+?∞\)$/)
  return set ? set[1] : low ? `x ${low[2] === ']' ? '≤' : '<'} ${low[1]}` : up ? `x ${up[1] === '[' ? '≥' : '>'} ${up[2]}` : raw
}

/** How a student can check a finished answer without this app, or nothing when there is no short way. */
export function proof(page: Page): string | undefined {
  if (page.done) return page.done
  const { family, p } = page.ref
  try {
    if (page.whole && (family === 'expand' || family === 'factor')) return `On a test, check it with a number. Put 2 in for ${p.v ?? 'x'} in the problem and in your answer. Both come to ${show(page.whole.at(2))}.`
    const v = String(p.v ?? 'x')
    const eqs = family === 'system' ? [p.e1, p.e2] : /^(linear|quadratic|turn)$/.test(family) && p.eq ? [p.eq] : []
    if (!eqs.length || !page.cases.length) return
    if (family === 'system') return 'On a test, put both numbers back into both equations. Each one has to be true.'
    const [[l, r]] = readLine(String(eqs[0]), xNames).parts
    const xs = [...new Set(page.cases.map((c) => (c as unknown as Env[]).find((e) => typeof e === 'object' && 'x' in e)?.x ?? (c as unknown as Env).x))].filter((x): x is number => Number.isFinite(x))
    // 1/3 has to be put back as 1/3. With 0.33 the two sides would not match.
    const exact = (v: number) => { const d = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((k) => Math.abs(v * k - Math.round(v * k)) < 1e-6); return d === undefined ? '' : d === 1 || d === 2 || d === 4 || d === 5 || d === 10 ? show(v) : `${show(Math.round(v * d))}/${d}` }
    if (!xs.length || !xs.every((x) => same(value(l, { x }), value(r, { x })) && exact(x)) || !exact(value(l, { x: xs[0] }))) return
    return `On a test, put ${xs.map(exact).join(' and then ')} back in for ${v}. ${xs.length > 1 && xs.some((x) => !same(value(l, { x }), value(l, { x: xs[0] }))) ? 'Both sides have to match each time.' : `Both sides come to ${exact(value(l, { x: xs[0] }))}${xs.length > 1 ? ' each time' : ''}.`}`
  } catch {
    return
  }
}

export const starters: Ref[] = [
  { family: 'triangle', p: { s: 13, b: 10 } },
  { family: 'linear', p: { eq: '3(x - 4) = x + 6' } },
  { family: 'right', p: { a: 5, c: 13 } },
  { family: 'inequality', p: { eq: '7 - 2x > 1' } },
  { family: 'slope', p: { x1: 1, y1: 2, x2: 3, y2: 8 } },
  { family: 'system', p: { e1: '2x + y = 11', e2: 'x - y = 1' } },
  { family: 'percent', p: { after: 48, rate: 20, dir: 'down', item: 'jacket' } },
  { family: 'launch', p: { v: 20, angle: 35 } },
  { family: 'quadratic', p: { eq: 'x^2 - 5x + 10 = 4' } },
  { family: 'ladder', p: { length: 5, angle: 65, want: 'top' } },
  { family: 'tangent', p: { a: 1, b: -4, c: 3, x: 3 } },
  { family: 'fraction', p: { a: 3, b: 4, op: '+', c: 2, d: 5 } },
  { family: 'expand', p: { e: '(x + 4)(x - 3)' } },
  { family: 'factor', p: { a: 1, b: 7, c: 10 } },
  { family: 'formula', p: { k: 'off', W: 40, p: 25 } },
  { family: 'formula', p: { k: 'circle', dia: 10 } },
  { family: 'formula', p: { k: 'speed', d: 150, t: 2.5 } },
  { family: 'derive', p: { e: '2x^3 - 5x^2 + 4x - 7', x: 2 } },
  { family: 'turn', p: { eq: 'sqrt(x + 3) + 2 = 6' } },
  { family: 'turn', p: { eq: '|x - 3| = 5' } },
  { family: 'turn', p: { eq: '6/(x - 1) = 3' } },
  { family: 'chance', p: { of: 'red 3, blue 5', pick: 'red', thing: 'marbles' } },
  { family: 'formula', p: { k: 'third', a: 50, b: 60 } },
  { family: 'formula', p: { k: 'fall', h: 20 } },
  { family: 'expand', p: { e: '(2x^3)(4x^2)' } },
  { family: 'story', p: { k: 'plan', a: 20, b: 5, c: 45, thing: 'GB' } },
  { family: 'number', p: { k: 'low', a: 12, b: 18 } },
  { family: 'number', p: { k: 'root', n: 50 } },
  { family: 'number', p: { k: 'mean', of: '4, 8, 6, 10' } },
  { family: 'number', p: { k: 'put', e: '3x^2 - 5', x: 4 } },
  { family: 'number', p: { k: 'sum', e: '7 + 3 * 4' } },
  { family: 'formula', p: { k: 'share', n: 3, d: 5, W: 60 } },
  { family: 'formula', p: { k: 'interest', P: 500, r: 4, t: 3 } },
  { family: 'formula', p: { k: 'slant', b: 8, h: 5 } },
  { family: 'formula', p: { k: 'cube', a: 4 } },
  { family: 'formula', p: { k: 'ball', r: 3 } },
  { family: 'formula', p: { k: 'gain', v: 30, s: 10, t: 5 } },
  { family: 'formula', p: { k: 'mom', m: 2, v: 5 } },
  { family: 'formula', p: { k: 'ke', m: 4, v: 3 } },
]
