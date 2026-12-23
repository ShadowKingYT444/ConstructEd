// Reads a typed line of school maths, says what it is, and works out whether it is true.
// Nothing here guesses: every verdict comes from putting the page's real values into the line.

export type Node =
  | { k: 'num'; v: number; s: string }
  | { k: 'var'; n: string; s: string }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node; s: string }
  | { k: 'neg'; a: Node; s?: string }
  | { k: 'fn'; n: 'sin' | 'cos' | 'tan' | 'sqrt' | 'abs'; a: Node }
  | { k: 'par'; a: Node }
  | { k: 'unit'; a: Node; s: string }

/** One line can hold several statements ("x = 2 or x = 3"). Each statement is a chain of equal sides. */
export type Line = { raw: string; parts: Node[][]; /** The signs between the sides, one string for each statement. */ rel: string[]; both?: boolean }
export type Env = Record<string, number>
/** Names a page understands: what the student may type, and the quantity it stands for. */
export type Names = [RegExp, string][]

export class Unreadable extends Error {}

const fns = /^(sin|cos|tan|sqrt|abs|√)/i
const unitPattern =
  /^(cm³|cm\^3|cm3|m³|m\^3|cubic (?:cm|units|metres|meters)|cm²|cm\^2|cm2|square (?:cm|units|metres|meters)|sq\.? ?cm|cm|m\/s²|m\/s\^2|m\/s|seconds?|secs?|metres?|meters?|units²?|dollars|degrees?|deg|°)(?![a-z0-9])/i

