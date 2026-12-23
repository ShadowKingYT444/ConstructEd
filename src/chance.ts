// One pick out of a bag, a class or a die. The page counts everything first, because that is where most answers go wrong.
import { isPlain, mentions, same, value } from './math.ts'
import type { Line } from './math.ts'
import { has, letter, reaches } from './pages.ts'
import type { Page, Ref } from './pages.ts'

const things = 'marbles?|balls?|beads?|counters?|sweets|candies|cand(?:y|ies)|jelly ?beans|socks|cards|tiles|pens|pencils|crayons|balloons|cubes|blocks|chips|tokens|discs|buttons|apples|cupcakes|cookies|flowers|tickets|shirts|cars|fish|students|people|children|kids|books|fruits?|coins|stickers|pieces|sections|slices|eggs|gumballs|chocolates|bulbs|players|members'
const sides = (what: string, n: number): number[] => {
  const all = Array.from({ length: n }, (_, i) => i + 1)
  const k = Number(what.match(/\d+/)?.[0])
  if (/even/.test(what)) return all.filter((v) => v % 2 === 0)
  if (/odd/.test(what)) return all.filter((v) => v % 2)
  if (/prime/.test(what)) return all.filter((v) => [2, 3, 5, 7, 11, 13, 17, 19].includes(v))
  if (/multiple/.test(what)) return all.filter((v) => v % k === 0)
  if (/at least|or (?:more|higher|greater)/.test(what)) return all.filter((v) => v >= k)
  if (/at most|or (?:less|lower|fewer)/.test(what)) return all.filter((v) => v <= k)
  if (/more|greater|higher|bigger|larger|above/.test(what)) return all.filter((v) => v > k)
  if (/less|lower|smaller|fewer|below|under/.test(what)) return all.filter((v) => v < k)
  return all.filter((v) => v === k)
}

