// Word problems. The hard part is turning the story into an equation, so that is a step of its own.
// Only stories that match one of these shapes, with every number used, are taken on. Nothing is guessed.
import { bare, isName, isPlain, mentions, readLine, same, show, value } from './math.ts'
import type { Line, Node } from './math.ts'
import { linear, neatly, xNames } from './pages.ts'
import type { Move, Page, Ref } from './pages.ts'

type P = Ref['p']
type Tale = {
  text: string
  eq: string
  /** What x stands for. */
  x: string
  nudge: string
  idea: string
  why: string
  /** The story told with a number in it, and what it should have come to. */
  told: (x: number) => string
  target: string
  /** Equations students often write instead, and what is wrong with them. */
  slips: [string, string][]
  units: string[]
}

const n = (p: P, k: string) => Number(p[k])
const list = (all: number[]) => `${all.slice(0, -1).map((v) => show(v)).join(', ')} and ${show(all[all.length - 1])}`
const times = (m: number) => (m === 1 ? '' : String(m))
const plus = (v: number) => (v < 0 ? ` - ${-v}` : v ? ` + ${v}` : '')
const count = ['', 'one', 'two', 'three', 'four', 'five']
const often = (m: number) => (m === 2 ? 'twice' : `${count[m] ?? m} times`)

