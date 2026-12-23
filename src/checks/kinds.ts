// Interactive checks: say what you expect, move the figure, then the code measures what you made.
// Nothing here draws. Every rule is a plain function, so it is tested without a browser.
import { build } from '../pages.ts'
import type { Family, Ref } from '../pages.ts'
import { rules, solve } from '../formula.ts'
import { shapeOf } from '../turn.ts'
import { readLine } from '../math.ts'
import { xNames } from '../pages.ts'
import { isMono } from '../whole.ts'

export type State = Record<string, number>
export type Control = { key: string; label: string; min: number; max: number; step: number; unit?: string }
export type Check = {
  kind: string
  title: string
  guess: { ask: string; options: string[]; right: number; why: string }
  task: string
  start: State
  controls: Control[]
  buttons?: { label: string; go: (s: State) => State }[]
  ok: (s: State) => boolean
  /** What the figure shows now, and what to look at next. It never gives the setting away. */
  hint: (s: State) => string
  done: string
}

const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by + 1e-9
const f = (n: number, d = 1) => String(Number(n.toFixed(d))).replace('-', '−')
const rad = (deg: number) => (deg * Math.PI) / 180
const pick = (seed: number, list: number[], salt = 0) => list[Math.abs(Math.trunc(seed * 7 + salt * 13)) % list.length]

export const area = (s: State) => (s.b * s.h) / 2
export const third = (s: State) => Math.sqrt(s.a ** 2 + s.b ** 2 - 2 * s.a * s.b * Math.cos(rad(s.angle)))

