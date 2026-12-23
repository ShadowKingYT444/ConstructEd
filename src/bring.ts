// Turns other people's text into pages: a study guide becomes problems, a pasted answer becomes borrowed lines.
import { isName, isPlain, mentions, poly, readLine } from './math.ts'
import { judgeLine } from './check.ts'
import type { Mark } from './check.ts'
import { xNames } from './pages.ts'
import type { Page, Ref } from './pages.ts'

export function plain(text: string) {
  return text
    .replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, 'sqrt($1)')
    .replace(/\\(?:cdot|times)/g, '*')
    .replace(/\\(?:text|mathrm)\s*\{([^{}]*)\}/g, ' $1')
    .replace(/\\(sin|cos|tan)/g, '$1')
    .replace(/\\theta/g, 'θ')
    .replace(/\^\\circ|\^\{\\circ\}/g, '°')
    .replace(/\\approx/g, '=')
    .replace(/\\[()[\]]|\\[,;! ]|\\left|\\right|\*\*|`|\$(?!\d)|(?<=\d)\$(?!\d)/g, ' ')
}

export type Found = { text: string; ref?: Ref; why?: string }
const n = '(-?\\d+(?:\\.\\d+)?)'
const find = (text: string, ...patterns: string[]) => {
  for (const p of patterns) {
    const m = text.match(new RegExp(p, 'i'))
    if (m) return m.slice(1).map(Number)
  }
}

export function equationRef(text: string): { ref?: Ref; why?: string } {
  const eq = text.replace(/[−–]/g, '-').replace(/²/g, '^2').trim()
  try {
    const { parts } = readLine(eq, xNames)
    if (parts.length !== 1 || parts[0].length !== 2) return { why: 'Needs one equals sign.' }
    if (!mentions(parts[0], 'x')) return { why: 'There is no x to solve for.' }
    const [l, r] = parts[0].map((s) => poly(s))
    if (!l || !r) return { why: 'I can check linear and quadratic equations so far.' }
    const [a, b, c] = l.map((v, i) => v - r[i])
    if (parts[0].some((n) => isName(n, 'x')) && parts[0].some(isPlain)) return { why: 'This one is already solved.' }
    if (a === 0) return b === 0 ? { why: 'x cancels out of this one.' } : { ref: { family: 'linear', p: { eq } } }
    return b * b - 4 * a * c < 0 ? { why: 'This one has no real answer.' } : { ref: { family: 'quadratic', p: { eq } } }
  } catch (error) {
    return { why: error instanceof Error ? error.message : 'I cannot read this.' }
  }
}

function sentenceRef(text: string): { ref?: Ref; why?: string } | null {
  const launch = find(text, `${n} ?m/s[^.]*?${n} ?(?:°|deg)`)
  if (launch && /how far|how high|range|maximum height|distance/i.test(text) && !/how long|time/i.test(text)) return { why: 'I can check the time in the air so far, not the distance or the height.' }
  if (launch && /launch|throw|thrown|kick|fire|leaves|project|ball/i.test(text)) return { ref: { family: 'launch', p: { v: launch[0], angle: launch[1] } } }
  const sale = text.match(/\$ ?(\d+(?:\.\d+)?)[^.]*?(\d+(?:\.\d+)?) ?%/)
  if (sale && /before|original|was the price/i.test(text)) {
    const up = /increas|rise|rose|went up|raised|tax|tip/i.test(text)
    const item = text.match(/\b(?:a|an|the) (\w+) (?:costs?|is|sells|now)/i)?.[1] ?? 'item'
    return { ref: { family: 'percent', p: { after: Number(sale[1]), rate: Number(sale[2]), dir: up ? 'up' : 'down', item } } }
  }
  const ladder = find(text, `${n} ?(?:m|ft|foot|feet|metre|meter)[^.]*ladder[^.]*?${n} ?(?:°|deg)`, `ladder[^.]*?${n} ?(?:m|ft|foot|feet)[^.]*?${n} ?(?:°|deg)`)
  if (ladder) return { ref: { family: 'ladder', p: { length: ladder[0], angle: ladder[1], want: /far|foot of|base/i.test(text) ? 'foot' : 'top' } } }
  if (/triangle/i.test(text)) {
    const two = find(text, `two[^.]*?${n}[^.]*?(?:base|third)[^.\\d]*?${n}`, `base[^.\\d]*?${n}[^.]*?(?:two|equal)[^.\\d]*?(?:sides|legs)[^.\\d]*?${n}`)
    const s = two ? (/two[^.]*?\d[^.]*?(base|third)/i.test(text) ? [two[0], two[0], two[1]] : [two[1], two[1], two[0]]) : find(text, `${n}\\D{1,14}${n}\\D{1,24}${n}`)
    if (!s) return { why: 'I need all three sides of this triangle.' }
    const [a, b, c] = s
    const [side, base] = a === b ? [a, c] : a === c ? [a, b] : [b, a]
    if ((a === b || b === c || a === c) && base < 2 * side) return { ref: { family: 'triangle', p: { s: side, b: base } } }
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

/** Every line of a study guide, with the page it became or the reason it did not. */
export function readGuide(text: string): Found[] {
  const out: Found[] = []
  for (const chunk of plain(text).split(/\n+|(?<=[.?!])\s+(?=\(?\d+[.)]\s)/)) {
    const line = chunk.replace(/^\s*(?:\(?\d+[.)]|[-•*]|[a-h][.)])\s*/i, '').replace(/\s+/g, ' ').trim()
    if (line.length < 5 || !/\d/.test(line)) continue
    const story = sentenceRef(line)
    if (story) {
      out.push({ text: line, ...story })
      continue
    }
    const eq = line.replace(/^(solve|find x|solve for x|factor and solve)( for x)?( if| when)?\s*[:.]?\s*/i, '').replace(/[.?]$/, '')
    if (!eq.includes('=')) {
      if (/[?]|find|solve|calculate/i.test(line)) out.push({ text: line, why: 'No equation or figure I can check.' })
      continue
    }
    out.push({ text: line, ...equationRef(eq) })
  }
  const seen = new Set<string>()
  return out.filter((f) => !seen.has(f.text) && seen.add(f.text)).slice(0, 40)
}

export type Pasted = { text: string; mark: Mark }
/** Pulls the maths out of a pasted answer and marks every line of it. */
export function readAnswer(page: Page, text: string): { lines: Pasted[]; idea: boolean } {
  const lines: Pasted[] = []
  const done: string[] = []
  for (const row of plain(text).split(/\n+|(?<=[a-z\d)²])[.;:](?=\s)/i)) {
    if (!row.includes('=')) continue
    const words = row.replace(/^\s*(?:\d+[.)]|[-•*#]+)\s*/, '').trim().split(/\s+/)
    let best: Pasted | null = null
    // The longest run of words that reads as maths wins, so sentences around an equation fall away.
    for (let i = 0; i < words.length; i++)
      for (let j = words.length; j > i; j--) {
        const bit = words.slice(i, j).join(' ').replace(/[.,;:]$/, '')
        if (!bit.includes('=') || (best && bit.length <= best.text.length)) continue
        const mark = judgeLine(page, bit, done)
        if (mark.status !== 'huh') best = { text: bit, mark }
      }
    if (best) {
      lines.push(best)
      if (best.mark.move) done.push(best.mark.move)
    }
  }
  return { lines: lines.slice(0, 14), idea: /altitude|height from|perpendicular|bisect|component|split|sketch|half the base/i.test(text) }
}