export function tale(p: P): Tale {
  const given = p.text ? String(p.text) : ''
  if (p.k === 'num') {
    const [a, b, c] = [n(p, 'a'), n(p, 'b'), n(p, 'c')]
    const it = a === 1 ? 'a number' : `${often(a)} a number`
    return {
      text: given || `${Math.abs(b)} ${b > 0 ? 'more' : 'less'} than ${it} is ${c}. Find the number.`,
      eq: `${times(a)}x${plus(b)} = ${c}`,
      x: 'the number',
      nudge: `Read it piece by piece. What happens to the number first, and what happens after that?`,
      idea: `Turn the words into signs one at a time.${a > 1 ? ` “${often(a)} a number” is ${a}x.` : ''} “${Math.abs(b)} ${b > 0 ? 'more' : 'less'} than” that is ${b > 0 ? '+' : '−'} ${Math.abs(b)}, and “is” is the equals sign.`,
      why: 'Each part of the sentence became one part of the equation.',
      told: (x) => `${Math.abs(b)} ${b > 0 ? 'more' : 'less'} than ${a === 1 ? '' : `${often(a)} `}${show(x)} is ${show(a * x + b)}`,
      target: String(c),
      slips: [
        ...(b < 0 ? [[`${-b} - ${times(a)}x = ${c}`, `“${-b} less than” something means you start with that something and take ${-b} away. So the ${-b} comes second.`] as [string, string]] : []),
        ...(a > 1 ? [[`${a}(x${plus(b)}) = ${c}`, `The ${a} belongs to the number only. The ${Math.abs(b)} comes after that.`] as [string, string]] : []),
        [`${times(a)}x${plus(-b)} = ${c}`, `“${b > 0 ? 'More' : 'Less'} than” ${b > 0 ? 'adds' : 'takes away'}. Look at your sign.`],
      ],
      units: [],
    }
  }
  if (p.k === 'row') {
    const [k, d, c] = [n(p, 'n'), n(p, 'd'), n(p, 'c')]
    const kind = d === 1 ? '' : (c / k - (k - 1)) % 2 ? 'odd ' : 'even '
    const all = (x: number) => Array.from({ length: k }, (_, i) => x + i * d)
    const sum = (step: number) => Array.from({ length: k }, (_, i) => `x${plus(i * step)}`).join(' + ')
    return {
      text: given || `The sum of ${count[k]} consecutive ${kind}numbers is ${c}. Find the smallest one.`,
      eq: `${sum(d)} = ${c}`,
      x: 'the smallest one',
      nudge: `If the smallest one is x, what’s the next one? ${k > 2 ? 'And the one after that?' : ''}`.trim(),
      idea: `Consecutive ${kind}numbers go up by ${d}. So they are ${Array.from({ length: k }, (_, i) => `x${plus(i * d)}`).join(', ')}. Add them up.`,
      why: `Every one of them is written with the same x, because each is ${d} more than the one before.`,
      told: (x) => `the numbers are ${list(all(x))}, and they add up to ${show(all(x).reduce((a, b) => a + b))}`,
      target: String(c),
      slips: [
        [`${k}x = ${c}`, `That adds the same number ${count[k]} times. The next one is ${d} more than x.`],
        [`${sum(d === 1 ? 2 : 1)} = ${c}`, d === 1 ? 'Consecutive numbers are only 1 apart.' : `Two ${kind}numbers next to each other are 2 apart, not 1.`],
      ],
      units: [],
    }
  }
  if (p.k === 'plan') {
    const [a, b, c] = [n(p, 'a'), n(p, 'b'), n(p, 'c')]
    const thing = String(p.thing ?? 'GB')
    const one = String(p.one ?? thing)
    return {
      text: given || (thing === 'miles' ? `A taxi costs $${a} plus $${b} for every mile. The ride costs $${c}. How many miles is it?` : thing === 'visits' ? `A gym charges $${a} to join plus $${b} for every visit. Someone paid $${c} in all. How many visits is that?` : `A phone plan costs $${a} a month plus $${b} for every GB. The bill is $${c}. How many GB were used?`),
      eq: `${a} + ${b}x = ${c}`,
      x: `the number of ${thing}`,
      nudge: 'Which amount is paid once, and which one is paid again and again?',
      idea: `The total is the amount that’s paid once, plus ${b} for each ${one}. For x of them, that second part is ${b}x.`,
      why: `The ${a} is paid once, so it has no x. The ${b} is paid x times.`,
      told: (x) => `the total is ${show(a)} + ${show(x)} · ${show(b)} = ${show(a + b * x)}`,
      target: String(c),
      slips: [
        [`${a}x + ${b} = ${c}`, `That pays the ${a} again and again. Which amount is paid only once?`],
        [`${a}x + ${b}x = ${c}`, `The ${a} is paid only once, so it doesn’t get an x.`],
        [`${b}x = ${c}`, `The ${a} is part of the total too.`],
        [`${b}x - ${a} = ${c}`, 'Both amounts are paid, so they’re added.'],
      ],
      units: ['$', thing, one],
    }
  }
  if (p.k === 'meet') {
    const [u, v, d] = [n(p, 'u'), n(p, 'v'), n(p, 'd')]
    const far = String(p.far ?? 'miles')
    const away = p.way === 'apart'
    return {
      text: given || (away ? `Two cars leave the same place in opposite directions, one at ${u} mph and the other at ${v} mph. After how many hours are they ${d} ${far} apart?` : `Two trains are ${d} ${far} apart. They drive toward each other, one at ${u} mph and the other at ${v} mph. After how many hours do they meet?`),
      eq: `${u}x + ${v}x = ${d}`,
      x: 'the number of hours',
      nudge: 'After x hours, how far has each one gone?',
      idea: `Distance is speed times time, so one goes ${u}x and the other ${v}x. ${away ? 'They drive away from each other, so' : 'Between them they close the whole gap, so'} those two distances add up to ${d}.`,
      why: `Both have been moving for the same x hours, and together they cover ${d} ${far}.`,
      told: (x) => `after ${show(x)} ${x === 1 ? 'hour' : 'hours'} one has gone ${show(u * x)} ${far} and the other ${show(v * x)}, so ${show((u + v) * x)} together`,
      target: String(d),
      slips: [
        [`${u}x - ${v}x = ${d}`, away ? 'They drive away from each other, so both distances count. Don’t take one from the other.' : 'They drive toward each other, so the gap closes from both sides. Don’t take one speed from the other.'],
        [`${v}x - ${u}x = ${d}`, 'Both of them are moving, so both distances count.'],
        [`${u}x = ${d}`, 'That’s one of them covering the whole distance alone.'],
        [`${v}x = ${d}`, 'That’s one of them covering the whole distance alone.'],
        [`${(u + v) / 2}x = ${d}`, 'An average speed doesn’t help here, because both of them are moving at the same time.'],
      ],
      units: ['h', 'hr', 'hrs', 'hour', 'hours', far, 'miles', 'mi', 'km'],
    }
  }
  if (p.k === 'share') {
    // `m` times as many, or `d` more. x belongs to the one the story asks about.
    const [m, d, c] = [n(p, 'm') || 1, n(p, 'd') || 0, n(p, 'c')]
    const [big, small, thing] = [String(p.big), String(p.small), String(p.thing)]
    const top = Number(p.top) === 1
    const [me, you] = top ? [big, small] : [small, big]
    const other = (x: number) => (top ? (m > 1 ? x / m : x - d) : m > 1 ? m * x : x + d)
    const hers = top ? (m > 1 ? `x/${m}` : `x${plus(-d)}`) : m > 1 ? `${m}x` : `x${plus(d)}`
    const more = m > 1 ? `${often(m)} as many ${thing} as` : `${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} ${thing} ${d > 0 ? '' : ''}than`
    return {
      text: given || `${big} has ${more} ${small}. Together they have ${c}. How many does ${me} have?`,
      eq: `x + ${hers} = ${c}`,
      x: `how many ${me} has`,
      nudge: `If ${me} has x, how many does ${you} have?`,
      idea: `${you} has ${neatly(hers)}. Add that to ${me}’s x, and you have all of them.`,
      why: `Both amounts are written with the same x, and together they make ${c}.`,
      told: (x) => `${me} has ${show(x)} and ${you} has ${show(other(x))}, so ${show(x + other(x))} together`,
      target: String(c),
      slips: [
        [`${hers} = ${c}`, `That leaves out ${me}’s own ${thing}.`],
        [`x + ${top ? (m > 1 ? `${m}x` : `x${plus(d)}`) : m > 1 ? `x/${m}` : `x${plus(-d)}`} = ${c}`, `Look at who has more. x is how many ${me} has.`],
        ...(m > 1 ? [[`x + x + ${m} = ${c}`, `“${often(m)[0].toUpperCase()}${often(m).slice(1)} as many” multiplies. It doesn’t add ${m}.`] as [string, string]] : [[`x + ${d}x = ${c}`, `“${Math.abs(d)} more” adds ${Math.abs(d)}. It doesn’t multiply.`] as [string, string]]),
      ],
      units: [thing],
    }
  }
  const [m, d, c] = [n(p, 'm') || 1, n(p, 'd') || 0, n(p, 'c')]
  const u = String(p.u ?? 'cm')
  const long = m > 1 ? `${m}x${plus(d)}` : `x${plus(d)}`
  const len = (x: number) => m * x + d
  return {
    text: given || `The length of a rectangle is ${m > 1 ? `${often(m)} its width` : `${Math.abs(d)} ${u} ${d > 0 ? 'more' : 'less'} than its width`}. The perimeter is ${c} ${u}. Find the width.`,
    eq: d || m === 1 ? `2x + 2(${long}) = ${c}` : `2x + 2 * ${m}x = ${c}`,
    x: 'the width',
    nudge: 'If the width is x, what’s the length? And how many sides does a rectangle have?',
    idea: `The length is ${neatly(long)}. The perimeter goes all the way around, so it’s two widths and two lengths.`,
    why: 'A rectangle has two widths and two lengths, and the perimeter is all four of them.',
    told: (x) => `the sides are ${show(x)} and ${show(len(x))}, and all the way around is ${show(2 * x + 2 * len(x))}`,
    target: String(c),
    slips: [
      [`x + ${long} = ${c}`, 'That’s one width and one length. The perimeter goes past four sides.'],
      [`2x + ${long} = ${c}`, 'There are two lengths as well as two widths.'],
      [`x + 2(${long}) = ${c}`, 'There are two widths as well as two lengths.'],
    ],
    units: [u, 'cm', 'm', 'ft', 'in'],
  }
}

