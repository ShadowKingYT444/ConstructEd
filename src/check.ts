// The marker. It reads a line or a stroke, decides if it is true on this page, and finds which step it takes.
import { meaning } from './glossary.ts'
import { bare, holds, isName, isPlain, mentions, poly, readLine, same, show, Unreadable, value, walk } from './math.ts'
import type { Env, Line, Names, Node } from './math.ts'
import type { Move, Page, Pt } from './pages.ts'
import { evidence, lastSlip } from './prove.ts'
import { judgeWhole } from './whole.ts'
import { inOwn } from './units.ts'
import { judgeUnequal, tryNumber } from './unequal.ts'

/** ok: takes a step. work: true, but no new step. no: false. huh: could not be read. */
export type Mark = { status: 'ok' | 'work' | 'no' | 'huh'; move?: string; note: string; line?: Line; also?: string[]; /** A right sum that fits nothing on the way to the answer. */ loose?: boolean }

/** `done` holds the steps already on the page and `seen` its lines, for steps that depend on what came before. */
/** 453 cm is 4.53 m on a page in metres, and "1 and 3/20" is 1 3/20. */
function plainly(page: Page, raw: string) {
  const { family, p } = page.ref
  const own = ({ ladder: 'm', right: 'cm', triangle: 'cm' } as Record<string, string>)[family]
  let text = raw
    .replace(/[₁₂]/g, (d) => (d === '₁' ? '1' : '2'))
    .replace(/={2,}/g, '=')
    .replace(/^\s*the\s+(?=[a-z])/i, '')
    // "x: 3, y: 2"
    .replace(/(^|[,;]\s*|\band\s+)([a-z])\s*:\s*(?=[-−+.\d])/gi, '$1$2 = ')
    // An x between two brackets with space around it is a times sign.
    .replace(/\)\s+x\s+\(/gi, ')(')
  if (family === 'fraction') {
    const [a, b = 1] = page.answer.replace('−', '-').split('/').map(Number)
    text = text.replace(/^\s*[a-z]\s*=\s*/i, '').replace(/(\d) and (\d+ ?\/ ?\d+)/gi, '$1 $2')
    // 0.91666 is 11/12 with the end cut off instead of rounded.
    text = text.replace(/\d*\.\d{3,}/g, (d) => { const long = 10 ** d.split('.')[1].length; return Math.trunc((a / b) * long + 1e-9) / long === Number(d) ? String(a / b) : d })
  }
  // "5, 12, 13" names all three sides of a right triangle.
  const three = family === 'right' ? text.match(/^\s*\(?\s*(\d+(?:\.\d+)?)\s*[,:–\s-]\s*(\d+(?:\.\d+)?)\s*[,:–\s-]\s*(\d+(?:\.\d+)?)\s*\)?\s*$/)?.slice(1).map(Number) : undefined
  if (three) {
    const left = [Number(p.a), Number(p.b ?? p.c)].reduce((all, n) => { const at = all.indexOf(n); return at < 0 ? all : all.filter((_, i) => i !== at) }, three)
    if (left.length === 1) text = `x = ${left[0]}`
  }
  if (/^(derive|tangent)$/.test(family)) text = text.replace(/^\s*d\s*\/\s*dx\s*=/i, "y' =").replace(/\b([yf]) prime\b/gi, "$1'")
  // "The slope at x = 3 is 2"
  if (/^(derive|tangent)$/.test(family) && p.x !== undefined) text = text.replace(/^\s*(?:slope|gradient|steepness)\s+(?:at|when|where)\s+x\s*=\s*([-−]?[\d.]+)\s*(?:is|=|:)\s*/i, (all, x) => (Number(x.replace('−', '-')) === Number(p.x) ? 'm = ' : all))
  if (family === 'formula') {
    text = text.replace(/^\s*[≈~]\s*(?=[\d$.])/, '')
    if (/^(part|off|up|grow|drop)$/.test(String(p.k))) text = text.replace(/\s*percent\b/gi, '%').replace(/%\s*(?:increase|decrease|rise|drop|more|less|up|down)\s*$/i, '%')
  }
  return own ? inOwn(text, String(p.u ?? own), own) : text
}

/** Only a value, with no sum that leads to it: "x = 4", "60" or "x = 2 or x = 3". */
export const bareAnswer = (line?: Line) => !!line && line.parts.every((q) => q.every((n) => n.k === 'var' || isPlain(n)) && (q.length < 3 || new Set(line.raw.split('=').map((t) => t.trim())).size < 3))