const kinds: Record<string, (seed: number, ref: Ref) => Check> = {
  shear: (seed) => {
    const b = pick(seed, [8, 10, 12])
    const h = pick(seed, [6, 7, 8], 1)
    const to = (b * (h - 2)) / 2
    return {
      kind: 'shear', title: 'What decides the area of a triangle?',
      guess: { ask: 'Slide the top corner sideways and keep it at the same height. What happens to the area?', options: ['It gets bigger', 'It stays the same', 'It gets smaller'], right: 1, why: 'The base and the height haven’t changed, and those two are all the area depends on. The slanted sides can be any length.' },
      task: `Now make the area exactly ${f(to)}. Leave the base alone.`,
      start: { b, h, x: 2 },
      controls: [{ key: 'x', label: 'Top corner, sideways', min: -3, max: b + 3, step: 0.5 }, { key: 'h', label: 'Height', min: 1, max: 9, step: 0.5 }],
      ok: (s) => near(area(s), to, 0.01),
      hint: (s) => `Your triangle has an area of ${f(area(s), 2)}. Which of the two sliders changes that number, and which one doesn’t?`,
      done: `Half of ${b} times ${h - 2} is ${f(to)}, wherever the top corner sits.`,
    }
  },
  squares: (seed) => {
    const [a, b] = [[3, 4], [4, 3], [3, 5], [4, 5]][Math.abs(seed) % 4]
    return {
      kind: 'squares', title: 'When does a² + b² = c² work?',
      guess: { ask: 'Each side of this triangle has a square on it. When is the big square exactly as big as the two small ones together?', options: ['Always', 'Only when the angle is 90°', 'Only when the short sides match'], right: 1, why: 'Close the angle and the big square shrinks. Open it wide and the big square outgrows the other two. It’s an exact match at 90° and nowhere else.' },
      task: 'Open or close the angle until the two small squares add up to the big one.',
      start: { a, b, angle: pick(seed, [50, 60, 125, 130], 2) },
      controls: [{ key: 'angle', label: 'Angle between the short sides', min: 30, max: 150, step: 1, unit: '°' }],
      ok: (s) => near(s.angle, 90, 0.5),
      hint: (s) => `The small squares make ${f(s.a ** 2 + s.b ** 2)} together, and the big one is ${f(third(s) ** 2)}. Does the big one need to grow or shrink?`,
      done: `${a * a} + ${b * b} = ${a * a + b * b}, and that only happens at a right angle.`,
    }
  },
  lean: () => ({
    kind: 'lean', title: 'Does twice the angle reach twice as high?',
    guess: { ask: 'A 10 m ladder leans at 30°. You push it up to 60°. How high does it reach now?', options: ['Twice as high', 'Higher, but less than twice', 'The same height'], right: 1, why: 'At 30° it reaches 5 m, and at 60° about 8.7 m. The first few degrees lift the top a lot. Near the wall, the same push hardly lifts it at all.' },
    task: 'Set the ladder so it reaches exactly half its own length.',
    start: { angle: 60, l: 10 },
    controls: [{ key: 'angle', label: 'Angle with the ground', min: 5, max: 85, step: 1, unit: '°' }],
    ok: (s) => near(s.angle, 30, 0.5),
    hint: (s) => `It reaches ${f(s.l * Math.sin(rad(s.angle)), 2)} m now, and half its length is 5 m. Which way do you push it?`,
    done: 'The sine of 30° is one half, so the top is half the ladder’s length up the wall.',
  }),
  balance: (seed) => {
    const x = pick(seed, [2, 3, 4])
    const [k, c] = [pick(seed, [3, 4], 1), 1]
    const d = pick(seed, [2, 3], 2)
    const e = (k - c) * x + d
    const take = (side: 'l' | 'r', what: 'x' | 'n') => (s: State) => (s[side + what] > 0 ? { ...s, [side + what]: s[side + what] - 1 } : s)
    return {
      kind: 'balance', title: 'Why do we do the same to both sides?',
      guess: { ask: `The scale is level: ${k}x + ${d} on the left, x + ${e} on the right. You take ${d} weights off the left pan only. What happens?`, options: ['It stays level', 'The left side goes up', 'The left side goes down'], right: 1, why: 'The left pan got lighter, so it rises. Take the same amount off the right pan and it’s level again. That’s all “do it to both sides” means.' },
      task: 'Get one x box alone on a pan, with the scale level.',
      start: { lx: k, ln: d, rx: c, rn: e, x },
      controls: [],
      buttons: [
        { label: 'Take x off the left', go: take('l', 'x') }, { label: 'Take 1 off the left', go: take('l', 'n') },
        { label: 'Take x off the right', go: take('r', 'x') }, { label: 'Take 1 off the right', go: take('r', 'n') },
        { label: `Keep 1 of ${k - c} equal parts on each side`, go: (s) => { const n = k - c; return [s.lx, s.ln, s.rx, s.rn].every((v) => v % n === 0) ? { ...s, lx: s.lx / n, ln: s.ln / n, rx: s.rx / n, rn: s.rn / n } : s } },
      ],
      ok: (s) => s.lx * s.x + s.ln === s.rx * s.x + s.rn && ((s.lx === 1 && !s.ln && !s.rx) || (s.rx === 1 && !s.rn && !s.lx)),
      hint: (s) => (s.lx * s.x + s.ln !== s.rx * s.x + s.rn ? 'The scale isn’t level, so the two sides aren’t equal any more. What did you take from one side only?' : `It’s level, so this is still true: ${side(s.lx, s.ln)} = ${side(s.rx, s.rn)}. What else can you take off both sides?`),
      done: `One x box weighs the same as ${x} weights, so x = ${x}. That’s what solving is.`,
    }
  },
  rows: (seed) => {
    const want = pick(seed, [7, 8, 6, 9])
    return {
      kind: 'rows', title: 'What does an exponent count?',
      guess: { ask: 'x² · x³ is written out as one long row of x’s. How many x’s are in it?', options: ['5', '6', '23'], right: 0, why: 'There are two, and then three more. That’s why exponents are added when powers are multiplied.' },
      task: `Pick two different exponents so that the powers multiply to x${'⁰¹²³⁴⁵⁶⁷⁸⁹'[want]}.`,
      start: { a: 2, b: 3 },
      controls: [{ key: 'a', label: 'First exponent', min: 1, max: 7, step: 1 }, { key: 'b', label: 'Second exponent', min: 1, max: 7, step: 1 }],
      ok: (s) => s.a + s.b === want && s.a !== s.b,
      hint: (s) => (s.a + s.b === want ? 'That’s the right number of x’s. Now do it with two different exponents.' : `${s.a} and ${s.b} make ${s.a + s.b} x’s in a row. You need ${want}.`),
      done: `Count them: the two rows hold ${want} x’s together. Multiplying the exponents would have given a different number.`,
    }
  },
  reach: (seed) => {
    const [n, k] = [[3, 4], [2, 5], [4, 3], [3, 2]][Math.abs(seed) % 4]
    const [N, K] = [[4, 5], [3, 4], [2, 6], [5, 3]][Math.abs(seed) % 4]
    return {
      kind: 'reach', title: 'How far does a number in front reach?',
      guess: { ask: `There are ${n} rows. Each row has one x and ${k} dots. How many dots are there in all?`, options: [String(k), String(n * k), String(n + k)], right: 1, why: `Every row brings its own ${k}. So ${n}(x + ${k}) is ${n}x + ${n * k}, not ${n}x + ${k}.` },
      task: `Build ${N}x + ${N * K}.`,
      start: { rows: n, dots: k },
      controls: [{ key: 'rows', label: 'Rows', min: 1, max: 5, step: 1 }, { key: 'dots', label: 'Dots in each row', min: 1, max: 6, step: 1 }],
      ok: (s) => s.rows === N && s.dots === K,
      hint: (s) => `You have ${s.rows}(x + ${s.dots}), and that’s ${s.rows === 1 ? '' : s.rows}x + ${s.rows * s.dots}. ${s.rows === N ? 'The x’s are right. Look at the dots.' : 'Start with the number of x’s.'}`,
      done: `${N}(x + ${K}) = ${N}x + ${N * K}. Each row has its own x and its own ${K}, so the ${N} reaches both.`,
    }
  },
  level: (seed) => {
    const all = [[2, 9, 4, 5], [1, 7, 3, 5], [8, 2, 6, 8], [3, 10, 6, 5]][Math.abs(seed) % 4]
    const m = all.reduce((a, b) => a + b, 0) / 4
    const sum = (f: (x: number) => number) => all.reduce((t, x) => t + Math.max(0, f(x)), 0)
    return {
      kind: 'level', title: 'What does the mean do?',
      guess: { ask: 'Four numbers have a mean of 5. You add a fifth number, and it’s 5 too. What happens to the mean?', options: ['It goes up', 'It stays at 5', 'It goes down'], right: 1, why: 'The new one brings exactly what everybody already has, so nothing has to be shared out again.' },
      task: 'Move the line until the blocks above it exactly fill the gaps below it.',
      start: { a: all[0], b: all[1], c: all[2], d: all[3], line: m > 5 ? 2 : 8 },
      controls: [{ key: 'line', label: 'Line', min: 0, max: 10, step: 1 }],
      ok: (s) => s.line === m,
      hint: (s) => `${sum((x) => x - s.line)} blocks stick out above the line, and ${sum((x) => s.line - x)} are missing below it. ${s.line < m ? 'Move the line up.' : 'Move the line down.'}`,
      done: `At ${m} the blocks above fill the gaps below. So everybody could have ${m}, and that’s the mean: ${all.join(' + ')} = ${m * 4}, shared by 4.`,
    }
  },
  glue: (seed) => {
    const [a, b, g] = [[8, 12, 4], [6, 9, 3], [12, 18, 6], [10, 15, 5]][Math.abs(seed) % 4]
    return {
      kind: 'glue', title: 'Why is it still the same amount?',
      guess: { ask: '6 of 8 slices of a pizza are left. You push the slices together in pairs. How much pizza is left now?', options: ['Less', 'The same', 'More'], right: 1, why: 'You have 3 of 4 bigger slices now. There are half as many, and each one is twice as big.' },
      task: `${a} of these ${b} pieces are dark. Glue them into the biggest equal pieces that keep dark and light apart.`,
      start: { a, b, g: 1 },
      controls: [{ key: 'g', label: 'Pieces glued together', min: 1, max: 9, step: 1 }],
      ok: (s) => s.g === g,
      hint: (s) => (b % s.g ? `${b} pieces can’t be put into groups of ${s.g}. Some are left over.` : a % s.g ? 'One of the groups is part dark and part light now.' : `That works: ${a / s.g} of ${b / s.g}. Can the pieces get bigger still?`),
      done: `${a}/${b} and ${a / g}/${b / g} are the same amount. ${g} is the biggest number that goes into both ${a} and ${b}.`,
    }
  },
  dots: (seed) => {
    const [one, rows, goal] = [[3, 4, 23], [2, 5, 22], [4, 3, 19], [5, 4, 25]][Math.abs(seed) % 4]
    return {
      kind: 'dots', title: 'Why does times come first?',
      guess: { ask: 'You have 2 loose dots and 3 rows with 4 dots in each. How many dots is that?', options: ['20', '14', '24'], right: 1, why: '3 rows of 4 make 12, and the 2 loose ones make 14. The loose ones never join the rows, so 2 + 3 isn’t a step here.' },
      task: `There are ${one} loose dots and ${rows} rows. Make ${goal} dots altogether.`,
      start: { one, rows, each: 1 },
      controls: [{ key: 'each', label: 'Dots in each row', min: 1, max: 8, step: 1 }],
      ok: (s) => one + rows * s.each === goal,
      hint: (s) => `${one} + ${rows} · ${s.each} is ${one} + ${rows * s.each}, so ${one + rows * s.each} dots.`,
      done: `${one} + ${rows} · ${(goal - one) / rows} = ${one} + ${goal - one} = ${goal}. The rows have to be counted before the loose dots can be added.`,
    }
  },
  bag: (seed) => {
    const [top, low] = [[1, 4], [1, 3], [2, 5], [3, 4]][Math.abs(seed) % 4]
    return {
      kind: 'bag', title: 'What makes something likely?',
      guess: { ask: 'A bag has 3 dark marbles and 3 white ones. You put in 3 more of each. What happens to the chance of a dark one?', options: ['It goes up', 'It stays the same', 'It goes down'], right: 1, why: 'Half of the marbles were dark before, and half of them are dark now. The chance is a part of the whole, not a number of marbles.' },
      task: `Fill the bag so that the chance of a dark one is ${top}/${low}, with at least ${low * 2} marbles in it.`,
      start: { dark: 3, white: 3 },
      controls: [{ key: 'dark', label: 'Dark marbles', min: 0, max: 12, step: 1 }, { key: 'white', label: 'White marbles', min: 0, max: 12, step: 1 }],
      ok: (s) => s.dark + s.white >= low * 2 && s.dark * low === top * (s.dark + s.white),
      hint: (s) => (s.dark + s.white ? `${s.dark} out of ${s.dark + s.white} are dark now. ${s.dark * low === top * (s.dark + s.white) ? 'That’s the right chance. Now make the bag bigger and keep it.' : `Is that more or less than ${top} out of every ${low}?`}` : 'The bag is empty.'),
      done: `${top} out of every ${low} marbles are dark, so the chance is ${top}/${low}. All of them count at the bottom, the dark ones too.`,
    }
  },
  apart: (seed) => {
    const [c, d] = [[2, 5], [-1, 4], [3, 6], [1, 7]][Math.abs(seed) % 4]
    return {
      kind: 'apart', title: 'Why are there two answers?',
      guess: { ask: 'How many numbers are exactly 4 away from 3?', options: ['One', 'Two', 'None'], right: 1, why: 'You can walk 4 steps to the right and land on 7, or 4 steps to the left and land on −1.' },
      task: `${f(c + d)} is ${d} away from ${f(c)}. Move x to the other number that is ${d} away.`,
      start: { x: c + d, c, d },
      controls: [{ key: 'x', label: 'x', min: -10, max: 10, step: 1 }],
      ok: (s) => s.x === c - d,
      hint: (s) => `x is ${f(Math.abs(s.x - c))} away from ${f(c)} now, on the ${s.x > c ? 'right' : s.x < c ? 'left' : 'spot itself'}${s.x === c ? '' : ' side'}.`,
      done: `${f(c + d)} and ${f(c - d)} are both ${d} away from ${f(c)}. That’s why an equation with bars has two answers.`,
    }
  },
  corners: (seed) => {
    const want = pick(seed, [90, 40, 100, 70])
    return {
      kind: 'corners', title: 'What do three corners make?',
      guess: { ask: 'You make one corner of a triangle bigger and leave the second one alone. What happens to the third?', options: ['It gets smaller by just as much', 'It stays the same', 'It gets bigger too'], right: 0, why: 'The three corners always make 180° together. What one gains, another has to give up.' },
      task: `Make the top corner exactly ${want}°, with two different corners at the bottom.`,
      start: { a: 60, b: 60 },
      controls: [{ key: 'a', label: 'Left corner', min: 20, max: 110, step: 5, unit: '°' }, { key: 'b', label: 'Right corner', min: 20, max: 110, step: 5, unit: '°' }],
      ok: (s) => 180 - s.a - s.b === want && s.a !== s.b,
      hint: (s) => (s.a + s.b >= 180 ? 'These two sides never meet, so there is no triangle.' : `The top corner is ${180 - s.a - s.b}° now. ${180 - s.a - s.b === want ? 'Now do it with two different corners.' : `Does it have to grow or shrink?`}`),
      done: `The bottom corners make ${180 - want}° together, and that leaves ${want}° for the top.`,
    }
  },
  drop: (seed) => {
    const t = pick(seed, [3, 2.5, 3.5])
    return {
      kind: 'drop', title: 'How far does it fall?',
      guess: { ask: 'A dropped ball falls 4.9 m in the first second. How far has it fallen after two seconds?', options: ['9.8 m, twice as far', '19.6 m, four times as far', 'That depends on how heavy it is'], right: 1, why: 'It’s faster in the next second, so it covers three times as much ground in it as in the first.' },
      task: `Stop the clock when the ball has fallen ${f(4.9 * t * t)} m.`,
      start: { t: 1 },
      controls: [{ key: 't', label: 'Time', min: 0, max: 4, step: 0.1, unit: ' s' }],
      ok: (s) => near(s.t, t, 0.01),
      hint: (s) => `After ${f(s.t)} s it has fallen ${f(4.9 * s.t * s.t)} m. ${s.t < t ? 'It’s getting faster all the time.' : 'That’s too far.'}`,
      done: `4.9 · ${f(t)}² = ${f(4.9 * t * t)}. The time gets squared, because the ball keeps speeding up.`,
    }
  },
  rooted: (seed) => {
    const side = pick(seed, [6, 7, 5, 8])
    return {
      kind: 'rooted', title: 'What undoes a root?',
      guess: { ask: 'One square has four times the area of another. How much longer are its sides?', options: ['Twice as long', 'Four times as long', '16 times as long'], right: 0, why: 'Twice as long and twice as wide already makes four times the area.' },
      task: `Change the area until the square root of it is exactly ${side}.`,
      start: { area: 16 },
      controls: [{ key: 'area', label: 'Area', min: 1, max: 81, step: 1 }],
      ok: (s) => s.area === side * side,
      hint: (s) => `An area of ${s.area} has sides of ${f(Math.sqrt(s.area), 2)}.`,
      done: `${side} times ${side} is ${side * side}, so the root of ${side * side} is ${side}. Squaring takes you back to what was under the root.`,
    }
  },
  share: (seed) => {
    const each = pick(seed, [4, 3, 6, 8])
    return {
      kind: 'share', title: 'What does x do at the bottom?',
      guess: { ask: '24 sweets are shared by x people. x gets bigger. What happens to each share?', options: ['It gets smaller', 'It stays the same', 'It gets bigger'], right: 0, why: 'The same 24 are split into more parts, so each part is smaller.' },
      task: `Change x until 24/x comes to ${each}.`,
      start: { x: 2 },
      controls: [{ key: 'x', label: 'x', min: 1, max: 24, step: 1 }],
      ok: (s) => 24 / s.x === each,
      hint: (s) => `24/${s.x} is ${f(24 / s.x, 2)} now. ${24 / s.x > each ? 'Each share is still too big.' : 'Each share is too small.'}`,
      done: `24/${24 / each} = ${each}, and ${each} · ${24 / each} = 24 again. That’s why multiplying by the bottom makes the fraction go away.`,
    }
  },
  flip: (seed) => {
    const [a, b] = [[2, 5], [1, 4], [3, 6]][Math.abs(seed) % 3]
    return {
      kind: 'flip', title: 'Why does the sign flip?',
      guess: { ask: `${a} is less than ${b}. Multiply both by −1. Which one is true now?`, options: [`−${a} < −${b}`, `−${a} > −${b}`, `−${a} = −${b}`], right: 1, why: `On the number line, −${b} is further left than −${a}. Multiplying by a negative number swings both to the other side of zero, and that swaps their order.` },
      task: `Move the multiplier until ${b} lands exactly on −${2 * b}.`,
      start: { a, b, m: 1 },
      controls: [{ key: 'm', label: 'Multiply both numbers by', min: -3, max: 3, step: 0.5 }],
      ok: (s) => near(s.m, -2, 0.01),
      hint: (s) => `${b} is at ${f(s.b * s.m)} and ${a} is at ${f(s.a * s.m)} now. ${s.m > 0 ? 'What kind of number would carry them across zero?' : 'You’re on the right side of zero. How far does it still have to go?'}`,
      done: `${a} < ${b} turned into −${2 * a} > −${2 * b}. The order flips every time the multiplier is negative.`,
    }
  },
  line: (seed) => {
    const m = pick(seed, [-2, 2, -1, 3])
    const c = pick(seed, [1, -1, 2], 1)
    return {
      kind: 'line', title: 'What does the slope measure?',
      guess: { ask: 'You lift a whole line up by 3 without tilting it. What happens to its slope?', options: ['It goes up by 3', 'It stays the same', 'It’s three times as big'], right: 1, why: 'Slope is how far the line rises for each step to the right. Lifting the line changes where it crosses the axis and leaves the tilt alone.' },
      task: `Make the line y = ${m === 1 ? '' : m === -1 ? '−' : f(m)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)}.`,
      start: { y0: 0, y1: 1 },
      controls: [{ key: 'y0', label: 'Height at x = 0', min: -5, max: 5, step: 1 }, { key: 'y1', label: 'Height at x = 1', min: -5, max: 5, step: 1 }],
      ok: (s) => s.y0 === c && s.y1 - s.y0 === m,
      hint: (s) => `Your line crosses at ${f(s.y0)} and ${s.y1 === s.y0 ? 'stays flat' : `goes ${s.y1 > s.y0 ? 'up' : 'down'} ${Math.abs(s.y1 - s.y0)}`} for each step right. Which of those two numbers is off?`,
      done: `It starts at ${f(c)} and moves ${f(m)} for each step to the right. Those are the two numbers in the equation.`,
    }
  },
  meet: (seed) => {
    const [m, c] = [pick(seed, [1, 2, -1]), pick(seed, [1, -2, 2], 1)]
    return {
      kind: 'meet', title: 'Can two lines have no answer?',
      guess: { ask: 'The answer to two equations is the point where their lines cross. How many answers can two straight lines have?', options: ['Always exactly one', 'None, one, or endlessly many', 'Up to two'], right: 1, why: 'Lines with different slopes cross once. With the same slope they never meet, unless they’re the same line, and then every point is an answer.' },
      task: 'Move the second line so that the two equations have no answer.',
      start: { m, c, y0: -c, y1: -c - m },
      controls: [{ key: 'y0', label: 'Second line, height at x = 0', min: -5, max: 5, step: 1 }, { key: 'y1', label: 'Second line, height at x = 1', min: -5, max: 5, step: 1 }],
      ok: (s) => s.y1 - s.y0 === s.m && s.y0 !== s.c,
      hint: (s) => (s.y1 - s.y0 === s.m ? 'Now they’re the same line, so every point on it is an answer. How do you keep the tilt and lose the overlap?' : `They cross at x = ${f((s.c - s.y0) / (s.y1 - s.y0 - s.m), 2)}. What has to match for two lines never to cross?`),
      done: 'Same slope, different starting height. When you solve a pair like this by hand, x disappears and you’re left with something false, like 0 = 3.',
    }
  },
  roots: (seed) => {
    const p = pick(seed, [1, 2, -1, -2])
    return {
      kind: 'roots', title: 'Why do some quadratics have no answer?',
      guess: { ask: 'The answers to a quadratic equal to 0 are the places where its curve crosses the x‑axis. How many can there be?', options: ['Always two', 'Two, one or none', 'One or two'], right: 1, why: 'If the curve floats above the axis it never crosses, so no real number works. If it only touches the axis, both answers are the same number.' },
      task: 'Slide the curve until the equation has exactly one answer.',
      start: { p, q: pick(seed, [-3, -2, 2, 3], 1) },
      controls: [{ key: 'p', label: 'Left and right', min: -3, max: 3, step: 0.5 }, { key: 'q', label: 'Up and down', min: -4, max: 4, step: 0.5 }],
      ok: (s) => near(s.q, 0, 0.01),
      hint: (s) => (s.q < 0 ? `It crosses at x = ${f(s.p - Math.sqrt(-s.q), 2)} and x = ${f(s.p + Math.sqrt(-s.q), 2)}. What happens to those two as the curve goes up?` : 'It never reaches the axis, so there’s no answer at all. Which way does it need to go?'),
      done: 'The curve just touches the axis. That’s a perfect square such as (x − 2)² = 0, where both brackets give the same answer.',
    }
  },
  tiles: (seed) => {
    const [a, b] = [[3, 4], [2, 5], [2, 6], [3, 5]][Math.abs(seed) % 4]
    return {
      kind: 'tiles', title: 'Where does the middle term come from?',
      guess: { ask: 'Is (x + 3)² the same as x² + 9?', options: ['Yes', 'No, two strips are missing', 'Only when x is positive'], right: 1, why: 'A square with sides x + 3 has the big x² tile, the 9 small ones, and two strips of 3x. Leave the strips out and you lose 6x.' },
      task: `Set the two sides so the rectangle is x² + ${a + b}x + ${a * b}.`,
      start: { a: 1, b: 1 },
      controls: [{ key: 'a', label: 'Added to one side', min: 0, max: 7, step: 1 }, { key: 'b', label: 'Added to the other side', min: 0, max: 7, step: 1 }],
      ok: (s) => s.a + s.b === a + b && s.a * s.b === a * b,
      hint: (s) => `Yours is x² + ${s.a + s.b}x + ${s.a * s.b}. ${s.a + s.b === a + b ? 'The strips are right. Can you share them out differently to fix the corner?' : 'Look at the strips first. How many x do you need in total?'}`,
      done: `${Math.min(a, b)} and ${Math.max(a, b)} add to ${a + b} and multiply to ${a * b}. That’s the pair you hunt for when you factor.`,
    }
  },
  touch: (seed) => {
    const m = pick(seed, [-2, 2, 3, -3])
    return {
      kind: 'touch', title: 'What does the derivative tell you?',
      guess: { ask: 'This is y = x²/2. What’s the slope right at the bottom of the curve?', options: ['As steep as it gets', 'Zero', 'There isn’t one'], right: 1, why: 'At the bottom the curve is level for an instant. That’s why setting the derivative to zero finds the lowest and highest points.' },
      task: `Find the point where the slope is exactly ${f(m)}.`,
      start: { x: 0.5 },
      controls: [{ key: 'x', label: 'Move the point', min: -4, max: 4, step: 0.5 }],
      ok: (s) => near(s.x, m, 0.01),
      hint: (s) => `The slope here is ${f(s.x)}. ${Math.sign(s.x) !== Math.sign(m) ? 'Which half of the curve goes the way you need?' : Math.abs(s.x) < Math.abs(m) ? 'Do you need it steeper or flatter?' : 'You’ve gone past it.'}`,
      done: `The derivative of x²/2 is x, so the slope is ${f(m)} exactly where x is ${f(m)}. The derivative is a rule for the slope at every point.`,
    }
  },
  throw: (seed) => {
    const t = pick(seed, [2, 3])
    const u = 4.9 * t
    return {
      kind: 'throw', title: 'What decides how long a ball stays up?',
      guess: { ask: 'Two balls leave the ground with the same upward speed. The blue one also moves sideways. Which lands first?', options: ['The one going straight up', 'They land together', 'The one moving sideways'], right: 1, why: 'Gravity only pulls down, so it doesn’t care about sideways speed. Going up and coming down take the same time for both.' },
      task: `Set the blue ball so it stays in the air for ${t} seconds.`,
      start: { up: 6, side: 4, t },
      controls: [{ key: 'up', label: 'Upward speed', min: 2, max: 18, step: 0.1, unit: ' m/s' }, { key: 'side', label: 'Sideways speed', min: 0, max: 8, step: 0.5, unit: ' m/s' }],
      ok: (s) => near((2 * s.up) / 9.8, t, 0.03),
      hint: (s) => `It’s in the air for ${f((2 * s.up) / 9.8, 2)} seconds. Which of the two speeds changes that?`,
      done: `Going up at ${f(u)} m/s takes ${t === 2 ? '1 second' : `${f(t / 2)} seconds`} to run out, and the way down takes just as long.`,
    }
  },
  can: (seed, ref) => {
    const tube = ref.p.k !== 'box'
    const h = pick(seed, [2, 3, 4].map((n) => n * 2))
    return {
      kind: 'can', title: tube ? 'What does twice as wide do to a can?' : 'What does twice as big do to a box?',
      guess: tube
        ? { ask: 'You make a can twice as wide and keep the height. How much more does it hold?', options: ['Twice as much', 'Four times as much', 'Eight times as much'], right: 1, why: 'It’s twice as wide and also twice as deep, so the bottom covers four times the area. In πr²h, the 2 lands on the r.' }
        : { ask: 'You double the length, the width and the height of a box. How much more does it hold?', options: ['Twice as much', 'Eight times as much', 'Six times as much'], right: 1, why: 'Each doubling doubles the volume, and there are three of them: 2 × 2 × 2 = 8.' },
      task: tube ? 'The right can is twice as wide as the left one. Change its height so both hold the same.' : 'The right box is twice as long and twice as wide. Change its height so both hold the same.',
      start: { r: 1, h, r2: 2, h2: h, tube: tube ? 1 : 0 },
      controls: [{ key: 'h2', label: 'Height on the right', min: 0.5, max: 9, step: 0.5 }],
      ok: (s) => near(s.h2 * s.r2 ** 2, s.h * s.r ** 2, 0.01),
      hint: (s) => `The right one holds ${f((s.h2 * s.r2 ** 2) / (s.h * s.r ** 2), 2)} times as much as the left one. How many times bigger is its bottom?`,
      done: `The bottom is four times as big, so a quarter of the height is enough: ${f(h / 4)}.`,
    }
  },
  updown: (seed) => {
    const [up, back] = [[25, 20], [100, 50], [60, 37.5]][Math.abs(seed) % 3]
    return {
      kind: 'updown', title: 'Does the same percent undo itself?',
      guess: { ask: 'A price goes up 20%, then comes down 20%. Where does it end up?', options: ['Back where it started', 'A bit lower', 'A bit higher'], right: 1, why: 'The 20% that comes off is 20% of the higher price, so it’s more money than went on. $100 becomes $120, then $96.' },
      task: `A $100 jacket went up ${up}%. Set the discount that brings it back to exactly $100.`,
      start: { up, off: 0 },
      controls: [{ key: 'off', label: 'Discount', min: 0, max: 60, step: 0.5, unit: '%' }],
      ok: (s) => near(s.off, back, 0.01),
      hint: (s) => `With ${f(s.off)}% off it costs $${f((100 + s.up) * (1 - s.off / 100), 2)}. The discount is a part of $${100 + s.up}. What part of that do you need to lose?`,
      done: `You need to lose $${up} out of $${100 + up}, and that’s ${f(back)}%.`,
    }
  },
  bars: (seed) => {
    const [a, b, c, d] = [[3, 4, 1, 6], [1, 2, 2, 5], [2, 3, 1, 4], [1, 4, 2, 3]][Math.abs(seed) % 4]
    let l = b
    while (l % d) l += b
    return {
      kind: 'bars', title: 'Why do the bottoms have to match?',
      guess: { ask: 'Is 1/2 + 1/3 the same as 2/5?', options: ['Yes, 1 + 1 over 2 + 3', 'No, 2/5 is less than 1/2 on its own', 'Only as a rough answer'], right: 1, why: 'You start with a half and add something, so the answer has to be more than a half. Pieces of different sizes can’t be counted together until you cut them the same.' },
      task: `Cut both bars so ${a}/${b} and ${c}/${d} are made of pieces the same size.`,
      start: { a, b, c, d, m: b, n: d },
      controls: [{ key: 'm', label: 'Pieces in the first bar', min: 2, max: 24, step: 1 }, { key: 'n', label: 'Pieces in the second bar', min: 2, max: 24, step: 1 }],
      ok: (s) => s.m === s.n && s.m % b === 0 && s.m % d === 0,
      hint: (s) => (s.m !== s.n ? 'The pieces in the two bars are different sizes, so you can’t count them together yet.' : `With ${s.m} pieces, the cut at ${s.m % b ? `${a}/${b}` : `${c}/${d}`} lands in the middle of a piece. Which numbers of pieces work for ${b} and also for ${d}?`),
      done: `With ${l} pieces, ${a}/${b} is ${(a * l) / b} of them and ${c}/${d} is ${(c * l) / d}. Now you can count: ${(a * l) / b + (c * l) / d} pieces out of ${l}.`,
    }
  },
  scale: (seed, ref) => {
    const page = build(ref)
    const k = String(ref.p.k)
    const letters = Object.keys(rules[k].letters)
    const want = letters.find((l) => ref.p[l] === undefined && !(l === 'r' && ref.p.dia !== undefined)) ?? letters[0]
    const v = Object.fromEntries(letters.filter((l) => l !== want).map((l) => [l, Number(l === 'r' && ref.p.dia !== undefined ? Number(ref.p.dia) / 2 : ref.p[l])]))
    // Half of a start speed says little about a change, so that one stays as it is.
    const keys = Object.keys(v).filter((l) => k !== 'gain' || l === 't')
    const key = keys[Math.abs(seed) % keys.length]
    const at = (n: number) => solve(k, want, { pi: Math.PI, ...v, [key]: n })
    const base = at(v[key])
    const times = at(2 * v[key]) / base
    const name = (l: string) => rules[k].letters[l][0]
    const options = ['Twice as big', 'Half as big', 'Four times as big', 'Bigger, but not twice', 'Smaller, but not half']
    const right = near(times, 2, 0.001) ? 0 : near(times, 0.5, 0.001) ? 1 : near(times, 4, 0.001) ? 2 : times > 1 ? 3 : 4
    const shown = [...new Set([0, 1, right === 0 || right === 1 ? 2 : right])]
    const to = at(3 * v[key])
    return {
      kind: 'scale', title: `What does the ${name(key)} do to the ${name(want)}?`,
      guess: { ask: `Look back at your problem: ${page.prompt} Double the ${name(key)} and keep the rest. What happens to the ${name(want)}?`, options: shown.map((i) => options[i]), right: shown.indexOf(right), why: `It goes from ${f(base, 2)} to ${f(base * times, 2)}. When you know roughly what should happen, a wrong answer jumps out at you.` },
      task: `Change the ${name(key)} until the ${name(want)} is ${f(to, 2)}.`,
      start: { n: v[key], base },
      controls: [{ key: 'n', label: name(key)[0].toUpperCase() + name(key).slice(1), min: v[key] / 2, max: v[key] * 4, step: v[key] / 4, unit: rules[k].letters[key][1] ? ` ${rules[k].letters[key][1]}` : '' }],
      ok: (s) => near(at(s.n) / to, 1, 0.002),
      hint: (s) => `The ${name(want)} is ${f(at(s.n), 2)} now, and it was ${f(base, 2)} in your problem. How many times bigger or smaller does it need to be?`,
      done: `Three times the ${name(key)} makes the ${name(want)} ${f(to / base, 2)} times what it was.`,
    }
  },
}