/** A remark after the maths, such as "(expand)". */
const aside = /\s*\((?:final )?(?:answer|expand|distribut|simplif|add|subtract|divid|multipl|factor|check|because|by |both )[a-z ]*\)\s*$/i
export function tidy(raw: string) {
  return raw
    .replace(/[−–—]/g, '-')
    // What people write around the maths: arrows between statements, ticks, and a word or two.
    .replace(/\s*(?:→|⇒|∴|\s\|\s)\s*/g, '; ')
    .replace(/\s*=>\s*(?=[^=<>≤≥]*[=<>≤≥])/g, '; ')
    .replace(/[✓✔!]+\s*$/, '')
    .replace(aside, '')
    .replace(/^\s*(?:check|(?:the |final |my )*answer)\b\s*(?:is|:|=)?\s*/i, '')
    .replace(/\b(?:is )?(?:less than or equal to|at most)\b/gi, '≤')
    .replace(/\b(?:is )?(?:(?:greater|more) than or equal to|at least)\b/gi, '≥')
    .replace(/\b(?:is )?less than\b/gi, '<')
    .replace(/\b(?:is )?(?:greater|more) than\b/gi, '>')
    .replace(/\b(?:is equal to|equals|is)\b/gi, '=')
    .replace(/\b(?:about|approximately|roughly|approx\.?)\s+(?=[\d.-])/gi, '')
    .replace(/\*\*/g, '^')
    .replace(/[|∣]([^|∣=]+)[|∣]/g, 'abs($1)')
    .replace(/[×∙•⋅]/g, '·')
    .replace(/÷ ?(\d+) ?\/ ?(\d+)/g, '/($1/$2)')
    .replace(/÷/g, '/')
    .replace(/’|′|‘/g, "'")
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/\bpi\b/gi, 'π')
    .replace(/½/g, '1/2')
    .replace(/≈|≃|~=/g, '=')
    .replace(/(?<=\d) x (?=\d)/gi, ' · ')
    .replace(/\+\/-|\+-(?= ?(?:sqrt|√))|(?<=[=( ])\+-(?= ?[\d(√s])/g, '±')
    .replace(/(?<=[\d%)]) of (?=[a-z\d$(])/gi, ' · ')
    .replace(/\s+/g, ' ')
    .replace(/(?<![\d/.])(\d+) (\d+) ?\/ ?(\d+)(?![\d.])/g, '($1 + $2/$3)')
    .trim()
}

class Reader {
  i = 0
  src: string
  names: Names
  units: RegExp | null
  constructor(src: string, names: Names, shortUnits: string[]) {
    this.src = src
    this.names = names
    this.units = shortUnits.length ? new RegExp(`^(${shortUnits.join('|')})(?![a-z0-9'(])`, 'i') : null
  }
  get rest() {
    return this.src.slice(this.i)
  }
  space() {
    while (this.src[this.i] === ' ') this.i++
  }
  eat(text: string) {
    this.space()
    if (!this.src.startsWith(text, this.i)) return false
    this.i += text.length
    return true
  }
  take(pattern: RegExp) {
    this.space()
    const found = this.rest.match(pattern)
    if (!found || found.index !== 0 || !found[0]) return null
    this.i += found[0].length
    return found[0]
  }
  /** Letters written side by side multiply, as in bh, as long as every one of them means something here. */
  known(run: string) {
    let left = this.rest
    const end = left.length - run.length
    while (left.length > end) {
      const hit = left.match(fns)?.[0] ?? this.names.map(([p]) => left.match(p)?.[0]).find(Boolean)
      if (!hit) return false
      left = left.slice(hit.length)
    }
    return true
  }
  sum(): Node {
    let a = this.product()
    for (;;) {
      if (this.eat('+')) a = { k: 'bin', op: '+', a, b: this.product(), s: '+' }
      else if (this.eat('-')) a = { k: 'bin', op: '-', a, b: this.product(), s: '−' }
      else if (this.eat('±')) a = { k: 'bin', op: '+', a, b: this.product(), s: '±' }
      else return a
    }
  }
  product(): Node {
    let a = this.signed()
    for (;;) {
      if (this.eat('/')) a = { k: 'bin', op: '/', a, b: this.signed(), s: '/' }
      else if (this.eat('*') || this.eat('·')) a = { k: 'bin', op: '*', a, b: this.signed(), s: '·' }
      else if (this.startsFactor()) a = { k: 'bin', op: '*', a, b: this.power(), s: '' }
      else return a
    }
  }
  startsFactor() {
    this.space()
    return /^[a-zθπ(√$\d]/i.test(this.rest) && !/^(or|and)\b/i.test(this.rest)
  }
  signed(): Node {
    if (this.eat('-')) return { k: 'neg', a: this.signed() }
    if (this.eat('±')) return { k: 'neg', a: this.signed(), s: '±' }
    if (this.eat('+')) return this.signed()
    return this.power()
  }
  power(): Node {
    const a = this.atom()
    const out: Node = this.eat('^') ? { k: 'bin', op: '^', a, b: this.exponent(), s: '^' } : a
    const run = this.rest.trimStart().match(/^[a-zΩ]+/i)?.[0]
    const letter = run && !/^\s*[a-z]+\s*\//i.test(this.rest) && this.names.some(([p]) => run.match(p)?.[0] === run)
    const unit = letter ? null : a.k === 'num' || a.k === 'par' || a.k === 'fn' ? (this.take(unitPattern) ?? (this.units && this.take(this.units))) : null
    if (unit) return { k: 'unit', a: out, s: unit.replace('^2', '²').replace(/2$/, '²') }
    if (a.k === 'num' && this.eat('%')) return { k: 'bin', op: '/', a: out, b: num(100), s: '%' }
    return out
  }
  exponent(): Node {
    if (this.eat('{')) {
      const a = this.sum()
      this.eat('}')
      return a
    }
    return this.eat('-') ? { k: 'neg', a: this.atom() } : this.atom()
  }
  atom(): Node {
    this.eat('$')
    const digits = this.take(/^(\d{1,3}(,\d{3})+(\.\d+)?|\d+(\.\d+)?|\.\d+)/)
    if (digits) return num(Number(digits.replace(/,/g, '')), digits)
    if (this.eat('(')) {
      const a = this.sum()
      if (!this.eat(')')) throw new Unreadable('A bracket is still open.')
      return { k: 'par', a }
    }
    const run = this.rest.match(/^[a-zθπ']+/i)?.[0]
    if (run && !this.known(run) && /^(mm|cm|km|m|ft|in|s|sec|h|kg|g)$/i.test(run) && /\d\s*$/.test(this.src.slice(0, this.i))) throw new Unreadable(`This page doesn’t use the unit “${run}”.`)
    if (run && !this.known(run)) throw new Unreadable(`“${run}” is not on this page.`)
    const fn = this.take(fns)
    if (fn) {
      const n = (fn === '√' ? 'sqrt' : fn.toLowerCase()) as 'sin'
      // sin(35), sin 35 and (5cos65)^2: only close a bracket that this function opened.
      if (!this.eat('(')) return { k: 'fn', n, a: this.power() }
      const a = this.sum()
      if (!this.eat(')')) throw new Unreadable('A bracket is still open.')
      return { k: 'fn', n, a }
    }
    for (const [pattern, n] of this.names) {
      const s = this.take(pattern)
      if (s) return { k: 'var', n, s }
    }
    if (!this.rest) throw new Unreadable('This line isn’t finished.')
    throw new Unreadable(`I can’t read “${this.rest[0]}”.`)
  }
}

const sign = /^(?:<=|>=|=<|=>|[=<>≤≥])/
const num = (v: number, s = String(v)): Node => ({ k: 'num', v, s })

/** With `typed`, a ± stays one statement, the way it was written. */
export function readLine(raw: string, names: Names, shortUnits: string[] = [], typed = false): Line {
  const parts: Node[][] = []
  const rel: string[] = []
  // On a page with no x of its own, "5 x 12" is a multiplication.
  const times = names.some(([p]) => p.test('x')) ? '$&' : '·'
  for (const piece of tidy(raw)
    .replace(/(?<=[\d)]) ?x ?(?=[\d(a-wyz])/gi, times)
    // "x = (5 ± 1)/2 = 3 or 2" names both answers at its end.
    .replace(/^([a-z]) ?=([^=]*±.*)= ?(-?[\d./]+) ?(?:or|and|,) ?(-?[\d./]+)$/i, typed ? '$&' : '$1 =$2; $1 = $3; $1 = $4')
    // "x = 4 y = 3" is two statements with the comma left out.
    .replace(/(=[^=]*?[\d)]) (?=[a-z] ?=)/gi, '$1; ')
    .split(/\s*(?:\bor\b|\band\b|,?\s*\bso\b|;|,(?=\s*[a-z]_?\d?\s*=)|,(?=\s*-?\d{1,2}(?!\d)))\s*/i)) {
    if (!piece) continue
    // "x = (5 ± 1)/2" is two statements written as one.
    if (piece.includes('±') && !typed) {
      for (const sign of ['+', '-']) parts.push(readLine(piece.replace(/= ?±/g, sign === '+' ? '= ' : '= -').replace(/±/g, sign), names, shortUnits).parts[0])
      rel.push('=', '=')
      continue
    }
    const reader = new Reader(piece.replace(/^(so|then|therefore|∴|=>|→)[\s:,]*/i, ''), names, shortUnits)
    const sides = [reader.sum()]
    let signs = ''
    for (let op = reader.take(sign); op; op = reader.take(sign)) {
      signs += op === '<=' || op === '=<' ? '≤' : op === '>=' || op === '=>' ? '≥' : op
      sides.push(reader.sum())
    }
    reader.space()
    if (reader.rest.replace(/[.,]$/, '')) throw new Unreadable(`I can’t read “${reader.rest}”.`)
    parts.push(sides)
    rel.push(signs)
  }
  if (!parts.length) throw new Unreadable('Write a line first.')
  return { raw: raw.replace(aside, ''), parts, rel, both: tidy(raw).includes('±') }
}

/** The parts of a sum with their signs, worked out: 6(2)² − 10(2) + 4 has 24, −20 and 4. */
export function pieces(n: Node, sign = 1): number[] {
  if (n.k === 'bin' && (n.op === '+' || n.op === '-')) return [...pieces(n.a, sign), ...pieces(n.b, n.op === '-' ? -sign : sign)]
  return n.k === 'neg' ? pieces(n.a, -sign) : [sign * value(n, {})]
}
/** "6(2)² − 10(2) + 4 = 8" has no letter in it, but its parts show that x was put into this very rule. */
export function putInto(raw: string, rule: number[], x: number) {
  if (/[a-z]/i.test(raw) || !/[*·×(²^+\/]|\d\s*[-−]/.test(raw)) return false
  try {
    const got = pieces(readLine(raw, []).parts[0][0]).sort((a, b) => a - b)
    const want = rule.filter(Boolean).sort((a, b) => a - b)
    return got.length === want.length && got.every((v, i) => same(v, want[i], 1e-6)) && (want.length > 1 || new RegExp(`(?<![\\d.])${Math.abs(x)}(?![\\d.])`).test(raw))
  } catch {
    return false
  }
}

const rad = Math.PI / 180
export function value(n: Node, env: Env): number {
  switch (n.k) {
    case 'num':
      return n.v
    case 'var':
      return env[n.n] ?? NaN
    case 'neg':
      return -value(n.a, env)
    case 'par':
    case 'unit':
      return value(n.a, env)
    case 'fn': {
      const a = value(n.a, env)
      return n.n === 'sqrt' ? Math.sqrt(a) : n.n === 'abs' ? Math.abs(a) : Math[n.n](a * rad)
    }
    case 'bin': {
      const a = value(n.a, env)
      const b = value(n.b, env)
      if (n.op === '+') return a + b
      if (n.op === '-') return a - b
      if (n.op === '*') return a * b
      return n.op === '/' ? a / b : a ** b
    }
  }
}

export function walk(n: Node, visit: (n: Node) => void) {
  visit(n)
  if ('a' in n) walk(n.a, visit)
  if (n.k === 'bin') walk(n.b, visit)
}
export function mentions(nodes: Node[], name: string) {
  let found = false
  for (const n of nodes) walk(n, (x) => (found ||= x.k === 'var' && x.n === name))
  return found
}
export const bare = (n: Node): Node => (n.k === 'par' || n.k === 'unit' ? bare(n.a) : n)
export const isName = (n: Node, name: string) => {
  const b = bare(n)
  return b.k === 'var' && b.n === name
}
/** A finished value: 12, -3, 11.5 or 7/2, with no letters and nothing left to work out. */
export function isPlain(n: Node): boolean {
  const b = bare(n)
  if (b.k === 'num') return true
  if (b.k === 'neg') return isPlain(b.a)
  // 7/2 is finished. 18/2 and 48/0.8 still have a sum left in them. 5 1/2 is read as 5 + 1/2.
  const whole = (m: Node): boolean => { const c = bare(m); return (c.k === 'neg' ? whole(c.a) : c.k === 'num') && Number.isInteger(value(m, {})) }
  if (b.k !== 'bin' || b.s === '%' || !whole(b.a)) return false
  if (b.op === '/') return whole(b.b) && value(b.a, {}) % value(b.b, {}) !== 0
  return b.op === '+' && bare(b.b).k === 'bin' && isPlain(b.b)
}

/** Decimals the student wrote stand for a rounded value, so allow for the rounding they show. */
export function same(a: number, b: number, loose = 0) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false
  return Math.abs(a - b) <= Math.max(1e-6, loose * Math.max(Math.abs(a), Math.abs(b)))
}
function rounding(sides: Node[]) {
  let slack = 0
  for (const s of sides) {
    const b = bare(s)
    const plain = b.k === 'neg' ? bare(b.a) : b
    if (plain.k === 'num' && plain.s.includes('.')) {
      const places = plain.s.split('.')[1].length
      // 0.4 is too rough for 0.43, but 2.3 is a fair 2.34.
      slack = Math.max(slack, places === 1 ? Math.min(0.051, 0.02 * plain.v) : 0.51 * 10 ** -places)
    }
  }
  return slack
}
/** The largest term being added up, so "0 = 11.5 − 9.8t" is judged against 11.5 and not against 0. */
const reach = (n: Node, env: Env): number => {
  const m = bare(n)
  if (m.k === 'neg') return reach(m.a, env)
  if (m.k !== 'bin' || m.op === '^') return Math.abs(value(n, env))
  if (m.op === '*') return reach(m.a, env) * reach(m.b, env)
  return m.op === '/' ? reach(m.a, env) / Math.abs(value(m.b, env)) : Math.max(reach(m.a, env), reach(m.b, env))
}
export function holds(sides: Node[], env: Env, loose = 0) {
  if (sides.length < 2) return false
  const v = sides.map((s) => value(s, env))
  if (!v.every(Number.isFinite)) return false
  const slack = Math.max(rounding(sides), loose && loose * Math.max(...sides.map((s) => reach(s, env))))
  return v.every((x) => same(x, v[0], loose) || Math.abs(x - v[0]) <= slack)
}

/** Reads one side as a·x² + b·x + c, or null when it is anything else. */
export function poly(n: Node, name = 'x', known: Env = {}): [number, number, number] | null {
  const f = (x: number) => value(n, { ...known, [name]: x })
  const c = f(0)
  const a = (f(1) + f(-1)) / 2 - c
  const b = (f(1) - f(-1)) / 2
  const fits = [2, -3, 5.5].every((x) => same(f(x), a * x * x + b * x + c, 1e-9))
  return fits ? [a, b, c].map((v) => (Math.abs(v) < 1e-9 ? 0 : v)) as [number, number, number] : null
}
export const show = (v: number, places = 2) => String(Number(v.toFixed(places))).replace('-', '−')
