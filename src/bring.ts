// Turns other people's text into pages: a study guide becomes problems, a pasted answer becomes borrowed lines.
import { tellRef } from './story.ts'
import { mark as bullet, over, questions } from './rows.ts'
import { isName, isPlain, mentions, poly, readLine, same, value } from './math.ts'
import { judgeLine } from './check.ts'
import type { Mark } from './check.ts'
import type { Node } from './math.ts'
import { build, plane, xNames } from './pages.ts'
import { chanceRef } from './chance.ts'
import { numberRef } from './number.ts'
import { shapeOf } from './turn.ts'
import { region } from './unequal.ts'
import type { Page, Ref } from './pages.ts'

import { clock, expressionRef, formulaRef } from './rules.ts'
import { unitsIn } from './units.ts'
export function plain(text: string) {
  return text
    .replace(/\\boxed\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1')
    .replace(/\\(?:begin|end)\s*\{[^{}]*\}|(?<=\S)\s*&\s*(?==)|\\q?quad\b/g, ' ')
    .replace(/\\\\|\\(?:implies|Rightarrow|Longrightarrow|rightarrow|to)\b|[⇒→]/g, '\n')
    .replace(/([\^_])\s*\{\s*([\w+-]+)\s*\}/g, (_, sign, inner) => (sign === '^' && inner.length > 1 ? `^(${inner})` : sign + inner))
    .replace(/\\pi\b/g, 'π')
    .replace(/\\pm\b/g, '±')
    .replace(/\\div\b/g, '÷')
    .replace(/\\leq?\b/g, '≤')
    .replace(/\\geq?\b/g, '≥')
    .replace(/\\degree\b/g, '°')
    .replace(/\\([%$])/g, '$1')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, top: string, bottom: string, i: number, all: string) => over(top.trim(), bottom.trim(), all.slice(0, i)))
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, 'sqrt($1)')
    .replace(/\\(?:cdot|times)/g, '*')
    .replace(/\\(?:text|mathrm)\s*\{([^{}]*)\}/g, ' $1')
    .replace(/\\(sin|cos|tan)/g, '$1')
    .replace(/\\theta/g, 'θ')
    .replace(/\^\\circ|\^\{\\circ\}/g, '°')
    .replace(/\\approx/g, '=')
    // "$3x + 5 = 20$" is maths between two marks. "$48" is money.
    .replace(/(\$\$?)([^$\n]+)\1/g, (all, _, inner: string) => (/[a-z]{3,}|\d\s+to\b/i.test(inner.replace(/sqrt|sin|cos|tan/g, '')) || !/[-+*/=^<>≤≥÷·]|[a-z]/i.test(inner) ? all : ` ${inner} `))
    .replace(/\\[()[\]]|\\[,;! ]|\\left|\\right|\*\*|`|\$(?!\d)|(?<=\d)\$(?!\d)/g, ' ')
}

/** "3.", "(b)" or a dash in front of a problem. The minus of −2x and the 0. of 0.5x are not bullets. */
export type Found = { text: string; ref?: Ref; why?: string }
const n = '(-?\\d+(?:\\.\\d+)?)'
const find = (text: string, ...patterns: string[]) => {
  for (const p of patterns) {
    const m = text.match(new RegExp(p, 'i'))
    if (m) return m.slice(1).map(Number)
  }
}

/** "Complete the square: x² + 6x + 5 = 0" is an equation to solve, and that way of solving it counts. */
const bySquare = (text: string) => (/=/.test(text) ? text.replace(/^\s*(?:solve )?(?:by )?complet(?:e|ing) the square(?: to solve| and solve| for)?\s*[:,]?\s*/i, '') : text)

export function equationRef(all: string): { ref?: Ref; why?: string } {
  const text = bySquare(all)
  const told = tellRef(text)
  if (told) return told
  let eq = text.replace(/[−–]/g, '-').replace(/²/g, '^2').trim()
  // Homework about n, t or y is the same equation. The page gives the letter back when it speaks.
  const letters = [...new Set((eq.replace(/sqrt|sin|cos|tan|abs/gi, '').match(/(?<![a-z])[a-z](?![a-z])/gi) ?? []).map((c) => c.toLowerCase()))]
  const v: Record<string, string> = letters.length === 1 && letters[0] !== 'x' ? { v: letters[0] } : {}
  const joined = text.match(/(?<![a-z])([a-z])(\d)(?![\d.]*[a-z(])/i)
  if (joined && /=/.test(text)) return { why: `Is ${joined[0]} a power or a product? Write ${joined[1]}^${joined[2]} or ${joined[2]}${joined[1]}, and I can take it.` }
  if (letters.length > 1 && /^\s*(?:solve|rearrange|make|express)\b[^=:]*\b(?:for|subject)\b/i.test(text)) return { why: 'I can’t rearrange an equation with two letters yet. Add a second equation and I can check both letters.' }
  if (letters.length > 1) return { why: 'There’s more than one letter in this equation, and I can’t rearrange those yet. If you have a second equation, add it and I’ll check both letters.' }
  if ('v' in v) eq = eq.replace(new RegExp(`(?<![a-z])${letters[0]}(?![a-z])`, 'gi'), 'x')
  try {
    const { parts, rel } = readLine(eq, xNames)
    if (/[<>≤≥]/.test(rel.join(''))) return parts.length === 1 && rel[0].length === 1 ? unequalRef(eq, v, parts[0], rel[0]) : { why: 'I can check inequalities with one sign so far.' }
    if (parts.length !== 1 || parts[0].length !== 2) return { why: 'Needs one equals sign.' }
    if (!mentions(parts[0], 'x')) return { why: 'There’s no letter to solve for.' }
    const turned = shapeOf(eq)
    if (turned) return 'why' in turned ? { why: turned.why } : { ref: { family: 'turn', p: { eq, ...v } } }
    const [l, r] = parts[0].map((s) => poly(s))
    if (!l || !r) return { why: 'I can check linear and quadratic equations so far.' }
    const [a, b, c] = l.map((v, i) => v - r[i])
    if (parts[0].some((n) => isName(n, 'x')) && parts[0].some(isPlain)) return { why: 'This one is already solved.' }
    if (a === 0) return b === 0 ? { why: `x cancels out of this one, and ${c === 0 ? 'the same number is left on both sides' : 'two different numbers are left'}. What does that say about x? I can only check equations with one answer.` } : { ref: { family: 'linear', p: { eq, ...v } } }
    return b * b - 4 * a * c < 0 ? { why: 'This one has no real answer.' } : { ref: { family: 'quadratic', p: { eq, ...v } } }
  } catch (error) {
    return { why: error instanceof Error ? error.message : 'I can’t read this.' }
  }
}

function unequalRef(eq: string, v: Record<string, string>, sides: Node[], rel: string): { ref?: Ref; why?: string } {
  if (!mentions(sides, 'x')) return { why: 'There’s no letter to solve for.' }
  const where = region(sides, rel)
  if (!where) return { why: 'I can check inequalities with x to the first power so far.' }
  if (where === 'any') return { why: 'x cancels out of this one.' }
  if (sides.some((n) => isName(n, 'x')) && sides.some(isPlain)) return { why: 'This one is already solved.' }
  return { ref: { family: 'inequality', p: { eq, ...v } } }
}

/** "The line through (1, 2) and (4, 8)": its slope, or its whole equation. */
function lineRef(text: string): { ref?: Ref; why?: string } | null {
  const points = [...text.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)].map((m) => [Number(m[1]), Number(m[2])])
  if (points.length !== 2 || !/line|slope|gradient|equation/i.test(text) || /distance|midpoint|perpendicular|parallel/i.test(text)) return null
  const [[x1, y1], [x2, y2]] = points
  if (x1 === x2 && y1 === y2) return { why: 'These are two times the same point, so many lines go through it.' }
  if (x1 === x2) return { why: 'This line goes straight up, so it has no slope.' }
  return { ref: { family: 'slope', p: { x1, y1, x2, y2, ...(/slope|gradient|steep/i.test(text) && !/equation|y ?= ?mx/i.test(text) ? { want: 'slope' } : {}) } } }
}

/** "2x + y = 11 and x − y = 1", on one line or two. */
export function systemRef(text: string): { ref?: Ref; why?: string } | null {
  // "3a + 2b = 12 and a − b = −1" is a pair as well, only with letters this page does not have.
  const pair = text.split(/\band\b|[;,\n]/i).filter((t) => /=/.test(t)).map((t) => [...new Set(t.replace(/\b[a-z]{2,}\b/gi, '').match(/[a-z]/gi)?.map((c) => c.toLowerCase()))].sort().join(''))
  if (pair.length === 2 && pair[0].length === 2 && pair[0] === pair[1] && pair[0] !== 'xy') return { why: `I can check pairs of equations in x and y so far. Use x for ${pair[0][0]} and y for ${pair[0][1]}, and I can take it.` }
  const eqs = text.replace(/[−–]/g, '-').split(/\band\b|[,;&]|\n/i).map((t) => t.replace(/^.*?:/, '').replace(/^\s*(solve|find x and y|the system|simultaneous\w*|if|when|given|for x|equations?|of|\s)*/i, '').replace(/[.?]\s*$/, '').trim()).filter((t) => t.includes('='))
  if (eqs.length !== 2 || !eqs.every((t) => /[a-z]/i.test(t)) || !/x/i.test(eqs.join()) || !/y/i.test(eqs.join())) return null
  try {
    const [p, q] = eqs.map(plane)
    if (!p || !q) return { why: 'I can check pairs of straight-line equations in x and y so far.' }
    if ([...p, ...q].some((v) => !Number.isInteger(Number(v.toFixed(9))))) return { why: 'I can check pairs of equations with whole numbers so far.' }
    if ([p, q].some((r) => !r[0] || !r[1])) return { why: 'One of these lines has only one letter, so it can be solved on its own.' }
    if (Math.abs(p[0] * q[1] - q[0] * p[1]) < 1e-9) return { why: 'These two lines never cross at a single point, so there is no one answer.' }
    return { ref: { family: 'system', p: { e1: eqs[0], e2: eqs[1] } } }
  } catch {
    return null
  }
}

/** The unit the homework measures in, when it is not the one the page would use. */
const unitOf = (text: string) => unitsIn(clock(text).replace(/(\d) in (?=(?:the|a|an|front)\b)/gi, '$1 ')).length?.[0] ?? ''
function sentenceRef(text: string): { ref?: Ref; why?: string } | null {
  const found = storyRef(text)
  const [u, own] = [unitOf(text), found?.ref?.family === 'ladder' ? 'm' : 'cm']
  if (found?.ref && (/^(ladder|triangle|right)$/.test(found.ref.family) || (found.ref.family === 'formula' && /^(tri|rect|per|trap|circle|round|box|tube)$/.test(String(found.ref.p.k)))) && u && u !== own) found.ref.p.u = u
  // Homework without a unit gets none invented for it.
  if (found?.ref && !u && /^(right|triangle)$/.test(found.ref.family)) found.ref.p.u = 'units'
  if (found?.ref?.family === 'formula' && !u && /^(tri|rect|per|trap|circle|round|box|tube)$/.test(String(found.ref.p.k))) found.ref.p.u = 'units'
  if (found?.ref && /^(ladder|triangle|right|formula)$/.test(found.ref.family) && (unitsIn(clock(text)).length ?? []).length > 1) return { why: 'The units don’t match. Change them first, so that everything is in the same unit.' }
  const wants = found?.ref && Object.entries(unitsIn(clock(text).replace(/\bin (?=(?:square |cubic )?[a-z]+(?: ?\/ ?| per )?[a-z]*(?:\^?[23]|[²³])? ?[?.]?\s*$)/i, 'in 1 ')))
  const has = unitsIn(clock(text))
  if (wants?.some(([kind, list]) => has[kind] && list.some((u) => !has[kind].includes(u)))) return { why: 'It asks for the answer in another unit than its numbers have. Change the numbers first.' }
  const why = found?.ref && cannot(text, found.ref)
  return why ? { why } : found
}
/** A condition the page would drop makes it a different problem, and a wrong page is worse than none. */
function cannot(text: string, { family, p }: Ref): string | undefined {
  // A bag or a die has already been read number by number.
  if (family === 'chance' || family === 'story' || family === 'number') return
  if (family === 'formula' && p.k === 'fall') text = text.replace(/\bg ?(?:=|is|of) ?9\.8(?!\d)(?: ?m ?\/ ?s(?: ?(?:\^ ?2|²|2))?)?/gi, '')
  const bare = clock(text).replace(/m\/s ?(?:\^ ?2|2|²)/g, 'm/s').replace(/(k?m|cm|mm|ft|in|yd)(?: ?\^ ?|(?=[23]))[23]\b/g, '$1')
  if (family === 'launch') {
    const g = find(bare, `\\bg ?(?:=|is|of) ?${n}`)?.[0]
    if (g && g !== 9.8) p.g = g
    if (/cliff|building|roof|tower|balcony|bridge|window|\bhill|platform|below the horizontal|downward|with (?:drag|air resistance)/i.test(text)) return 'I can check launches from level ground, with no drag, so far.'
    if (!g && /\bmoon\b|\bmars\b|jupiter|venus|planet/i.test(text)) return 'I need the value of g for this place.'
  }
  if (family === 'ladder' && /with the (?:wall|vertical)|slid|slip/i.test(text)) return 'I can check ladders with the angle at the ground so far.'
  if (family === 'triangle' && (/perimeter/i.test(text) || (/\bangles?\b|height|altitude/i.test(text) && !/area/i.test(text)))) return 'I can check the area of this triangle so far.'
  if (family === 'percent' && /another|again|\bthen\b|twice/i.test(text)) return 'I can check one change of price at a time so far.'
  if (family === 'tangent') return
  const used = [...Object.values(p).filter((v) => typeof v === 'number').map(Math.abs), ...(family === 'launch' ? [9.8, 9.81] : family === 'right' ? [90] : [])]
  const left = (bare.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((v) => Number(v.replace(/,/g, ''))).find((v) => !used.includes(v))
  if (left === 0 && p.k === 'accel') return
  return left === undefined ? undefined : `I would not know what to do with the ${left} in this one, so I won’t guess.`
}
function storyRef(text: string): { ref?: Ref; why?: string } | null {
  const plain = numberRef(text)
  if (plain) return plain
  const luck = chanceRef(text)
  if (luck) return luck
  const rule = formulaRef(text)
  if (rule) return rule
  const launch = find(text, `${n} ?m/s[^.]*?${n} ?(?:°|deg)`)
  if (launch && /how far|how high|range|maximum height|distance/i.test(text) && !/how long|time/i.test(text)) return { why: 'I can check the time in the air so far, not the distance or the height.' }
  if (launch && /launch|throw|thrown|kick|fire|leaves|project|ball/i.test(text)) return { ref: { family: 'launch', p: { v: launch[0], angle: launch[1] } } }
  const money = '\\$ ?(\\d+(?:\\.\\d+)?)'
  const rate = '(\\d+(?:\\.\\d+)?) ?(?:%|percent)'
  const late = text.match(new RegExp(`${rate}[^$.]*?${money}`, 'i'))
  const sale = text.match(new RegExp(`${money}[^.]*?${rate}`, 'i')) ?? (late && [late[0], late[2], late[1]])
  if (sale && /before|original|was the price|used to/i.test(text)) {
    const up = /increas|\bris(?:e|es|en|ing)\b|\brose\b|(?:went|goes|gone|going|go) up|rais(?:e|ed|es)\b|\btax\b|\btip\b|gain|\bgr[eo]w|\bmore\b|higher|added|mark-?up|jump|climb/i.test(text)
    const down = /\boff\b|discount|\bsale\b|reduc|decreas|drop|\bf[ea]ll|lost|los(?:e|es|ing)\b|cheaper|\bless\b|lower|\bcut\b|(?:went|goes|gone|going|go) down|mark(?:ed)?-? ?down|shr[aiu]nk/i.test(text)
    if (up === down) return { why: 'I can’t tell if the amount went up or down. Say “10% off” or “10% more”.' }
    const item = text.match(/\b(?:a|an|the) (\w+) (?:costs?|is|sells|now)/i)?.[1] ?? 'item'
    return { ref: { family: 'percent', p: { after: Number(sale[1]), rate: Number(sale[2]), dir: up ? 'up' : 'down', item } } }
  }
  // The length and the angle may be in two sentences. "How far up the wall" is a height, "how far from the wall" is not.
  const ladder = find(text, `${n} ?(?:m|ft|foot|feet|metre|meter)s?\\b(?:(?!\\d).)*ladder(?:(?!\\d).)*?${n} ?(?:°|deg)`, `ladder(?:(?!\\d).)*?${n} ?(?:m|ft|foot|feet|metre|meter)s?\\b(?:(?!\\d).)*?${n} ?(?:°|deg)`)
  if (ladder) return { ref: { family: 'ladder', p: { length: ladder[0], angle: ladder[1], want: /how (?:high|far up)|up the (?:wall|building|side)|height|tall/i.test(text) ? 'top' : /far|foot of|base|bottom|distance/i.test(text) ? 'foot' : 'top' } } }
  // A ladder, a wall and two lengths make a right triangle, with the ladder as its longest side.
  const two = /ladder/i.test(text) && !/°|degree/i.test(text) ? (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number) : []
  if (two.length === 2) {
    if (/how long (?:is|must|should) (?:the|a) ladder|length of the ladder/i.test(text)) return { ref: { family: 'right', p: { a: two[0], b: two[1] } } }
    if (two[0] !== two[1]) return { ref: { family: 'right', p: { a: Math.min(...two), c: Math.max(...two) } } }
  }
  if (/right[- ](?:angled )?triangle|hypotenuse/i.test(text)) {
    if (/area|perimeter|\bangles?\b.*(find|what)|(find|what)[^.?]*\bangles?\b/i.test(text)) return { why: 'I can check the missing side of a right triangle so far, not its area or angles.' }
    const nums = (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
    const long = find(text, `(?:hypotenuse|longest side)\\D{0,24}?${n}`, `${n} ?(?:cm|m|in|ft)?\\s*(?:long )?hypotenuse`)?.[0]
    if (nums.length !== 2) return { why: 'I need exactly two sides of this right triangle.' }
    // "With hypotenuse 13 and leg 5" says which one it is.
    const tight = new RegExp(`(?:hypotenuse|longest side)(?: (?:is|of|measures|equals|length|has (?:a )?length(?: of)?))* ?[:=]? ?\\d|\\d ?(?:cm|m|in|ft)?[- ]?(?:long )?hypotenuse`, 'i').test(text)
    if (long === undefined || !tight && /(find|what|how long|length of)[^.?]*(hypotenuse|longest)/i.test(text) && /legs?|short|sides/i.test(text)) return { ref: { family: 'right', p: { a: nums[0], b: nums[1] } } }
    const leg = nums[0] === long ? nums[1] : nums[0]
    return leg < long ? { ref: { family: 'right', p: { a: leg, c: long } } } : { why: 'The hypotenuse has to be the longest side.' }
  }
  if (/triangle/i.test(text)) {
    const two = find(text, `(?:two|equal)[^.]*?${n}[^.]*?(?:base|third|\\bone\\b|other)[^.\\d]*?${n}`, `base[^.\\d]*?${n}[^.]*?(?:two|equal)[^.\\d]*?(?:sides|legs)[^.\\d]*?${n}`)
    const s = two ? (/(two|equal)[^.]*?\d[^.]*?(base|third|\bone\b|other)/i.test(text) ? [two[0], two[0], two[1]] : [two[1], two[1], two[0]]) : find(text, `${n}\\D{1,14}${n}\\D{1,24}${n}`)
    if (!s) return { why: 'I need all three sides of this triangle.' }
    const [a, b, c] = s
    const [side, base] = a === b ? [a, c] : a === c ? [a, b] : [b, a]
    if ((a === b || b === c || a === c) && base < 2 * side) return { ref: { family: 'triangle', p: { s: side, b: base } } }
    if (2 * Math.max(a, b, c) >= a + b + c) return { why: `Sides of ${a}, ${b} and ${c} can’t meet to make a triangle.` }
    return { why: 'I can check triangles with two equal sides so far.' }
  }
  const tangent = text.match(/tangent[^=]*(?:y|f\(x\)) ?= ?([^,;]*?x[^,;]*?) (?:at|when|where) (?:the point where )?x ?= ?(-?\d+)/i)
  if (tangent) {
    try {
      const q = poly(readLine(tangent[1], xNames).parts[0][0])
      if (q && q[0]) return { ref: { family: 'tangent', p: { a: q[0], b: q[1], c: q[2], x: Number(tangent[2]) } } }
    } catch {
      /* falls through to the honest refusal */
    }
    return { why: 'I can check tangents to parabolas so far.' }
  }
  return null
}

/** "What is x if 3x + 1 = 10?": the longest run of words that is an equation. */
function equationIn(text: string) {
  const words = text.split(/\s+/)
  let best: { ref?: Ref; size: number } | null = null
  for (let i = 0; i < words.length; i++)
    for (let j = words.length; j > i; j--) {
      // "x = 7x + 12 = 0" is not "7x + 12 = 0" with something in front of it.
      if (/[=+\-−*/^]$/.test(words[i - 1] ?? '') || /^[=+\-−*/^]/.test(words[j] ?? '')) continue
      const bit = words.slice(i, j).join(' ').replace(/^[(:,]+|[,.;:?]+$/g, '')
      if (!/[=<>≤≥]/.test(bit) || (best && bit.length <= best.size)) continue
      const { ref } = equationRef(bit)
      if (ref) best = { ref, size: bit.length }
    }
  return best?.ref ? { ref: best.ref } : null
}

/** Every line of a study guide, with the page it became or the reason it did not. */
export function readGuide(text: string): Found[] {
  const out: Found[] = []
  const rows = questions(plain(text)).map((r) => ({ ...r, text: bySquare(r.text) }))
  // Two equations in x and y written under each other are one problem.
  const pair = (t = '') => /=/.test(t) && /(?<![a-z])x(?![a-z])/i.test(t) && /(?<![a-z])y(?![a-z])/i.test(t) && !/tangent|curve|f\(|differentiate/i.test(t) && !/\band\b|;/.test(t)
  for (let i = 0; i + 1 < rows.length; i++) {
    const [a, b] = [rows[i], rows[i + 1]]
    if (!pair(a.text) || !pair(b.text) || /slope|intercept|graph/i.test(a.text + b.text)) continue
    // "Solve the system:" above two numbered equations keeps them together. Without it they are two questions.
    const heading = i > 0 && !/=/.test(rows[i - 1].text) && /system|simultaneous|(?:both|these|the|pair of|two) equations/i.test(rows[i - 1].text)
    if (a.by && b.by && !heading) continue
    rows.splice(heading ? i - 1 : i, heading ? 3 : 2, { text: `${a.text} and ${b.text}`, by: a.by })
  }
  for (const { text: chunk, by } of rows) {
    // A numbered question that cannot be read is listed with a reason, never dropped.
    const item = by === 'number' || by === 'letter'
    const line = chunk.replace(/\s+/g, ' ').trim()
    if (line.length < 5) {
      if (item && /\d/.test(line)) out.push({ text: line, why: 'No equation or figure I can check.' })
      continue
    }
    if (!/\d/.test(line) && !chanceRef(line)?.ref && !/^(?:differentiate|factor|expand|simplify|solve)\b/i.test(line)) {
      // A question without a number is left out, and the student is told so.
      if (/\?$/.test(line) || item || /^(?:find|describe|explain|prove|show|calculate|draw|write|state|list|define|compare|discuss|evaluate|integrate)\b/i.test(line))
        out.push({ text: line, why: /\b(?:sin|cos|tan|ln|log)\b|e\^/i.test(line) ? 'I can check powers of x so far, not sin, cos, logs or e.' : 'There’s nothing to work out here. If it’s from another subject, add your notes and learn them that way.' })
      continue
    }
    // "x² = 9, x > 0" wants one of the two answers, and a page that drops the x > 0 would be wrong.
    const only = /=/.test(line.replace(/[<>]=|=[<>]/g, '')) && line.match(/(?:-?\d+(?:\.\d+)? ?(?:[<>]=?|[≤≥]) ?)?(?<![a-z])[a-z] ?(?:[<>]=?|[≤≥≠∈]|!=) ?-?[\d.π]+[^,;.]*/i)?.[0]
    if (only) {
      out.push({ text: line, why: `This one also says ${only.trim()}. I can’t keep to that yet, so I won’t guess.` })
      continue
    }
    if (/\b(?:slope|gradient|intercept)\b/i.test(line) && /\by\s*=/.test(line) && !/\(\s*-?\d|\bat\s+x\b|tangent|curve|\^|²/i.test(line)) {
      out.push({ text: line, why: 'I can work out a slope from two points so far, not read it off an equation.' })
      continue
    }
    // "If 3x + 5 = 20, what is 6x?" wants one step more than x.
    const wants = line.match(/=[^=]*?\b(?:what is|what's|find|value of)\s+(?:the value of\s+)?((?:\d+ ?\*? ?)?\(?[a-z](?: ?[-+*/^²] ?[\da-z)]+)*)\s*[?.]?$/i)?.[1]
    if (wants && /[a-z]/i.test(wants) && wants.replace(/\s/g, '').length > 1 && !/^[a-z]+$/i.test(wants)) {
      out.push({ text: line, why: `This asks for ${wants}. I can only check the letter on its own so far, so take out the equation and solve that first.` })
      continue
    }
    const story = numberRef(line) ?? tellRef(line) ?? expressionRef(line) ?? lineRef(line.replace(/[−–]/g, '-')) ?? systemRef(line) ?? sentenceRef(line)
    if (story) {
      out.push({ text: line, ...story })
      continue
    }
    const eq = line.replace(/^(solve|find [a-z]|solve for [a-z]|factor and solve)( for [a-z])?( if| when)?\s*[:.]?\s*/i, '').replace(/[.?]$/, '')
    if (!/[=<>≤≥]/.test(eq)) {
      if (item || /[?]|find|solve|calculate|factor|simplif|expand|differentiat|deriv|evaluat|graph|sketch|draw|plot|prove|show that|convert|multiply|divide|subtract|\badd\b|round|estimate|integra|express|determine|work out|write|increase|decrease|explain|describe|identify|compare|classify|\border\b/i.test(line)) out.push({ text: line, why: /\d/.test(line) && line.split(' ').length >= 10 ? 'I can’t turn this story into an equation, and that’s the step worth doing yourself. Type your equation here and I’ll check everything after it.' : 'No equation or figure I can check.' })
      continue
    }
    const whole = equationRef(eq)
    out.push({ text: line, ...(whole.ref || !/is(?:n’t| not) on this page|can(?:’t|not) read/.test(whole.why ?? '') ? whole : (equationIn(eq) ?? whole)) })
  }
  const seen = new Set<string>()
  return out.filter((f) => !seen.has(f.text) && seen.add(f.text)).slice(0, 40).map((f) => {
    const why = f.ref ? impossible(f.ref, f.text) : /call stack/.test(f.why ?? '') ? tooLong : undefined
    return why ? { text: f.text, why } : f
  })
}

const tooLong = 'This one is too long for me to check.'
/** Numbers that cannot happen, such as a circle with no radius or a price that drops by more than all of it. */
function impossible(ref: Ref, text: string): string | undefined {
  if (text.length > 400) return tooLong
  const [k, p] = [String(ref.p.k ?? ''), ref.p]
  const shape = /^(tri|rect|per|trap|circle|round|box|tube)$/.test(k) || /^(triangle|right|ladder)$/.test(ref.family)
  if (ref.family === 'formula' || shape || ref.family === 'launch') {
    if (/(?:^|[\s=(])(?<!\d )[-−](?=\d)/.test(text)) return shape ? 'A length can’t be negative.' : 'I can only check this with positive numbers so far.'
    const zero = Object.entries(p).some(([l, v]) => !/^(k|u|du|tu|want)$/.test(l) && Number(v) === 0)
    if (zero && ref.family !== 'launch' && !(k === 'part' && Number(p.W ?? 1) !== 0)) return shape ? 'With a 0 in it there is no shape left to measure.' : 'With a 0 in it there is nothing to work out here.'
  }
  if (/^(ladder|launch)$/.test(ref.family) && !(Number(p.angle) > 0 && Number(p.angle) < 90)) return 'I can check angles between 0° and 90° here.'
  if (k === 'off' && Number(p.p) >= 100) return 'A price can’t drop by all of it or more.'
  try {
    if (/Infinity|NaN/.test(build(ref).answer)) return 'These numbers don’t lead to an answer.'
  } catch {
    return 'I can’t read this one.'
  }
}

export type Pasted = { text: string; mark: Mark }
/** Pulls the maths out of a pasted answer and marks every line of it. */
/** Plain numbers can be checked without knowing what they stand for: "√3600 = 66" is false in any sentence. */
export function falseSum(text: string): string | undefined {
  const unit = /(?<=[\dπ])\s*(?:[kcm]?m|k?g|N|V|A|Ω|h|hrs?|hours?|s|secs?|seconds?|min(?:ute)?s?|mph|units?|(?:sq(?:uare)?|cubic) \w+)(?:\s*\/\s*(?:h|s|hour|second)|[²³]|\^[23])*(?![a-z\d])/gi
  const sides = text.replace(/[$£€]/g, '').replace(unit, '').replace(/π/g, '(3.14159265)').split(/[=≈]/).map((t) => t.trim().replace(/[.,;:]+$/, ''))
  const worth = sides.map((t) => {
    if (!/\d/.test(t) || /[a-z]/i.test(t.replace(/\b(?:sin|cos|tan|sqrt)/gi, ''))) return
    try {
      const v = [t.replace(/%/g, ''), t.replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)')].map((s) => value(readLine(`0 = ${s}`, []).parts[0][1], {}))
      return v.every(Number.isFinite) ? v : undefined
    } catch {
      return
    }
  })
  const whole = !/[.√/÷πa-z%]/i.test(sides.filter((_, i) => worth[i]).join(' '))
  const close = (a: number, b: number, typed: string) => (whole ? same(a, b, 1e-9) : same(a, b, 0.005) || Math.abs(a - b) <= 1.01 * 10 ** -(typed.match(/\.(\d+)$/)?.[1].length ?? 9))
  for (let i = 1; i < sides.length; i++) {
    const [a, b] = [worth[i - 1], worth[i]]
    if (a && b && !a.some((x) => b.some((y) => close(x, y, sides[i])))) return `${sides[i - 1]} isn’t ${sides[i]}.`.replace(/\(3\.14159265\)/g, 'π')
  }
}

export function readAnswer(page: Page, text: string): { lines: Pasted[]; idea: boolean } {
  const lines: Pasted[] = []
  const done: string[] = []
  const signs = page.ref.family === 'inequality' ? /[=≈<>≤≥]/ : /[=≈]/
  const judged = (bit: string) => judgeLine(page, bit, done, lines.map((l) => l.text), true)
  // A sum that does not add up is wrong wherever it stands, even in a sentence that is not about this problem.
  const sum = (bit: string) => {
    const text = bit.replace(/^[=≈\s]+|[\s.,;:(]+$/g, '')
    const note = falseSum(text)
    if (note) lines.push({ text, mark: { status: 'no', note } })
    return !!note
  }
  const numbers = (t: string) => t.match(/[-−(√\d$][-−+*/×·÷()\d.,^²³√$%°\s]*(?:(?:sin|cos|tan|sqrt|k?m|cm|k?g|s|h)\b[-−+*/×·÷()\d.,^²³√$%°\s/]*)*[=≈][^a-z]*(?:(?:sin|cos|tan|sqrt|k?m|cm|k?g|s|h)\b[^a-z]*)*/i)?.[0].replace(/^[\s=≈]+|[\s.,;:(]+$/g, '')
  const pull = (words: string[]) => {
    if (!signs.test(words.join(' '))) return
    // "The slope at x = 3 is f'(3) = 6" is two statements.
    const is = words.findIndex((w, i) => /^is$/i.test(w) && signs.test(words.slice(0, i).join(' ')) && signs.test(words.slice(i + 1).join(' ')))
    if (is > 0) {
      pull(words.slice(0, is))
      return pull(words.slice(is + 1))
    }
    let best: { text: string; from: number; to: number } | null = null
    // The longest run of words that reads as maths wins, so sentences around an equation fall away.
    for (let i = 0; i < words.length; i++)
      for (let j = Math.min(words.length, i + 40); j > i; j--) {
        const bit = words.slice(i, j).join(' ').replace(/(?:[\s.,;:]|\s(?:or|and|so|which)(?=[\s.,;:]*$))+$/i, '')
        // "At x = 2" must not turn into "= 2".
        if (!signs.test(bit) || (i && /^[=≈<>≤≥]/.test(bit)) || (best && bit.length <= best.text.length)) continue
        if (judged(bit).status !== 'huh') best = { text: bit, from: i, to: j }
      }
    if (!best) {
      // The longest run of numbers and signs, without the words on both sides of it.
      const run = numbers(words.join(' '))
      if (run) sum(run)
      return
    }
    // "x + 2 = 0 or x + 3 = 0, which gives x = −2 or x = −3" holds two lines.
    pull(words.slice(0, best.from))
    // "The area is A = πr²" is kept as "A = πr²".
    let [text, mark] = [best.text, judged(best.text)]
    for (let rest = text; /^[a-z]{2,}[,:]?\s+(?![=<>≤≥])/i.test(rest); ) {
      rest = rest.replace(/^\S+\s+/, '')
      const again = judged(rest)
      if (again.status === mark.status && again.move === mark.move) [text, mark] = [rest, again]
    }
    // A line cut out of the middle of something longer is not the writer's mistake, so it is never called wrong.
    const near = words.slice(Math.max(0, best.from - 3), best.from)
    const prior = near[near.length - 1] ?? ''
    const torn = !/[.,:;]$/.test(prior) && (/^(?:sin|cos|tan|[a-zθ]|of|between|from|by|per)$/i.test(prior) || /[\d=+*/^√₀-₉×·÷(−-]/.test(prior))
    // The first side of a line that was cut on its left is only a piece, unless the cut was at an equals sign.
    const rest = torn && !/[=≈]$/.test(prior) ? text.split(/(?<=[=≈])/).slice(1).join('').trim() : text
    const sound = () => {
      for (const bit of [rest, numbers(rest)]) {
        const again = bit && bit !== text ? judged(bit) : undefined
        if (!again || !/ok|work/.test(again.status)) continue
        lines.push({ text: bit!, mark: again })
        if (again.move) done.push(again.move)
        return true
      }
      return sum(rest)
    }
    const turned = near.some((w) => /^(?:half|thirds?|quarters?|twice|double|triple|times|minus|plus|not|never|avoid|if|suppose|unless|instead|mistake|old|other|per|without|example|let|for|take|using|say|put|plug|pick|choose|substitut\w+|try|trying|test|testing|check|checking|verify|when|would)$/i.test(w))
    // "80% of the original", "t = 0 (launch)" and "x = 2 works because" go on after the part that was read.
    const ends = !/[.,:;]$/.test(words[best.to - 1]) && /^(?:of|[(+*/×·÷^−-]|or$|works?\b|fails?\b|does|won|would|is(?:n|$)(?:.t)?)/i.test(words[best.to] ?? '') && !/^is$/i.test(words[best.to] ?? '')
    if (mark.status === 'no' && (torn || turned || ends) && !sound()) lines.push({ text: words.slice(best.from - (torn ? 1 : turned ? near.length : 0), best.to + (ends ? 1 : 0)).join(' '), mark: { status: 'huh', note: '' } })
    else if (mark.status !== 'huh' && !(mark.status === 'no' && (torn || turned || ends))) {
      lines.push({ text, mark })
      if (mark.move) done.push(mark.move)
    }
    if (!/^[=≈<>≤≥]/.test(words[best.to] ?? '')) pull(words.slice(best.to))
    // "speed = distance ÷ time = 150 ÷ 2.5 = 375": the part after the rule is still a sum.
    else sum(`${text.split(/[=≈]/).pop()} ${words.slice(best.to).join(' ')}`)
  }
  let above = ''
  // "So the missing leg is 24 cm" is a line as well. It is only used when it is true.
  const told = (row: string) => {
    const said = row.match(/([a-z]+)\s+(?:is|equals)\s+(?:about\s+|approximately\s+|roughly\s+|just\s+)?([-−$]?\d[\d.,/]*(?:\s*(?:[kcm]?m|ft|in|k?g|s|N|V|%|km\/h|m\/s|seconds|degrees)(?:²|³|\^[23])?)?)[\s.!]*$/i)
    const mark = said && judged(`${said[1]} = ${said[2]}`)
    if (!mark || (mark.status !== 'ok' && !/already/.test(mark.note))) return
    if (mark.status === 'ok') {
      lines.push({ text: `${said[1]} = ${said[2].replace(/[.,]$/, '')}`, mark })
      if (mark.move) done.push(mark.move)
    }
  }
  // On a page about an expression, an answer has no equals sign: "so the answer is (x + 2)(x + 5)".
  const bare = (row: string) => {
    const words = row.trim().split(/\s+/)
    let best: { text: string; from: number; to: number; mark: Mark } | undefined
    for (let i = 0; i < words.length; i++)
      for (let j = Math.min(words.length, i + 24); j > i; j--) {
        const bit = words.slice(i, j).join(' ').replace(/[\s.,;:✔✓✅*]+$/, '')
        if (bit.length < 5 || bit.length <= (best?.text.length ?? 0) || !/x/i.test(bit) || !/[-−+(]/.test(bit.slice(1))) continue
        const mark = judged(bit)
        if (mark.status !== 'huh') best = { text: bit, from: i, to: j, mark }
      }
    if (!best) return
    const before = words[best.from - 1] ?? ''
    // Part of an expression is not a wrong answer. It has to be offered as the result.
    if (best.mark.status === 'no' && !(best.from ? /:$|^(?:is|are|get|gives?|giving|becomes?|leaves?|have|obtain|to)$/i.test(before) : best.to === words.length)) return
    lines.push({ text: best.text, mark: best.mark })
    if (best.mark.move) done.push(best.mark.move)
  }
  for (const row of plain(text).replace(/\(([^()=]*=[^()]*)\)/g, '\n$1\n').replace(/\be\.\s?g\.,?/gi, 'example').replace(/\bi\.\s?e\.,?/gi, 'so').split(/\n+|(?<=[a-z\d)²])[.;:](?=\s)|,?\s+(?:so|then|therefore|thus|hence|which gives|giving)\s+/i)) {
    // A row that starts with "=" goes on from the row above it.
    if (!(/^\s*[=≈]/.test(row) && sum(`${above.split(/[=≈]/).pop()} ${row.trim()}`))) pull(row.replace(bullet, '').trim().split(/\s+/))
    if (!/[=≈]/.test(row)) (/^(expand|factor)$/.test(page.ref.family) ? bare : told)(row)
    if (row.trim()) above = row
  }
  return { lines: lines.slice(0, 14), idea: /altitude|height from|perpendicular|bisect|component|split|sketch|half the base/i.test(text) }
}