const byFamily: Partial<Record<Family, string>> = { triangle: 'shear', right: 'squares', ladder: 'lean', linear: 'balance', story: 'balance', inequality: 'flip', slope: 'line', system: 'meet', quadratic: 'roots', expand: 'tiles', factor: 'tiles', tangent: 'touch', derive: 'touch', launch: 'throw', percent: 'updown', fraction: 'bars', chance: 'bag' }
const byNumber: Record<string, string> = { low: 'glue', root: 'rooted', mean: 'level', put: 'dots', sum: 'dots' }
const byRule: Record<string, string> = { slant: 'shear', cube: 'can', share: 'updown', interest: 'updown',  third: 'corners', fall: 'drop', tri: 'shear', trap: 'shear', box: 'can', tube: 'can', part: 'updown', off: 'updown', up: 'updown', grow: 'updown', drop: 'updown' }

const side = (x: number, n: number) => [x ? `${x === 1 ? '' : x}x` : '', n ? String(n) : ''].filter(Boolean).join(' + ') || '0'
const byShape = { root: 'rooted', abs: 'apart', under: 'share' }
/** One bracket with something in front of it, one term made of powers, or two brackets. */
const expandKind = (e: string) => (isMono(readLine(e, xNames).parts[0][0]) ? 'rows' : (e.match(/\(/g) ?? []).length === 1 && !/\)\s*(?:\^|²)/.test(e) ? 'reach' : 'tiles')
export const kindFor = (ref: Ref) => (ref.family === 'number' ? byNumber[String(ref.p.k)] : ref.family === 'expand' ? expandKind(String(ref.p.e)) : ref.family === 'turn' ? byShape[(shapeOf(String(ref.p.eq)) as { kind: 'root' }).kind] : ref.family === 'formula' ? byRule[String(ref.p.k)] ?? 'scale' : byFamily[ref.family]!)
export const checkFor = (ref: Ref, seed: number, kind = kindFor(ref)): Check => kinds[kind](seed, ref)
export const allKinds = Object.keys(kinds)
