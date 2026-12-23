import assert from 'node:assert/strict'
import test from 'node:test'
import { answer, judgeLine } from '../src/check.ts'
import { readGuide } from '../src/bring.ts'
import { rules } from '../src/formula.ts'
import { build, fresh, starters } from '../src/pages.ts'

const expand = (e) => build({ family: 'expand', p: { e } })
const factor = (a, b, c) => build({ family: 'factor', p: { a, b, c } })
const derive = (e, x) => build({ family: 'derive', p: { e, ...(x === undefined ? {} : { x }) } })
const fraction = (a, b, op, c, d) => build({ family: 'fraction', p: { a, b, op, c, d } })
const formula = (p) => build({ family: 'formula', p })
const said = (page, line, done) => { const m = judgeLine(page, line, done); return m.status === 'ok' ? m.move : m.status }

const refs = [
  ...['3(x - 4) + 2x', '5 - 2(x - 3)', '3(x + 2)', '3x + 2x - 4 + 7', '(x + 3)^2', '2(x + 1) - 3(x - 2)', '(x + 4)(x - 3)'].map((e) => ({ family: 'expand', p: { e } })),
  ...[[1, -5, 6], [1, 1, -6], [2, 7, 3], [1, 0, -9], [2, 10, 12], [0, 6, 9], [1, 5, 0], [4, 8, 0], [1, 6, 9], [-1, 5, -6]].map(([a, b, c]) => ({ family: 'factor', p: { a, b, c } })),
  ...[[1, 6, '+', 1, 3], [3, 4, '-', 1, 6], [3, 4, '*', 2, 5], [3, 4, '/', 2, 5], [2, 7, '+', 3, 7]].map(([a, b, op, c, d]) => ({ family: 'fraction', p: { a, b, op, c, d } })),
  ...[{ e: 'x^2' }, { e: 'x^4 - 3x^2 + 5' }, { e: '3x^2 + 5x', x: -1 }].map((p) => ({ family: 'derive', p })),
  ...Object.entries(rules).flatMap(([k, r]) => {
    const all = Object.keys(r.letters)
    const v = Object.fromEntries(all.map((l, i) => [l, 40 / (i + 1)]))
    return [all[0], ...Object.keys(r.back)].map((want) => ({ family: 'formula', p: { k, ...Object.fromEntries(all.filter((l) => l !== want).map((l) => [l, v[l]])) } }))
  }),
]
test('on new numbers, every borrowed line is true and is the step it says it is', () => {
  for (const ref of refs)
    for (let seed = 1; seed < 30; seed++) {
      const next = fresh(ref, seed * 17)
      const page = build(next)
      const done = []
      for (const m of page.moves) {
        assert.equal(said(page, m.ink, done), m.id, `${page.prompt} ${m.ink}`)
        done.push(m.id)
      }
      assert.doesNotMatch(JSON.stringify([page.prompt, page.answer, page.moves]), /NaN|undefined|Infinity/)
      if (ref.family !== 'formula') assert.deepEqual(page.moves.map((m) => m.id), build(ref).moves.map((m) => m.id), `${page.prompt} needs other steps`)
    }
})
const table = [
  [expand('(x + 4)(x - 3)'), { 'x^2 - 3x + 4x - 12': 'open', 'x² + x − 12': 'collect', '= x^2 + x - 12': 'collect', 'x*x - 3*x + 4*x - 12': 'open', 'x(x-3) + 4(x-3)': 'work', 'x^2 - 12': /four products/, 'x^2 + 7x - 12': /except the x term/, 'x = 3': 'huh', '2x + 1': /With x = 2/ }],
  [expand('5 - 2(x - 3)'), { '5 - 2x + 6': 'open', '11 - 2x': 'collect', '5 - 2x - 6': /minus in front/, '3(x - 3)': /Multiplying comes before/, '9x': /not alike/ }],
  [expand('3x + 2x - 4 + 7'), { '5x - 4 + 7': 'like', '5x + 3': 'collect', '5x^2 + 3': /does not make an x²/ }],
  [expand('(x + 3)^2'), { 'x^2 + 9': /middle term/, 'x^2 + 6x + 9': 'collect' }],
  [factor(1, 7, 10), { '2 + 5 = 7': 'pair', '2*5 = 10': 'pair', '5 and 2': 'pair', '1 * 10 = 10': 'work', '2 + 5 = 8': 'no', '(x + 5)(x + 2)': 'split', '(x+1)(x+10)': /11x/, 'x^2 + 2x + 5x + 10': 'pair', 'x(x+7) + 10': 'work', '(x+2)(x+5) = 0': 'huh' }],
  [factor(2, 10, 12), { '2(x^2 + 5x + 6)': 'common', '2(x+2)(x+3)': 'split', '(2x+4)(x+3)': 'work', '(x+2)(x+3)': 'no' }],
  [derive('2x^3 - 5x^2 + 4x - 7', 2), { 'dy/dx = 6x² − 10x + 4': 'derive', '6x^2 - 10x + 4': 'derive', '3*2x^2 = 6x^2': 'power', "y' = 6x^2 - 10x + 4 - 7": /flat/, 'y = 6x² - 10x + 4': 'huh', "y' = 2x^2 - 5x + 4": /comes down in front/, "y' = 6x^3 - 10x^2 + 4x": /go down by one/, "y' = 6x^2 + 10x + 4": /keeps its own sign/, '2x^3 = 6x^2': 'huh', "y'(2) = 8": 'value', 'm = 24': /every term/, 'm = -3': 'no' }],
  [fraction(3, 4, '+', 2, 5), { '15/20 + 8/20': 'common', '(15+8)/20': 'common', '23/20': 'work', '1 3/20': 'work', '1.15': 'work', '5/9': /do not get added/, '5/20': /tops did not change/ }],
  [fraction(3, 4, '/', 2, 5), { '3/4 * 5/2': 'flip', '15/8': 'work', '6/20': /turn it over/, '4/3 * 2/5': /Only the second/ }],
  [formula({ k: 'circle', dia: 10 }), { 'r = 5': 'half', '10/2 = 5': 'half', 'r = 10': /all the way across/, 'r = 999': /from the middle to the edge/, 'A = π * 5^2': 'put', '25π': 'value', 'A = 25π cm²': 'value', 'A = 7854 mm²': 'value', 'A = 78.5': 'value', 'A = 314.16': /diameter/, 'A = 31.4': /distance around/, 'A = 78.54 cm': 'huh', 'A = 78.54 cm^2': 'value' }],
  [formula({ k: 'speed', d: 150, t: 2.5 }), { 'v = 150/2.5': 'put', '150 / 2.5': 'put', '60 km/h': 'value', '150=2.5v': 'put', 'v = 16.67 m/s': 'value', 'v = 60 m/s': /60 m\/s is 216 km\/h/, 'v = 60 km': 'huh', 'v = 375': /slower/, 'v = 2.5/150': /Turn the division/, 'v = d/t': 'work' }],
  [formula({ k: 'off', W: 40, p: 25 }), { '40 - 10 = 30': 'put', '75% of 40': 'put', '$30': 'value', '0.25 * 40 = 10': 'work', '40 - 25 = 15': /takes off dollars/, 'N = 10': /amount taken off/ }],
  [formula({ k: 'part', P: 12, W: 80 }), { '15%': 'value', 'p = 15%': 'value', '10% = 8': 'work', 'p = 12/80 * 100': 'alone' }],
  [formula({ k: 'speed', d: 150, v: 60 }), { 't = 150 min': 'value', 't = 2 h 30 min': 'value', 't = 2.5 min': /0\.0417 h/ }],
  [formula({ k: 'force', F: 20, m: 4 }), { '20=4a': 'put', 'a = 5 m/s^2': 'value' }],
  [formula({ k: 'tri', A: 30, b: 10 }), { '30 = 1/2 * 10 * h': 'put', 'h = 2*30/10': 'alone', 'h = 6': 'value', 'h = 3': /would be 15, and it is 30/ }],
]
test('usual lines and usual mistakes on the expression and rule pages', () => {
  for (const [page, lines] of table) for (const [line, want] of Object.entries(lines)) {
    if (typeof want === 'string') assert.equal(said(page, line, []), want, `${page.prompt} ${line}`)
    else {
      assert.equal(said(page, line, []), 'no', `${page.prompt} ${line}`)
      assert.match(judgeLine(page, line, []).note, want, `${page.prompt} ${line}`)
    }
  }
})
test('homework about expressions and rules opens the right page', () => {
  const got = (t) => { const f = readGuide(t)[0]; return f?.ref ? `${build(f.ref).prompt} ${build(f.ref).answer}` : `NO ${f?.why}` }
  const want = {
    'Factorise fully 2x² + 10x + 12': 'Factor 2x² + 10x + 12. 2(x + 3)(x + 2)',
    'Factor 6y + 9': 'Factor 6y + 9. 3(2y + 3)',
    'Expand and simplify 3(2a - 1) - 2(a + 4)': 'Expand and simplify 3(2a − 1) − 2(a + 4). 4a − 11',
    "Find f'(x) for f(x) = x^3 - 2x": 'Differentiate y = x³ − 2x. y′ = 3x² − 2',
    'What is 2/3 ÷ 4/5?': 'Work out 2/3 ÷ 4/5. 5/6',
    'A triangle has a 10 cm base and a 6 cm height. What is its area?': 'A triangle has a base of 10 cm and a height of 6 cm. Find its area. 30 cm²',
    'What is the circumference of a circle with a diameter of 10 inches?': 'A circle has a diameter of 10 in. Find its circumference. 31.42 in',
    'A trapezoid has parallel sides 4 cm and 10 cm and height 5 cm. Find its area.': 'A trapezoid has a top side of 4 cm, a bottom side of 10 cm and a height of 5 cm. Find its area. 35 cm²',
    'A car travels 150 km in 2.5 hours. What is its average speed?': 'A trip has a distance of 150 km and a time of 2.5 h. Find the speed. 60 km/h',
    'A shirt costs $40. It is 25% off. What is the sale price?': 'Something costs $40 and is 25% off. What does it cost now? $30',
    'A car travels 150 km in 2 hours 30 minutes. What is its speed?': 'A trip has a distance of 150 km and a time of 2.5 h. Find the speed. 60 km/h',
    'What percent of 80 is 12?': 'What percent of 80 is 12? 15%',
    'Subtract 1/3 from 1/2': 'Work out 1/2 − 1/3. 1/6',
    'Find the volume of a cube with side 4 cm': 'A box has a length of 4 cm, a width of 4 cm and a height of 4 cm. Find its volume. 64 cm³',
    'A 10 ft ladder leans against a wall with its base 6 ft from the wall. How high does it reach?': 'The longest side of a right triangle is 10 ft and a short side is 6 ft. How long is the other short side? Call it x. 8 ft',
    'd/dx (x^2 + 3x)': 'Differentiate y = x² + 3x. y′ = 2x + 3',
    'A 4 kg object accelerates at 5 m/s². What is the force?': 'An object has a mass of 4 kg and an acceleration of 5 m/s². Find the force. 20 N',
  }
  for (const [t, page] of Object.entries(want)) assert.equal(got(t), page)
  for (const t of ['Factor x^2 + x + 1', 'Simplify 2x + 3y', 'Differentiate y = sin x', 'Simplify 3x + 4', 'A car travels 150 km in 2 hours 20 minutes. What is its speed?', 'x² − 5x + 10 = 4, x > 2', 'Solve x^2 = 9 where x < 0', 'A circle has radius 4 cm and a square has side 3 cm. Find the area.']) assert.match(got(t), /^NO [A-Z]/, t)
})
test('"is it ...?" gets the same check as a line', () => {
  const page = (f) => build(starters.find((s) => s.family === f))
  assert.match(answer(page('expand'), 'is it x^2 - 12?').say, /^No\. Every term/)
  assert.match(answer(page('factor'), 'is it (x+2)(x+5)?').say, /^Yes/)
  assert.match(answer(page('formula'), 'is it 60?').say, /^No/)
})
test('a number on its own is never called true, and intervals are read', () => {
  const page = (f) => build(starters.find((s) => s.family === f))
  for (const [f, n] of [['linear', '7'], ['percent', '50'], ['triangle', '120']]) assert.equal(judgeLine(page(f), n).status, 'huh', f)
  const less = build({ family: 'inequality', p: { eq: '2x + 1 < 7' } })
  for (const line of ['(-∞, 3)', '(-inf,3)', '{x | x < 3}', 'x ∈ (−∞, 3)']) assert.equal(judgeLine(less, line).move, 'value', line)
  assert.equal(judgeLine(less, '(3, ∞)').status, 'no')
})
test('free questions on the new pages get a check or a meaning, and never the hidden step', () => {
  const page = (f, k) => build(starters.find((s) => s.family === f && (!k || s.p.k === k)))
  const say = (p, q) => answer(p, q, undefined, p.moves[0]).say
  assert.doesNotMatch(say(page('formula', 'circle'), 'what is the radius?'), /5/)
  assert.match(say(page('formula', 'circle'), 'is the radius 5?'), /^Yes/)
  assert.match(say(page('formula', 'circle'), 'is the radius 10?'), /^No\. That is the diameter/)
  assert.match(say(page('fraction'), 'is it 20?'), /^Yes, 4 and 5 both go into 20/)
  assert.match(say(page('fraction'), 'is it 12?'), /^No\. 5 does not go into 12/)
  assert.doesNotMatch(say(page('factor'), 'is 1 and 10 right?'), /^Yes/)
  assert.match(say(page('expand'), 'what does expand mean?'), /multiply out/)
  assert.match(say(page('formula', 'off'), 'what is 25% of 40?'), /I check it for free/)
})
test('a reply to a wrong line does not print the result of the step', () => {
  const circle = build(starters.find((s) => s.p.k === 'circle'))
  for (const line of ['A = 1', 'r = 999', 'r = 1']) assert.doesNotMatch(judgeLine(circle, line).note, /\b5\b/, line)
  const more = build({ family: 'inequality', p: { eq: '-4x - 9 <= -41' } })
  for (const line of ['x ≥ 11', 'x ≥ 20', 'x ≥ 5']) assert.doesNotMatch(judgeLine(more, line).note, /x = 8\b/, line)
})
