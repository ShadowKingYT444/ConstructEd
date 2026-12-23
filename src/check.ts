// The marker. It reads a line or a stroke, decides if it is true on this page, and finds which step it takes.
import { holds, isName, isPlain, mentions, poly, readLine, same, show, Unreadable, value } from './math.ts'
import type { Line } from './math.ts'
import type { Page, Pt } from './pages.ts'

/** ok: takes a step. work: true, but no new step. no: false. huh: could not be read. */
export type Mark = { status: 'ok' | 'work' | 'no' | 'huh'; move?: string; note: string; line?: Line }

export function judgeLine(page: Page, raw: string, done: string[] = []): Mark {
  let line: Line
  try {
    line = readLine(page.read?.(raw) ?? raw, page.names, page.units)
  } catch (error) {
    if (error instanceof Unreadable) return { status: 'huh', note: error.message }
    throw error
  }
  // Angles and sines are nearly always rounded, so 13 sin 67.4 has to count as 12.
  const loose = /sin|cos|tan/i.test(raw) ? Math.max(page.loose, 0.003) : page.loose
  const truth = (sides: Line['parts'][0]) => {
    const met = page.cases.filter((all) => all.every((env) => holds(sides, env, loose))).length
    // "x − 2 = 0" may speak for one root. A line that still has an x² in it has to fit both,
    // or (x − 2)(x − 4) = 0 would pass because it shares a root with the real one.
    const curved = page.ref.family === 'quadratic' && sides.map((n) => poly(n)).some((q, _, all) => !q || !all[0] || !same(q[0], all[0][0]))
    return curved ? met === page.cases.length : met > 0
  }
  // "h = ±12" on a page where only one sign makes sense keeps the sign that does.
  if (line.both && page.cases.length === 1 && line.parts.some(truth)) line = { ...line, parts: line.parts.filter(truth) }
  const claims = line.parts.filter((p) => p.length > 1)
  const move = [...page.moves].reverse().find((m) => m.match?.(line))
  if (claims.length && !claims.every(truth)) {
    const why = page.trap?.(line) ?? page.wrong?.(line)
    const [a, b] = claims.find((c) => !truth(c))!.map((n) => value(n, page.cases[0][0]))
    const sums = !claims.some((c) => mentions(c, 'x') || page.names.some(([, n]) => mentions(c, n)))
    return { status: 'no', line, note: why ?? (sums ? `The two sides do not match: ${show(a)} and ${show(b)}.` : 'Not true here. With this problem’s real numbers, the two sides come out different.') }
  }
  if (claims.length && page.names.length === 1) {
    const [, n] = page.names[0]
    if (claims.every((c) => mentions(c, n) && [0.37, 5.21, -8.4].every((x) => holds(c, { [n]: x }))))
      return { status: 'work', line, note: `True for every ${n}, so it does not narrow anything down.` }
  }
  if (!claims.length && !move) {
    const why = page.trap?.(line)
    if (why) return { status: 'no', line, note: why }
    const v = value(line.parts[0][0], {})
    return { status: 'work', line, note: Number.isFinite(v) ? `Comes to ${show(v)}. Say what it stands for to use it.` : 'Kept as a note. Add an equals sign to have it checked.' }
  }
  if (!move) {
    // Sums that are right but answer a different question, such as adding the discount back on.
    const why = page.names.some(([, n]) => mentions(line.parts[0], n)) ? undefined : page.trap?.(line)
    return why ? { status: 'no', line, note: why } : { status: 'work', line, note: page.partly?.(line) ?? 'True. Kept as working.' }
  }
  if (done.includes(move.id)) {
    const sum = line.parts.some((p) => p.some((n) => page.names.some(([, x]) => isName(n, x))) && p.some((n) => Number.isFinite(value(n, {})) && !isPlain(n)))
    return { status: 'work', line, note: sum ? 'True. Now work it out to one number.' : 'True, and that step is already on the page.' }
  }
  return { status: 'ok', line, move: move.id, note: '' }
}

