// Finds the problems of the newer pages in homework text: expressions, fractions, and rules with numbers in them.
import { readLine } from './math.ts'
import { unitsIn } from './units.ts'
import { gcd, xNames } from './pages.ts'
import { rules } from './formula.ts'
import { collect, collected, pieces, under } from './whole.ts'
import type { Node } from './math.ts'
import type { Ref } from './pages.ts'
import type { Term } from './whole.ts'

type Read = { ref?: Ref; why?: string } | null
/** One letter becomes x, and the page keeps the letter of the homework. */
function oneLetter(typed: string): { why?: string; node?: Node; terms?: Term[]; e?: string; v?: string } {
  const raw = under(typed)
  const all = [...new Set(raw.replace(/sin|cos|tan|sqrt|ln|log/gi, '#').match(/[a-z#]/gi) ?? [])]
  if (all.includes('#')) return { why: 'I can check powers of one letter so far, not roots or functions.' }
  if (!all.length) return { why: 'I can check two fractions with a sign between them, and expressions with a letter in them.' }
  if (all.length !== 1) return { why: 'I can check expressions with one letter so far.' }
  const v = all[0]
  try {
    const node = readLine(raw.replace(new RegExp(v, 'g'), 'x'), xNames).parts[0][0]
    const terms = pieces(node)
    if (!terms || terms.some(([, p]) => p > (terms.length > 1 ? 6 : 12) || p < 0)) return { why: 'I can check powers of one letter so far, not letters under a fraction.' }
    return { node, terms, e: raw.replace(new RegExp(v, 'g'), 'x').trim(), ...(v === 'x' ? {} : { v }) }
  } catch {
    return { why: 'I can’t read this expression.' }
  }
}

export function expressionRef(text: string): Read {
  const t = text.replace(/[−–]/g, '-').replace(/[’′]/g, "'").replace(/²/g, '^2').replace(/³/g, '^3').replace(/[.?!]\s*$/, '')
  const words = t.match(/^(add|subtract|multiply|divide) (\d+ ?\/ ?\d+) (and|from|by) (\d+ ?\/ ?\d+)$/i)
  if (words) {
    const [, verb, one, link, two] = words
    const [l, r] = /from/i.test(link) ? [two, one] : [one, two]
    return expressionRef(`${l} ${{ add: '+', subtract: '-', multiply: '*', divide: '÷' }[verb.toLowerCase()]} ${r}`)
  }
  if (/^\D{0,14}\d+ \d+ ?\/ ?\d+ ?[-+x×*·÷]/i.test(t) && !/[a-wyz]{3}/i.test(t.replace(/work out|calculate|what is/i, ''))) return { why: 'I can check plain fractions so far, not mixed numbers.' }
  if (/^\d+ ?\/ ?\d+ of \d+$/i.test(t)) return { why: 'I can check two fractions with a sign between them so far.' }
  const f = t.match(/^(?:work out|calculate|evaluate|compute|add|subtract|multiply|divide|simplify|find|what is)?\s*:?\s*\(?(\d+) ?\/ ?(\d+)\)? ?([-+x×*·÷:]) ?\(?(\d+) ?\/ ?(\d+)\)?\s*=?\s*\??$/i)
  if (f) {
    const [a, b, c, d] = [f[1], f[2], f[4], f[5]].map(Number)
    const op = /[+-]/.test(f[3]) ? f[3] : /[÷:]/.test(f[3]) ? '/' : '*'
    if (!a || !b || !c || !d || (op === '-' && a / b <= c / d)) return { why: 'I can check fractions with a result above zero so far.' }
    return { ref: { family: 'fraction', p: { a, b, op, c, d } } }
  }
  if (/tangent|=\s*0|between|through/i.test(t)) return null
  if (/integra|∫|antiderivative/i.test(t)) return { why: 'I can’t check integrals yet.' }
  if (/\blimit|\blim\b/i.test(t)) return { why: 'I can’t check limits yet.' }
  if (/^(?:evaluate|substitute)\b/i.test(t)) return { why: 'I check problems with something to work out for x. This one only puts a number in.' }
  const given = t.match(/^(?:if |given |given that |let )?(?:f\(x\)|y) ?= ?(.+?)[,;.]? (?:and |then )?(?:find|what is|work out|calculate) (?:the value of )?(?:f'|y'|dy\/dx)(?: ?\((?:x|(-?\d+))\))?(?: (?:at|when) x ?= ?(-?\d+))?$/i)
  if (given) return expressionRef(`differentiate ${given[1]}${given[2] ?? given[3] ? ` at x = ${given[2] ?? given[3]}` : ''}`)
  const sign = t.match(/^(?:find )?d ?\/ ?dx ?(?:of )?[([]?(.+?)[)\]]?$/i)
  if (sign && /x/.test(sign[1])) return expressionRef(`differentiate ${sign[1]}`)
  // Only an expression, with no word about what to do with it.
  if (/^[-+*·^/().\d\sa-z]+$/i.test(t) && !/[a-z]{2}/i.test(t) && /[a-z]/i.test(t) && /\d/.test(t) && (/[-+(]/.test(t) || (/\^.*[*·/a-z]/i.test(t) && !collected(oneLetter(t).node ?? { k: 'num', v: 0 } as Node)))) {
    const got = oneLetter(t)
    if (got.terms && !collected(got.node!)) return expressionRef(`expand ${t}`)
    return { why: got.why ?? 'Say what to do with this one: factor it, differentiate it, or set it equal to something.' }
  }
  if (/^(?:differentiate|derive)\s+(?:y ?= ?|f\(x\) ?= ?)?-?\d+(?:\.\d+)?\s*\.?$/i.test(t)) return { why: 'A number on its own never changes, so its derivative is 0. There’s no step in it to check.' }
  const der = t.match(/^(?:differentiate|derive|(?:find|what is) (?:the )?(?:derivative|gradient|slope|dy\/dx|f'\(x\)|y')(?: of| for| if| when)?)\s*:?\s*(?:the (?:curve|function|graph)(?: of)? )?(?:(?:y|f\(x\)) ?= ?)?(.+)$/i)
  if (der && /[a-z]/i.test(der[1]) && !/\bline\b|through|points?\b/i.test(t)) {
    const [, e, x] = der[1].match(/^(.*?)(?:,? (?:at|when|where) (?:the point where )?x ?= ?(-?\d+))?$/i)!
    const got = oneLetter(e)
    if (!got.terms) return { why: got.why }
    if (!collect(got.terms).some(([, p]) => p)) return { why: 'There’s no x left in this one.' }
    if (got.v) return { why: 'I can differentiate with respect to x so far.' }
    return { ref: { family: 'derive', p: { e: got.e!, ...(x === undefined ? {} : { x: Number(x) }) } } }
  }
  const ex = t.replace(/^write (?:this |it )?(?:as|using) (?:a single|one) (?:power|exponent)\s*:?\s*/i, 'simplify ').match(/^(?:expand(?: and simplify)?|multiply(?: out| the (?:binomials|polynomials|brackets))?|find the product(?: of)?|use foil(?: to (?:multiply|expand))?|distribute|simplify|(?:collect|combine) (?:the )?like terms(?: in)?)\s*:?\s*([^=]+)$/i)
  if (ex) {
    const got = oneLetter(ex[1])
    if (!got.terms) return { why: got.why }
    if (collected(got.node!)) return { why: 'This is already as short as it gets.' }
    if (!collect(got.terms).length) return { why: 'Everything in this one cancels out.' }
    return { ref: { family: 'expand', p: { e: got.e!, ...(got.v ? { v: got.v } : {}) } } }
  }
  const fac = t.match(/^factor(?:i[sz]e)?(?: (?:completely|fully|out))?\s*:?\s*([^=]+)$/i)
  if (fac) {
    const got = oneLetter(fac[1])
    if (!got.terms) return { why: got.why }
    const all = collect(got.terms)
    const [a, b, c] = [2, 1, 0].map((q) => all.find((m) => m[1] === q)?.[0] ?? 0)
    if (all.some(([k, q]) => q > 2 || !Number.isInteger(k))) return { why: 'I can factor whole numbers and powers up to x² so far.' }
    if (all.length < 2) return { why: 'There’s only one term here.' }
    if (a && c && !Number.isInteger(Math.sqrt(b * b - 4 * a * c))) return { why: 'This one has no factors with whole numbers in them.' }
    if (!(a && c) && !(a && b) && gcd(b, c) === 1) return { why: 'These terms share nothing that can be taken out.' }
    return { ref: { family: 'factor', p: { a, b, c, ...(got.v ? { v: got.v } : {}) } } }
  }
  return null
}

const num = '(\\d+(?:,\\d{3})*(?:\\.\\d+)?)'
const read = (t?: string) => (t === undefined ? undefined : Number(t.replace(/,/g, '')))
const units: Record<string, Record<string, string>> = {
  speed: { v: '(?:km ?\\/ ?h|kph|mph|mi ?\\/ ?h|c?m ?\\/ ?s|ft ?\\/ ?s|(?:km|kilomet\\w+|miles?|met\\w+|centimet\\w+|feet) (?:per|an|a|each) (?:hour|minute|second))', d: '(?:km|kilomet\\w+|miles?|mi|cm|centimet\\w+|ft|feet|m|met(?:re|er)s?)(?! ?(?:\\/|per|an|a|each)\\b)(?! ?\\/)', t: '(?:hours?|hrs?|h|minutes?|mins?|seconds?|secs?|s)' },
  density: { D: '(?:k?g ?\\/ ?c?m(?:³|\\^?3))', m: 'k?g(?! ?\\/)', V: '(?:cubic \\w+|c?m(?:³|\\^?3))' },
  accel: { a: 'm ?\\/ ?s(?:²|\\^?2)', v: 'm ?\\/ ?s(?!²|\\^?2|\\d)', t: '(?:seconds?|secs?|s)\\b' },
  fall: { h: '(?:m|met(?:er|re)s?)(?! ?\\/)', t: '(?:s|sec(?:ond)?s?)' },
  force: { F: '(?:N|newtons?)', m: 'kg', a: 'm ?\\/ ?s(?:²|\\^?2)' },
  ohm: { V: '(?:V|volts?)', I: '(?:A|amps?|amperes?)', R: '(?:Ω|ohms?)' },
}
const words: Record<string, string> = { A: 'area', P: 'perimeter', C: 'circumference', V: 'volume', b: 'base|bottom side', h: 'height|altitude|high|tall|deep', l: 'length|long', w: 'width|wide|breadth', r: 'radius|radii', a: 'top side' }

/** Homework that is one rule with numbers in it: an area, a volume, a speed, a force. */
/** 2 hours 30 minutes is 2.5 hours. 20 minutes is no short decimal, so that one is left alone. */
export const clock = (text: string) => {
  const one = text.replace(/(\d+) ?h(?:(?:ou)?rs?)?\.? ?(?:and )?(\d+) ?m(?:in(?:ute)?s?)?\b/i, (all, h, m) => (Number(m) % 3 ? all : `${Number(h) + Number(m) / 60} hours`))
  // Miles and kilometres go with hours: 60 miles in 90 minutes is 40 miles per hour.
  return /\b(?:km|kilomet\w+|miles?|mi|mph|kph)\b/i.test(one) && !/(?:per|a|an|each|\/) ?min/i.test(one) ? one.replace(/(\d+) ?min(?:ute)?s?\b/i, (all, m) => (Number(m) % 3 ? all : `${Number(m) / 60} hours`)) : one
}
/** The short school forms, in the words the rules below know. */
const short = (text: string) =>
  text
    .replace(/\bfrom (?:rest|0(?: ?m ?\/ ?s)?) to (\d+(?:\.\d+)?) ?(m ?\/ ?s)/i, 'by $1 $2')
    .replace(/^\s*increase\s+[$£€]?\s?(\d+(?:\.\d+)?)\s+by\s+(\d+(?:\.\d+)?) ?(?:%|percent)\.?\s*$/i, 'Something costs $$$1 and goes up by $2%. What does it cost now?')
    .replace(/^\s*(?:decrease|reduce)\s+[$£€]?\s?(\d+(?:\.\d+)?)\s+by\s+(\d+(?:\.\d+)?) ?(?:%|percent)\.?\s*$/i, 'Something costs $$$1 and is $2% off. What does it cost now?')
    .replace(/^\s*(?:write|express|give)\s+(\d+(?:\.\d+)?)\s+(?:out of|as a percent(?:age)? of)\s+(\d+(?:\.\d+)?)(?:\s+as a percent(?:age)?)?\.?\s*$/i, 'What percent of $2 is $1?')

/** Rules with one usual question each, read straight from its usual words. */
function oneRef(all: string): Read {
  const t = all.replace(/\s*Call it [A-Za-z]\.?\s*$/i, '')
  const is = (w: RegExp) => w.test(t)
  const at = (w: string) => read(t.match(new RegExp(w, 'i'))?.[1])
  const of = (k: string, p: Record<string, number | undefined>, need: string): Read => (Object.values(p).every((v) => v !== undefined && v > 0) ? { ref: { family: 'formula', p: { k, ...p } as Ref['p'] } } : { why: need })
  const part = t.match(/^(?:what is|what[’']s|find|calculate|work out)?:? ?(\d+) ?\/ ?(\d+) of \$? ?(\d+(?:\.\d+)?) ?[?.]?$/i)
  if (part) return Number(part[1]) < Number(part[2]) ? of('share', { n: Number(part[1]), d: Number(part[2]), W: Number(part[3]) }, '') : { why: 'I can check fractions smaller than 1 of a number so far.' }
  if (is(/\binterest\b/i) && is(/\d ?(?:%|percent)/i)) {
    if (is(/compound/i)) return { why: 'I can check simple interest so far, not compound interest.' }
    if (is(/how much (?:money )?(?:will|do|would|does)[^?]*\b(?:have|total|altogether|worth)|total amount|final (?:amount|balance)/i)) return { why: 'I can check the interest itself so far. Ask for that, and add it to the amount at the end.' }
    return of('interest', { P: at('[$£€] ?' + num), r: at(num + ' ?(?:%|percent)'), t: at(num + '[- ]?(?:years?|yrs?)') }, 'I need the amount, the yearly percent and the number of years to check the interest.')
  }
  const [kg, ms] = [at(num + ' ?kg'), at(num + ' ?(?:m ?\\/ ?s|met(?:er|re)s? per second)(?!\\^|²)')]
  if (is(/kinetic energy/i)) return of('ke', { m: kg, v: ms }, 'I need the mass in kg and the speed in m/s to check a kinetic energy.')
  if (is(/momentum/i) && is(/\d/)) return of('mom', { m: kg, v: ms }, 'I need the mass in kg and the speed in m/s to check a momentum.')
  const two = t.match(/from (\d+(?:\.\d+)?) ?(?:m ?\/ ?s )?to (\d+(?:\.\d+)?) ?m ?\/ ?s\b(?!\^|²)/i)
  if (two && Number(two[1]) > 0 && is(/accelerat/i) && !is(/\d ?kg/i)) return Number(two[1]) < Number(two[2]) ? of('gain', { v: Number(two[2]), s: Number(two[1]), t: at(num + ' ?s(?:ec(?:ond)?s?)?\\b') }, 'I need both speeds and the time in seconds to check an acceleration.') : { why: 'I can check something that speeds up so far, not something that slows down.' }
  if (is(/\bsphere|spherical/i) && is(/volume/i)) { const dia = at('diameter\\D{0,14}' + num); return dia ? { ref: { family: 'formula', p: { k: 'ball', dia } } } : of('ball', { r: at('radius\\D{0,14}' + num) ?? at(num + ' ?[a-z]* radius') }, 'I need the radius or the diameter to check a sphere.') }
  if (is(/\bcube\b/i) && is(/surface/i)) return of('cube', { a: at('(?:sides?|edges?|length)\\D{0,14}' + num) ?? at(num + ' ?[a-z]* ?(?:sides?|edges?|cube)') }, 'I need the length of a side to check a cube.')
  if (is(/parallelogram/i) && is(/area/i)) return of('slant', { b: at('base\\D{0,14}' + num) ?? at(num + ' ?[a-z]* base'), h: at('height\\D{0,14}' + num) ?? at(num + ' ?[a-z]* height') }, 'I need the base and the height that stands on it to check a parallelogram.')
  return null
}

export function formulaRef(text: string): Read {
  const t = short(clock(text)).replace(/²/g, '^2').replace(/³/g, '^3').replace(/(\d) ?ml\b/gi, '$1 cm^3')
  const one = oneRef(t)
  if (one) return one
  const is = (w: RegExp) => w.test(t)
  const asks = (w: string) => new RegExp(`^(?:the )?(?:${w})\\b|(?:find|what|calculate|work out|how)[^.?]*\\b(?:${w})\\b|\\b(?:${w})\\b[^.?]*\\?`, 'i').test(t)
  const right = is(/right[- ](?:angled )?triangle/i) && is(/\blegs?\b/i) && asks('area')
  const off = is(/\$ ?\d/) && is(/\d ?(?:%|percent)/i) && !is(/original|before|was the price|used to/i)
  const newton = is(/\bforce\b|\d ?N\b|newton|accelerat/i) && is(/\d ?kg\b/i)
  const amounts = (t.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((q) => read(q)!)
  const whichPercent = is(/(?:what|which) (?:percent|percentage)/i) && !is(/(?:percent|percentage|%) of\b|out of/i)
  const moved = whichPercent && is(/\bfrom\b|\bwas\b|\bwere\b|\bnow\b|used to/i)
  if (amounts.length === 2 && !is(/\d ?(?:%|percent)/i) && (moved || is(/(?:percent|percentage|%) ?(?:of )?(?:increase|decrease|change|rise|drop|growth|reduction|discount)|(?:what|which) (?:percent|percentage)[^.?]*\b(?:go|goes|gone|went|up|down|rise|rose|drop\w*|fell|fall|increas\w*|decreas\w*|chang\w*|grow|grew|off|discount|reduction|saving|saved?|cheaper|rais\w*)\b/i))) {
    // "to 60 from 50" names the new value first.
    const turned = /\bto \$? ?\d[\d,.]*[^.?]{0,12}? from \$? ?\d/i.test(t)
    // "It was $40" and "used to cost $40" name the first value, wherever they stand.
    const old = read(t.match(/\b(?:was|were|from|originally|normally|usually|regular(?:ly)?|used to (?:be|cost)|before)[^.?\d]{0,14}\$? ?(\d+(?:,\d{3})*(?:\.\d+)?)/i)?.[1])
    const other = old === amounts[1] && !/\bfrom\b/i.test(t)
    const [W, N] = turned || other ? [amounts[1], amounts[0]] : amounts
    if (/discount|\boff\b|\bsale\b|reduc|sav(?:e|ing)/i.test(t) && N > W) return { why: 'A discount makes a price smaller, and here the new price is bigger. Say which price came first.' }
    return !W ? { why: 'It starts at 0, and nothing can be compared with 0.' } : W === N ? { why: 'These two values are the same, so nothing changed.' } : { ref: { family: 'formula', p: { k: N > W ? 'grow' : 'drop', W, N } } }
  }
  if (whichPercent && amounts.length === 2 && !is(/\d ?(?:%|percent)/i)) return { why: 'I can’t tell what the percent is a part of. Ask “what percent of 80 is 12”, or say what it was before and what it is now.' }
  // The amount that comes off or goes on is a part of the first price, not the new price.
  const change = off && is(/how much (?:money )?(?:(?:do|did|does|would|will|can) \w+(?: \w+)? sav|(?:is|was) (?:the |an? )?(?:\d+(?:\.\d+)? ?(?:%|percent) )?(?:discount|tip|tax|sav))|\b(?:find|what is|what's|calculate) the (?:discount|tip|tax|saving|amount (?:saved|off|of (?:the )?(?:discount|tip|tax)))/i)
  if (change && is(/\bpaid\b|\bpays?\b|after|now cost/i)) return { why: 'That takes two steps: first the price before, then the difference. Ask for the price before, or type an equation such as 0.9p = 90.' }
  const faster = is(/accelerat|speeds? up/i) && is(/\d ?m ?\/ ?s/i) && is(/\d ?s(?:ec(?:ond)?s?)?\b/i) && !is(/\d ?kg/i)
  if (faster && /\bfrom [1-9]/i.test(t)) return { why: 'I can check an acceleration from rest so far.' }
  const fallen = is(/\b(?:dropped|drops?|falls?|fell|falling|free[- ]?fall|let go)\b/i) && is(/how long|how high|\btime\b|height|\btall\b|how far/i) && !is(/%|percent|price|temperature|°/i) && is(/\d ?(?:m|met(?:er|re)s?|s|sec(?:ond)?s?)\b(?! ?\/)/i)
  if (fallen && is(/thrown|throws?|kick|launch|initial|bounce|horizontal/i)) return { why: 'I can check something that is simply dropped so far, not something that is thrown.' }
  if (fallen && is(/g ?= ?(?!9\.8(?!\d))\d/i)) return { why: 'I work with g = 9.8 m/s² so far. Use that and I can check it.' }
  if (fallen && is(/how fast|(?:speed|velocity)[^.]*\?/i)) return { why: 'I can check how long a fall takes or how high it starts so far, not how fast it ends.' }
  const angles = is(/triangle/i) && is(/\bangles?\b/i) && is(/third|other|missing|remaining|last|unknown/i) && !is(/\d ?(?:cm|mm|m|km|in|ft|units)\b/i)
  const k = angles ? 'third' : fallen ? 'fall' : newton ? 'force' : faster ? 'accel' : change ? 'part' : is(/\d ?(?:%|percent) of (?:\$? ?\d|what)|what percent/i) ? 'part' : off && !/\btax|\btip\b|mark(?:ed)?[- ]?up/i.test(t) && is(/\boff\b|discount|\bsale\b(?! tax)|reduc|decreas|mark(?:ed)?[- ]?down/i) ? 'off' : off && is(/increas|rise|rose|goes up|went up|\btax(?:es)?\b|\btip\b|raise|mark(?:ed)?[- ]?up/i) ? 'up' : is(/trapez/i) ? 'trap' : is(/cylinder/i) ? 'tube' : is(/\bcircle|circular/i) ? (is(/circumference|around|perimeter/i) ? 'round' : 'circle') : is(/box|cuboid|rectangular prism|\bcube\b/i) ? 'box' : right || (is(/triangle/i) && is(/\bbase\b/i) && is(/height|altitude/i) && !is(/equal|two sides|isosceles/i)) ? 'tri' : is(/rectang|\bsquare\b(?! (?:cm|units|met|feet|root))/i) ? (is(/perimeter/i) ? 'per' : 'rect') : is(/density/i) ? 'density' : is(/\bforce\b|newton/i) && is(/mass|accelerat|kg/i) ? 'force' : is(/volt|resist|\bohms?\b/i) ? 'ohm' : is(/speed|how fast|how far|how long|distance/i) && is(/\d ?(?:km|kilomet|miles?|mi\b|m\b|met|mph|kph|cm\b|centimet|ft\b|feet)/i) && is(/hour|\bh\b|minute|second|\ds\b|\d s\b|mph|kph/i) && !is(/°|degree|angle|thrown|kick|launch/i) ? 'speed' : ''
  if (!k) return null
  const rule = rules[k]
  const all = Object.keys(rule.letters)
  const p: Ref['p'] = { k }
  if (/^(part|off|up)$/.test(k)) {
    if ((t.match(/%|percent/gi) ?? []).length > 1) return { why: 'I can check one percent and one amount at a time so far.' }
    const rate = read(t.match(new RegExp(`${num} ?(?:%|percent)`, 'i'))?.[1])
    const rest = (t.replace(/\d+(?:\.\d+)? ?(?:%|percent)/gi, '').match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((v) => read(v)!)
    if (rate !== undefined) p.p = rate
    // "18 is what percent of 72" and "what percent of 72 is 18": the whole is the number after "of".
    if (rate === undefined && rest.length === 2) {
      p.W = read(t.match(new RegExp(`\\bof \\$? ?${num}`, 'i'))?.[1]) ?? rest[1]
      p.P = p.W === rest[0] ? rest[1] : rest[0]
    }
    else if (rest.length === 1) p[/of what/i.test(t) ? 'P' : 'W'] = rest[0]
    else return { why: 'I can check one percent and one amount at a time so far.' }
  } else if (k === 'third') {
    const both = (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
    if (is(/right[- ]angled|right triangle/i) && both.length === 1) both.unshift(90)
    if (both.length !== 2) return { why: 'I need two angles of the triangle to find the third.' }
    if (both[0] + both[1] >= 180) return { why: 'These two angles already make 180° or more, so there is no such triangle.' }
    ;[p.a, p.b] = both
  } else if (units[k]) {
    const mixed = Object.values(unitsIn(t)).some((u) => u.length > 1)
    if (mixed && k === 'speed') return { why: 'The units don’t match. Change them first, so that everything is in the same unit.' }
    for (const l of all) {
      const hit = t.match(new RegExp(`${num} ?${units[k][l]}(?![a-z])`, /[NVA]/.test(l) || k === 'ohm' ? '' : 'i'))
      if (hit) p[l] = read(hit[1])!
    }
    if (k === 'speed') {
      const { time: [time = 'h'] = [], length: [far = 'km'] = [] } = unitsIn(t)
      Object.assign(p, far === 'km' ? {} : { du: far }, time === 'h' ? {} : { tu: time })
    }
    if (k === 'density' && /kg/i.test(t)) return { why: 'I can check densities in grams and cm³ so far.' }
  } else {
    const by = t.match(new RegExp(`${num} ?[a-z]* ?(?:by|x|×) ?${num}(?: ?[a-z]* ?(?:by|x|×) ?${num})?`, 'i'))
    const legs = right && t.match(new RegExp(`legs?\\D*${num}\\D+${num}`, 'i'))
    const sides = k === 'trap' && t.match(new RegExp(`(?:sides|bases)\\D*${num}\\D{1,14}${num}`, 'i'))
    const side = is(/\bsquare\b/i) && !is(/rectang/i) && t.match(new RegExp(`side\\D{0,14}${num}|${num} ?[a-z]* ?sides?`, 'i'))
    const pair = k === 'rect' && t.match(new RegExp(`\\bsides\\b\\D*${num}\\D{1,14}${num}`, 'i'))
    const cube = is(/\bcube\b/i) && t.match(new RegExp(`(?:side|edge)\\D{0,14}${num}|${num} ?[a-z]* ?(?:sides?|edges?)`, 'i'))
    if (cube) p.l = p.w = p.h = read(cube[1] ?? cube[2])!
    else if (side) p.l = p.w = read(side[1] ?? side[2])!
    else if (by) [p.l, p.w, p.h] = [by[1], by[2], by[3]].map(read) as number[]
    else if (pair) [p.w, p.l] = [read(pair[1])!, read(pair[2])!].sort((x, y) => x - y)
    else if (legs) [p.b, p.h] = [read(legs[1])!, read(legs[2])!]
    else {
      if (sides) [p.a, p.b] = [read(sides[1])!, read(sides[2])!].sort((x, y) => x - y)
      // "base 10 cm" and "10 cm base" are both common, and one text sticks to one of them.
      const named = Object.values(words).join('|')
      const after = t.search(new RegExp(`\\b(?:${named}|diameter)\\b`, 'i')) < t.search(/\d/)
      const grab = (w: string) => read(t.match(new RegExp(after ? `\\b(?:${w})\\b(?:(?!\\b(?:${named}|diameter)\\b)[^\\d.?]){0,26}${num}` : `${num} ?(?:cm|mm|km|m|ft|feet|foot|in|inch|inches)?(?:\\^[23])?[- ]?(?:${w})\\b`, 'i'))?.[1])
      // "The area of the triangle is 30 cm²" gives the result and asks for a side.
      const whole = read(t.match(new RegExp(`\\b(?:${words[all[0]]})\\b(?: of (?:a|an|the|this) [a-z]+)? ?(?:is|=|:|of) ?${num}`, 'i'))?.[1])
      if (whole !== undefined) p[all[0]] = whole
      for (const l of all) if (p[l] === undefined) { const v = grab(words[l]) ?? (sides && l === 'h' ? read(t.match(new RegExp(`(?:${words.h})[^\\d.?]{0,16}${num}`, 'i'))?.[1]) : undefined); if (v !== undefined) p[l] = v }
      const dia = grab('diameter')
      if (dia !== undefined && all.includes('r')) p.dia = dia
    }
    for (const l of ['l', 'w', 'h']) if (p[l] === undefined || !all.includes(l)) delete p[l]
  }
  const missing = all.filter((l) => p[l] === undefined && !(l === 'r' && p.dia !== undefined))
  if (missing.length !== 1) return { why: `I need ${all.length - 1} numbers with their names to check this ${rule.title.toLowerCase()}.` }
  const want = missing[0]
  if (want !== all[0] && !rule.back[want]) return { why: `I can check the ${rule.letters[all[0]][0]} of this so far.` }
  // "Triangle with base 10 cm and height 4 cm" asks for nothing in words, and only one thing is missing.
  const silent = !/\?|\b(?:find|what|how|calculat\w*|work|determine|estimate|which|who|when|where|why|is|are|does|can|show|prove|explain|draw|perimeter|diagonal)\b/i.test(t)
  if (!units[k] && !/^(part|off|up|third)$/.test(k) && !silent && !asks(words[want]) && !(want === 'C' && /around/i.test(t))) return { why: `I can only find the ${rule.letters[want][0]} from these numbers, and that isn’t what it asks.` }
  return { ref: { family: 'formula', p } }
}
