// Notes in any subject. Code can't tell whether a fact is true, but it can compare what a student remembers
// with their own notes, word by word. What they wrote stays blue, and what the notes had to add is red.
import { gaps, morning, uid } from './book.ts'

export type Point = { id: string; cue: string; text: string; kept: number; due: number; tries: { t: number; had: number; of: number }[] }
export type Notes = { id: string; name: string; t: number; points: Point[] }
export type Word = { text: string; key: boolean; had: boolean }

const small = new Set(
  'a an the and or but so if then than that this these those it its is are was were be been being am do does did done has have had having of to in on at by for from with as into onto over under about between among during through per via also very just can could may might will would shall should must which who whom whose what when where why how there here they them their he him his she her hers you your we our us i me my one ones such some any each another own etc eg ie called known used use uses using make makes made making get gets got become becomes because however while until both other others like s t happen happens happened happening occur occurs occurred place places thing things way ways take takes taking took taken someone something somewhere example examples along'.split(' '),
)
const counts = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const token = /[\p{L}\p{N}]+(?:[’'.,\-/][\p{L}\p{N}]+)*[%°]?/gu
const bare = (w: string) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s$/, '').replace(/[’']/g, '').replace(/(\d),(?=\d{3})/g, '$1').replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080))
/** "moves", "moved" and "moving" are the same word here. Endings that change the meaning, such as -ic or -al, stay. */
const stem = (w: string) => {
  const cut = (t: string, end: RegExp, keep: number) => { const s = t.replace(end, ''); return s.length >= keep ? s : t }
  if (/n[’']t$/i.test(w) || /^(?:no|not|never|without|cannot|none|nor)$/i.test(w)) return 'not'
  let t = bare(w)
  if (/\d/.test(t)) return t
  if (counts.includes(t)) return String(counts.indexOf(t))
  t = cut(t.replace(/ies$/, 'y'), /(?:ments?|ings?|ed|ions?|ers?|es|(?<!s)s|ly)$/, 3)
  return cut(t.replace(/([^aeiouls])\1$/, '$1'), /e$/, 3)
}
/** The same word, give or take an ending, one letter too many or too few, or two that changed places. "Nitrite" is not "nitrate". */
export function like(a: string, b: string): boolean {
  const [x, y] = [stem(a), stem(b)]
  if (x === y) return true
  const [s, l] = [bare(a), bare(b)].sort((p, q) => p.length - q.length)
  if (/\d/.test(s + l) || s.length < 6 || s.slice(0, 2) !== l.slice(0, 2)) return false
  if (l.length - s.length === 1) return [...l].some((_, i) => l.slice(0, i) + l.slice(i + 1) === s)
  return s.length === l.length && [...s].some((_, i) => s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2) === l)
}
/** One letter off, such as nitrite for nitrate. It isn't counted, but it is worth pointing out. */
export const near = (a: string, b: string) => {
  const [x, y] = [bare(a), bare(b)]
  return x !== y && x.length === y.length && x.length > 4 && !/\d/.test(x + y) && [...x].filter((c, i) => c !== y[i]).length === 1
}
const tokens = (t: string) => t.match(token) ?? []
/** Two ways to write the same thing. The short capitals only count as capitals, because "us" is also a word. */
const twins: [RegExp, string][] = ([['co2', 'carbon dioxide'], ['h2o', 'water'], ['o2', 'oxygen'], ['h2', 'hydrogen'], ['n2', 'nitrogen'], ['nacl', 'sodium chloride'], ['c6h12o6', 'glucose'], ['dna', 'deoxyribonucleic acid'], ['atp', 'adenosine triphosphate'], ['gdp', 'gross domestic product'], ['US', 'United States'], ['USA', 'United States'], ['UK', 'United Kingdom'], ['EU', 'European Union'], ['UN', 'United Nations'], ['WWI', 'First World War'], ['WW1', 'First World War'], ['WWI', 'World War One'], ['WWII', 'Second World War'], ['WW2', 'Second World War'], ['WWII', 'World War Two'], ['temp', 'temperature'], ['govt', 'government'], ['approx', 'approximately'], ['percent', '%']] as const)
  .flatMap(([a, b]): [RegExp, string][] => [[new RegExp(`(?<![\\p{L}\\p{N}])${a}(?![\\p{L}\\p{N}])`, /^[A-Z]/.test(a) ? 'u' : 'iu'), b], [new RegExp(b === '%' ? '%' : `(?<!\\p{L})${b}(?!\\p{L})`, 'iu'), a]])
const digits = (t: string) => t.replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080))
/** What the student wrote, with the other name for each thing beside it, so CO2 counts as carbon dioxide. */
const both = (said: string) => { const t = digits(said); return `${said} ${twins.flatMap(([a, b]) => (a.test(t) ? [b] : [])).join(' ')}` }

const opposites = ['high low', 'higher lower', 'more less', 'increase decrease', 'large small', 'big small', 'hot cold', 'warm cool', 'before after', 'positive negative', 'left right', 'inside outside', 'in out', 'up down', 'first last', 'strong weak', 'fast slow', 'gain lose', 'north south', 'east west', 'acid alkali', 'rich poor', 'old new', 'over under', 'light dark'].map((t) => t.split(' '))
/** Two opposites that swapped places, such as "from low to high" for "from high to low". Every word is there and the fact is wrong. */
export function swapped(text: string, said: string): [string, string] | undefined {
  const [a, b] = [tokens(text), tokens(said)]
  const at = (list: string[], w: string) => { const all = list.flatMap((x, i) => (stem(x) === stem(w) ? [i] : [])); return all.length === 1 ? all[0] : -1 }
  // "from a dilute solution to a concentrated one", with the two ends traded.
  const ends = (t: string) => { const m = t.match(/\b(?:from|out of|between)\b(.{2,80}?)\b(?:to|into|and)\b([^.;,:]{2,80})/i); return m && [tokens(m[1]), tokens(m[2])].map((l) => l.filter((w) => !small.has(w.toLowerCase()))) }
  const [mine, theirs] = [ends(said), ends(text)]
  if (mine && theirs && !/\bbetween\b/i.test(said + text)) {
    const has = (l: string[], w: string) => l.some((x) => stem(x) === stem(w))
    const gone = (from: number) => theirs[from].find((w) => !has(theirs[1 - from], w) && has(mine[1 - from], w) && !has(mine[from], w))
    const [x, y] = [gone(0), gone(1)]
    if (x && y) return [x, y]
  }
  for (const [x, y] of opposites) {
    const [p, q, r, s] = [at(a, x), at(a, y), at(b, x), at(b, y)]
    if (Math.min(p, q, r, s) >= 0 && p < q !== r < s) return p < q ? [x, y] : [y, x]
    // Only one of the two is used, and it is the wrong one.
    if (p >= 0 && q < 0 && r < 0 && s >= 0) return [x, '']
    if (q >= 0 && p < 0 && s < 0 && r >= 0) return [y, '']
  }
}
/** The student says "not" and the notes don't. */
export const denied = (text: string, said: string) => tokens(said).some((w) => stem(w) === 'not') && !tokens(text).some((w) => stem(w) === 'not')

/** The text in pieces. A key word is one that carries the fact, so not "the", and not a word the question already gives. */
export function words(p: Pick<Point, 'cue' | 'text'>, said = '', own: string[] = []): Word[] {
  const given = tokens(p.cue)
  const mine = tokens(both(said))
  const out: Word[] = []
  const seen: string[] = []
  const wrong = swapped(p.text, said) ?? []
  let at = 0
  for (const m of p.text.matchAll(token)) {
    if (m.index > at) out.push({ text: p.text.slice(at, m.index), key: false, had: false })
    const w = m[0]
    const key = !small.has(bare(w)) && (bare(w).length > 1 || /\d/.test(w)) && !given.some((g) => like(g, w)) && !seen.some((s) => like(s, w))
    if (key) seen.push(w)
    out.push({ text: w, key, had: key && ((mine.some((s) => like(s, w)) && !wrong.some((x) => x && like(x, w))) || own.includes(w)) })
    at = m.index + w.length
  }
  if (at < p.text.length) out.push({ text: p.text.slice(at), key: false, had: false })
  return out
}
export const keysIn = (p: Pick<Point, 'cue' | 'text'>) => words(p).filter((w) => w.key).length

const bullet = /^\s*(?:[-•*–▪◦‣·●○]|\(?\d{1,2}[.)]|\(?[a-z][.)])\s+/i
/** Words that only mean something together with the heading they stand under. */
const vague = /^(?:equation|definition|examples?|function|structure|location|purpose|causes?|effects?|results?|dates?|where|when|why|who|what|how|formula|symptoms?|treatment|(?:key )?features?|process|products?|reactants?|uses?|setting|themes?|author|advantages?|disadvantages?|pros|cons)$/i
const junk = /^(?:page\s*)?\d+$|^(?:name|date|class|period|teacher)\b.*(?:_{2,}|:\s*$)|https?:|www\.|@\w+\.|^©|all rights reserved/i
/** The words of a title that say what the page is for and not what it is about. */
const title = /(?<![\p{L}\p{N}])(?:my|our|class|lecture|revision|study|review|notes?|guide|summary|cheat ?sheet|sheet|for|the|final|finals|mid-?terms?|test|exam|quiz|on|unit|chapter|topic|week|lesson|module|section|ch\.?|terms|vocab\w*|this|next|key (?:facts|points|terms|ideas)|to (?:know|learn|remember)|things|(?:mon|tues|wednes|thurs|fri|satur|sun)day(?:[’']s)?|tomorrow(?:[’']s)?|\d+)(?![\p{L}\p{N}])/giu
const heading = /\b(?:notes|study guide|revision|review|cheat ?sheet|(?:for|the|my|our|[’']s) (?:\w+ )?(?:test|exam|quiz|final|mid-?term)|(?:test|exam|quiz|mid-?term) (?:on |this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun|tomorrow|\d)\w*|(?:unit|ch(?:apter)?\.?) ?\d+ (?:terms|vocab\w*|words|facts))\b/i
/** A question with no answer beside it, or an order to do something. It asks for a fact and doesn't give one. */
const order = /^(?:please )?(?:find|calculate|work out|solve|simplify|factori[sz]e|factor|expand|evaluate|determine|prove|show that|sketch|draw|explain|describe|compare|contrast|discuss|define|convert|estimate|round|complete|fill in|answer|write|give|name|list|state|identify|choose|circle|label|match)\b/i
const asks = (t: string) => /\?$/.test(t) || (order.test(t) && !/^[^.?!]{2,60}?(?::|\s[-–—=])\s+\S/.test(t)) || /(?:[.,;]) (?:then )?(?:find|calculate|work out|determine|solve|estimate|explain|describe)\b[^.?!]*[.?]?$/i.test(t)
const verb = '(?:is|are|was|were|means|refers to|consists? of|occurs?|happens?|describes?|states?|includes?|contains?|produces?|causes?|stands for)'

const subject = /^(?:(?:ap|ib|honou?rs|gcse|a-?level) )?(?:bio(?:logy)?|chem(?:istry)?|physics|science|(?:(?:us|u\.s\.|world|european|american|art) )?hist(?:ory)?|apush|geo(?:graphy|logy)?|econ(?:omics)?|psych(?:ology)?|gov(?:ernment)?|civics|sociology|english|lit(?:erature)?|spanish|french|german|latin|music|art|health|anatomy|astronomy)\s*(?:[–—-]|:)\s+(.{3,60})$/i
/** What a teacher adds about the test itself: when it is, what to bring, how long it takes. */
const chores = /^(?:(?:the |your |our |this )?(?:unit |chapter |final |math |next )?(?:test|quiz|exam|final|mid-?term|homework|hw|assignment|project|review session)\s*(?::|(?:is|will be|on|due|at|this|next|covers|has|starts|date|tomorrow|mon|tues|wednes|thurs|fri|satur|sun)\b)|(?:please |(?:do not|don[’']?t) forget (?:to )?|remember (?:to )?)?(?:bring|turn in|hand in|submit|show (?:all )?(?:your |of your )?work|study (?:for|hard|all|the|your)|review (?:the|your|all|chapters?|pages?|notes)|read (?:pages?|chapters?)|good luck|email me|see me|ask me|get (?:some )?sleep|your (?:notes|calculator|pencil))\b|(?:don[’']?t forget|remember) your\b|(?:due|date|room|format|covers|time limit)\s*:|(?:no|you (?:may|can|will)(?: not)?|calculators?|open|closed|one)\b.{0,30}\b(?:allowed|permitted|calculators?|notes?|book|cheat ?sheet|index card|phones?|minutes|questions?)\b|\d+ (?:multiple[- ]choice|questions?|points|minutes|problems)\b)/i
/** Finds the things worth remembering in a page of notes: terms, questions with an answer, and what stands under a heading. */
export function pointsIn(text: string, skip: string[] = []): Point[] {
  const lines: { text: string; item: boolean; head: boolean; gap: boolean }[] = []
  let open = false
  let topic = ''
  for (const row of text.replace(/\r/g, '').replace(/\*\*|__(?!_)/g, '').split('\n')) {
    // Two columns of a table are a term and what it means.
    const cells = row.replace(bullet, '').trim().split(/\t+| {2,}/).filter(Boolean)
    if (cells.length === 2 && /^(?:key )?(?:term|word|concept|vocab\w*|name|event)s?$/i.test(cells[0])) continue
    const raw = cells.length === 2 && cells[0].split(' ').length <= 6 && !/[.:;?!=–-]$/.test(cells[0]) && /^[\p{L}\d“"(]/u.test(cells[1]) ? `${cells[0]}: ${cells[1]}` : row
    const t = raw.replace(bullet, '').replace(/^\s*#+\s*/, '').replace(/\s+/g, ' ').trim()
    if (!t) { open = false; continue }
    // "Cell energy, my notes for Friday's test" is a title. What is left of it names the first part.
    // "Bio - Cell respiration" on top of a page: the subject, and then what the page is about.
    const [, about] = (!lines.length && !topic && t.split(' ').length <= 9 && !/[.;]$/.test(t) && t.match(subject)) || []
    if (!lines.length && !topic && (about || heading.test(t)) && t.split(' ').length <= 16 && !/[.;]$/.test(t)) {
      topic = (about ?? t).replace(title, ' ').replace(/[’']s\b/g, ' ').replace(/[^\p{L}\p{N}\s-]+/gu, ' ').replace(/\s+/g, ' ').trim()
      if (/^(?:and|of|in|about) /i.test(topic)) topic = topic.replace(/^\S+ /, '')
      open = false
      continue
    }
    if (junk.test(t) || (chores.test(t) && t.split(' ').length <= 16) || skip.some((s) => s && (t.includes(s) || s.includes(t)))) { open = false; continue }
    const item = bullet.test(raw)
    const last = lines.at(-1)
    // A sentence that runs on over the edge of the page.
    const starts = /^[^:.;!?=]{2,60}?(?::|\s[-–—=])\s+\S/.test(t)
    if (open && last && !item && !starts && !/[.:;?!]$/.test(last.text) && last.text.length > 45 && (/^[\p{Ll}(]/u.test(t) || last.text.length > 72) && !/^#/.test(raw)) last.text += ` ${t}`
    // An answer on the line under its question.
    else if (open && last && !item && /\?$/.test(last.text) && !/\?$/.test(t) && !order.test(t)) { last.text += ` ${t}`; last.head = false }
    else lines.push({ gap: !open, text: t, item, head: /^\s*#/.test(raw) || (!item && t.split(' ').length <= 8 && !/[.;,!]$/.test(t) && !/\s[-–—=]\s|:\s*\S/.test(t)) })
    open = true
  }
  const out: { cue: string; text: string }[] = []
  let head = topic
  const under: string[] = []
  const flush = () => {
    if (under.length) out.push({ cue: head, text: under.join(' ') })
    under.length = 0
  }
  lines.forEach((l, i) => {
    const next = lines[i + 1]
    // A line on its own after a list doesn't belong to that list any more.
    if (l.gap && !l.item && under.length) { flush(); head = '' }
    const [, title] = l.text.match(/^(?:.*\b)?(?:unit|chapter|topic|lesson|module|week|section)\s*[\d.]+\s*[:–—-]\s*(.{2,60})$/i) ?? []
    if (title) { flush(); head = title; return }
    if (asks(l.text)) return
    if (l.head && next && (!next.head || /\?$/.test(l.text) || /:$/.test(l.text))) {
      flush()
      head = l.text.replace(/:$/, '')
      return
    }
    const [, q, a] = l.text.match(/^(?:q(?:uestion)?\s*[:.]\s*)?([^?]{6,140}\?)\s*(?:a(?:nswer)?\s*[:.]\s*)?(\S.*)$/i) ?? []
    const [, term, def] = l.text.match(/^([^:.;!?=]{2,60}?)\s*(?::|\s[-–—=]|\s=)\s+(\S.*)$/) ?? []
    // Under a title, a full sentence is about its own subject: "The Krebs cycle takes place in ..."
    const [, own] = (!l.item && (!head || head === topic) && l.text.match(/^(?:the |an? )?((?:[^\s.,:;]+ ){0,3}[^\s.,:;]+) (?:takes?|took|has|have|had|makes?|made|forms?|gives?|helps?|carr(?:y|ies)|controls?|converts?|releases?|breaks?|turns?|led|began|started|ended|signed|fought|won|lost|allowed?s?|creates?d?|uses?d?) /i)) || []
    const [, name = own] = l.text.match(new RegExp(`^(?:the |an? )?((?:[^\\s.,:;]+ ){0,4}[^\\s.,:;]+) ${verb} `, 'i')) ?? []
    if (q) { flush(); out.push({ cue: q, text: a.replace(/^a(?:nswer)?\s*[:.]\s*/i, '') }) }
    else if (term && term.split(' ').length <= (/^[“"'‘]/.test(term) ? 16 : 7) && !/^(?:e\.?g|i\.?e|note|example|remember|and|or)$/i.test(term)) { if (!l.item) flush(); out.push({ cue: head && vague.test(term) ? `${head}: ${term.toLowerCase()}` : term.replace(/^(?:q|a)$/i, head), text: def }) }
    else if (name && !/^[“"'‘(]/.test(name) && !/^(?:it|this|these|those|they|there|he|she|we|you|that|which|what|who|both|each|some|many|most|all)\b/i.test(name)) { flush(); out.push({ cue: name, text: l.text }) }
    else if (head) under.push(/[.;:?!]$/.test(l.text) ? l.text : `${l.text}${l.item ? ';' : '.'}`)
    else if (keysIn({ cue: '', text: l.text }) >= 4) { const cut = l.text.split(' ').slice(0, 4).join(' '); out.push({ cue: `${cut} …`, text: l.text }) }
  })
  flush()
  // Long ones are cut between sentences, so that one try holds about a dozen words to remember.
  const parts = out.flatMap(({ cue, text: whole }) => {
    const bits = whole.replace(/;$/, '').match(/[^.;!?]+(?:[.;!?](?!\s|$)[^.;!?]*)*[.;!?]*\s*/g) ?? [whole]
    const made: string[] = ['']
    for (const b of bits) {
      if (made.at(-1) && keysIn({ cue, text: made.at(-1)! + b }) > 12) made.push('')
      made[made.length - 1] += b
    }
    return made.map((t, i) => ({ cue: made.length > 1 ? `${cue}, part ${i + 1} of ${made.length}` : cue, text: t.trim().replace(/;$/, '') }))
  })
  const seen = new Set<string>()
  return parts
    .filter((p) => p.cue && keysIn(p) > 0 && !seen.has(p.cue + p.text) && seen.add(p.cue + p.text))
    .slice(0, 80)
    .map((p) => ({ id: uid(), ...p, kept: 0, due: 0, tries: [] }))
}

/** Four words out of five from memory counts as knowing it. Anything less comes back tomorrow. */
export const knew = (had: number, of: number) => had >= of * 0.8
export function mark(p: Point, had: number, of: number, t = Date.now()): Point {
  const counted = p.kept === 0 || t >= p.due
  const kept = knew(had, of) ? p.kept + (counted ? 1 : 0) : 0
  return { ...p, kept, due: knew(had, of) && !counted ? p.due : morning(t, kept ? gaps[Math.min(kept, gaps.length) - 1] : 1), tries: [...p.tries, { t, had, of }] }
}
/** What to write today: points that are due, then ones that are new. */
export const ready = (n: Notes, now = Date.now()) => [...n.points.filter((p) => p.tries.length && p.due <= now), ...n.points.filter((p) => !p.tries.length)]
export const known = (n: Notes) => n.points.filter((p) => p.kept > 0).length

export type Gap = { set: string; point: string; cue: string; before: string; word: string; after: string; said: string; ok?: boolean }
/** Questions for a practice test: one word missing from a line of the student's own notes. */
export function gapsFrom(sets: Notes[], count: number, seed: number): Gap[] {
  const pool = sets.flatMap((n) => n.points.map((p) => ({ n, p, need: (p.tries.length ? 1 - p.tries.at(-1)!.had / Math.max(1, p.tries.at(-1)!.of) : 0.6) + ((seed * (p.text.length + 7) * 7919) % 97) / 300 })))
  return pool.sort((a, b) => b.need - a.need).slice(0, count).map(({ n, p }, i) => {
    const all = words(p)
    // Long words and numbers carry more than short ones.
    const keys = all.flatMap((w, k) => (w.key ? [{ k, weight: /\d/.test(w.text) ? 9 : w.text.length }] : [])).sort((a, b) => b.weight - a.weight).slice(0, 4)
    const { k } = keys[(seed + i * 5) % keys.length]
    return { set: n.id, point: p.id, cue: p.cue, before: all.slice(0, k).map((w) => w.text).join(''), word: all[k].text, after: all.slice(k + 1).map((w) => w.text).join(''), said: '' }
  })
}