/** The one x that makes a linear line true. */
const solve = (q: Line): number | undefined => {
  for (const c of q.parts) {
    if (c.length < 2) continue
    const f = (x: number) => value(c[0], { x }) - value(c[c.length - 1], { x })
    const [f0, f1, f2] = [f(0), f(1), f(2)]
    if ([f0, f1, f2].every(Number.isFinite) && !same(f1, f0) && same(f2 - f1, f1 - f0)) return -f0 / (f1 - f0)
  }
}

export function story(p: P): Page {
  const t = tale(p)
  const base = linear({ eq: t.eq })
  const [l, r] = readLine(t.eq, xNames).parts[0]
  const x = solve({ parts: [[l, r]] } as Line)!
  const slips = t.slips.flatMap(([eq, note]): [number, string][] => { const v = solve(readLine(eq, xNames)); return v === undefined || same(v, x, 1e-6) ? [] : [[v, note]] })
  /** "x = 5". Something like x = 300/(60 + 40) still shows how the story was read. */
  const settled = (q: Line) => q.parts.every((c) => c.some((m) => isName(m, 'x')) && c.some((m: Node) => isPlain(m) && bare(m).k !== 'bin'))
  const total = (q: Line) => (q.raw.match(/\d+(?:\.\d+)?/g) ?? []).some((d) => Number(d) === Number(t.target))
  const write: Move = {
    id: 'write',
    name: 'Turn the story into an equation',
    ask: `Let x be ${t.x}. Write an equation that says what the story says.`,
    nudge: t.nudge,
    idea: t.idea,
    ink: t.eq,
    why: t.why,
    needs: [],
    match: (q) => q.parts.every((c) => c.length > 1 && mentions(c, 'x')) && !settled(q) && total(q),
  }
  const back = (v: number) => `${t.told(v)}`
  return {
    ...base,
    ref: { family: 'story', p },
    title: 'Word problem',
    subject: 'Algebra',
    prompt: t.text,
    names: xNames,
    units: t.units,
    cases: [[{ x }]],
    keys: ['x', '(', ')', '+', '·', '/', '='],
    // Any letter will do: n, t or g.
    read: (raw) => {
      const plain = raw.replace(/\$/g, '')
      const letters = [...new Set(plain.match(/[a-z]/gi) ?? [])]
      return letters.length === 1 && !/[a-z]{2}/i.test(plain) ? plain.replace(/[a-z]/gi, 'x') : plain
    },
    moves: [write, ...base.moves.map((m, i): Move => ({ ...m, needs: i ? m.needs : ['write'], ask: m.ask === 'Write the next line.' ? `You have ${neatly(t.eq)}. Write the next line.` : m.ask, ...(m.id === 'value' ? { why: `Put it back into the story: ${back(x)}.` } : {}) }))],
    half: () => 'That’s only part of it. An equation needs an equals sign, with the total from the story on one side.',
    partly: (q, done = []) => (!done.includes('write') && mentions(q.parts.flat(), 'x') && !settled(q) && !total(q) ? 'True, but that isn’t what the story says yet. Use the numbers from the story.' : base.partly?.(q, done)),
    wrong: (q, done = [], seen = []) => {
      const v = solve(q)
      if (!done.includes('write') || settled(q)) {
        if (/x\s*\(\s*x|x\s*[*·]\s*x|x²|x\^2/i.test(q.raw) && p.k === 'rect') return 'That’s the area. The perimeter is the way around.'
        if (v !== undefined && !settled(q)) for (const [w, note] of slips) if (same(w, v, 1e-6)) return note
        if (v !== undefined) return `${settled(q) ? `With x = ${show(v)},` : `This equation gives x = ${show(v)}. Then`} ${back(v)}, not ${show(Number(t.target))}.`
        return
      }
      return base.wrong?.(q, done, seen) ?? (v === undefined ? undefined : `This line gives x = ${show(v)}. Then ${back(v)}, not ${show(Number(t.target))}.`)
    },
    done: `Put your answer back into the story, not only into your equation: ${back(x)}.`,
    terms: base.terms,
    facts: [
      [/equation|story|write|start|begin|let|letter|x\b/, `Choose a letter for what you don’t know, here ${t.x}. Then say the same thing as the story, with that letter in it.`],
      [/check|right|sure|test/, 'Put your number back into the story. If you only check it in the equation, a wrong equation goes unnoticed.'],
      ...base.facts,
    ],
  }
}

const digits: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twice: '2 times', double: '2 times', triple: '3 times', thrice: '3 times' }
const num = '(\\d+(?:\\.\\d+)?)'
const same1 = (a: string, b: string) => [a, `${a}s`, `${a}es`].includes(b) || [`${b}s`, `${b}es`].includes(a)
const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