const minus = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]]
const size = (a: Pt) => Math.hypot(a[0], a[1])
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1]
const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0]
/** Angle between two lines, 0 to 90 degrees. */
const between = (a: Pt, b: Pt) => (Math.acos(Math.min(1, Math.abs(dot(a, b)) / (size(a) * size(b)))) * 180) / Math.PI
const offLine = (p: Pt, a: Pt, b: Pt) => Math.abs(cross(minus(b, a), minus(p, a))) / size(minus(b, a))

export type Stroke = Mark & { snap?: [Pt, Pt] }

export function judgeStroke(page: Page, pts: Pt[]): Stroke {
  const f = page.figure
  const start = pts[0]
  const end = pts[pts.length - 1]
  const dir = minus(end, start)
  const long = size(dir)
  const note = (text: string): Stroke => ({ status: 'work', note: text })
  const no = (text: string): Stroke => ({ status: 'no', note: text })
  if (!f || f.kind === 'ladder') return note('')
  const scale = f.kind === 'triangle' ? Math.max(f.side, f.base) : f.kind === 'launch' ? 1 : 6
  if (long < scale * 0.12) return note('')
  if (Math.max(...pts.map((p) => offLine(p, start, end))) > long * 0.16) return note('')
  if (f.kind === 'triangle') {
    const near = scale * 0.13
    const corners: [string, Pt, Pt, Pt][] = [['top', f.a, f.b, f.c], ['left', f.b, f.c, f.a], ['right', f.c, f.a, f.b]]
    for (const [which, corner, p, q] of corners) {
      const [from, to] = size(minus(start, corner)) < size(minus(end, corner)) ? [start, end] : [end, start]
      if (size(minus(from, corner)) > near) continue
      if (size(minus(to, p)) < near * 0.8 || size(minus(to, q)) < near * 0.8) return note('That side is already there.')
      if (offLine(to, p, q) > near) return note(which === 'top' ? 'That line stops before it reaches the far side.' : '')
      const angle = between(dir, minus(q, p))
      if (angle < 81) return no(`That line meets the side at about ${Math.round(angle)}°. What angle does area need?`)
      if (which === 'top') return { status: 'ok', move: 'draw', note: '', snap: [f.a, f.foot] }
      return note('That is a height too, but it cuts the far side into two lengths you do not know. Is there a corner that splits its side evenly?')
    }
    return between(dir, minus(f.c, f.b)) > 81 ? no('Right angle, yes. It has to start at a corner to be the full height.') : note('')
  }
  if (f.kind === 'launch') {
    const lean = between(dir, [0, 1])
    const touches = [f.tip, f.tail].some((p) => size(minus(start, p)) < 0.16 || size(minus(end, p)) < 0.16)
    if (lean > 80 && touches) return no('That is the sideways part. Gravity leaves it alone.')
    if (lean > 10) return note('')
    if (!touches) return no('Upright, yes. Join it to the arrow so it shows how much of the arrow points up.')
    if (Math.abs(long - f.tip[1]) > 0.24 * f.tip[1]) return no(`Upright, yes. It is too ${long > f.tip[1] ? 'long' : 'short'} to match the arrow.`)
    const left = Math.abs(start[0]) < f.tip[0] / 2
    return { status: 'ok', move: 'draw', note: '', snap: left ? [[0, 0], [0, f.tip[1]]] : [[f.tip[0], 0], f.tip] }
  }
  const m = 2 * f.a * f.x + f.b
  const at: Pt = [f.x, f.a * f.x * f.x + f.b * f.x + f.c]
  if (offLine(at, start, end) > 0.45) return no('The line has to pass through the marked point.')
  if (between(dir, [1, m]) > 9) return no('That line cuts through the curve at the point. Lean it until it only touches.')
  const reach = 2.6 / Math.hypot(1, m)
  return { status: 'ok', move: 'draw', note: '', snap: [[at[0] - reach, at[1] - m * reach], [at[0] + reach, at[1] + m * reach]] }
}