/** Reads "a bag has 3 red and 5 blue marbles, what is the chance of a red one" and one roll of a die. */
export function chanceRef(t: string): { ref?: Ref; why?: string } | undefined {
  if (!/probabilit|\bchance\b|how likely|\bP\s*\(/i.test(t)) return
  const question = t.match(/[^.?!]*(?:probabilit|\bchance\b|how likely|\bP\s*\()[^?!]*[?!.]?/i)?.[0] ?? t
  if (/\b(?:two|three|both|twice|again|replac\w+|second|each)\b|\b[23] (?:dice|coins|cards|marbles|balls|times)\b/i.test(t)) return { why: 'I can check the chance of one pick or one roll so far, not of two in a row.' }
  if (/\b(?:die|dice|number cube|spinner)\b/i.test(t) && !/\d+ (?:red|blue|green|yellow)/i.test(t)) {
    const n = Number(t.match(/(\d+)[- ]?(?:sided|equal|sections)/i)?.[1] ?? 6)
    const what = question.match(/\b(?:an? )?(even|odd|prime)(?: number)?|(?:a )?multiple of \d+|(?:at (?:least|most)|(?:more|greater|higher|bigger|larger|less|lower|smaller|fewer) than|above|below|under) (?:an? )?\d+|\d+ or (?:more|higher|greater|less|lower|fewer)|(?:an? |the number )?\d+(?!\s*(?:sided|-sided|equal|sections))\b/i)?.[0]
    if (!what || n > 20) return { why: 'I can’t tell which numbers count here. Say it like “a 4”, “an even number” or “more than 4”.' }
    const good = sides(what.toLowerCase(), n)
    if (!good.length || good.length === n) return { why: good.length ? 'Every side fits, so this is certain to happen.' : `None of the ${n} sides fits, so this can’t happen.` }
    return { ref: { family: 'chance', p: { die: n, pick: what.toLowerCase().replace(/^the number /, 'a ').replace(/^(\d+)$/, 'a $1').replace(/^(even|odd|prime)( number)?$/, (_, w: string) => `${/^[aeo]/.test(w) ? 'an' : 'a'} ${w} number`).replace(/^(an? (?:even|odd|prime))$/, '$1 number').replace(/^(?=more|great|high|big|larg|less|low|small|few|at |above|below|under)/, '') } } }
  }
  const of = new Map<string, number>()
  const skip = /^(?:of|are|is|or|and|more|less|times|in|to|at|by|random|different|total|other|cm|m|kg|percent)$/i
  for (const m of t.matchAll(new RegExp(`(\\d+) ([a-z]+)(?: (${things}))?`, 'gi'))) if (!skip.test(m[2]) && !new RegExp(`^(?:${things})$`, 'i').test(m[2])) of.set(m[2].toLowerCase(), Number(m[1]))
  const thing = t.match(new RegExp(`\\b(${things})\\b`, 'i'))?.[1]?.toLowerCase() ?? ''
  // "12 students, 5 of them wear glasses" gives the total and one part.
  const total = t.match(new RegExp(`(\\d+) (?:${things})`, 'i'))
  const part = t.match(/(\d+) (?:of (?:them|these|which|those) )?(?:are|is|wears?|have|has|play|like) ([a-z]+)/i)
  if (total && part && !of.size && Number(part[1]) < Number(total[1])) { of.set(part[2].toLowerCase(), Number(part[1])); of.set('other', Number(total[1]) - Number(part[1])) }
  if (of.size < 2) return { why: 'I need to know how many there are of each kind to check a probability.' }
  const names = [...of.keys()]
  const near = (w: string) => new RegExp(`\\b${w.replace(/s$/, '')}s?\\b`, 'i')
  const asked = names.filter((w) => near(w).test(question.replace(/^[^,;:]*\bhas\b.*?(?=what|find)/i, '')))
  const said = asked.length && asked.length < names.length ? asked : names.filter((w) => near(w).test(question.slice(question.search(/probabilit|\bchance\b|likely|P\s*\(/i))))
  if (!said.length || said.length === names.length) return { why: 'I can’t tell which kind the question asks for. Name one of the kinds it lists.' }
  const not = new RegExp(`\\b(?:not|isn[’']t|never)\\b[^.?]*\\b${said[0].replace(/s$/, '')}`, 'i').test(question)
  return { ref: { family: 'chance', p: { of: names.map((w) => `${w} ${of.get(w)}`).join(', '), pick: `${not ? '!' : ''}${said.join('|')}`, thing } } }
}

export function chance(p: Ref['p']): Page {
  const die = p.die === undefined ? 0 : Number(p.die)
  const of: [string, number][] = die ? [] : String(p.of).split(',').map((t) => { const [, w, n] = t.trim().match(/^(.+) (\d+)$/)!; return [w, Number(n)] })
  const not = String(p.pick).startsWith('!')
  const picks = String(p.pick).replace(/^!/, '').split('|')
  const fits = die ? sides(String(p.pick), die) : []
  const good = die ? fits.length : of.reduce((s, [w, n]) => s + (picks.includes(w) !== not ? n : 0), 0)
  const n = die || of.reduce((s, [, k]) => s + k, 0)
  const thing = String(p.thing ?? '')
  const list = (all: string[]) => all.join(', ').replace(/, ([^,]*)$/, ' and $1')
  const names = picks.join(' or ')
  /** "a red one" for things with a colour, "one of the boys" for people. */
  const one = die ? String(p.pick) : thing ? `${not ? 'one that isn’t' : /^[aeiou]/.test(names) ? 'an' : 'a'} ${names}${not ? '' : ' one'}` : `${not ? 'someone who isn’t one' : 'one'} of the ${names}`
  const many = die ? 'the sides that fit' : `the ${not ? 'ones you want' : `${names}${thing ? ' ones' : ''}`}`
  const every = die ? 'sides' : thing || 'names'
  const P = good / n
  const adds = of.map(([, k]) => k).join(' + ')
  /** Every total you can reach on the way: 3, 3 + 4, 3 + 4 + 5. */
  const partial = of.reduce<number[]>((all, [, k]) => [...all, ...all.map((v) => v + k)], [0])
  const fair = (l: Line) => die > 0 || (l.raw.match(/\d+/g) ?? []).every((d) => partial.includes(Number(d)))
  const total = die ? `n = ${die}` : `n = ${adds} = ${n}`
  const rounded = (t: string) => { const d = t.split('.')[1]?.length ?? 0; return d >= 2 && P.toFixed(d) === Number(t).toFixed(d) }
  const at = (l: Line) => l.parts.flatMap((q) => (mentions(q, 'P') ? q.filter((t) => !mentions([t], 'P')).map((t) => value(t, { n })) : []))
  return {
    ref: { family: 'chance', p },
    title: 'Probability',
    subject: 'Numbers',
    prompt: die
      ? `You roll a fair die with ${die} sides, numbered 1 to ${die}. What is the probability of rolling ${one.replace(/^more than/, 'greater than').replace(/^(?=(?:greater|higher|bigger|larger|less|lower|smaller|fewer|above|below|under)\b)/, 'a number ')}? Call it P.`
      : `There are ${list(of.map(([w, k]) => `${k} ${w}`))}${thing ? ` ${thing}` : ''}. You pick one without looking. What is the probability that it’s ${one}? Call it P.`,
    names: [letter('P', 'probability|prob|chance'), [/^(n|total)/i, 'n']],
    units: [],
    cases: [[{ P, n }]],
    loose: 0,
    keys: ['P', 'n', '/'],
    answer: `P = ${good}/${n}`,
    asks: 'P',
    moves: [
      {
        id: 'total',
        name: 'Count everything',
        ask: die ? 'How many ways can the die land? Write it, starting n =' : `How many ${every} are there altogether? Write it, starting n =`,
        nudge: die ? 'You roll it once. How many different things could you see on top?' : 'You reach in once. How many different ones could end up in your hand?',
        idea: die ? 'Count every side, also the ones you don’t want.' : `Add up every kind, also ${many}.`,
        ink: total,
        why: die ? 'Every side is as likely as any other, so all of them count.' : 'Each one is as likely to be picked as any other, so all of them count.',
        needs: [],
        match: (l) => fair(l) && ((!has(l, 'P') && l.parts.some((q) => q.length > 1 && q.some((t) => !mentions([t], 'n') && same(value(t, {}), n)) && (mentions(q, 'n') || q.some((t) => !isPlain(t))))) || (has(l, 'P') && !reaches(l, 'P') && /\+/.test(l.raw))),
      },
      {
        id: 'value',
        name: 'Compare what you want with everything',
        ask: `There are ${n} ${every}. Finish: P =`,
        nudge: `Out of those ${n}, how many would be ${one}?`,
        idea: `Put ${many} on top and all ${n} at the bottom.`,
        ink: `P = ${good}/${n}`,
        why: 'A probability is the part you want out of everything that could happen, so it is never more than 1.',
        needs: ['total'],
        match: (l) => reaches(l, 'P'),
      },
    ],
    read: (typed) => {
      const t = typed
        .replace(/\b(?:P|Pr|prob|probability)\s*\([^)]*[a-z][^)]*\)/i, 'P')
        .replace(/(\d+) (?:out of|in|of) (\d+)/gi, '$1/$2')
        .replace(/(\d+(?:\.\d+)?) ?%/g, (_, d: string) => { const v = Number(d) / 100; return same(v, P, 0.0051) && Math.abs(v - P) < 0.0051 && (/\./.test(d) ? Math.abs(v - P) < 0.00051 : !Number.isInteger(P * 100)) ? `${good}/${n}` : String(Number(v.toFixed(6))) })
        .replace(/(?<![\d./])0?\.\d+(?![\d/])/g, (d) => (rounded(d) ? `${good}/${n}` : d))
      const count = t.match(new RegExp(`^\\s*(\\d+) (?:${things})(?: (?:in total|altogether|in all))?\\s*$`, 'i'))
      if (count) return `n = ${count[1]}`
      return /^\s*\d[\d./]*\s*(?:\/\s*\([\d\s+]+\))?\s*$/.test(t) && /[./]/.test(t) ? `P = ${t}` : t
    },
    wrong: (l) => {
      const is = (v: number) => at(l).some((w) => same(w, v, 0.004))
      const counted = l.parts.flatMap((q) => (mentions(q, 'n') && !mentions(q, 'P') ? q.filter((t) => !mentions([t], 'n')).map((t) => value(t, {})) : []))
      if (counted.some((v) => same(v, n - good))) return `That leaves out ${many}. They could be picked too, so count them as well.`
      if (counted.length) return die ? 'Count the sides again.' : `Add the numbers in the problem again: ${adds}.`
      if (is(good / (n - good))) return `That compares ${many} with the rest. They can be picked too, so they count at the bottom as well.`
      if (is((n - good) / n)) return die ? 'That’s the chance that it doesn’t happen.' : not ? `That’s the chance for the ${names} ones. The question is about all the others.` : `That’s the chance of not getting ${one}.`
      if (is(n / good)) return 'That’s upside down. A probability is never more than 1.'
      if (is(good)) return `That’s how many there are. A probability also says out of how many.`
      if (good > 1 && is(1 / n)) return die ? 'That’s the chance of one side. More than one fits here.' : 'That’s the chance of one of them in particular. More than one fits here.'
      if (!die && is(1 / of.length)) return `There are ${of.length} kinds, but not the same number of each. Count the ${every}, not the kinds.`
      if (at(l).some((v) => v > 1)) return 'A probability is never more than 1.'
      if (at(l).length) return `Look at top and bottom on their own. How many ${every} are there, and how many of them would be ${one}?`
    },
    half: () => 'Say what it stands for. Write P = in front of the probability, or n = in front of the total.',
    facts: [
      [/total|bottom|all|everything|count|denominator/, 'Every one of them could be the one you get, so all of them belong at the bottom.'],
      [/more than 1|bigger|percent|decimal/, 'Something certain has probability 1, and something impossible has 0. Everything else lies in between. 1/2, 0.5 and 50% all say the same.'],
    ],
    terms: [[/probab|chance/, 'A probability says how likely something is, from 0 (never) to 1 (always).'], [/\bn\b|total/, 'n is how many could be picked in all.'], [/random|without looking|fair/, 'It means that every one has the same chance.']],
  }
}

export function otherChance(p: Ref['p'], n: (lo: number, hi: number, salt?: number) => number): Ref['p'] {
  const pick = <T,>(all: T[], salt: number) => all[n(0, 9999, salt) % all.length]
  if (p.die !== undefined) return { die: pick([6, 6, 8, 10], 2), pick: pick(['an even number', 'an odd number', 'more than 4', 'less than 3', 'a prime number', 'a multiple of 3', 'at least 5'], 3) }
  const kinds = String(p.of).split(',').length
  const [thing, words] = pick<[string, string[]]>([['marbles', ['red', 'blue', 'green', 'yellow', 'white']], ['socks', ['black', 'grey', 'striped', 'white', 'blue']], ['sweets', ['lemon', 'cherry', 'mint', 'orange', 'apple']], ['cards', ['red', 'purple', 'yellow', 'green', 'blue']]], 4)
  const from = n(0, 4, 5)
  const names = Array.from({ length: Math.min(kinds, 5) }, (_, i) => words[(from + i) % 5])
  const picks = String(p.pick).replace(/^!/, '').split('|').length
  return { of: names.map((w, i) => `${w} ${n(2, 9, 6 + i)}`).join(', '), pick: `${String(p.pick).startsWith('!') ? '!' : ''}${names.slice(0, Math.min(picks, names.length - 1)).join('|')}`, thing }
}
