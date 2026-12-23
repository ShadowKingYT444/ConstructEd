/** Cuts a pasted worksheet into questions: joins broken lines, splits shared rows and hands each item the instruction above it. */
export type Row = { text: string; by: string }

export const mark = /^\s*(?:(?:q|question|problem|exercise|ex)\.?\s*(\d{1,2})\s*[.):-]*\s*|\(?(\d{1,2})[.)](?!\d)\s*|\(?((?:x|ix|iv|v?i{1,3}|v))[.)]\s+|\(?([a-h])[.)]\s*|(•)\s*|(#+)\s*|([-*]+)\s+)/i
const verb = /^(?:please\s+)?(?:solve|factori[sz]e|factor|expand|multiply|simplify|differentiate|find|calculate|compute|work out|evaluate|determine|add|subtract|divide|write|give|state|use|convert|round|graph|sketch|draw|plot|complete|estimate|identify|rewrite|express|integrate|order|compare|check|name|label)\b/i
const asks = /\b(?:solve|factori[sz]e|factor|expand|simplify|differentiate|find|calculate|compute|work out|evaluate|determine|what|how|which|where|when)\b|\?/i
const words = (t: string) => t.match(/[a-z]{2,}/gi)?.length ?? 0

type Line = { by: string; body: string }

function read(raw: string): Line {
  const m = raw.match(mark)
  if (!m) return { by: '', body: raw.trim() }
  return { by: m[1] || m[2] ? 'number' : m[3] || m[4] ? 'letter' : m[6] ? '' : 'dot', body: raw.slice(m[0].length).trim() }
}

const many = /\b(?:each|every|following|these|all)\b/i
const back = /\b(?:it|its|they|their|he|she|his|her|this|that)\b/i

/** Says if a row carries on with the question above it. */
function goesOn(above: string, row: string): boolean {
  const { by, body } = read(above)
  if (mark.test(row) || /=/.test(row)) return false
  // A PDF breaks a sentence in the middle: "… in 2.5 / hours. Find its / speed."
  const open = words(above) >= 2 && !/[.?!:;]\s*$/.test(above) && !(verb.test(body) && !/\d/.test(above))
  if (open && (/^\s*[a-z]{2,}/.test(row) || (/^\s*[$\d(]/.test(row) && words(row) >= 2))) return true
  // "A ladder 5 m long leans on a wall. / How high does it reach?" is one question on two lines.
  if (words(body) < 4 || /=/.test(body) || !/\d/.test(body) || many.test(row)) return false
  if (!asks.test(body) && asks.test(row) && (!/\d/.test(row) || back.test(row))) return true
  return by === 'number' && !(asks.test(body) && verb.test(row)) && /[.?!]\s*$/.test(row) && words(row) >= 4
}

function unwrap(rows: string[]) {
  const out: string[] = []
  for (const row of rows) {
    const above = out[out.length - 1]
    if (above && goesOn(above, row)) out[out.length - 1] = `${above.trimEnd()} ${row.trim()}`
    else out.push(row)
  }
  return out
}

/** A fraction on one line, with brackets only where they are needed. "2" before "1/2" is two and a half, not 21/2. */
export const over = (top: string, bottom: string, before = '') => /^d[a-z]?$/.test(top) && /^d[a-z]$/.test(bottom) ? `${top}/${bottom}` : `${/\d$/.test(before) && /^\d/.test(top) ? ' ' : /[a-z)]$/i.test(before) ? '·' : ''}${/^[\d.]*[a-z]?$/i.test(top) ? top : `(${top})`}/${/^(?:[\d.]+|[a-z])$/i.test(bottom) ? bottom : `(${bottom})`}`

type Piece = { str: string; x: number; y: number; tall: number; end: number; gap: string }
/** The printed lines of a PDF page. A raised digit is a power, a number over a number is a fraction, and a wide gap is the next column. */
export function printed(items: { str: string; transform: number[]; width: number }[]): string {
  const bits: Piece[] = []
  let gap = ''
  for (const { str, transform, width } of items) {
    // A PDF fills the room between two columns with one very wide space, so blanks have no width here.
    if (!str.trim()) gap ||= str && ' '
    else {
      bits.push({ str: str.normalize('NFKC'), x: transform[4], y: transform[5], tall: Math.abs(transform[3]) || 10, end: transform[4] + width, gap })
      gap = ''
    }
  }
  const level = (from: number) => {
    let to = from
    while (bits[to + 1] && Math.abs(bits[to + 1].y - bits[from].y) < 0.5 && bits[to + 1].x >= bits[to].end - 1 && bits[to + 1].x - bits[to].end < bits[from].tall) to++
    return to
  }
  let [text, y, end]: [string, number | null, number] = ['', null, 0]
  for (let i = 0; i < bits.length; i++) {
    const { str, x, y: at, tall, gap: space } = bits[i]
    const a = level(i)
    const b = bits[a + 1] ? level(a + 1) : a
    if (b > a) {
      const [top, low] = [bits.slice(i, a + 1), bits.slice(a + 1, b + 1)]
      const line: number | undefined = y !== null && Math.abs(at - y) < tall * 1.6 && x - end < tall * 3 ? y : bits[b + 1]?.y
      const word = (t: Piece[]) => t.map((q) => q.str).join('').trim()
      const small = [word(top), word(low)].every((t) => t.length <= 10 && !/[a-z]{3,}|[=<>]|[.)]$/i.test(t))
      const across = low[0].x < top[top.length - 1].end - 0.5 && low[low.length - 1].end > x + 0.5
      if (small && across && line !== undefined && at > line + 1 && low[0].y < line - 1 && at - low[0].y < tall * 1.8) {
        text += `${line === y ? space : '\n'}${over(word(top), word(low), line === y && !space ? text : '')}`
        y = line
        end = Math.max(top[top.length - 1].end, low[low.length - 1].end)
        i = b
        continue
      }
    }
    const next = y !== null && (Math.abs(at - y) > tall * 0.7 || x - end > tall * 3)
    if (next) text += '\n'
    else if (y !== null && /^\d$/.test(str.trim()) && Math.abs(at - y) > tall * 0.15) text += at > y ? '^' : '_'
    else text += space
    text += str
    if (next || y === null) y = at
    end = bits[i].end
  }
  return text
}

/** "a) 3x + 5 = 20 b) 2x − 7 = 9" is two questions on one line. */
/** "4(x + 2) = 20" holds no question 2: that number is still inside a bracket. */
const within = (row: string, i: number) => {
  let depth = 0
  for (const c of row.slice(0, i)) depth = c === '(' ? depth + 1 : c === ')' ? Math.max(0, depth - 1) : depth
  return depth > 0
}
function split(row: string): string[] {
  const at: { i: number; n: number; kind: string }[] = []
  for (const m of row.matchAll(/(?<=^|\s)\(?(\d{1,2}|[a-h])[.)](?!\d)(?=\s|\S)/g)) if (!within(row, m.index)) at.push({ i: m.index, n: /\d/.test(m[1]) ? Number(m[1]) : m[1].charCodeAt(0) - 96, kind: /\d/.test(m[1]) ? 'number' : 'letter' })
  for (const [k, first] of at.entries()) {
    const chain = [first]
    for (const next of at.slice(k + 1)) if (next.kind === first.kind && next.n === chain[chain.length - 1].n + 1) chain.push(next)
    if (chain.length < 2) continue
    return [row.slice(0, first.i), ...chain.map((c, j) => row.slice(c.i, chain[j + 1]?.i))].filter((t) => t.trim())
  }
  // Only equations in one letter, side by side.
  const { body } = read(row)
  const lone = body.replace(/^solve(?:\s+for\s+[a-z])?\s*:?\s*/i, '')
  const parts = lone.split(/\s*[;,]\s*|\s{2,}|\t+/).filter((t) => t.trim())
  const letters = (t: string) => new Set(t.match(/[a-z]/gi) ?? [])
  const alike = parts.length > 1 && parts.every((t) => t.split('=').length === 2 && !/[a-z]{2,}/i.test(t) && letters(t).size === 1 && !/^\s*[a-z]\s*=\s*[-−]?[\d./]+\s*$/i.test(t))
  if (alike && new Set(parts.flatMap((t) => [...letters(t)])).size === 1) return parts
  return row.split(/(?<=[.?!])\s+(?=\(?\d+[.)]\s)/)
}

/** Under "Find the area of each circle", r is the radius. */
const named = (t: string) => t.replace(/(?<![a-z])([rdbhlwc])\s*=\s*/gi, (whole, l: string) => `${{ r: 'radius', d: 'diameter', b: 'base', h: 'height', l: 'length', w: 'width', c: 'circumference' }[l.toLowerCase()] ?? whole} `)

/** "Factor each expression." over "x² + 5x + 6" makes "Factor x² + 5x + 6". */
function apply(heading: string, item: string): string {
  const h = heading.replace(/[.:]\s*$/, '')
  if (/^solve\b|^find\s+(?:the\s+values?\s+of\s+)?[a-z]$|^find\s+(?:the\s+)?(?:value|solution|root|unknown)/i.test(h)) return item
  if (/factor/i.test(h)) return `Factor ${item}`
  if (/expand|multiply out|brackets|parenthes/i.test(h)) return `Expand ${item}`
  if (/derivative|differentiate/i.test(h)) return `Differentiate ${item}`
  // "Evaluate each expression for x = 3."
  const put = h.match(/\b(?:for|when|if|at)\s+([a-z]\s*=\s*[-−]?[\d./]+)$/i)
  if (put) return `Evaluate ${item} for ${put[1]}`
  if (/\beach (?:number|amount|price|value)\b/i.test(h)) return h.replace(/\beach (?:number|amount|price|value)\b/i, item)
  if (/pythag|right triangle|hypotenuse/i.test(h)) return `Find the missing side of a right triangle with ${item}`
  if (/^(?:simplify|add|subtract|multiply|divide|evaluate|calculate|compute|work out)\b/i.test(h) && !/\b(?:area|speed|slope|perimeter|volume|circumference|gradient)\b/i.test(h)) return /[a-z]/i.test(item.replace(/\bx\b/g, '')) || /\dx|x\^/.test(item) ? `Simplify ${item}` : item
  const points = item.replace(/\)\s*(?:,|and|&|to)?\s*\(/, ') and (')
  if (/points?|through|coordinates/i.test(h) && /\).*\(/.test(item)) return /equation/i.test(h) ? `Find the equation of the line through ${points}` : /slope|gradient/i.test(h) ? `Find the slope of the line through ${points}` : `${h} ${points}`
  const one = h.replace(/\b(?:each|every|all|the following|these|the)\s+(?:of\s+(?:the|these)\s+)?((?:right\s+)?(?:triangle|circle|rectangle|square|trapezoid|trapezium|parallelogram|box|cuboid|cylinder|sphere|cone|cube))s?\b.*$/i, 'a $1')
  return one !== h ? `${one} with ${named(item)}` : `${h}: ${item}`
}

export function questions(text: string): Row[] {
  const lines = unwrap(text.split(/\n+/)).flatMap(split).map(read).filter((l) => l.body && !/^(?:show|explain)\s+(?:all\s+)?(?:your|the)\s+(?:work|working|steps|reasoning|answers?)\b/i.test(l.body))
  const out: Row[] = []
  let heading = ''
  let stem = ''
  lines.forEach((line, k) => {
    const next = lines[k + 1]
    const { by } = line
    const bare = !/\d|=/.test(line.body) && !/\?/.test(line.body)
    const instructs = (verb.test(line.body) && (bare || /\beach\b.*\b(?:for|when|if|at)\s+[a-z]\s*=\s*[-−]?[\d./]+[.:]?\s*$/i.test(line.body))) || /^what is\b.*\beach (?:number|amount|price)\b/i.test(line.body)
    // "Solve each system." over a row that holds both equations.
    if (bare && /system|simultaneous/i.test(line.body) && next && (next.body.match(/=/g) ?? []).length === 2) return
    // An instruction with no numbers of its own belongs to what is under it.
    if (instructs && line.by !== 'letter' && next && /\d/.test(next.body) && !asks.test(next.body) && !/system|simultaneous/i.test(line.body)) {
      heading = line.body
      stem = ''
      return
    }
    // "A rectangle is 8 cm by 5 cm." followed by a) and b) is asked twice.
    if (next?.by === 'letter' && line.by !== 'letter' && /\d/.test(line.body) && words(line.body) >= 4 && !asks.test(line.body) && asks.test(next.body) && !/=/.test(next.body)) {
      stem = line.body.replace(/[:,]\s*$/, '.')
      heading = ''
      return
    }
    if (stem && line.by === 'letter' && asks.test(line.body)) return out.push({ text: `${stem.replace(/([^.])$/, '$1.')} ${line.body}`, by })
    if (line.by !== 'letter') stem = ''
    // A title such as "Word problems", or a whole sentence, is no longer under the instruction.
    if (words(line.body) >= 7 || (!by && bare && !/[<>+*/^]/.test(line.body))) heading = ''
    if (heading && !asks.test(line.body) && /\d/.test(line.body)) return out.push({ text: apply(heading, line.body), by })
    if (asks.test(line.body)) heading = ''
    out.push({ text: line.body, by })
  })
  return out
}