/** What a question in the margin is really asking for, and what the answer would cost. */
export type Reply = { say: string; offer?: boolean }
const words: [RegExp, string][] = [
  [/\bsine?\b/i, 'The sine of an angle is the side across from it divided by the longest side of the right triangle.'],
  [/\bcos(ine)?\b/i, 'The cosine of an angle is the side next to it divided by the longest side of the right triangle.'],
  [/right angle/i, 'A right angle is a square corner, 90°.'],
  [/pythag/i, 'Pythagoras: in a right triangle, the squares of the two short sides add up to the square of the longest.'],
  [/equation/i, 'An equation says that two things are equal. You may do the same thing to both sides.'],
  [/hypotenuse/i, 'The hypotenuse is the longest side of a right triangle, across from the right angle.'],
  [/derivative/i, 'The derivative of a curve tells you how steep the curve is at each x.'],
  [/tangent/i, 'A tangent touches a curve at one point and has the same steepness there.'],
  [/coefficient/i, 'A coefficient is the number multiplying a letter. In 5x it is 5.'],
  [/factor/i, 'Factoring writes something as a product, such as 12 = 3 · 4.'],
  [/component/i, 'A component is the part of an arrow that points along one direction.'],
  [/\bdrag\b/i, 'Drag is the push of the air against something moving through it. This page ignores it.'],
  [/isosceles/i, 'An isosceles triangle has two equal sides.'],
]
const worlds: Record<string, number> = { moon: 1.62, mars: 3.72, jupiter: 24.8, venus: 8.87 }

export function answer(page: Page, question: string, lastDone?: string): Reply {
  const q = question.trim().toLowerCase()
  if (/^(ok(ay)?|thanks?|thank you|thx|ty|cool|nice|got it|great|yes|yep|no|hi|hey|hello|lol|sure|alright|i see|oh)\b/.test(q) && q.split(/\s+/).length <= 5 && !/how|what|why|\?/.test(q))
    return { say: 'You are welcome. Nothing borrowed.' }
  const world = Object.keys(worlds).find((w) => q.includes(w))
  if (world && page.figure?.kind === 'launch') {
    const ratio = 9.8 / worlds[world]
    return { say: `On ${world === 'moon' ? 'the Moon' : world[0].toUpperCase() + world.slice(1)} g is ${worlds[world]} m/s². The launch arrow stays the same, and the ball stays up ${show(ratio, 1)} times as long.` }
  }
  if (/what if|happens (if|when)|double|twice/.test(q) && page.figure?.kind === 'launch' && /speed|fast|v\b/.test(q)) return { say: 'Double the launch speed and the upward part doubles too, so the time in the air doubles.' }
  // "is h 12?" is a claim, and checking a claim is free.
  const claim = question.trim().match(/^is (?:the )?([\w']+) (?:equal to |= ?)?(-?[\d./]+)\s*\??$/i)
  if (claim) {
    const mark = judgeLine(page, `${claim[1]} = ${claim[2]}`)
    if (mark.status !== 'huh') return { say: mark.status === 'no' ? `No. ${mark.note}` : `Yes. ${claim[1]} = ${claim[2]} is true here.` }
  }
  if (/(is|am|are).*(right|correct|true|ok)\b|check/.test(q)) return { say: 'Every line gets checked as you write it. A tick means it is true. A question mark means it is not.' }
  if (/what('?s| is| does| are|s)\b|mean|define|remind/.test(q)) {
    const term = page.terms.find(([p]) => p.test(q)) ?? words.find(([p]) => p.test(q))
    if (term) return { say: term[1] }
  }
  if (/^why\b|how come|explain|(does|did) (that|this|it) work/.test(q)) {
    const m = page.moves.find((x) => x.id === lastDone)
    return m ? { say: `About “${m.name.toLowerCase()}”: ${m.why}` } : { say: 'Write a line first, then ask why it works.' }
  }
  if (/help|hint|stuck|how (do|can|should|would)|next|what (do|should|now)|don'?t (know|get|understand)|idk|solve|answer|show me|start|explain|formula/.test(q))
    return { say: 'I can help with this step. Pick how much, and it goes on your loan card.', offer: true }
  return { say: 'I cannot answer that one reliably, so I will not guess. I can help with the next step, or explain a line you wrote.', offer: true }
}
