// Plain number work: simplest form, square roots, the mean, and putting a number into an expression.
import { bare, isPlain, readLine, same, show, value, walk } from './math.ts'
import type { Line, Names, Node } from './math.ts'
import { base } from './more.ts'
import { gcd } from './pages.ts'
import type { Move, Page, Ref } from './pages.ts'
import { wholes } from './whole.ts'

type P = Ref['p']
const over = (n: Node): n is Extract<Node, { k: 'bin' }> => n.k === 'bin' && n.op === '/'
const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9
/** The largest square that goes into a number: 50 gives 5, because 25 goes into it. */
const inside = (n: number) => { let s = 1; for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) s = k; return s }
const numbers = (n: Node) => { let c = 0; walk(n, (m) => { if (m.k === 'num') c++ }); return c }
const list = (p: P) => String(p.of).split(',').map(Number)
const exact = (e: string, names: Names = []) => value(readLine(e, names).parts[0][0], {})
/** What you get when you read a sum from left to right and forget that times comes first. */
const leftToRight = (e: string) => {
  if (/[()^]/.test(e)) return NaN
  const t = e.replace(/\s/g, '').match(/\d+(?:\.\d+)?|[-+*/]/g) ?? []
  return t.slice(1).reduce((v, q, i) => (i % 2 ? v : ({ '+': v + Number(t[i + 2]), '-': v - Number(t[i + 2]), '*': v * Number(t[i + 2]), '/': v / Number(t[i + 2]) }[q] ?? NaN)), Number(t[0]))
}
/** 3x² + 5 with 4 for x is 3 * 4^2 + 5. */
const putIn = (e: string, x: number) => e.replace(/(\d|\))?\s*x/g, (_, d) => `${d ? `${d} * ` : ''}${x < 0 ? `(${x})` : x}`)

