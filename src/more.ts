// Pages about an expression: expand or simplify it, factor it, differentiate it, or add up fractions.
import { bare, isName, isPlain, mentions, putInto, readLine, same, show, value, walk } from './math.ts'
import type { Line, Names, Node } from './math.ts'
import { fixed, gcd, lcm, letter, ratio, spell, xNames } from './pages.ts'
import type { Move, Page, Ref } from './pages.ts'
import { bends } from './slips.ts'
import { isWhole, under, addends, collect, collected, factors, isMono, isSum, pieces, splits, wholes } from './whole.ts'
import type { Term, Whole } from './whole.ts'

const ups = '⁰¹²³⁴⁵⁶⁷⁸⁹'
export const pretty = (t: string) => t.replace(/\^(\d+)/g, (_, d: string) => [...d].map((c) => ups[Number(c)]).join('')).replace(/-/g, '−').replace(/ ?\* ?/g, ' · ')
const power = (p: number) => (p === 0 ? '' : p === 1 ? 'x' : `x^${p}`)
export const write = (all: Term[]) =>
  all.map(([c, p], i) => `${i ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : ''}${p && Math.abs(c) === 1 ? '' : fixed(Math.abs(c))}${power(p)}`).join('') || '0'
const at = (all: Term[], p: number) => all.find((t) => t[1] === p)?.[0] ?? 0
const part = (p: number) => (p === 0 ? 'plain number' : `${pretty(power(p))} term`)
const terms: [RegExp, string][] = [
  [/foil/, 'FOIL is a way to remember the four products of two brackets: first, outer, inner, last.'],
  [/expand|multipl(y|ied) out/, 'To expand means to multiply out, so that no bracket is left.'],
  [/simplif|like terms|\balike\b/, 'To simplify means to join the terms that are alike. 3x and 2x are alike. 3x and 2 aren’t.'],
  [/\bx\b/, 'x stands for any number. The expression has to say the same thing for every x.'],
  [/like terms|alike/, 'Like terms have the same letter with the same power, such as 3x and 5x. 3x and 5 aren’t alike.'],
  [/bracket/, 'What stands in front of a bracket multiplies everything inside it.'],
]
export const base = (whole: Whole): Pick<Page, 'names' | 'units' | 'cases' | 'loose' | 'keys' | 'terms' | 'whole'> => ({ names: xNames, units: [], cases: [[whole.env(2), whole.env(3)]], loose: 0, keys: ['x', '(', ')'], terms, whole })