/** Reads a story of one of the shapes above, or says why it can't be right. Undefined when it is something else. */
export function tellRef(raw: string): { ref?: Ref; why?: string } | undefined {
  const text = raw.replace(/\s+/g, ' ').replace(/^\s*(?:\d+[.)]|[-•*])\s+/, '').trim()
  if (text.length > 320) return
  const t = text.toLowerCase().replace(/[’']/g, "'").replace(/(\d),(\d{3})/g, '$1$2').replace(/\btwo (?=trains|cars|bikes|cyclists|buses|boats|people|friends|runners|planes|numbers\b(?! consecutive))/g, '').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|double|triple|thrice)\b(?= (?:times|consecutive|more|less|a number|the|its|as|even|odd|integers|numbers))/g, (w) => digits[w]).replace(/\$/g, '')
  const all = (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
  const give = (p: P, used: number[], x: number) => {
    // Every number in the story has a place, and the answer makes sense. Otherwise it's a different story.
    const left = [...all]
    for (const v of used) { const i = left.indexOf(v); if (i < 0) return; left.splice(i, 1) }
    if (left.length || !(x > 0) || !Number.isFinite(x)) return
    return { ref: { family: 'story' as const, p: { ...p, text: text.replace(/\s*$/, '') } } }
  }
  const g = (m: RegExpMatchArray | null, i: number) => Number(m![i])
  let m = t.match(new RegExp(`(?:sum of|add) ${num} consecutive (even |odd )?(?:positive |whole )?(?:integers|numbers) (?:is|equals|gives|makes) ${num}`)) ?? t.match(new RegExp(`${num} consecutive (even |odd )?(?:positive |whole )?(?:integers|numbers) (?:add up to|have a sum of|sum to|total) ${num}`))
  if (m) {
    const [k, d, c] = [g(m, 1), m[2] ? 2 : 1, g(m, 3)]
    if (k < 2 || k > 5) return
    const x = (c - (d * k * (k - 1)) / 2) / k
    const right = Number.isInteger(x) && (!m[2] || (Math.abs(x) % 2 === 1) === (m[2] === 'odd '))
    if (!right) return { why: `No ${count[k]} consecutive ${m[2] ?? 'whole '}numbers add up to ${c}. Check the numbers.` }
    return give({ k: 'row', n: k, d, c }, [k, c], x)
  }
  const many = `(?:${num} times )?(?:a|the|some|an unknown) (?:certain )?number`
  m = t.match(new RegExp(`${num} (more|less|fewer) than ${many} (?:is|equals|gives|makes) ${num}`))
  let sign = m ? (m[2] === 'more' ? 1 : -1) : 0
  let abc = m ? [g(m, 3) || 1, g(m, 1), g(m, 4)] : null
  if (!abc && (m = t.match(new RegExp(`${many},? (plus|minus|increased by|decreased by|and) ${num},? (?:is|equals|gives|makes) ${num}`)))) [sign, abc] = [/minus|decr/.test(m[2]) ? -1 : 1, [g(m, 1) || 1, g(m, 3), g(m, 4)]]
  if (!abc && (m = t.match(new RegExp(`${num} is (added to|subtracted from) ${many},? (?:the result is|you get|the answer is|it is|the sum is|the difference is) ${num}`)))) [sign, abc] = [m[2] === 'added to' ? 1 : -1, [g(m, 3) || 1, g(m, 1), g(m, 4)]]
  if (abc) {
    const [a, b, c] = abc
    return give({ k: 'num', a, b: sign * b, c }, a === 1 ? [b, c] : [a, b, c], (c - sign * b) / a)
  }
  if (/toward(?:s)? (?:each other|one another)|opposite directions/.test(t) && all.length === 3) {
    const speeds = [...t.matchAll(new RegExp(`${num} ?(?:mph|km\\/h|kmh|kph|mi\\/h|miles per hour|miles an hour|kilomet(?:er|re)s per hour|km per hour)`, 'g'))].map((q) => Number(q[1]))
    const far = t.match(new RegExp(`${num} ?(miles|mi|km|kilomet(?:er|re)s)(?! ?(?:per|an|\\/))\\b`))
    // "at 60 and 40 mph" names the unit once.
    const both = speeds.length === 2 ? speeds : far && speeds.length === 1 ? all.filter((v) => v !== Number(far[1])) : []
    if (far && both.length === 2 && /when|how long|how many hours|how much time|after how/.test(t) && !/later|earlier|head start|before|minutes/.test(t))
      return give({ k: 'meet', u: both[0], v: both[1], d: Number(far[1]), far: /mi/.test(far[2]) ? 'miles' : 'km', way: /opposite/.test(t) ? 'apart' : 'meet' }, [...both, Number(far[1])], Number(far[1]) / (both[0] + both[1]))
  }
  m = t.match(new RegExp(`^(\\w+) (?:has|have|had|owns|collected|picked) (?:${num} times as many|${num} (more|fewer|less)) (\\w+(?: \\w+)?) (?:as|than) (\\w+)\\b.*?(?:together,? they (?:have|had|own|collected|picked)|they (?:have|had) (?:a total of )?|in total,? they have|altogether,? they have) ?${num}`))
  const who = t.match(/how many (?:\w+ ){0,2}?(?:does|did|do) (\w+)(?: have| own| pick| collect)?/)
  if (m && who) {
    const [, big, k, d, less, thing, small, c] = m
    const D = d ? (less === 'more' ? Number(d) : -Number(d)) : 0
    const top = who[1] === big ? 1 : 0
    if (!top && who[1] !== small && !/each|they/.test(who[1])) return
    const M = k ? Number(k) : 1
    const base = (Number(c) - D) / (M + 1)
    const x = top ? base * M + D : base
    if (!Number.isInteger(base)) return { why: 'With these numbers nobody would end up with a whole number of them. Check the numbers.' }
    return give({ k: 'share', m: M, d: D, c: Number(c), big: cap(big), small: cap(small), thing, top }, k ? [M, Number(c)] : [Math.abs(D), Number(c)], x)
  }
  if (/rectang/.test(t) && /perimeter/.test(t)) {
    const per = t.match(new RegExp(`perimeter (?:of (?:the |a )?rect\\w+ )?(?:is|of|=) ${num} ?(cm|m|ft|feet|in|inches|meters|metres|units)?`))
    const by = t.match(new RegExp(`length (?:of (?:a|the) rect\\w+ )?is ${num} ?(?:cm|m|ft|feet|in|inches|meters|metres|units)? ?(more|less|longer|shorter|times)(?: than)? (?:its|the|that of the)? ?width`))
    if (per && by) {
      const [M, D] = by[2] === 'times' ? [Number(by[1]), 0] : [1, /more|longer/.test(by[2]) ? Number(by[1]) : -Number(by[1])]
      const c = Number(per[1])
      return give({ k: 'rect', m: M, d: D, c, u: per[2] ?? 'cm' }, [Number(by[1]), c], (c / 2 - D) / (M + 1))
    }
  }
  const rate = t.match(new RegExp(`${num}(?: dollars)?(?: (?!per|for each|for every)[a-z-]+){0,8}?,? (?:plus|and|then)(?: (?:an |a )?(?:extra|additional|another|charges|costs))? ?${num}(?: dollars)? (?:per|for each|for every|each|every|a|an) (\\w+)`))
  const asked = t.match(/how many ([\w-]+)/)
  if (rate && asked && all.length === 3 && /cost|charge|fee|plan|bill|paid|pay|price|rent|taxi|total/.test(t)) {
    const [a, b] = [Number(rate[1]), Number(rate[2])]
    const c = all.find((v, i) => i > 1 && v !== undefined) ?? NaN
    if (!same1(rate[3], asked[1]) || c !== all[2] || all[0] !== a || all[1] !== b) return
    return give({ k: 'plan', a, b, c, thing: /^gbs?$/.test(asked[1]) ? 'GB' : asked[1], one: /^gbs?$/.test(rate[3]) ? 'GB' : rate[3] }, [a, b, c], (c - a) / b)
  }
}

const people = [['Sam', 'Ana', 'apples'], ['Leo', 'Mia', 'marbles'], ['Omar', 'Zoe', 'stickers'], ['Ivy', 'Ben', 'cards']]
/** The same kind of story with other numbers and other people, and never the same equation again. */
export function otherStory(p: P, r: (lo: number, hi: number, salt?: number) => number): P {
  const old = tale(p).eq
  for (let i = 0; i < 12; i++) {
    const next = mixed(p, (lo, hi, salt = 0) => r(lo, hi, salt + i * 11))
    if (tale(next).eq !== old) return next
  }
  return mixed(p, r)
}
function mixed(p: P, r: (lo: number, hi: number, salt?: number) => number): P {
  if (p.k === 'num') { const [a, b, x] = [Number(p.a) === 1 ? 1 : r(2, 6, 1), r(2, 12, 2) * Math.sign(n(p, 'b')), r(3, 14, 3)]; return { k: 'num', a, b, c: a * x + b > 0 ? a * x + b : a * 14 + b } }
  if (p.k === 'row') { const [k, d] = [n(p, 'n'), n(p, 'd')]; const x = d === 1 ? r(4, 40, 1) : 2 * r(2, 20, 1) + (((n(p, 'c') / k - (k - 1)) % 2) + 2) % 2; return { k: 'row', n: k, d, c: k * x + (d * k * (k - 1)) / 2 } }
  if (p.k === 'plan') { const thing = ['GB', 'miles', 'visits'][r(0, 2, 5)]; const [a, b, x] = [thing === 'miles' ? r(3, 9, 1) : 5 * r(3, 9, 1), r(2, 9, 2), r(3, 12, 3)]; return { k: 'plan', a: a === b ? a + 1 : a, b, c: (a === b ? a + 1 : a) + b * x, thing, one: { GB: 'GB', miles: 'mile', visits: 'visit' }[thing]! } }
  if (p.k === 'meet') { const [u, v, x] = [5 * r(6, 14, 1), 5 * r(6, 14, 2), r(2, 6, 3)]; const w = u === v ? v + 5 : v; return { k: 'meet', u, v: w, d: (u + w) * x, far: 'miles', way: String(p.way ?? 'meet') } }
  if (p.k === 'share') {
    const [big, small, thing] = people[r(0, 3, 6)]
    const m = n(p, 'm') > 1 ? r(2, 5, 1) : 1
    const d = m > 1 ? 0 : r(2, 9, 2) * Math.sign(n(p, 'd'))
    const x = r(4, 15, 3) + (d < 0 ? 9 : 0)
    return { k: 'share', m, d, c: x + m * x + d, big, small, thing, top: Number(p.top) }
  }
  const m = n(p, 'm') > 1 ? r(2, 4, 1) : 1
  const d = m > 1 ? 0 : r(2, 9, 2) * Math.sign(n(p, 'd'))
  const x = r(3, 12, 3) + (d < 0 ? 9 : 0)
  return { k: 'rect', m, d, c: 2 * (x + m * x + d), u: String(p.u ?? 'cm') }
}