/** Reads a question about plain numbers. */
export function numberRef(text: string): { ref?: Ref; why?: string } | undefined {
  const t = text.replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/(?:square root of|sqrt)\s*\(?\s*(\d+)\s*\)?/gi, '√$1').replace(/\s+/g, ' ').replace(/[.?!\s]+$/, '').trim()
  const of = (k: string, p: P): { ref: Ref } => ({ ref: { family: 'number', p: { k, ...p } } })
  const low = t.match(/^(?:simplify|reduce|cancel|write|express|put|what is)(?: the fraction)?:? (\d+) ?\/ ?(\d+)(?: (?:to|in|into) (?:its |the )?(?:lowest terms|simplest form|simplest terms))?$/i)
  if (low && (/^(?:simplify|reduce|cancel)/i.test(t) || /lowest|simplest/i.test(t))) {
    const [a, b] = [Number(low[1]), Number(low[2])]
    if (!a || !b || a > 9999 || b > 9999) return { why: 'I can check fractions with whole numbers above zero so far.' }
    return gcd(a, b) === 1 ? { why: `${a}/${b} is already as simple as it gets. Nothing but 1 goes into both numbers.` } : of('low', { a, b })
  }
  const root = t.match(/^(?:simplify|write|find|what is|work out|evaluate|calculate)?:?(?: the)? ?√ ?\(?(\d+)\)?(?: in (?:its )?simplest (?:radical )?form)?$/i)
  if (root) {
    const n = Number(root[1])
    if (n < 2 || n > 5000) return { why: 'I can check roots of whole numbers up to 5000 so far.' }
    return inside(n) === 1 ? { why: `√${n} can’t get any simpler. No square number goes into ${n}.` } : of('root', { n })
  }
  if (/\b(?:mean|average)\b/i.test(t) && !/speed|velocity|median|mode|range|rate of/i.test(t)) {
    const all = t.match(/-?\d+(?:\.\d+)?(?:(?:\s*(?:, and|,|;|and)\s*|\s+)-?\d+(?:\.\d+)?){1,11}/i)?.[0].match(/-?\d+(?:\.\d+)?/g)?.map(Number)
    if (!all && !/^(?:find|calculate|work out|what(?: is|’s|'s)) (?:the )?(?:mean|average) of/i.test(t)) return
    if (!all || all.length < 2 || (t.match(/-?\d+(?:\.\d+)?/g) ?? []).length !== all.length) return { why: 'I can check the mean of a list of numbers so far. Write them all out, with commas between them.' }
    return of('mean', { of: all.join(', ') })
  }
  if (/\bmedian\b/i.test(t) && /\d/.test(t)) return { why: 'I can check a mean so far, not a median. For the median, put the numbers in order and take the one in the middle.' }
  const f = t.match(/^(?:if |let |given )?([fgh])\(x\) ?= ?([^,;?=]+?)(?:[,;.]| and| then)* ?(?:what is|what’s|what's|find|work out|evaluate|calculate) (?:the value of )?\1\((-?\d+)\)$/i)
  const put = f ? [f[2], f[3]] : t.match(/^(?:evaluate|find the value of|work out|calculate|what is(?: the value of)?|find) ([^=]*[a-z][^=]*?),? (?:when|if|for|where|at|given that|given) ([a-z]) ?= ?(-?\d+)$/i)?.slice(1)
  if (put) {
    const [e, x] = f ? put : [put[0].replace(new RegExp(put[1], 'gi'), 'x'), put[2]]
    if (/[a-wyz]/i.test(e) || !/x/.test(e)) return
    try {
      const v = exact(putIn(e, Number(x)))
      return Number.isFinite(v) && whole(v * 100) && Math.abs(v) < 1e6 ? of('put', { e: e.trim(), x: Number(x), ...(f ? { f: f[1] } : {}) }) : { why: 'The answer to this one isn’t a short number, so I can’t check it yet.' }
    } catch { return }
  }
  const sum = t.replace(/^(?:evaluate|calculate|work out|what is|find|simplify|compute)(?: the value of)?:? /i, '').replace(/×|·|(?<=\d) ?x ?(?=[\d(])/gi, '*').replace(/÷/g, '/')
  if (/^[\d\s.+*/()^-]+$/.test(sum) && /[-+]/.test(sum.slice(1)) && /[*/^(]/.test(sum) && !/\d ?\/ ?\d+ ?[-+*/] ?\d+ ?\/ ?\d/.test(sum)) {
    try {
      const v = exact(sum)
      const n = readLine(sum, []).parts[0][0]
      return Number.isFinite(v) && whole(v * 100) && numbers(n) > 2 && numbers(n) < 9 ? of('sum', { e: sum.replace(/\s*([-+*/])\s*/g, ' $1 ').trim() }) : undefined
    } catch { return }
  }
}

export function number(p: P): Page {
  const k = String(p.k)
  const ref: Ref = { family: 'number', p }
  const some = (test: (n: Node) => boolean) => (l: Line) => wholes(l, page).some(test)
  const make = (v: number, given: string, slip: (w: number, n: Node) => string, rest: Omit<Partial<Page>, 'whole'> & { moves: Move[]; part?: NonNullable<Page['whole']>['part'] }): Page => {
    const { part, ...more } = rest
    return { ...base({ at: () => v, env: () => ({}), given, noun: 'the problem', slip: (n) => slip(value(n, {}), n), part }), names: [], keys: ['(', ')'], ref, title: '', subject: 'Numbers', prompt: '', answer: '', facts: [], ...more } as Page
  }
  let page: Page
  if (k === 'low') {
    const [a, b] = [Number(p.a), Number(p.b)]
    const g = gcd(a, b)
    const [t, u] = [a / g, b / g]
    const single = (n: Node) => { const m = bare(n); return m.k === 'num' || (over(m) && [m.a, m.b].every((q) => bare(q).k === 'num' && whole(value(q, {})))) }
    const least = (n: Node) => { const m = bare(n); return single(n) && (over(m) ? gcd(value(m.a, {}), value(m.b, {})) === 1 && value(m.b, {}) !== 1 : whole(value(m, {}))) }
    /** Top and bottom are both written as a product, and one number stands in both. */
    const splitUp = (n: Node) => {
      const m = bare(n)
      if (!over(m)) return false
      const parts = (q: Node): number[] => { const c = bare(q); return c.k === 'bin' && c.op === '*' ? [...parts(c.a), ...parts(c.b)] : [value(c, {})] }
      const [top, low] = [parts(m.a), parts(m.b)]
      return top.length + low.length > 2 && top.some((q) => q > 1 && low.includes(q))
    }
    page = make(a / b, `${a}/${b}`, (w, n) => {
      const m = bare(n)
      if (same(w, b / a)) return 'That’s upside down.'
      if (over(m) && single(n)) {
        const [x, y] = [value(m.a, {}), value(m.b, {})]
        if (a - x === b - y && x !== a) return `That takes ${a - x} away from both, and that changes the size. Divide both by the same number instead.`
        if ((x === a && b % y === 0) || (y === b && a % x === 0)) return 'Only one of the two was divided. Do the same to the top and the bottom.'
        if (a % x === 0 && b % y === 0) return `The top was divided by ${show(a / x)} and the bottom by ${show(b / y)}. It has to be the same number for both.`
      }
      return `That isn’t the same amount as ${a}/${b}. Divide the top and the bottom by the same number.`
    }, {
      done: `On a test, check once more that nothing but 1 goes into both ${t} and ${u}.`,
      title: 'Simplest form', prompt: `Write ${a}/${b} in its simplest form.`, answer: u === 1 ? String(t) : `${t}/${u}`,
      moves: [
        { id: 'split', name: 'Find what both numbers share', ask: `Which number goes into both ${a} and ${b}? Write the fraction with that number split off, as in (… · …)/(… · …).`, nudge: `Try 2, 3 and 5. Which of them goes into ${a} and into ${b} as well?`, idea: `${g} goes into both. Write the top and the bottom as something times ${g}.`, ink: `(${t} * ${g})/(${u} * ${g})`, why: `${g} is the biggest number that goes into both ${a} and ${b}.`, needs: [], match: some(splitUp) },
        { id: 'value', name: 'Cancel it', ask: 'Cancel what the two share. What’s left?', nudge: `How much is ${g}/${g}?`, idea: `Divide the top and the bottom by ${g}.`, ink: u === 1 ? String(t) : `${t}/${u}`, why: `${g}/${g} is 1, so leaving it out doesn’t change the size.`, needs: ['split'], match: some(least) },
      ],
      partly: (l) => (wholes(l, page).some((n) => bare(n).k === 'num' && Math.abs(value(n, {}) - a / b) > 1e-9) ? 'Right, but rounded. A fraction keeps it exact.' : wholes(l, page).some((n) => over(bare(n)) && single(n)) ? 'True. Another number still goes into both, so it can get simpler.' : 'True. Now write it as a fraction with small numbers.'),
      facts: [[/why|same|size|equal|cancel|divide|both/, 'Cut every piece of a pizza in two and you have twice as many pieces, each half as big. It’s the same amount, so 6/8 and 3/4 are equal.'], [/share|common|factor|goes into|number/, `Go through 2, 3 and 5. An even number has a 2 in it, and a number that ends in 0 or 5 has a 5 in it.`]],
      terms: [[/simplest|lowest|simplify|reduce/, 'A fraction is in its simplest form when only 1 goes into the top and the bottom.'], [/factor/, 'A factor of a number goes into it with nothing left over.']],
    })
    return page
  }
  if (k === 'root') {
    const n = Number(p.n)
    const s = inside(n)
    const d = n / (s * s)
    /** c√d as [c, d]. */
    const form = (q: Node): [number, number] | undefined => {
      const m = bare(q)
      if (m.k === 'fn' && m.n === 'sqrt' && bare(m.a).k === 'num') return [1, value(m.a, {})]
      if (m.k === 'num') return [m.v, 1]
      if (m.k !== 'bin' || m.op !== '*' || bare(m.a).k !== 'num') return
      const r = form(m.b)
      return r && r[0] === 1 && r[1] > 1 ? [value(m.a, {}), r[1]] : undefined
    }
    const square = (v: number) => v > 1 && whole(Math.sqrt(v))
    const splitUp = (q: Node) => {
      let hit = false
      walk(q, (m) => {
        if (m.k === 'fn' && m.n === 'sqrt') { const c = bare(m.a); if (c.k === 'bin' && (c.op === '*' || c.op === '^') && [c.a, c.b].some((z) => square(value(z, {})) || (bare(z).k === 'bin' && square(value(z, {})))) ) hit = true }
        if (m.k === 'bin' && m.op === '*' && [m.a, m.b].every((z) => { const c = bare(z); return c.k === 'fn' && c.n === 'sqrt' }) && [m.a, m.b].some((z) => square(value(z, {}) ** 2 + 1e-12) || whole(value(z, {})))) hit = true
      })
      return hit
    }
    page = make(Math.sqrt(n), `√${n}`, (w, q) => {
      if (s > 1 && d > 1 && same(w, s * s * Math.sqrt(d))) return `√${s * s} is ${s}, so ${s} comes out of the root and not ${s * s}.`
      if (s > 1 && d > 1 && same(w, d * Math.sqrt(s))) return `Those two traded places. The root of ${s * s} comes out, and ${d} stays inside.`
      if (d > 1 && same(w, s + Math.sqrt(d))) return 'A root splits over times, not over plus. Leave out the plus sign.'
      if (same(w, n / 2)) return `That’s half of ${n}. A root asks which number times itself makes ${n}.`
      if (d > 1 && same(w, s * d)) return `${d} isn’t a square number, so it has to stay under the root.`
      if (bare(q).k === 'num' && Math.abs(w - Math.sqrt(n)) < 0.06) return 'Close, but rounded. Leave the root in, and it stays exact.'
      return `Square it to check. This one gives ${show(w * w)}, and it should give ${n}.`
    }, {
      done: d === 1 ? `On a test, square it: ${s} · ${s} is ${n}.` : `On a test, square it to check: ${s} · ${s} · ${d} is ${n}.`,
      title: 'Square roots', prompt: `Simplify √${n}.`, answer: d === 1 ? String(s) : `${s}√${d}`, keys: ['(', ')'],
      moves: [
        ...(d > 1 ? [{ id: 'split', name: 'Find the square inside', ask: `Write ${n} as a square number times something, still under the root.`, nudge: `Go through 4, 9, 16, 25 and 36. Which one goes into ${n}?`, idea: `${s * s} is a square number, and it goes into ${n}.`, ink: `√(${s * s} * ${d})`, why: 'A square number is the only thing that can come out of a square root whole.', needs: [], match: some(splitUp) }] : []),
        { id: 'value', name: d > 1 ? 'Take the square out' : 'Find the root', ask: d > 1 ? `You have √(${s * s} · ${d}). Finish.` : `Which number times itself makes ${n}?`, nudge: d > 1 ? `How much is √${s * s}?` : `Try a few: 5 · 5, 10 · 10. Is ${n} between those?`, idea: d > 1 ? 'The root of the square goes in front. What isn’t a square stays under the root.' : `Look for a whole number that gives ${n} when you square it.`, ink: d === 1 ? String(s) : `${s}√${d}`, why: d > 1 ? `√${s * s} is ${s}, so ${s} goes in front.` : `${s} · ${s} is ${n}.`, needs: d > 1 ? ['split'] : [], match: some((q) => { const r = form(q); return !!r && whole(r[0]) && inside(r[1]) === 1 && (r[0] > 1 || d === n) }) },
      ],
      partly: (l) => { const left = wholes(l, page).map(form).find((r) => r && r[0] > 1 && inside(r[1]) > 1); return left ? `True. There’s still a square number inside ${left[1]}.` : wholes(l, page).some((q) => bare(q).k === 'num') ? 'Right, but rounded. Leave the root in, and it stays exact.' : 'True. I’ll keep it as working.' },
      facts: [[/why|come|out|front|split/, '√(25 · 2) is √25 times √2. The root of 25 is 5, and √2 never ends, so it stays as it is.'], [/square|which|find|number/, 'Square numbers are 4, 9, 16, 25, 36, 49, 64, 81 and 100. Take the biggest one that goes in.'], [/decimal|calculator|round|7\.07/, 'A decimal has to stop somewhere, so it’s only close. With the root left in, it’s exact.']],
      terms: [[/surd|radical/, 'A root that doesn’t come out whole, such as √2. You leave it as it is.'], [/square number|perfect square/, 'A square number is a whole number times itself, such as 9 or 25.']],
    })
    return page
  }
  if (k === 'mean') {
    const xs = list(p)
    const [T, m] = [Number(xs.reduce((s, x) => s + x, 0).toFixed(6)), xs.length]
    const v = T / m
    const sorted = [...xs].sort((a, b) => a - b)
    const mid = m % 2 ? sorted[(m - 1) / 2] : (sorted[m / 2 - 1] + sorted[m / 2]) / 2
    const adds = xs.map((x, i) => (i ? (x < 0 ? ` - ${-x}` : ` + ${x}`) : String(x))).join('')
    const totals = xs.reduce<number[]>((all, x) => [...all, ...all.map((q) => q + x)], [0]).slice(0, 4096)
    const done = whole(v * 100) ? show(v) : `${show(T)}/${m}`
    const wrong = (w: number) => {
      if (same(w, T / 2)) return `That divides by 2. There are ${m} numbers here.`
      if (same(w, T / (m - 1)) || same(w, T / (m + 1))) return `There are ${m} numbers. Count them again.`
      if (mid !== v && same(w, mid)) return 'That’s the one in the middle, the median. The mean shares out the total.'
      if (w > sorted[m - 1] || w < sorted[0]) return `A mean lies between the smallest number and the largest, so between ${show(sorted[0])} and ${show(sorted[m - 1])}.`
      return `${m} times this is ${show(w * m)}, but the numbers add up to ${show(T)}.`
    }
    page = make(v, `(${adds})/${m}`, wrong, {
      done: `On a test, check that it lies between the smallest number and the largest, so between ${show(sorted[0])} and ${show(sorted[m - 1])}.`,
      title: 'Mean of a list', prompt: `Find the mean of ${xs.map((x) => show(x)).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, answer: done, keys: ['+', '/', '(', ')'],
      moves: [
        { id: 'total', name: 'Add them all up', ask: 'Add up all the numbers first.', nudge: 'Put everything on one pile. How big is it?', idea: `Add all ${m} numbers.`, ink: `${adds} = ${show(T).replace('−', '-')}`, why: 'The mean shares out everything there is, so you need the total.', needs: [] },
        { id: 'value', name: 'Share it out equally', ask: `The total is ${show(T)}. Finish.`, nudge: `How many numbers made that ${show(T)}?`, idea: 'Divide the total by how many numbers there are.', ink: whole(v * 100) ? `${show(T).replace('−', '-')}/${m} = ${done.replace('−', '-')}` : `${show(T).replace('−', '-')}/${m}`, why: 'The mean is what each one gets when they all get the same.', needs: ['total'], match: some((n) => isPlain(n) || numbers(n) === 2) },
      ],
      part: (l) => {
        if (l.parts.length !== 1) return
        const side = l.parts[0].map((n) => value(n, {}))
        if (side.every((q) => same(q, T)) && !same(T, v)) return { status: 'ok', move: 'total', note: '' }
        const [first] = l.parts[0]
        if (side.length > 1 && !side.some((q) => same(q, v, 0.002)) && numbers(first) > 1) {
          if (same(side[0], T)) return { status: 'no', note: `Add them up again. Two at a time is safer.` }
          if (side.every((q) => same(q, side[0])) && totals.some((q) => same(q, side[0]))) return { status: 'work', note: `True. Go on until all ${m} numbers are in.` }
          if (side.every((q) => same(q, side[0], 0.002))) return { status: 'no', note: `The sum is right, but it doesn’t lead to the mean. ${wrong(side[0])}` }
        }
      },
      read: (raw) => raw.replace(/^\s*(?:the )?(?:mean|average|total|sum|answer|x̄|[MSTAx])\s*(?:=|is|:)\s*/i, '').replace(/(?<![\d.])\d+\.\d+(?!\d)/g, (q) => { const c = q.split('.')[1].length; return !whole(v * 100) && Math.abs(v).toFixed(c) === q ? `${T}/${m}` : q }),
      partly: () => 'True. Now work it out to one number.',
      facts: [[/why|mean|average|share|equal/, 'Think of friends who put their sweets on one pile and share them out again. What each one gets is the mean.'], [/median|middle|mode/, 'The median is the middle one when they’re in order. The mode is the one that comes up most. The mean uses the total.'], [/divide|how many|count/, `There are ${m} numbers, and each of them counts, also if one is 0 or comes twice.`]],
      terms: [[/mean|average/, 'The mean is the total shared out equally.'], [/median/, 'The median is the number in the middle once they’re in order.']],
    })
    return page
  }
  // An expression with a number put in, or a sum with more than one kind of sign.
  const x = Number(p.x)
  const e = k === 'put' ? putIn(String(p.e), x) : String(p.e)
  const v = exact(e)
  const from = String(p.e)
  const plain = (n: Node) => isPlain(n) && !over(bare(n))
  const size = numbers(readLine(e, []).parts[0][0])
  const next = (() => {
    // The first line under a sum: every bracket and product worked out, the plus and minus still there.
    const top = (n: Node): string => { const b = bare(n); return b.k === 'bin' && (b.op === '+' || b.op === '-') ? `${top(b.a)} ${b.op} ${top(b.b)}` : show(value(b, {})).replace('−', '-').replace(/^-(.*)/, '(-$1)') }
    return top(readLine(e, []).parts[0][0]).replace(/^\(-([\d.]+)\)/, '-$1')
  })()
  const two = /[-+]/.test(next.slice(1)) && next.replace(/\s/g, '') !== e.replace(/\s/g, '')
  const answer = show(v)
  const usual: [number, string][] = [[leftToRight(e), 'That goes from left to right. Times and divide come before plus and minus.']]
  if (k === 'put') {
    const as = (t: string) => { try { return exact(t) } catch { return NaN } }
    if (/\d\s*x/.test(from)) usual.push([as(from.replace(/(\d)\s*x/g, `$1${Math.abs(x)}`).replace(/x/g, String(x))), `A number next to a letter means times, so 3x with ${show(x)} is 3 · ${show(x)}.`])
    usual.push([as(from.replace(/(\d+)\s*x\s*\^\s*(\d)/g, `($1*(${x}))^$2`).replace(/(\d|\))?\s*x/g, (_, d) => `${d ? `${d}*` : ''}(${x})`)), 'Only the x is raised to the power, not the number in front of it.'])
    usual.push([as(putIn(from.replace(/x\s*\^\s*2/g, '(2*x)').replace(/(\d)\s*\(2\*x\)/g, '$1*(2*x)').replace(/2\*x/g, '2x'), x)), 'Squared means times itself, not times 2.'])
    if (x < 0) usual.push([as(putIn(from, x).replace(/\(-(\d+)\)\s*\^\s*2/g, '(-1*$1^2)')), 'A negative number times itself is positive.'], [as(putIn(from, -x)), `x is ${show(x)}. Keep its minus sign.`])
  }
  const first = k === 'put' ? 'put' : 'first'
  page = make(v, e, (w) => usual.find(([q]) => Number.isFinite(q) && !same(q, v) && same(w, q))?.[1] ?? (same(w, -v) ? 'The size is right. Look at the sign again.' : 'Do one sign at a time: powers, then times and divide, then plus and minus.'), {
    done: 'On a test, go through it once more and make sure every × and ÷ came before a + or −.',
    title: k === 'put' ? 'Put a number in' : 'Order of operations', subject: k === 'put' ? 'Algebra' : 'Numbers', answer, keys: ['(', ')', '^'],
    prompt: k === 'put' ? (p.f ? `${p.f}(x) = ${nice(from)}. Find ${p.f}(${show(x)}).` : `Find the value of ${nice(from)} when x = ${show(x)}.`) : `Work out ${nice(e)}.`,
    part: (l) => {
      // 3 + 4 = 7 is true, but in 3 + 4 · 2 the 4 belongs to the 2.
      if (l.parts.length !== 1 || l.parts[0].length < 2) return
      const side = l.parts[0].map((n) => value(n, {}))
      if (side.some((q) => same(q, v)) || !side.every((q) => same(q, side[0], 0.002))) return
      const inner: number[] = []
      const terms = (n: Node): number[] => { const b = bare(n); return b.k === 'bin' && (b.op === '+' || b.op === '-') ? [...terms(b.a), ...terms(b.b).map((q) => (b.op === '-' ? -q : q))] : [value(b, {})] }
      walk(readLine(e, []).parts[0][0], (n) => { inner.push(value(n, {})); const t = terms(n); if (t.length > 1) for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) inner.push(t[i] + t[j]) })
      return inner.some((q) => same(Math.abs(q), Math.abs(side[0]))) ? { status: 'work', note: 'True. Keep going until one number is left.' } : { status: 'no', note: 'The sum is right, but it takes things out of order. Powers come first, then times and divide, then plus and minus.' }
    },
    moves: [
      ...(k === 'put' ? [{ id: 'put', name: 'Put the number in', ask: `Write ${nice(from)} again, with ${show(x)} in place of x.`, nudge: 'A number right next to a letter means times. What do you write once the letter is a number?', idea: `Every x turns into ${show(x)}${x < 0 ? ', in brackets because it’s negative' : ''}.`, ink: e, why: 'x is only a name for a number, so the number can stand in its place.', needs: [], match: some((n) => !plain(n)) }]
        : two ? [{ id: 'first', name: 'Do the times and divide first', ask: 'Work out everything except the plus and minus.', nudge: 'Which signs have to wait until the end?', idea: `Brackets and powers come first, then × and ÷. The + and − come last.`, ink: next, why: '3 + 4 · 2 is three and two fours. The fours have to be counted before you can add.', needs: [], match: some((n) => !plain(n) && numbers(n) < size) }] : []),
      { id: 'value', name: 'Work it out', ask: `You have ${nice(k === 'put' ? e : next)}. Finish.`, nudge: 'Which sign do you do first?', idea: 'Powers first, then times and divide, then plus and minus.', ink: answer.replace('−', '-'), why: 'Everybody uses the same order, so everybody gets the same number.', needs: k === 'put' || two ? [first] : [], match: some(plain) },
    ],
    read: (raw) => raw.replace(/^\s*(?:[fgh]\(-?\d+\)|y|the answer|answer)\s*(?:=|is|:)\s*/i, '').replace(/(?<=[\d)]) ?x ?(?=[\d(])/gi, '*'),
    partly: () => 'True. Keep going until one number is left.',
    facts: [[/order|first|pemdas|bodmas|bidmas|before|left/, 'Brackets, then powers, then × and ÷, then + and −. Signs of the same kind go from left to right.'], [/next to|means|times|letter|substitut|put/, '3x is short for 3 · x. With 4 for x that’s 3 · 4, so 12.'], [/negative|minus|sign|bracket/, 'Put a negative number in brackets when it goes in. (−3)² is −3 times −3, and that’s 9.']],
    terms: [[/substitut|evaluat/, 'To substitute means to put a number in place of the letter.'], [/pemdas|bodmas|bidmas/, 'It’s a way to remember the order: brackets, powers, times and divide, plus and minus.'], [/f\(x\)|function/, 'f(x) is a rule with a name. f(3) asks what comes out when you put 3 in.']],
  })
  return page
}
const nice = (t: string) => t.replace(/\*/g, '·').replace(/(?<=\d ?)\/(?= ?\d)/g, '÷').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/-/g, '−').replace(/\s*([·÷+−])\s*(?=[\dx(])/g, (_, s, i) => (i ? ` ${s} ` : s)).replace(/\( ?− ?/g, '(−')

/** A retry has to come out as a short number too. */
export const fairNumber = (p: P) => { try { const v = /^(?:put|sum)$/.test(String(p.k)) ? exact(p.k === 'put' ? putIn(String(p.e), Number(p.x)) : String(p.e)) : 1; return Number.isFinite(v) && whole(v * 100) && Math.abs(v) < 1e5 } catch { return false } }

export function otherNumber(p: P, n: (lo: number, hi: number, salt?: number) => number): P {
  const k = String(p.k)
  if (k === 'low') { const u = n(3, 9, 2); const t = n(1, u - 1, 3); const g = n(2, 9, 4); return { k, a: t * g, b: u * g } }
  if (k === 'root') {
    const s = n(2, 7, 2)
    const d = [2, 3, 5, 6, 7][n(0, 4, 3)]
    return { k, n: whole(Math.sqrt(Number(p.n))) ? n(3, 15, 4) ** 2 : s * s * d }
  }
  if (k === 'mean') {
    const m = list(p).length
    const v = n(5, 20, 2)
    const xs = Array.from({ length: m - 1 }, (_, i) => v + n(-4, 4, i + 3))
    return { k, of: [...xs, v * m - xs.reduce((a, b) => a + b, 0)].join(', ') }
  }
  // Every number gets a new one of about the same size. The signs stay, so the steps stay.
  let i = 5
  const e = String(p.e).replace(/(\^\s*)?\d+(?:\.\d+)?/g, (d, up) => (up ? d : String(Number(d) < 2 ? n(1, 4, i++) : n(2, Math.max(9, Math.min(20, Math.round(Number(d) * 1.3))), i++))))
  return k === 'put' ? { ...p, e, x: Number(p.x) < 0 ? -n(2, 6, 3) : n(2, 8, 3) } : { ...p, e }
}