export function expand(p: Ref['p']): Page {
  const given = String(p.e)
  const node = readLine(given, xNames).parts[0][0]
  const all = pieces(node)!
  const end = collect(all)
  const open = splits(node)
  // (6x² + 9x)/(3x): there is no bracket to multiply out, only a bottom that divides every term.
  const whole = bare(node)
  const shared = open && whole.k === 'bin' && whole.op === '/' && !splits(whole.a) ? whole : undefined
  let two = false
  walk(node, (m) => { if (m.k === 'bin' && isSum(bare(m.a)) && (m.op === '^' || (m.op === '*' && isSum(bare(m.b))))) two = true })
  const twice = [...new Set(all.map((t) => t[1]))].filter((q) => all.filter((t) => t[1] === q).length > 1).sort((a, b) => b - a)
  const some = (test: (n: Node) => boolean) => (l: Line) => wholes(l, page).some(test)
  const moves: Move[] = []
  if (open)
    moves.push({
      id: 'open',
      name: shared ? 'Divide each term' : 'Multiply out the brackets',
      ask: shared ? 'Write it without the fraction, one term at a time.' : 'Write it without brackets. You don’t have to add anything up yet.',
      nudge: shared ? 'The whole top is divided. How many terms does that reach?' : two ? 'Each term of the first bracket meets each term of the second. How many products is that?' : 'Something stands in front of the bracket. How many terms does it have to reach?',
      idea: shared ? 'Divide every term on top by what stands below it.' : two ? 'Multiply every term of the first bracket by every term of the second one.' : 'Multiply every term inside the bracket by what stands in front of it, sign included.',
      ink: write(all),
      why: shared ? 'The bottom belongs to every term on top, not only the first.' : two ? 'Two terms times two terms makes four products.' : 'The number outside belongs to every term inside, not only the first.',
      needs: [],
      match: some((n) => !splits(n) && (all.length === end.length || !collected(n))),
    })
  if (!open && twice.length > 1)
    moves.push({
      id: 'like',
      name: `Add up the ${part(twice[0])}s`,
      ask: `Add up only the ${part(twice[0])}s.`,
      nudge: 'Which of these terms are the same kind of thing?',
      idea: `Collect the terms with ${pretty(power(twice[0]))} in them, and leave the rest alone.`,
      ink: write([...collect(all.filter((t) => t[1] === twice[0])), ...all.filter((t) => t[1] !== twice[0])]),
      why: 'Terms with the same letter and power count the same thing, so their numbers can be added.',
      needs: [],
      match: some((n) => !collected(n) && addends(n).filter((m) => pieces(m)?.[0][1] === twice[0]).length === 1),
    })
  if (all.length > end.length)
    moves.push({
      id: 'collect',
      name: 'Collect like terms',
      ask: `You have ${pretty(moves[0]?.ink ?? given)}. Finish.`,
      nudge: 'Which of these terms are the same kind of thing?',
      idea: 'Add the numbers of the terms that have the same power of x. Leave the others apart.',
      ink: write(end),
      why: 'Only terms with the same power of x can be added.',
      needs: moves.map((m) => m.id),
      match: some(collected),
    })
  // x² · x³, (2x)³ and x⁵/x²: the work is in counting the x's.
  const raised: Node[] = []
  let over = false
  let joined = false
  walk(node, (m) => {
    if (m.k !== 'bin' || !mentions([m], 'x')) return
    if (m.op === '^' && bare(m.a).k !== 'var') raised.push(m)
    if (m.op === '/' && mentions([m.b], 'x')) over = true
    if (m.op === '*' && mentions([m.a], 'x') && mentions([m.b], 'x')) joined = true
  })
  const powers = !moves.length
  const numbers = (given.replace(/\^\d+/g, '').match(/\d+/g) ?? []).length
  if (powers)
    moves.push({
      id: 'powers',
      name: raised.length ? 'Work out the power' : over ? 'Divide the powers' : joined ? 'Multiply the powers' : 'Shorten it',
      ask: `Write ${end.length > 1 ? 'every term' : 'it'} with one number and one power of x.`,
      nudge: raised.length ? 'A power tells you how many times to write the bracket. Write it out that many times. What do you get?' : over ? 'Write out every x on top and every x at the bottom. How many are left when you cancel?' : joined ? 'x² means x · x. If you write out every x, how many are multiplied together?' : 'Which numbers here can be worked out already?',
      idea: raised.length ? `The power outside belongs to everything in the bracket. ${numbers ? 'Raise the number to it, and multiply' : 'Multiply'} the exponent of x by it.${joined ? ' Then add the exponents of the parts that are multiplied.' : ''}` : over ? `${numbers > 1 ? 'Divide the numbers. For x, subtract' : 'Subtract'} the exponent at the bottom from the one on top.` : joined ? (numbers > 1 ? 'Multiply the numbers. For x, add the exponents.' : 'Add the exponents. An x on its own counts as one.') : 'Work out the numbers first and leave x alone.',
      ink: write(end),
      why: raised.length ? `The whole bracket is multiplied by itself${numbers ? ', so the number in it is multiplied just as often as the x' : ', so you get that many rows of x’s'}.` : over ? 'Every x at the bottom cancels one x on top.' : joined ? 'An exponent counts how many x’s are multiplied, and here the two counts are put together.' : 'The numbers can be worked out without knowing x.',
      needs: [],
      match: some(collected),
    })
  /** Names the slip in one power of x. */
  const miscount = (c: number, q: number) => {
    const [C, P] = end[0]
    const [m] = raised
    if (m?.k === 'bin') {
      const [[ic, ip]] = pieces(m.a)!
      const k = value(m.b, {})
      const inside = pretty(write([[ic, ip]]))
      if (!joined && q === P && ic !== 1 && same(c, ic)) return `The power belongs to the ${fixed(ic)} too. It’s in the bracket with the x.`
      if (!joined && q === P && same(c, ic * k)) return `That’s ${fixed(ic)} times ${k}. A power of ${k} multiplies ${fixed(ic)} by itself instead.`
      if (!joined && ip > 1 && q === ip + k) return `That adds the exponents. Write ${inside} down ${k} times. How many x’s is that?`
    } else {
      const f = over ? [] : factors(node).filter((x) => mentions([x], 'x')).map((x) => pieces(x)![0][1])
      if (f.length > 1 && P !== q && q === f.reduce((a, b) => a * b)) return `That multiplies the exponents. Count the x’s instead: ${f.slice(0, -1).join(', ')} and then ${f[f.length - 1]} more.`
      if (f.length > 1 && f.includes(1) && q === P - f.filter((x) => x === 1).length) return 'An x without an exponent is still one x, so it counts too.'
      const g = over ? [] : factors(node).map((x) => pieces(x)![0][0]).filter((x) => x !== 1)
      if (g.length > 1 && q === P && same(c, g.reduce((a, b) => a + b))) return 'The numbers in front are multiplied, not added.'
      const top = over && node.k === 'bin' ? [pieces(node.a)![0], pieces(node.b)![0]] : null
      if (top && q !== P && q === top[0][1] / top[1][1]) return 'That divides the exponents. Write out the x’s on top and at the bottom, and cancel them one by one.'
      if (top && q === top[0][1] + top[1][1]) return 'That adds the exponents. The bottom takes x’s away.'
      if (top && q === P && same(c, top[0][0] - top[1][0])) return 'The numbers are divided too, not subtracted.'
    }
    if (q === P) return `The power of x is right. Look at the number in front again.`
    if (same(c, C)) return `The number in front is right. Count the x’s again.`
    return `Take the numbers and the x’s one at a time. How many x’s are there in all?`
  }
  const page: Page = {
    ...base({
      at: (x) => value(node, { x }),
      env: (x) => ({ x }),
      given,
      noun: 'the problem',
      slip: (n) => {
        const q = pieces(n) && collect(pieces(n)!)
        if (!q) return
        const is = (t: Term[] | null) => !!t && JSON.stringify(collect(t)) === JSON.stringify(q)
        if (isMono(node)) return q.length === 1 ? miscount(...q[0]) : 'That’s a sum, and there’s nothing to add in the problem.'
        if (shared) {
          const [top, low] = [pieces(shared.a)!, pieces(shared.b)![0]]
          const cut = top.map(([c, p]): Term => [c / low[0], p - low[1]])
          if (top.some((_, i) => is(top.map((t, j) => (i === j ? cut[j] : t))))) return 'Only one term was divided. The bottom divides every term on top.'
          const mine = pieces(n)!
          if (low[1] && mine.length === cut.length && mine.every(([c], i) => same(c, cut[i][0])) && mine.some(([, p], i) => p !== cut[i][1])) return 'The numbers fit. The x below also takes one x out of every term on top.'.replace('one x', low[1] === 1 ? 'one x' : `${low[1]} x’s`)
        }
        for (const [note, bent] of bends(node)) if (is(pieces(bent)) && !is(all)) return note
        if (q.length === 1 && end.length === 2 && q[0][0] === end[0][0] + end[1][0]) return 'Those terms aren’t alike, so they can’t be joined into one.'
        const off = [5, 4, 3, 2, 1, 0].filter((k) => !same(at(q, k), at(end, k)))
        if (!at(end, 2) && at(q, 2) && off.length === 2 && !at(q, 1)) return 'Adding x terms doesn’t make an x². Only multiplying them does.'
        if (off.length === 1 && !splits(n)) {
          const [now, goal, plain, middle] = [at(q, off[0]), at(end, off[0]), at(end, 0), at(end, 1)]
          if (same(now, -goal)) return `Everything fits except the sign of the ${part(off[0])}.`
          if (open && at(end, 2) === 1 && end.every((t) => t[1] < 3)) {
            if (off[0] === 0 && same(now, middle)) return 'Everything fits except the plain number. It comes from multiplying, not from adding.'
            if (off[0] === 1 && same(now * 2, goal)) return 'Everything fits except the x term. It comes from two products, and only one of them is here.'
            if (off[0] === 1 && plain < 0 && same(now * now, goal * goal - 4 * plain)) return 'Everything fits except the x term. It comes from two products, and their signs aren’t the same.'
          }
        }
        if (off.length === 1) return `Everything fits except the ${part(off[0])}. ${splits(n) || open ? 'Look at the signs and products that make it.' : 'Add those up again, signs included.'}`
      },
    }),
    ref: { family: 'expand', p },
    read: under,
    title: open && !shared ? 'Multiply out' : isMono(node) ? 'Exponents' : 'Simplify',
    subject: 'Algebra',
    prompt: `${open && !shared ? (moves.length > 1 ? 'Expand and simplify' : 'Expand') : 'Simplify'} ${pretty(given)}.`,
    answer: pretty(write(end)),
    facts: [
      ...(powers ? [[/exponent|power|small number|add|count|x’s|multipl|divid|cancel/, 'x³ is short for x · x · x. When you’re not sure of a rule for exponents, write out every x and count them.'] as [RegExp, string]] : []),
      [/sign|minus|negative/, /-\s*\d*\(/.test(given) ? 'A minus in front of a bracket is the same as −1 times the bracket, so every sign inside changes.' : 'Each term keeps the sign in front of it. A positive number times a negative one is negative, and two negatives make a positive.'],
      [/bracket|every|distribut|expand|multipl|both/, 'A bracket is one thing. Two lots of (x + 3) is two lots of x and two lots of 3.'],
      [/middle|four|cross/, 'The x of each bracket also meets the number in the other one. Those two products make the middle term.'],
      [/like|collect|add|join|combine/, 'Terms can be added when they count the same thing. 3x + 2x is five lots of x, but 3x + 2 isn’t five of anything.'],
      [/square|power/, 'A power says how many times something is multiplied by itself, and (x + 3)² is (x + 3)(x + 3).'],
    ],
    moves,
    partly: (l) => (!powers && wholes(l, page).some((n) => splits(n)) ? 'True. There is still a bracket to multiply out.' : wholes(l, page).length ? (powers || wholes(l, page).some((n) => addends(n).length === end.length) ? 'True. It can still be written shorter.' : 'True. There are still like terms to collect.') : undefined),
  }
  return spell(page, p.v)
}

const two = (v: number) => (v < 0 ? `(${v})` : String(v))
export function factor(p: Ref['p']): Page {
  const [a, b, c] = [p.a, p.b, p.c].map(Number)
  const full: Term[] = ([[a, 2], [b, 1], [c, 0]] as Term[]).filter(([v]) => v)
  const given = write(full)
  const g = gcd(gcd(a, b), c) * Math.sign(full[0][0])
  const low = full[full.length - 1][1]
  const rest = full.map(([v, q]): Term => [v / g, q - low])
  const shared = g !== 1 || low > 0
  const quad = rest[0][1] === 2
  const [A, B, C] = [2, 1, 0].map((q) => at(rest, q))
  const root = Math.sqrt(B * B - 4 * A * C)
  const [m, n] = [(B + root) / 2, (B - root) / 2]
  const front = g === 1 && !low ? '' : g === -1 && !low ? '-' : write([[g, low]])
  const lead = gcd(A, m) || 1
  const pair = [`(${write([[A / lead, 1], [m / lead, 0]])})`, `(${write([[lead, 1], [(n * lead) / A, 0]])})`]
  const sums = (f: Node[]) => f.flatMap((x) => (x.k === 'bin' && x.op === '^' && isSum(bare(x.a)) && value(x.b, {}) === 2 ? [bare(x.a), bare(x.a)] : isSum(x) ? [x] : []))
  const tight = (s: Node) => { const t = collect(pieces(s) ?? []); return t.length === 2 && t[0][1] - t[1][1] === 1 && gcd(t[0][0], t[1][0]) === 1 }
  const moves: Move[] = []
  if (shared)
    moves.push({
      id: 'common',
      name: 'Take out what every term shares',
      ask: 'Every term shares something. Write it again with that in front of one bracket.',
      nudge: 'Is there something that divides every term, a number or an x?',
      idea: `Every term can be divided by ${pretty(front === '-' ? '-1' : front)}. Write that in front of a bracket.`,
      ink: `${front}(${write(rest)})`,
      why: 'Taking a shared factor out is multiplying a bracket out, done backwards.',
      needs: [],
      match: (l) => wholes(l, page).some((x) => { const f = factors(x); return sums(f).length === 1 && JSON.stringify(collect(pieces(sums(f)[0]) ?? []).map(([v, q]) => [Math.abs(v), q])) === JSON.stringify(rest.map(([v, q]) => [Math.abs(v), q])) }),
    })
  if (quad)
    moves.push(
      {
        id: 'pair',
        name: 'Find the two numbers',
        ask: `You have ${pretty(write(rest))}. Which two numbers do you need? Write them as a sum or a product.`,
        nudge: 'Two brackets such as (x + 2)(x + 5) are multiplied out. What happens to the 2 and the 5?',
        idea: `Find two numbers that multiply to ${pretty(String(A * C))} and add to ${pretty(String(B))}.`,
        ink: `${m} + ${two(n)} = ${B}`,
        why: `They also multiply to ${pretty(String(A * C))}, and both have to be right.`,
        needs: shared ? ['common'] : [],
        match: (l) => wholes(l, page).some((x) => !splits(x) && [m, n].every((v) => (pieces(x) ?? []).some(([k, q]) => q === 1 && same(k, v * g))) && m !== n),
      },
      {
        id: 'split',
        name: 'Write the brackets',
        ask: `The two numbers are ${pretty(String(m))} and ${pretty(String(n))}. Write ${pretty(given)} as brackets multiplied together.`,
        nudge: 'You’ve got the two numbers. What has to stand at the front of each bracket?',
        idea: A === 1 ? 'Each number goes into its own bracket next to an x.' : 'Split the middle term with your two numbers, then take out what each half shares.',
        ink: `${front}${m === n && A === 1 ? `${pair[0]}^2` : pair.join('')}`,
        why: 'Multiply the brackets out and the problem comes back.',
        needs: ['pair'],
        match: (l) => wholes(l, page).some((x) => sums(factors(x)).length === 2 && sums(factors(x)).every(tight)),
      },
    )
  const page: Page = {
    ...base({
      at: (x) => a * x * x + b * x + c,
      env: (x) => ({ x }),
      given,
      noun: 'the problem',
      slip: (x) => {
        const q = pieces(x)
        return q && splits(x) ? `Multiply your brackets out. They give ${pretty(write(collect(q)))}, and the problem has ${pretty(given)}.` : undefined
      },
      part: (line, done) => {
        if (!quad || line.parts.some((q) => mentions(q, 'x'))) return
        for (const q of line.parts) if (q.length > 1 && !q.every((x) => same(value(x, {}), value(q[0], {})))) return { status: 'no', note: `${pretty(line.raw.split('=')[0].trim())} comes to ${fixed(value(q[0], {})).replace('-', '−')}.` }
        const bit = line.parts.flat().map(bare).find((x) => x.k === 'bin' && x.op !== '/' && x.op !== '^')
        const got = bit?.k === 'bin' ? [value(bit.a, {}), (bit.op === '-' ? -1 : 1) * value(bit.b, {})] : line.parts.length === 2 ? line.parts.map((q) => value(q[0], {})) : null
        if (!got) return { status: 'work', note: 'Kept as a note. Say what the number is for.' }
        const [add, times] = [got[0] + got[1], got[0] * got[1]]
        const [good, right] = [same(add, B), same(times, A * C)]
        if (good && right) return done.includes('pair') ? { status: 'work', note: 'That’s true. You’ve done this step already, so it counts as working.' } : { status: 'ok', move: 'pair', note: '' }
        const say = (v: number) => fixed(v).replace('-', '−')
        return { status: 'work', note: right ? `True. Those two multiply to ${say(times)}, but they add to ${say(add)}. This problem needs ${say(B)}.` : good ? `True. Those two add to ${say(add)}, but they multiply to ${say(times)}. This problem needs ${say(A * C)}.` : 'True, but those two numbers don’t fit this problem.' }
      },
    }),
    ref: { family: 'factor', p },
    title: 'Factor',
    subject: 'Algebra',
    prompt: `Factor ${pretty(given)}.`,
    answer: pretty(moves[moves.length - 1].ink),
    first: b && c ? [[/(?:two|which|what) numbers|numbers do i/, `Two numbers that multiply to ${show((a * c) / (g * g))} and add up to ${show(b / g)}. List the pairs that multiply to it, and look at their sums.`]] : [],
    facts: [
      [/check|right|know/, 'Multiply the brackets out again. If the problem comes back, the factoring is right.'],
      [/two numbers|pair|multipl|add/, 'Multiply (x + m)(x + n) out on paper and look at where m and n end up. One pair of numbers has to do both jobs.'],
      [/sign|minus|negative/, 'A positive product needs two numbers with the same sign. A negative product needs one of each.'],
      [/common|share|take out/, 'If every term can be divided by the same thing, that thing can stand once in front of a bracket.'],
    ],
    terms: [[/factor/, 'Factors are things that multiply together. 3 and 4 are factors of 12, and a whole bracket can be a factor too.'], ...terms],
    moves,
    partly: (l) => (wholes(l, page).some((x) => splits(x)) ? 'True, but it can be factored further.' : undefined),
  }
  return spell(page, p.v)
}

/** 2x(2x² − 3) is a derivative too, with the common part taken out. */
const taken = (n: Node) => {
  const f = factors(n).map(bare)
  return f.length > 1 && f.some(isSum) && f.every((q) => !isSum(q) || collected(q)) && f.filter((q) => q.k === 'num').length < 2
}
export function derive(p: Ref['p']): Page {
  const given = String(p.e)
  const f = collect(pieces(readLine(given, xNames).parts[0][0])!)
  const d = f.filter(([, q]) => q).map(([v, q]): Term => [v * q, q - 1])
  const of = (all: Term[], x: number) => all.reduce((s, [v, q]) => s + v * x ** q, 0)
  const x0 = p.x === undefined ? null : Number(p.x)
  const [top, down] = [f[0], d[0]]
  const like = (n: Node, t: Term[]) => { const q = pieces(n); return !!q && JSON.stringify(collect(q)) === JSON.stringify(collect(t)) }
  const names: Names = [...(x0 === null ? [] : [[new RegExp(`^(f'\\(${x0 < 0 ? '\\s*-\\s*' : ''}${Math.abs(x0)}\\)|slope|gradient|m)`, 'i'), 'm'] as Names[0]]), [/^(f'\(x\)|f'|y'|dy\/dx)/i, 'D'], [/^f\(x\)/i, 'y'], letter('x'), letter('y')]
  const moves: Move[] = []
  if (d.length > 1 || f.length > 1)
    moves.push({
      id: 'power',
      name: 'Differentiate the first term',
      ask: `Start small. Differentiate only the first term, ${pretty(write([top]))}.`,
      nudge: 'What happens to the power, and where does it go?',
      idea: 'Bring the power down in front as a multiplier, then lower the power by one.',
      ink: `${top[1]} * ${write([[top[0], top[1] - 1]])} = ${write([down])}`,
      why: 'The power comes down and multiplies, and the new power is one less.',
      needs: [],
    })
  moves.push({
    id: 'derive',
    name: 'Differentiate every term',
    ask: "Write the whole derivative, starting y' =",
    nudge: 'You can take the terms one at a time. What does a plain number leave behind?',
    idea: 'Use the same rule on each term, keep its sign, and drop the plain number.',
    ink: `y' = ${write(d)}`,
    why: 'Each term is differentiated on its own. A plain number is flat, so it leaves nothing.',
    needs: moves.map((m) => m.id),
    match: (l) => wholes(l, page).some((n) => collected(n) || taken(n)),
  })
  if (x0 !== null)
    moves.push({
      id: 'value',
      name: 'Put the number in',
      ask: `y′ = ${pretty(write(d))}. What is the slope at x = ${pretty(String(x0))}? Start with m =`,
      nudge: 'Your rule works for every x. Which x does the question care about?',
      idea: `Put x = ${pretty(String(x0))} into the derivative.`,
      ink: `m = ${fixed(of(d, x0))}`,
      why: 'The derivative gives the slope for whichever x you put in.',
      needs: ['derive'],
      match: (l) => l.parts.some((q) => q.some((n) => isName(n, 'm')) && q.some(isPlain)),
    })
  const page: Page = {
    ...base({
      at: (x) => of(d, x),
      env: (x) => ({ x, y: of(f, x), D: of(d, x), m: x0 === null ? NaN : of(d, x0) }),
      given,
      noun: 'the slope of the curve',
      part: (line, done) => {
        if (line.parts.some((s) => s.some((n) => isName(n, 'y')) && s.some((n) => !isName(n, 'y') && isWhole(n, page)))) return { status: 'huh', note: 'The right side fits the slope, but y is the curve itself. Start the line with y′.' }
        const [q] = line.parts
        if (x0 !== null && line.parts.length === 1 && q.length === 1 && !isPlain(q[0]) && !mentions(q, 'x') && same(value(q[0], {}), of(d, x0))) return { status: 'huh', note: `That fits the slope at x = ${pretty(String(x0))}. Start the line with m =.` }
        if (line.parts.length > 1 || mentions(q, 'D') || mentions(q, 'y') || mentions(q, 'm')) return
        if (x0 !== null && q.length === 1 && isPlain(q[0]) && same(value(q[0], {}), of(d, x0)) && done.includes('derive')) return { status: 'ok', move: 'value', note: '' }
        const one = f.find((t) => t[1] && like(q[q.length - 1], [[t[0] * t[1], t[1] - 1]]))
        if (!one || d.length === 1 && f.length === 1) return
        if (q.length === 2 && like(q[0], [one])) return { status: 'huh', note: 'That’s the right derivative of that term. An equals sign says both sides are the same, though, so write only the new term.' }
        if (!q.every((n) => like(n, [[one[0] * one[1], one[1] - 1]])) || (d.length === 1 && q.length === 1)) return
        return one === top && !done.includes('power') ? { status: 'ok', move: 'power', note: '' } : { status: 'work', note: `True for the ${part(one[1])}. Now write the whole derivative.` }
      },
      slip: (n) => {
        const q = pieces(n) && collect(pieces(n)!)
        if (!q) return
        const is = (t: Term[]) => JSON.stringify(collect(t)) === JSON.stringify(q)
        if (is(f)) return 'That’s the curve itself. The question asks for its derivative.'
        if (at(f, 0) && is([...d, [at(f, 0), 0]])) return 'A plain number is flat, so nothing is left of it in the derivative.'
        if (is(f.filter((t) => t[1]).map(([v, k]): Term => [v, k - 1]))) return 'When the power goes down by one, it also comes down in front as a multiplier.'
        if (is(f.filter((t) => t[1]).map(([v, k]): Term => [v * k, k]))) return 'The power has to go down by one in every term.'
        if (is(f.map(([v, k]): Term => [v / (k + 1), k + 1]))) return 'That goes the other way and gives an integral. For a derivative the power comes down.'
        if (x0 !== null && q.length <= 1 && same(at(q, 0), of(d, x0))) return `That’s only true at x = ${pretty(String(x0))}. Once the number is in, write m or f′(${pretty(String(x0))}).`
        if (x0 !== null && d[0][1] && q.every((t) => !t[1])) return same(at(q, 0), of(f, x0)) ? `That is the height of the curve at x = ${pretty(String(x0))}. The slope comes from the derivative.` : `Put x = ${pretty(String(x0))} into every term of the derivative, and keep each sign.`
        const off = f.filter((t) => t[1] && !same(at(q, t[1] - 1), t[0] * t[1]))
        // 4x that stayed 4x ends up with the x terms.
        const line = at(f, 1)
        if (line && !at(q, 0) && same(at(q, 1), 2 * at(f, 2) + line)) return `The graph of ${pretty(`${line}x`)} is a straight line, so its slope is one number. No x is left in that term.`
        if (off.length && off.every((t) => same(at(q, t[1] - 1), -t[0] * t[1]))) return 'Each term keeps its own sign when you take the derivative.'
        // What did they write in place of the term that went wrong?
        const extra = q.filter(([v, k]) => !same(at(d, k), v))
        if (off.length === 1 && extra.length === 1) {
          const [[v, k], [w, j]] = [off[0], extra[0]]
          if (same(w, v * k) && j !== k - 1) return `The ${pretty(String(w))} in front is right, but the power on that term isn’t. It goes down by exactly one.`
          if (j === k - 1 && k > 1) return `The power on the ${part(k)} is right now. The number in front of it isn’t: multiply the old number by the old power.`
        }
        if (off.length && !extra.length) return `The ${part(off[0][1])} leaves something behind too. What is it?`
        if (off.length) return `Look again at what the ${part(off[0][1])} turns into.`
      },
    }),
    names,
    keys: ["y'", 'x', ...(x0 === null ? [] : ['m'])],
    ref: { family: 'derive', p },
    title: 'Differentiate',
    subject: 'Calculus',
    prompt: x0 === null ? `Differentiate y = ${pretty(given)}.` : `Find the slope of y = ${pretty(given)} at x = ${pretty(String(x0))}.`,
    answer: x0 === null ? `y′ = ${pretty(write(d))}` : pretty(fixed(of(d, x0))),
    read: (raw) => {
      if (x0 !== null && putInto(raw, d.map(([k, n]) => k * x0 ** n), x0)) return `m = ${raw}`
      const t = raw.replace(/[’′]/g, "'").replace(/\bd ?\/ ?dx ?[([].*?[)\]] ?=/i, "y' =").replace(/\bdy ?\/ ?dx\b|\by'(?!\()/gi, "f'(x)").replace(/\by' ?\(/gi, "f'(")
      return x0 !== null && !/x/i.test(t.replace(/f'? ?\(x\)/gi, '')) ? t.replace(/f' ?\(x\)/gi, 'm') : t
    },
    facts: [
      [/constant|disappear|vanish|plain number|gone|\bgo\b|happens to/, 'Moving a curve up or down doesn’t make it steeper, so the plain number leaves nothing behind.'],
      [/power|front|down|multipl/, 'Think of x² as a square that grows on two sides at once. That’s where the 2 in 2x comes from.'],
      [/deriv|differentiat|slope/, 'A curve has a different steepness at every x. The derivative gives the steepness for whichever x you put in.'],
    ],
    terms: [[/f'|y'|dy|derivative/, "y' is the derivative: a rule that gives the steepness of the curve at any x."], [/\bm\b|slope/, 'm is the slope: how far the curve rises for each step to the right.'], ...terms],
    moves,
  }
  return page
}

const signs: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }
export function fraction(p: Ref['p']): Page {
  const [a, b, c, d] = [p.a, p.b, p.c, p.d].map(Number)
  const op = String(p.op)
  const adds = op === '+' || op === '-'
  const sign = op === '-' ? -1 : 1
  const L = lcm(b, d)
  const [ta, tc] = [(a * L) / b, (c * L) / d]
  const [top, under] = adds ? [ta + sign * tc, L] : op === '*' ? [a * c, b * d] : [a * d, b * c]
  const v = top / under
  const [lp, lq] = ratio(v)
  const over = (n: Node): n is Extract<Node, { k: 'bin' }> => n.k === 'bin' && n.op === '/'
  const single = (n: Node) => { const m = bare(n); return isPlain(n) || m.k === 'num' || (m.k === 'neg' && bare(m.a).k === 'num') || (over(m) && [m.a, m.b].every((q) => /num|neg/.test(bare(q).k))) }
  const lowest = (n: Node) => { const m = bare(n); return isPlain(n) && (!over(m) || gcd(value(m.a, {}), value(m.b, {})) === 1) }
  const some = (test: (n: Node) => boolean) => (l: Line) => wholes(l, page).some(test)
  const moves: Move[] = []
  if (adds && b !== d)
    moves.push({
      id: 'common',
      name: 'Make the bottoms equal',
      ask: 'Write both fractions again so that they have the same bottom number.',
      nudge: `Can you count ${b}ths and ${d}ths together as they are? What size of piece would fit both?`.replace('2ths', 'halves').replace('3ths', 'thirds'),
      idea: `Rewrite both fractions with ${L} at the bottom.`,
      ink: `${ta}/${L} ${op} ${tc}/${L}`,
      why: 'Pieces can be counted together only when they are the same size.',
      needs: [],
      match: some((n) => { const m = bare(n); const q = addends(m).map((k) => bare(k.k === 'neg' ? k.a : k)); return (over(m) && isSum(bare(m.a))) || (q.length === 2 && q.every(over) && same(value((q[0] as typeof m & { b: Node }).b, {}), value((q[1] as typeof m & { b: Node }).b, {}))) }),
    })
  if (op === '/')
    moves.push({
      id: 'flip',
      name: 'Turn it into a multiplication',
      ask: 'Write it as a multiplication.',
      nudge: 'How many quarters fit into 1? What does that say about dividing by a quarter?',
      idea: 'Keep the first fraction, and multiply by the second one turned over.',
      ink: `${a}/${b} * ${d}/${c}`,
      why: 'Dividing by a fraction and multiplying by its opposite do the same thing.',
      needs: [],
      match: some((n) => factors(n).length > 1 || (over(bare(n)) && !single(n) && factors((bare(n) as Extract<Node, { k: 'bin' }>).a).length > 1)),
    })
  moves.push({
    id: 'work',
    name: adds ? (op === '+' ? 'Add the tops' : 'Subtract the tops') : 'Multiply across',
    ask: adds ? `You have ${pretty(moves[0]?.ink ?? `${a}/${b} ${op} ${c}/${d}`)}. Write it as one fraction.` : `You have ${pretty(moves[0]?.ink ?? `${a}/${b} * ${c}/${d}`)}. Write it as one fraction.`,
    nudge: adds ? 'The pieces are the same size now. How many of them are there?' : 'What happens to the two tops, and what happens to the two bottoms?',
    idea: adds ? `${op === '+' ? 'Add' : 'Subtract'} the tops and keep the bottom.` : 'Multiply top by top and bottom by bottom.',
    ink: `${top}/${under}`,
    why: adds ? 'The bottom only names the size of the pieces, so it stays.' : 'A part of a part gets smaller pieces, so both numbers multiply.',
    needs: moves.map((m) => m.id),
    // 22/24 is right and not finished, unless the next step on this page is to simplify.
    match: some((n) => single(n) && (lq !== under || lowest(n) || !over(bare(n)))),
  })
  if (lq !== under)
    moves.push({
      id: 'lowest',
      name: 'Write it in lowest terms',
      ask: `You have ${top}/${under}. Write it with the smallest numbers possible.`.replace('-', '−'),
      nudge: 'Is there a number that divides the top and the bottom?',
      idea: `Divide the top and the bottom by ${under / lq}.`,
      ink: lq === 1 ? String(lp) : `${lp}/${lq}`,
      why: 'Dividing both by the same number changes the pieces and their count together, so the amount stays.',
      needs: ['work'],
      match: some(lowest),
    })
  const page: Page = {
    ...base({
      at: () => v,
      env: () => ({}),
      given: `${a}/${b} ${op} ${c}/${d}`,
      noun: 'the problem',
      slip: (n) => {
        const w = value(n, {})
        const is = (q: number) => same(w, q, 1e-6)
        if (adds && (is((a + sign * c) / (b + d)) || is((a + sign * c) / (b + sign * d)))) return 'The bottoms don’t get added or subtracted. They only name the size of the pieces.'
        if (adds && b !== d && (is((a + sign * c) / L) || is((a + sign * c) / (b * d)))) return 'The bottoms match now, but the tops didn’t change with them. Multiply each top by the same number as its bottom.'
        if (op === '*' && is((a * d) / (b * c))) return 'Nothing gets turned over in a multiplication. Go straight across.'
        if (op === '/' && is((a * c) / (b * d))) return 'That multiplies by the second fraction. To divide by it, turn it over first.'
        if (op === '/' && is((b * c) / (a * d))) return 'The first fraction stays as it is. Only the second one gets turned over.'
        if (op === '+' && w < Math.max(a / b, c / d)) return `That’s less than ${a / b > c / d ? `${a}/${b}` : `${c}/${d}`} on its own, so it cannot be the sum.`
        if (op === '-' && w > a / b) return `That’s more than ${a}/${b}, and something was taken away.`
        if (op === '*' && is((a + c) / (b + d))) return 'The tops and the bottoms were added here, and this is a multiplication.'
        if (op === '*' && is((a * c) / (b + d))) return 'The top is right. The bottoms get multiplied as well.'
        // 15/20 + 10/20 for 3/4 + 2/5: one of the two is still right.
        const m = bare(n)
        if (adds && m.k === 'bin' && m.op === op) {
          const [one, two] = [same(value(m.a, {}), a / b, 1e-6), same(value(m.b, {}), c / d, 1e-6)]
          if (one !== two) return `One of the two is right. The other one isn’t ${one ? `${c}/${d}` : `${a}/${b}`} any more. What did its bottom get multiplied by?`
        }
        return 'That doesn’t come to the same as the problem. Check each multiplication.'
      },
    }),
    names: [],
    keys: ['(', ')'],
    ref: { family: 'fraction', p },
    common: /[-+]/.test(String(p.op)) ? (n) => (n && n % Number(p.b) === 0 && n % Number(p.d) === 0 ? `Yes, ${p.b} and ${p.d} both go into ${n}. Write both fractions again with ${n} at the bottom.` : `No. ${n % Number(p.b) ? p.b : p.d} doesn’t go into ${n}, so that fraction can’t be written with ${n} at the bottom.`) : undefined,
    // 15/20 / 8/20 is one fraction over another, and not three divisions in a row.
    read: (raw) => raw.replace(/(\d+ ?\/ ?\d+)\s+\/\s+(\d+ ?\/ ?\d+)/, '($1)/($2)'),
    title: adds ? (op === '+' ? 'Add fractions' : 'Subtract fractions') : op === '*' ? 'Multiply fractions' : 'Divide fractions',
    subject: 'Fractions',
    prompt: `Work out ${a}/${b} ${signs[op]} ${c}/${d}.`,
    // 0.75 + 0.4 needs no equal bottoms.
    instead: (text) => { const n = text.match(/\d*\.?\d+/g) ?? []; return moves.length > 1 && /\.\d/.test(text) && [a / b, c / d].every((q) => n.some((m) => Math.abs(Number(m) - q) < 0.005 && (m.includes('.') || Number.isInteger(q)))) ? moves[0].id : undefined },
    answer: lq === 1 ? pretty(String(lp)) : pretty(`${lp}/${lq}`),
    facts: [
      [/bottom|denominator|same|common/, 'Half a pizza and a third of a pizza aren’t two of anything. Cut both into sixths and you can count the pieces.'],
      [/turn|flip|over|invert/, 'Dividing by 1/4 asks how many quarters fit. There are 4 in every whole, so it is the same as multiplying by 4.'],
      [/lowest|simpl|reduce|cancel/, '6/8 and 3/4 are the same amount. The smaller numbers are easier to read.'],
    ],
    terms: [[/denominator|bottom/, 'The bottom number says how many equal pieces make one whole.'], [/numerator|top/, 'The top number says how many of those pieces you have.']],
    moves,
    partly: (l) => (wholes(l, page).length ? wholes(l, page).some((n) => over(bare(n)) && single(n)) && !/%/.test(l.raw) ? 'True. The top and the bottom share a factor, so it can be simpler.' : 'True. Now write it as one fraction.' : undefined),
  }
  return page
}