/** Side notes students write that are not lines about x: "D = 64" and "LCD = 12". */
function beside(page: Page, raw: string): Mark | undefined {
  const bottom = raw.match(/^\s*(?:the\s+)?(?:lcd|lcm|(?:(?:lowest|least)\s+)?common\s+(?:bottom|denominator|multiple))(?:\s+(?:of|for)\s+\d+\s*(?:and|,|&)\s*\d+)?\s*(?:=|:|is)?\s*(\d+)\s*$/i)
  if (bottom && page.common) {
    const says = page.common(Number(bottom[1]))
    return says.startsWith('Yes') ? { status: 'work', note: `True. ${says.replace(/^Yes, (.)/, (_, c: string) => c.toUpperCase())}` } : { status: 'no', note: says }
  }
  if (page.ref.family === 'launch' && /^\s*t\s*=\s*0(?:\.0+)?\s*(?:s|sec|seconds)?\s*$/i.test(raw)) return { status: 'work', note: 'True, the ball is on the ground then. That’s the moment it leaves. The question asks when it comes back down.' }
  // "d/dx(2x³) = 6x²" is about one term, not about the whole curve.
  const slope = /^(?:derive|tangent)$/.test(page.ref.family) && raw.match(/^\s*(?:d\s*\/\s*dx\s*(?:\((.+?)\)|\[(.+?)\]|([^=(\[]+?))|\((.+?)\)\s*['’′])\s*=\s*(.+)$/i)
  if (slope) {
    try {
      const piece = slope.slice(1, 5).find(Boolean)!
      const only: Names = [[/^x/i, 'x']]
      const f = readLine(`0 = ${piece}`, only).parts[0][1]
      const says = slope[5].split('=').map((t) => readLine(`0 = ${t}`, only).parts[0][1])
      const spots = [-2.3, -0.7, 0.9, 1.6, 3.1]
      const rate = (x: number) => (value(f, { x: x + 1e-4 }) - value(f, { x: x - 1e-4 })) / 2e-4
      const { e, a, b, c } = page.ref.p
      const curve = readLine(`0 = ${e ?? `(${a})*x^2 + (${b})*x + (${c})`}`, only).parts[0][1]
      const whole = spots.every((x) => same(value(curve, { x }), value(f, { x }), 1e-6))
      if (!whole) return says.every((n) => spots.every((x) => Math.abs(value(n, { x }) - rate(x)) < 1e-4 * (1 + Math.abs(rate(x))))) ? { status: 'work', note: 'True for that piece. The whole derivative needs every term.' } : { status: 'no', note: `Look again at what ${piece.trim()} turns into.` }
    } catch {
      return
    }
  }
  const root = raw.match(/^\s*(?:D|Δ|delta|disc(?:riminant)?\.?|b\s*(?:\^\s*2|²)\s*[-−]\s*4\s*[*·]?\s*a\s*[*·]?\s*c)\s*=\s*(.+)$/i)
  if (!root || page.ref.family !== 'quadratic') return
  try {
    const [l, r] = readLine(String(page.ref.p.eq), page.names).parts[0].map((n) => poly(n)!)
    const [a, b, c] = l.map((v, i) => v - r[i])
    if (/^\s*b\s*(?:\^\s*2|²)\s*[-−]\s*4\s*[*·]?\s*a\s*[*·]?\s*c\s*$/i.test(root[1])) return { status: 'work', note: 'True. Now put the numbers in.' }
    const sums = root[1].split('=').map((t) => readLine(`1 = ${t.replace(/(\d)\s*x\s*(?=[-−(\d])/gi, '$1*')}`, page.names).parts[0][1])
    const worth = sums.map((n) => value(n, {}))
    if (!worth.every(Number.isFinite)) return
    return worth.every((v) => Math.abs(v - (b * b - 4 * a * c)) < 1e-6)
      ? { status: 'work', note: 'True. That’s the number under the root.' }
      : { status: 'no', note: `The number under the root is b² − 4ac, and here a = ${show(a)}, b = ${show(b)} and c = ${show(c)}.` }
  } catch {
    return
  }
}

const doing = '(?:(?:i|we|so|then|and|you)\\s+)*(?:subtract|add|divid|multipl|times|took|take|taking|minus|plus|mov|factor|expand|distribut|simplif|cancel|squar|becaus|since|by|using|from|combin|collect|gather|substitut|plug|put|check|answer|final|step|both sides|same as|open|swap|root|undo)'
/** The maths of a line without what the student wrote next to it, such as "(divide by 3)", ", because I took 5 away" or "so". */
const unremarked = (raw: string) =>
  raw
    .replace(new RegExp(`\\s*[([]\\s*${doing}[^()[\\]]*(?:\\([^()]*\\)[^()]*)*[)\\]]\\s*$`, 'i'), '')
    .replace(new RegExp(`\\s*(?:[,;:|]|--?|–|—|<-+|←)?\\s+${doing}.*$`, 'i'), '')
    .replace(new RegExp(`^\\s*${doing}[^:=]*:\\s*`, 'i'), '')
    .replace(/^\s*(?:(?:so|then|therefore|thus|hence|now|next|which means|that means|this means|this gives|gives|we get|i get|i got)\b[\s,:]*|[∴⇒→]\s*|[=-]+>\s*|(?:step\s*)?\d+\s*[.):]\s+)+/i, '')

export function judgeLine(page: Page, raw: string, done: string[] = [], seen: string[] = [], prose = false): Mark {
  if (raw.length > 400) return { status: 'huh', note: 'That’s too long for one line. Write one step on each line.' }
  // "m = 3, b = −1" is two lines in one.
  const two = page.ref.family === 'slope' ? raw.match(/^\s*([mb])\s*=\s*([-−\d./]+)\s*(?:,|;|\band\b|\s)\s*(?!\1)([mb])\s*=\s*([-−\d./]+)\s*$/i) : null
  if (two) {
    const marks = [judgeLine(page, `${two[1]} = ${two[2]}`, done, seen), judgeLine(page, `${two[3]} = ${two[4]}`, done, seen)]
    return marks.find((m) => m.status === 'no' || m.status === 'huh') ?? marks[two[1].toLowerCase() === 'b' ? 0 : 1]
  }
  // "3/4 = 15/20 and 2/5 = 8/20" is two lines in one, and it is as good as its weaker half.
  const halves = page.common ? raw.split(/\s*(?:\band\b|;|,)\s*/i) : []
  if (halves.length === 2 && halves.every((t) => /\d\s*\/\s*\d+\s*=/.test(t))) {
    const marks = halves.map((t) => judgeLine(page, t, done, seen))
    return marks.find((m) => m.status === 'no' || m.status === 'huh') ?? marks.find((m) => m.status === 'work') ?? marks[0]
  }
  // "3/4 = 3/20" is about one fraction, not about the sum.
  const [top, low, up, down] = (page.common && raw.match(/^\s*(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)\s*\/\s*(\d+)\s*$/)?.slice(1).map(Number)) || []
  if (low && down && top * down !== up * low)
    return { status: 'no', note: down % low === 0 && down !== low ? `${top}/${low} isn’t ${up}/${down}. The bottom was multiplied by ${down / low}, so multiply the top by ${down / low} too.` : `${top}/${low} and ${up}/${down} aren’t equal.` }
  const aside = beside(page, raw)
  if (aside) return aside
  let mark = judge(page, plainly(page, raw), done, seen)
  // "3x = 15 (subtract 5)" is a line with a remark beside it.
  if (!prose && mark.status === 'huh' && /[a-z]{3}/i.test(raw)) {
    const line = unremarked(raw)
    const again = line !== raw && /[=<>≤≥]/.test(line) ? judgeLine(page, line, done, seen) : mark
    if (again.status !== 'huh') return again
  }
  // "4.5 m" on its own answers the question when that is what the page asks for.
  if ((mark.status === 'huh' || (mark.status === 'no' && page.ref.family === 'derive')) && /^\s*[=≈~]?\s*\d+(?:\.\d+)?\s*[a-z²³/]*\s*$/i.test(raw)) {
    const letter = page.moves[page.moves.length - 1].ink.match(/^([a-z]\w*) ?=/i)?.[1]
    const again = letter ? judge(page, plainly(page, `${letter} = ${raw.replace(/[=≈~]/, '')}`), done, seen) : mark
    if (again.status === 'ok') mark = again
  }
  // "48 = 80%" is shorthand. As plain numbers it is not true, so the page says how it was read.
  if (page.ref.family === 'percent' && mark.status === 'ok' && !mark.note) {
    const [, a, b] = raw.replace(/[$\s]/g, '').match(/^(\d+(?:\.\d+)?)%=(\d+(?:\.\d+)?)$/) ?? raw.replace(/[$\s]/g, '').match(/^(\d+(?:\.\d+)?)=(\d+(?:\.\d+)?)%$/)?.map((t, k, all) => (k === 1 ? all[2] : k === 2 ? all[1] : t)) ?? []
    if (a) mark = { ...mark, note: `I read this as: ${a}% of the price before is $${b}.` }
  }
  // "v = 150/2.5 = 60" shows the rule and the answer, so it takes both steps.
  const cut = raw.lastIndexOf('=')
  if (mark.status === 'ok' && cut > 0 && /[=+*·×/÷(^²]|\d\s*[-−]/.test(raw.slice(0, cut))) {
    const first = judgeLine(page, raw.slice(0, cut), done, seen)
    const order = page.moves.map((m) => m.id)
    const also = [first.move, ...(first.also ?? [])].filter((id): id is string => !!id && order.indexOf(id) < order.indexOf(mark.move!))
    if (first.status === 'ok' && also.length) mark = { ...mark, also }
  }
  if (page.say && mark.note) mark = { ...mark, note: page.say(mark.note) }
  return mark.status === 'no' && page.turned ? { ...mark, note: page.turned(raw, mark.note) } : mark
}

/** Made-up values for every letter on the page. Only an empty statement stays true with all of them. */
const anywhere = (page: Page, k: number): Env => Object.fromEntries([...page.names.map(([, n]) => n), 'x'].map((n, i) => [n, k * (i + 1.3) + i * i * 0.17]))

const kinds: Record<string, Record<string, string>> = { triangle: { h: 'length', A: 'area' }, right: { x: 'length' }, ladder: { h: 'length' }, launch: { t: 'time', y: 'speed' } }
const kindOf = (u: string) => (/³|\^3|cubic/.test(u) ? 'volume' : /\/s²/.test(u) ? 'rate' : /\/s/.test(u) ? 'speed' : /²|square|sq/i.test(u) ? 'area' : /^s(ec|$)/i.test(u) ? 'time' : /°|deg/i.test(u) ? 'angle' : 'length')

/** Every number that turns up on the way to the answer: the parts of each line, and what you get from some of them. */
function along(page: Page): number[] {
  const out: number[] = (page.prompt.match(/\d+(?:\.\d+)?/g) ?? []).flatMap((g) => [Number(g), Number(g) ** 2])
  const some = (all: number[]) => all.slice(0, 6).reduce<number[][]>((sets, x) => [...sets, ...sets.map((s) => [...s, x])], [[]]).filter((s) => s.length)
  const env = page.cases.flat()
  /** The pieces a product or a sum is made of. A divisor counts as 1 over itself, a subtracted piece as minus itself. */
  const split = (n: Node, e: Env, ops: string): number[] => {
    const b = bare(n)
    if (b.k !== 'bin' || !ops.includes(b.op)) return [value(b, e)]
    const right = split(b.b, e, ops)
    return [...split(b.a, e, ops), ...(b.op === '/' ? right.map((x) => 1 / x) : b.op === '-' ? right.map((x) => -x) : right)]
  }
  for (const m of page.moves) {
    let line: Line
    try { line = readLine(page.read?.(m.ink) ?? m.ink, page.names, page.units) } catch { continue }
    for (const e of env) for (const side of line.parts.flat()) walk(side, (n) => {
      const b = bare(n)
      out.push(value(b, e))
      if (b.k !== 'bin') return
      if ('*/'.includes(b.op)) for (const s of some(split(b, e, '*/'))) { const x = s.reduce((t, q) => t * q, 1); out.push(x, 1 / x) }
      // 2 · (5 + 8) can also be done as 2 · 5 and 2 · 8.
      if (b.op === '*') for (const [one, other] of [[b.a, b.b], [b.b, b.a]]) for (const t of split(other, e, '+-')) out.push(Math.abs(value(one, e) * t))
      if ('+-'.includes(b.op)) for (const s of some(split(b, e, '+-'))) out.push(Math.abs(s.reduce((t, q) => t + q, 0)))
    })
  }
  // 100% − 20% = 80% on the way to 0.8, and half of the way around for Heron's formula.
  if (/%|percent/i.test(page.prompt)) {
    const given = (page.prompt.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
    for (const p of given) out.push(p / 100, 100 - p, 100 + p, 1 - p / 100, 1 + p / 100, ...given.map((q) => (p / 100) * q))
    // Tenths, halves and quarters are what people build a percent from in their head.
    for (const q of given) out.push(q / 10, q / 20, q / 100, q / 2, q / 4)
  }
  // b², 4ac and what is left of them, for the formula, and the sums and products of the two numbers for factoring.
  if (page.ref.family === 'quadratic') {
    const [l, r] = readLine(String(page.ref.p.eq), page.names, page.units).parts[0]
    const f = (x: number) => value(l, { x }) - value(r, { x })
    const [c, a, b] = [f(0), (f(1) + f(-1)) / 2 - f(0), (f(1) - f(-1)) / 2]
    out.push(a, b, c, -b, b * b, 4 * a, 2 * a, a * c, 4 * a * c, -4 * a * c, b * b - 4 * a * c, Math.sqrt(b * b - 4 * a * c), b / 2, (b / 2) ** 2)
  }
  if (page.ref.family === 'triangle') { const [a, b] = out.filter((_, i) => i === 0 || i === 2); out.push(2 * a + b, a + b / 2, a - b / 2) }
  return out.filter(Number.isFinite)
}

const digits: Record<string, string> = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12' }

function judge(page: Page, raw: string, done: string[], seen: string[]): Mark {
  raw = raw.replace(/(?<![a-z])(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?![a-z])/gi, (w) => digits[w.toLowerCase()])
  if (page.ref.family === 'slope' && /[xy]_?[12](?!\d)/i.test(raw) && /y_?[12]/i.test(raw)) return { status: 'huh', note: 'That’s the rule for any two points. Put the numbers of these two points in.' }
  if (page.ref.family === 'triangle' && /s\s*[-−]\s*a\b/i.test(raw)) return { status: 'huh', note: 'That’s Heron’s formula, and it works here. Put the numbers of this triangle in it, starting with s, half of the way around.' }
  // Many students carry on with "= x² + x − 12" under the line before.
  if (page.whole) raw = raw.replace(/^\s*=\s*/, '')
  let line: Line
  try {
    // h = 4,53 is how much of the world writes 4.53. On a quadratic, x = 2,3 is two answers.
    const said = page.ref.family === 'quadratic' ? raw : raw.replace(/([=≈<>≤≥]\s*[-−]?\d+),(\d{1,2})(?![\d,])/g, '$1.$2')
    line = readLine(page.read?.(said) ?? said, page.names, page.units)
  } catch (error) {
    const said = raw.replace(/\s/g, '').replace(/²/g, '^2')
    if (/4ac/i.test(said)) return { status: 'huh', note: 'That’s the formula for any quadratic. Put this equation’s own numbers in.' }
    const lost = error instanceof Unreadable && error.message.match(/^“([a-z])” is not on this page/i)
    const mine = page.keys.filter((k) => /^[a-z]$/i.test(k))
    if (lost && mine.length && !/a\^2\+b\^2/i.test(said)) return { status: 'huh', note: `“${lost[1]}” isn’t on this page. The ${mine.length > 1 ? 'letters' : 'letter'} here ${mine.length > 1 ? 'are' : 'is'} ${mine.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` }
    if (/a\^2\+b\^2=c\^2|c\^2=a\^2\+b\^2/i.test(said)) return { status: 'huh', note: 'That’s Pythagoras for any right triangle. Put this problem’s own numbers in.' }
    if (error instanceof Unreadable) return { status: 'huh', note: error.message.replace(/^(“[^”]{2,}”) is not on this page\.$/, 'I don’t know what $1 means here. Use numbers and the letters in the problem.') }
    throw error
  }
  if (page.ref.family === 'inequality') return judgeUnequal(page, line, done)
  if (page.whole) return judgeWhole(page, line, done, seen)
  if (line.rel.some((r) => /[<>≤≥]/.test(r))) return { status: 'huh', note: 'This problem is about things that are equal, so use an equals sign.' }
  // "x = 2 or 3" says x = 3 as well, so every number after the first has to be checked too.
  const lead = line.parts[0].length > 1 ? line.parts[0].find((n) => page.names.some(([, x]) => isName(n, x))) : undefined
  const unknown: Node | undefined = lead ?? (line.parts.length > 1 && new Set(page.names.map(([, n]) => n)).size === 1 ? { k: 'var', n: page.names[0][1], s: '' } : undefined)
  if (line.parts.length > 1 && unknown) line = { ...line, parts: line.parts.map((p) => (p.length === 1 && Number.isFinite(value(p[0], {})) ? [unknown, p[0]] : p)) }
  // Angles and sines are nearly always rounded, so 13 sin 67.4 has to count as 12.
  // A long decimal that is worked with further, such as 1.3333 × 60 = 80, was rounded on the way.
  const cut = /\.\d{3,}\s*[*×·/÷]|[*×·/÷]\s*\d*\.\d{3,}/.test(raw) && !/[a-z]/i.test(raw)
  const loose = /sin|cos|tan/i.test(raw) ? Math.max(page.loose, 0.003) : cut ? Math.max(page.loose, 0.0005) : page.loose
  const truth = (sides: Line['parts'][0]) => {
    // (y − 2)/(x − 1) = 3 has no value at the point (1, 2) itself, and is right everywhere else on the line.
    const met = page.cases.filter((all) => {
      const live = all.filter((env) => sides.every((n) => Number.isFinite(value(n, env))))
      return live.length >= Math.min(2, all.length) && live.every((env) => holds(sides, env, loose))
    }).length
    // "x − 2 = 0" may speak for one root. A line that still has an x² in it has to fit both,
    // or (x − 2)(x − 4) = 0 would pass because it shares a root with the real one.
    const curved = page.ref.family === 'quadratic' && sides.map((n) => poly(n)).some((q, _, all) => !q || !all[0] || !same(q[0], all[0][0]))
    // A line that still has its bars has to fit both answers too.
    const barred = page.ref.family === 'turn' && /[|∣]|abs/i.test(raw)
    return curved || barred ? met === page.cases.length : met > 0
  }
  if (line.parts.length > 1 && line.parts.every((p) => p.length === 1)) return { status: 'huh', note: 'Say what each number stands for, with an equals sign.' }
  const claims = line.parts.filter((p) => p.length > 1)
  const move = [...page.moves].reverse().find((m) => m.match?.(line, seen))
  if (claims.length && !claims.every(truth)) {
    if (line.both && page.cases.length === 1 && line.parts.some(truth)) return { status: 'no', line, note: page.figure && page.figure.kind !== 'graph' ? 'It can’t be negative here. Keep the value that makes sense.' : 'Only one of those two signs fits. Which one?' }
    const slip = claims.find((c) => !truth(c))!
    // Setting the curve equal to its tangent is an equation for x, and it is right where they touch.
    if (page.ref.family === 'tangent' && slip.every((n) => poly(n)) && mentions(slip, 'x') && holds(slip, { x: Number(page.ref.p.x) })) return { status: 'work', line, note: `True at x = ${show(Number(page.ref.p.x))}, where the two touch. Kept as working.` }
    // A side of −12 cm squares to the right number, but no length is negative.
    const lone = page.figure && page.figure.kind !== 'graph' && page.figure.kind !== 'points' && slip.length === 2 ? slip.find((n) => page.names.some(([, x]) => isName(n, x))) : undefined
    const other = lone && slip.find((n) => n !== lone)
    if (lone && other && value(other, {}) < 0 && same(value(lone, page.cases[0][0]), -value(other, {}), loose)) return { status: 'no', line, note: 'The size is right, but it can’t be negative here.' }
    const odd = page.odd?.(line)
    if (odd) return { status: 'huh', note: odd }
    const why = lastSlip(slip, page.cases[0][0]) ?? page.trap?.(line) ?? page.wrong?.(line, done, seen)
    const [a, b] = slip.map((n) => value(n, page.cases[0][0]))
    const sums = !claims.some((c) => mentions(c, 'x') || page.names.some(([, n]) => mentions(c, n)))
    return { status: 'no', line, note: why ?? (!Number.isFinite(a) || !Number.isFinite(b) ? 'Something in this line divides by zero, or takes the root of a negative number.' : sums ? `The two sides don’t match: ${show(a)} and ${show(b)}.` : ([evidence(page, slip, claims, done), page.hint?.(line)].filter(Boolean).join(' ') || 'Not true here. With this problem’s real numbers, the two sides come out different.')) }
  }
  // "A = 60 cm" has the right number and the wrong kind of unit.
  for (const c of claims) {
    const kind = Object.entries(kinds[page.ref.family] ?? {}).find(([n]) => c.some((s) => isName(s, n)))?.[1]
    const given = c.find((s) => s.k === 'unit' && isPlain(s))
    if (kind && given?.k === 'unit' && kindOf(given.s) !== kind) return { status: 'huh', note: `The number fits, but ${/^a/.test(kind) ? 'an' : 'a'} ${kind} isn’t measured in ${given.s}.` }
  }
  // h = h is true, and so is 3(x − 4) = 3x − 12, but neither says anything about this problem.
  const hollow = claims.some((c) => page.names.some(([, n]) => mentions(c, n) || mentions(c, 'x')) && [0.37, 1.91, 2.83].every((k) => holds(c, anywhere(page, k))))
  const text = raw.replace(/\s/g, '').toLowerCase().split('=')
  if (text.length > 1 && text.every((t) => t === text[0])) return { status: 'huh', note: 'That’s always true, so it says nothing about this problem.' }
  if (hollow) return { status: 'work', line, note: 'True whatever the numbers are, so it says nothing about this problem yet.' }
  if (!claims.length && !move) {
    const v = value(line.parts[0][0], {})
    const fair = page.bare?.(v)
    if (fair) return { status: 'work', line, note: fair }
    const why = page.trap?.(line)
    if (why) return { status: 'no', line, note: why }
    // Where a bare right answer is taken, a bare wrong one gets its reason.
    const asked = page.moves[page.moves.length - 1].ink.match(/^([A-Za-zρ]+) = /)?.[1]
    const said = page.ref.family === 'formula' && asked && isPlain(line.parts[0][0]) ? judgeLine(page, `${asked} = ${raw}`, done, seen) : undefined
    const given = page.ref.family === 'formula' && Object.entries(page.cases[0][0]).some(([l, x]) => l !== asked && l !== 'pi' && same(x, v))
    if (given && isPlain(line.parts[0][0])) return { status: 'huh', note: 'The problem already gives that number. What do you do with it?' }
    if (said?.status === 'no') return { status: 'huh', note: `If that is the answer: ${said.note}` }
    if (said?.status === 'huh') return said
    // Half a line stays in the box, so the other half can be added.
    if (!Number.isFinite(v)) return { status: 'huh', note: page.half?.(line) ?? 'This is half a line. Add an equals sign and the other side, so there is something to check.' }
    return { status: 'huh', note: `${isPlain(line.parts[0][0]) ? 'A number on its own can’t be checked.' : `That comes to ${show(v)}.`} Say what it stands for, with a letter and an equals sign.` }
  }
  const lost = page.loses?.(line)
  if (lost) return { status: 'no', line, note: lost }
  if (!move) {
    // Sums that are right but answer a different question, such as adding the discount back on.
    const named = page.names.some(([, n]) => mentions(line.parts[0], n))
    const why = named ? undefined : page.trap?.(line)
    if (why) return { status: 'no', line, note: why }
    const w = named || page.whole ? undefined : line.parts[0].map((n) => value(n, {})).find(Number.isFinite)
    const part = page.partly?.(line, done, seen)
    if (part || w === undefined || along(page).some((x) => same(x, w, 0.006))) return { status: 'work', line, note: part ?? 'That’s true. I’ll keep it as working.' }
    const slip = page.stray?.(w)
    if (slip) return { status: 'no', line, note: `The sum is right, but it doesn’t lead to the answer. ${slip}` }
    return { status: 'work', line, loose: true, note: 'The sum is right, but I can’t see yet how it helps here. I’ll keep it as working.' }
  }
  if (done.includes(move.id)) {
    // (−3 ± √65)/4 is exact, so there is no number left to work out.
    const sum = !(page.ref.family === 'quadratic' && page.loose) && line.parts.some((p) => p.some((n) => page.names.some(([, x]) => isName(n, x))) && p.some((n) => Number.isFinite(value(n, {})) && !isPlain(n)))
    const left = page.ref.family === 'system' && ['x', 'y'].filter((l) => mentions(line.parts[0], l))
    const over = move.id === page.moves[page.moves.length - 1].id
    return { status: 'work', line, note: !sum && over ? 'That’s true, and you already have the answer.' : sum ? (/±|\+\/?-/.test(raw) ? 'True. Now work out both numbers, one with + and one with −.' : 'True. Now work it out to one number.') : left && left.length === 1 && !line.parts[0].some((n) => isName(n, left[0])) ? `True. Only ${left[0]} is left in this line, so you can find it from here.` : seen.some((t) => t.replace(/\s/g, '') === raw.replace(/\s/g, '')) ? 'That’s true. You’ve done this step already, so it counts as working.' : 'True, and it’s on the way. It doesn’t finish the next step yet, so I’ll keep it as working.' }
  }
  // 0.33 is close to 1/3, but an equation asks for the number itself.
  const goal = page.cases[0]?.[0]?.x
  if (/^(linear|story|turn)$/.test(page.ref.family) && page.cases.length === 1 && goal !== undefined && move.id === page.moves[page.moves.length - 1].id) {
    const plain = line.parts.flat().filter((n) => isPlain(n)).map((n) => value(n, {}))
    if (plain.length && !plain.some((v) => Math.abs(v - goal) < 1e-6 * Math.max(1, Math.abs(goal)))) return { status: 'huh', note: 'Right, but rounded. Write the exact answer as a fraction, and you’re done.' }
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
  if (!f || f.kind === 'ladder' || f.kind === 'right' || f.kind === 'points') return note('')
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
      return note('That’s a height too, but it cuts the far side into two lengths you don’t know. Is there a corner that splits its side evenly?')
    }
    return between(dir, minus(f.c, f.b)) > 81 ? no('Right angle, yes. It has to start at a corner to be the full height.') : note('')
  }
  if (f.kind === 'launch') {
    const lean = between(dir, [0, 1])
    const touches = [f.tip, f.tail].some((p) => size(minus(start, p)) < 0.16 || size(minus(end, p)) < 0.16)
    if (lean > 80 && touches) return no('That’s the sideways part. Gravity leaves it alone.')
    if (lean > 10) return note('')
    if (!touches) return no('Upright, yes. Join it to the arrow so it shows how much of the arrow points up.')
    if (Math.abs(long - f.tip[1]) > 0.24 * f.tip[1]) return no(`Upright, yes. It is too ${long > f.tip[1] ? 'long' : 'short'} to match the arrow.`)
    const left = Math.abs(start[0]) < f.tip[0] / 2
    return { status: 'ok', move: 'draw', note: '', snap: left ? [[0, 0], [0, f.tip[1]]] : [[f.tip[0], 0], f.tip] }
  }
  if (f.kind !== 'graph') return note('')
  const m = 2 * f.a * f.x + f.b
  const at: Pt = [f.x, f.a * f.x * f.x + f.b * f.x + f.c]
  if (offLine(at, start, end) > 0.45) return no('The line has to pass through the marked point.')
  if (between(dir, [1, m]) > 5) return no('That line cuts through the curve at the point. Lean it until it only touches.')
  const reach = 2.6 / Math.hypot(1, m)
  return { status: 'ok', move: 'draw', note: '', snap: [[at[0] - reach, at[1] - m * reach], [at[0] + reach, at[1] + m * reach]] }
}

/** What a question in the margin is really asking for, and what the answer would cost. */
export type Reply = { say: string; offer?: boolean }
const words: [RegExp, string][] = [
  [/\bsine?\b/i, 'The sine of an angle is the side across from it divided by the longest side of the right triangle.'],
  [/\bcos(ine)?\b/i, 'The cosine of an angle is the side next to it divided by the longest side of the right triangle.'],
  [/\bsolv/i, 'Solving an equation means finding the number that makes it true.'],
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
const shapes = /circle|sphere|cylinder|cone\b|rectangle|pentagon|hexagon|trapez|cube|volume|integral|matrix|vector/
const worlds: Record<string, number> = { moon: 1.62, mars: 3.72, jupiter: 24.8, venus: 8.87 }

/** Finds "13 as the height", "is h 12?" or "why is x not 4", and turns it into a line that can be checked. */
function claimIn(page: Page, q: string) {
  const number = q.match(/(?<![\w.^])-?\d+(?:\.\d+)?(?:\/\d+)?(?![\w^]|\.\d)/)?.[0]
  if (!number || (q.match(/\d+(\.\d+)?/g) ?? []).length > 1) return null
  const name = q.replace(number, ' ').split(/[^a-z'_]+/).find((w) => !/^(a|i|s|as|is|t|m|does|the|it|why|how|because|be|can|by|to|of|that|this|triangle|base|both)$/.test(w) && page.names.some(([p]) => w.match(p)?.[0].length === w.length))
  return { number, name: name ?? (/\b(t|m)\b/.test(q) ? q.match(/\b(t|m)\b/)![0] : undefined) }
}

/** `refused` is the line that is still in the box because it was not true. */
export function answer(page: Page, question: string, lastDone?: string, next?: Move, refused?: { line: string; note: string }, before: string[] = []): Reply {
  question = question.slice(0, 300)
  const asked = question.trim().toLowerCase()
  if (/\bwrong\b|mistake|\berror\b|\bwhy (?:not|isn.?t|is (?:it|that|this) not)\b/.test(asked) && !/\d/.test(asked)) return { say: refused ? `You wrote ${refused.line.replace(/-/g, '−')}. ${refused.note}` : 'Nothing on the page is wrong. A line that isn’t true stays in the box, with the reason under it.' }
  const reply = respond(page, question.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/−/g, '-'), lastDone, next, before)
  return page.say ? { ...reply, say: page.say(reply.say) } : reply
}

/** "Is the radius 5?" and "is 2 and 5 right?" as the line they ask about. */
function guessIn(page: Page, q: string) {
  if (page.common && /^\D*\d+\s*\??$/.test(q)) return
  const it = q.match(/^(?:so )?(?:is|could|would|should) (?:it|this|that|the answer)(?: be| equal| just)? ?=? ?(.*\d.*?)\s*\??$/)?.[1]
  if (it) return page.asks && !/=/.test(it) ? `${page.asks} = ${it}` : it
  const [, name, value] = q.match(/^(?:so )?(?:is|could|would|should) (?:the )?([a-z]+'?)(?: be| equal| just)? ?=? ?([-$√(.]?\d.*?)\s*\??$/) ?? []
  if (name && page.names.some(([p]) => name.match(p)?.[0].length === name.length)) return `${name} = ${value}`
  return q.match(/^(?:is|are) (.*\d.*?) (?:right|correct|ok(?:ay)?|true)\s*\??$/)?.[1]
}

const sayLine = (page: Page, line: string, seen: string[] = []): string | undefined => {
  const mark = judgeLine(page, line, [], seen)
  if (mark.status === 'huh') return
  if (mark.status === 'no') return `No. ${mark.note}`
  return mark.status === 'work' && !/I’ll keep it as working/.test(mark.note) ? mark.note : 'Yes, that is true. Write it as a line to put it on the page.'
}

/** "Is 3x − 12 right?", "is it y = 2x − 6?" and "is it 2 and 3?" get the same check as a line. */
function lineIn(page: Page, q: string): string | undefined {
  const it = (q.match(/^(?:so |and |then )?(?:is|are|does|would|could|can|should) (?:it |this |that |they |the (?:answer|next line|equation|line) )?(?:be |equal )?(.*?)(?:,? (?:right|correct|ok(?:ay)?|true|good|valid|allowed|fine|(?:the|an|one) (?:right |correct )?(?:answers?|line|next line|next step|solutions?)))?\s*\??$/)?.[1] ?? q.match(/^(.*=.*?),? (?:right|correct|ok(?:ay)?|yes)\s*\??$/)?.[1])?.trim()
  if (!it || !/\d/.test(it)) return
  const pair = page.ref.family === 'quadratic' ? it.match(/^(?:x ?= ?)?(-?[\d./]+) (?:and|or) (?:x ?= ?)?(-?[\d./]+)$/) : null
  if (pair) return sayLine(page, `x = ${pair[1]} or x = ${pair[2]}`)
  const left = it.replace(/sqrt|sin|cos|tan|pi|\bor\b|\band\b/g, ' ').match(/[a-z]+/g) ?? []
  if (!left.every((w) => page.names.some(([p]) => w.match(p)?.[0].length === w.length) || /^[xy]$/.test(w))) return
  if (/=/.test(it)) return sayLine(page, it)
  const curve = page.ref.family === 'quadratic'
  if (!/x/.test(it) || !/[-+*/(²^]/.test(it) || !(curve || page.ref.family === 'linear')) return
  // A side without its other side: compare it with what the problem has.
  try {
    const n = readLine(it, page.names).parts[0][0]
    const sides = readLine(String(page.ref.p.eq), page.names).parts[0]
    const [mine, ...own] = [n, ...sides].map((m) => poly(m))
    if (!mine) return
    const at = own.findIndex((m) => m && m.every((v, i) => same(v, mine[i])))
    if (at >= 0) return `Yes, that is the same as the ${at ? 'right' : 'left'} side. Write the whole line, with both sides.`
    if (curve) return own[0] && own[1] && own[0].every((v, i) => same(v - own[1]![i], mine[i])) ? 'Yes, with a 0 on the other side. Write the whole line.' : sayLine(page, `${it} = 0`)
    const side = own.findIndex((m) => m && same(m[1], mine[1]))
    return `No. With x = 2 the ${side > 0 ? 'right' : 'left'} side of the problem is ${show(value(sides[Math.max(0, side)], { x: 2 }))}, and yours is ${show(value(n, { x: 2 }))}.`
  } catch { return }
}

function respond(page: Page, q: string, lastDone?: string, next?: Move, before: string[] = []): Reply {
  if (/^(ok(ay)?|thanks?|thank you|thx|ty|cool|nice|got it|great|yes|yep|no|hi|hey|hello|lol|sure|alright|i see|oh)\b/.test(q) && q.split(/\s+/).length <= 5 && !/how|what|why|\?/.test(q))
    return { say: /thank|thx|\bty\b/.test(q) ? 'You’re welcome!' : /^(hi|hey|hello)\b/.test(q) ? 'Hi! Write a line when you’re ready, or tell me where you’re stuck.' : 'OK. Write your next line when you’re ready.' }
  // A hint is a question back. When it has been asked and didn't help, the next thing to offer is the idea.
  const think = (lead: string): Reply => !next ? { say: 'This page is finished. Take the red away, or start a new problem.' }
    : before.some((t) => t.includes(next.nudge)) ? { say: 'Then I’ll explain it. Press “Tell me the idea”. It counts as borrowed, so you’ll get to try the step alone later.', offer: true }
    : { say: `${lead} ${next.nudge}`, offer: true }
  // What a word means is free. "What is the area?" on a page about an area asks for the answer.
  const word = meaning(q)
  if (word && !(word.the && page.names.some(([p]) => q.replace(/^.*\bthe /, '').match(p)?.index === 0))) {
    const own = (page.first ?? []).concat(page.terms).find(([p]) => p.test(q))?.[1]
    if (!own || word.long || /stands for/.test(own)) return { say: own && !word.long ? `${word.say} ${own}` : word.say }
  }
  if (/^how many (?:hours?|minutes?|seconds?)\b/.test(q) && /hour|minute|second/.test(q.replace(/^how many \w+/, ''))) return { say: 'There are 60 minutes in an hour and 60 seconds in a minute.' }
  // "Is 13 squared 169?" is a sum to check.
  const [, left_, right_] = q.match(/^(?:so )?is (.*\d.*?) (?:equal to |equals |the same as )?(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*\??$/) ?? []
  const sum = left_?.replace(/(?:the )?(?:square )?root of (\d+(?:\.\d+)?)/g, 'sqrt($1)').replace(/ squared/g, '^2').replace(/ cubed/g, '^3').replace(/ times /g, ' * ').replace(/ divided by /g, ' / ').replace(/ plus /g, ' + ').replace(/ minus /g, ' - ')
  if (sum && /[-+*×·÷/^]|sqrt/.test(sum) && !/[a-z]{2,}/.test(sum.replace(/sqrt/g, ''))) {
    const told = sayLine(page, `${sum} = ${right_}`)
    if (told) return { say: told }
  }
  const moved = page.ref.family === 'formula' && /^(grow|drop)$/.test(String(page.ref.p.k)) ? q.match(/^(?:so )?is the (?:change|difference|increase|decrease|rise|drop) (\d+(?:\.\d+)?)\s*\??$/)?.[1] : undefined
  if (moved) return { say: sayLine(page, `${Math.max(page.cases[0][0].W, page.cases[0][0].N)} - ${Math.min(page.cases[0][0].W, page.cases[0][0].N)} = ${moved}`)! }
  // "Is it x² − 12?" is a line with a question mark, so it gets the same check as a line.
  const line = page.whole || page.asks ? guessIn(page, q) : undefined
  if (line) {
    const mark = judgeLine(page, line)
    return { say: mark.status === 'no' ? `No. ${mark.note}` : mark.status === 'huh' || (mark.status === 'work' && !/I’ll keep it as working/.test(mark.note)) ? mark.note : 'Yes, that is true. Write it as a line to put it on the page.' }
  }
  const told = page.whole || page.asks || page.ref.family === 'inequality' ? undefined : lineIn(page, q)
  if (told) return { say: told }
  const first = /\d/.test(q.replace(/90/g, '')) ? undefined : page.first?.find(([p]) => p.test(q))
  if (first) return { say: first[1] }
  if (page.ref.family === 'triangle' && /^is (?:the )?(?:base|bottom)\b/.test(q)) { const n = Number(q.match(/\d+(\.\d+)?/)?.[0]); if (n) return { say: n === Number(page.ref.p.b) ? `Yes, the side of ${n} cm is the base in this picture.` : `No. The base in this picture is the side of ${page.ref.p.b} cm.` } }
  const left = next ? page.moves.length - page.moves.findIndex((m) => m.id === next.id) : 0
  if (/how many (?:more )?(?:steps|lines)|how much (?:is )?left/.test(q) && left > 0) return { say: `${left === 1 ? 'One step is' : `${left} steps are`} left if you take the usual way. A shorter way counts too.` }
  if (/^(?:is|will|can|could) (?:it|x|h|t|the answer|that) (?:be )?(?:an? )?(?:negative|positive|fraction|decimal|whole|bigger|smaller|big|small|zero)/.test(q)) return { say: 'It can be any number that makes the first line true. When you have one, put it back in there and see.' }
  if (page.ref.family === 'quadratic' && /divid\w* .*\bx\b/.test(q)) return { say: 'Only when x can’t be 0. If x could be 0, dividing by it loses an answer.' }
  // "Do I subtract 4?" may always be tried.
  if (/linear|quadratic|system/.test(page.ref.family) && /^(?:so )?(?:should|do|can|could|may|must) (?:i|we|you) (?:first )?(?:add|subtract|take|move|bring)\b/.test(q)) return { say: 'You can always do that, as long as you do the same to both sides. Write the line you get and I’ll check it.' }
  const bottom = page.common && q.match(/^(?:so )?(?:is|could|would|should|can) (?:it|this|that|the (?:common |new |same )?(?:bottom(?: number)?|denominator))(?: be)? ?(\d+)\s*\??$/)?.[1]
  if (bottom) return { say: page.common!(Number(bottom)) }
  const world = Object.keys(worlds).find((w) => q.includes(w))
  if (world && page.figure?.kind === 'launch') {
    const ratio = 9.8 / worlds[world]
    return { say: `On ${world === 'moon' ? 'the Moon' : world[0].toUpperCase() + world.slice(1)} g is ${worlds[world]} m/s². The launch arrow stays the same, and the ball stays up ${show(ratio, 1)} times as long.` }
  }
  if (/what if|happens (if|when)|double|twice/.test(q) && page.figure?.kind === 'launch' && /speed|fast|v\b/.test(q)) return { say: 'Double the launch speed and the upward part doubles too, so the time in the air doubles.' }
  const off = q.match(shapes)?.[0]
  if (off && !page.prompt.toLowerCase().includes(off)) return { say: 'That isn’t part of this problem, and I only answer what I can check here.' }
  const why = /\bwhy\b|how come|reason/.test(q)
  // "should I use sine or cosine?" asks for the decision itself. A question back is free, the decision is a loan.
  if (next && !why && /\b(should|do|can|could|shall) i\b.*\b(or|use|add|subtract|divide|multiply|square)\b|\bwhich\b|^(sin|cos|add|subtract).* or /.test(q) && !/\d/.test(q)) return think('This should help you decide.')
  const fact = page.facts.find(([p]) => p.test(q))?.[1]
  // "is h 12?" and "why can't I use 13 as the height?" are claims, and checking a claim is free.
  const claim = claimIn(page, q)
  if (page.ref.family === 'inequality') {
    const told = q.match(/-? ?\d*\.?\d* ?[a-z]? ?(?:<=|>=|[<>≤≥]) ?-? ?\d*\.?\d* ?[a-z]?(?![a-z])/)?.[0]
    const mark = told && /\d/.test(told) && /[a-z]/.test(told) ? judgeLine(page, told) : null
    if (mark && mark.status !== 'huh') return { say: mark.status === 'no' ? `No. ${mark.note}` : `Yes, ${told!.trim()} is true. Write it as a line to put it on the page.` }
    if (!told && claim?.name && !why && /\b(is|can|could|does|work)/.test(q)) {
      const { ok, says } = tryNumber(page, Number(claim.number))
      return { say: `${ok ? 'That number works.' : 'That number doesn’t work.'} ${says}` }
    }
  }
  // "can I divide by 3 first?" is about a move, not about a value.
  if (claim && !/divid|multipl|\badd|subtract|plug|\bput\b|\bby -?\d/.test(q) && /\b(is|are|be|can|can't|cannot|could|isn't|not|use|equal|equals|right|correct|get|got|answer)\b|=/.test(q) && !/^(what|how)\b/.test(q)) {
    const said = claim.name ? `${claim.name} = ${claim.number}` : claim.number
    let mark = judgeLine(page, said)
    const unknown = [next, page.moves[page.moves.length - 1]].map((m) => m?.ink.match(/^([a-z]\w*) ?=/i)?.[1]).find(Boolean)
    if (!claim.name && mark.status !== 'ok' && unknown) mark = judgeLine(page, `${unknown} = ${claim.number}`)
    if (mark.status === 'work' && /^(True.*[.] |That’s (?:true.*[.] |the edge))/.test(mark.note) && !/already|I’ll keep/.test(mark.note)) return { say: mark.note }
    const yes = mark.status === 'ok' || mark.status === 'work'
    if (yes && !why && !claim.name) {
      // "Is it 12?" may be about a number on the way there, so the reply says which one it is.
      const letters = page.moves.flatMap((m) => m.ink.match(/^([a-z]\w*) ?=/i)?.[1] ?? [])
      const fits = (l?: string) => !!l && /ok|work/.test(judgeLine(page, `${l} = ${claim.number}`).status)
      const on = fits(letters.at(-1)) ? undefined : letters.find(fits)
      if (on) return { say: `${claim.number} is right for ${on}, but it’s not the final answer yet. Write it as a line and it goes on your page.` }
    }
    if (yes && !why) return { say: `Yes, ${claim.name ? said : `${claim.number} fits`}. Write it as a line to put it on the page.` }
    if (yes) return { say: page.moves.find((m) => m.id === mark.move)?.why ?? 'Because it makes the line you started from true.' }
    if (mark.status !== 'huh') {
      const told = mark.note && !/^(Not true|Put your value|Comes to|The two sides)/.test(mark.note) ? mark.note : undefined
      const because = (why ? (fact ?? told) : (told ?? fact)) ?? 'With this problem’s numbers it doesn’t come out true.'
      return { say: why ? because : `No. ${because}` }
    }
  }
  if (/\b(how|can)\b.*\b(know|tell|check|sure|make sure)\b/.test(q)) return { say: /linear|quadratic|turn|system/.test(page.ref.family) ? 'Put your answer back into the problem and work out both sides. If they match, it’s right. You can also write the line here, and I’ll check it.' : 'Write it as a line and press “Check line”. If it isn’t true, I’ll tell you why.' }
  if (/(is|am|are).*(right|correct|true|ok)\b|check/.test(q)) return { say: 'I check every line as you write it. A tick means it’s true. If it isn’t, I’ll tell you why.' }
  if (/^(what('?s| is| are)?|how much is|how many|calculate|work out)\b.*\d/.test(q) && /\d ?(%|percent|[-+*x×·÷/^])|times|plus|minus|squared|cubed|root|decimal|\b(lcm|gcd|gcf|hcf|sin|cos|tan)\b/.test(q) && !(page.whole ? /answer|mean/ : /x ?[-+=]|answer|mean/).test(q)) return { say: 'You can work that out right here. Write it with your result after an equals sign, and I’ll check it.' }
  const asksHow = /formula|\bhow (do|can|should|would|to)\b/.test(q)
  if (!asksHow && !why && /what('?s| is| does| are|s)?\b|mean|define|remind/.test(q)) {
    const term = page.terms.find(([p]) => p.test(q)) ?? words.find(([p]) => p.test(q))
    if (term) return { say: term[1] }
  }
  if (why || /explain|(does|did) (that|this|it) work|\bcan'?t i\b|\bnot\b/.test(q)) {
    if (fact) return { say: fact }
    const m = page.moves.find((x) => x.id === lastDone)
    if (m) return { say: `About “${m.name.toLowerCase()}”: ${m.why}` }
    if (next && !/don'?t (know|get|understand)/.test(q)) return think('Think about this first.')
  }
  // "Just tell me" is a fair thing to ask. It costs a step, and the reply says so.
  if (next && /(give|tell|show) me|\bfor me\b|\banswer\b|^solve/.test(q)) return { say: `OK. Press “${next.ink === 'draw' ? 'Draw it for me' : 'Write it for me'}” and the next line goes on your page in red. Later you’ll do that one step alone, with new numbers.`, offer: true }
  if (/help|hint|stuck|confus|\blost\b|\bhard\b|difficult|no (idea|clue|sense)|don'?t (know|get|understand)|idk/.test(q)) return think('No problem, let’s slow down.')
  if (/how (do|can|should|would|to)|next|first|what (do|should|now)|solve|start|begin|explain|formula/.test(q)) return think('Start with this.')
  if (fact) return { say: fact }
  if (next && page.terms.some(([p]) => p.test(q))) return think('Think about this first.')
  return { say: 'I’m not sure about that one, and I’d rather not guess. Ask me about this step, or about a line on your page.', offer: true }
}
