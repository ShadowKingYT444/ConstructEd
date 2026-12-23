import test from 'node:test'
import assert from 'node:assert/strict'
import { borrow, day, doneMoves, inHead, isDue, newSheet, nextMove, paid, settle, shaky, steps, support } from '../src/book.ts'
import { readAnswer, readGuide } from '../src/bring.ts'
import { build, starters } from '../src/pages.ts'

const line = (move, by = 'you') => ({ id: move, t: 0, by, kind: 'line', text: move, move, status: 'ok', note: '' })
const setup = (...entries) => {
  const sheet = { ...newSheet(starters[0], 0), entries }
  return { sheet, book: { v: 2, sheets: [sheet], open: sheet.id, loans: [] } }
}

test('help is recorded on the step it covers and on no other', () => {
  const { sheet, book } = setup(line('draw', 'tutor'), line('setup'), line('solve'))
  const after = borrow(book, sheet, 'draw', 'ink', 'tutor', 0)
  assert.deepEqual(steps(after, sheet).map((s) => [s.id, s.state]), [['draw', 'ink'], ['setup', 'you'], ['solve', 'you']])
})
test('lifting a step drops only what was built on it', () => {
  const { sheet, book } = setup()
  const falls = (move) => [...shaky(borrow(book, sheet, move, 'ink', 'tutor', 0), sheet).falls]
  assert.deepEqual(falls('draw'), ['setup', 'solve', 'area'])
  assert.deepEqual(falls('solve'), ['area'])
  assert.deepEqual(falls('area'), [])
})
test('a step paid back holds up the lines built on it, even with an earlier gap', () => {
  const { sheet, book } = setup()
  const both = borrow(borrow(book, sheet, 'draw', 'ink', 'tutor', 0), sheet, 'setup', 'ink', 'tutor', 0)
  both.loans[1] = settle(both.loans[1], { t: 0, ok: true, ref: sheet.ref, text: '', note: '' })
  assert.deepEqual([...shaky(both, sheet).falls], [])
})
test('a step done in the head is skipped, not demanded', () => {
  const { sheet } = setup(line('setup'))
  assert.equal(nextMove(sheet).id, 'solve')
  assert.deepEqual(doneMoves(sheet), ['setup'])
})
test('a loan is paid by a success, comes back after 1, 3 and 7 days, and a miss reopens it', () => {
  const { sheet, book } = setup()
  let loan = borrow(book, sheet, 'draw', 'ink', 'tutor', 0).loans[0]
  const attempt = (t, ok) => ({ t, ok, ref: sheet.ref, text: '', note: '' })
  const on = (d, h = 0) => new Date(2026, 0, d, h).getTime()
  loan = settle(loan, attempt(on(5, 15), false))
  assert.equal(paid(loan), false)
  loan = settle(loan, attempt(on(5, 21), true))
  assert.equal(loan.due, on(6), 'tomorrow starts at midnight')
  assert.equal(isDue(loan, on(5, 23)), false)
  assert.equal(isDue(loan, on(6, 7)), true)
  loan = settle(loan, attempt(on(5, 22), true))
  assert.equal(loan.due, on(6), 'early practice must not move the date')
  loan = settle(loan, attempt(on(6, 9), true))
  assert.equal(loan.due, on(9))
  loan = settle(loan, attempt(on(9, 9), true))
  assert.equal(loan.due, on(16))
  assert.equal(paid(settle(loan, attempt(on(16, 9), false))), false)
  assert.equal(loan.tries.length, 5)
})
test('a pasted chatbot answer is read out of its prose and every line is checked', () => {
  const triangle = build(starters[0])
  const got = readAnswer(triangle, 'Sure! Draw the altitude.\n1. It bisects the base, so \\(h^2 + 5^2 = 13^2\\).\n2. Then **h = 12**.\n3. The area is $\\frac{1}{2} \\cdot 10 \\cdot 12 = 60$ cm².\n4. Check: h = 13.')
  assert.deepEqual(got.lines.map((l) => [l.mark.status, l.mark.move]), [['ok', 'setup'], ['ok', 'solve'], ['ok', 'area'], ['no', undefined]])
  assert.equal(got.idea, true)
})
test('a study guide becomes problems, with a reason for every line that does not', () => {
  const got = readGuide('Unit 4 review\n1. Solve 4(x + 3) = 2x + 20\n2) x² − 7x + 12 = 0\n3. A ball is kicked at 18 m/s at 50°. How long is it in the air?\n4. A triangle has sides 25, 25 and 14. Find its area.\n5. A coat costs $60 after 25% off. What was the original price?\n6. Find the tangent to y = x^2 + 2x - 1 at x = 1.\n7. A 6 m ladder makes an angle of 70° with the ground. How high does it reach?\n8. x^3 = 8\n9. x^2 + 4 = 0\n10. A triangle has sides 3, 4 and 6. Find its area.')
  assert.deepEqual(got.map((f) => f.ref?.family ?? 'refused'), ['linear', 'quadratic', 'launch', 'triangle', 'percent', 'tangent', 'ladder', 'refused', 'refused', 'refused'])
  for (const f of got) f.ref ? assert.ok(build(f.ref).moves.length) : assert.ok(f.why)
  assert.equal(got[4].ref.p.item, 'coat')
  assert.deepEqual(readGuide('An isosceles triangle has two sides of 10 cm and a base of 16 cm. Find its area.')[0].ref.p, { s: 10, b: 16 })
  assert.ok(readGuide('A ball is kicked at 18 m/s at 50°. How far does it go?')[0].why)
})

test('homework in other letters, pairs of equations and right triangles become pages', () => {
  const got = readGuide('Solve 3n - 7 = 11.\n2x + y = 11\nx - y = 1\nSolve 3x + 2y = 16 and x + 2y = 8.\nA right triangle has legs of 6 cm and 8 cm. Find the hypotenuse.\nThe hypotenuse of a right triangle is 13 cm and one leg is 5 cm. Find the other leg.\nFind the area of a right triangle with legs 3 and 4.\n2a + 3b = 6')
  assert.deepEqual(got.map((f) => (f.ref ? f.ref.family : 'refused')), ['linear', 'system', 'system', 'right', 'right', 'formula', 'refused'])
  assert.deepEqual(got[3].ref.p, { a: 6, b: 8 })
  assert.deepEqual(got[4].ref.p, { a: 5, c: 13 })
  assert.match(build(got[0].ref).prompt, /3n/)
})
test('steps done in the head are told apart from a bare answer', () => {
  const sheet = (lines, ref = starters[0]) => ({ ...newSheet(ref), entries: lines.map(([text, move], i) => ({ id: `${i}`, t: 0, by: 'you', kind: 'line', text, move, status: 'ok', note: '' })) })
  assert.deepEqual(inHead(sheet([['A = 60', 'area']])), [])
  assert.deepEqual(inHead(sheet([['h^2 = 144', 'setup'], ['h = 12', 'solve']])), ['draw'])
  assert.deepEqual(inHead(sheet([['A = 1/2*10*12 = 60', 'area']])).sort(), ['draw', 'setup', 'solve'])
})

test('a bare answer takes its step only when something on the page can hold it up', () => {
  const bare = { id: 'a', t: 0, by: 'you', kind: 'line', text: '60', status: 'work', waits: 'area', note: '' }
  const line = (text, move) => ({ id: text, t: 1, by: 'you', kind: 'line', text, status: move ? 'ok' : 'work', move, note: '' })
  assert.equal(support([bare])[0].move, undefined)
  assert.equal(support([bare, line('A = 60')])[0].move, undefined)
  assert.equal(support([bare, line('h = 12', 'solve')])[0].move, 'area')
  assert.equal(support([bare, line('13^2 - 5^2 = 144')])[0].move, 'area')
})

test('a step done in another way holds up what comes after it, and a point-slope line still leans on the slope', () => {
  const page = (ref, move) => {
    const sheet = { id: 's', ref, t: 0, entries: [], nudges: [], lifted: true }
    const book = borrow({ v: 2, sheets: [sheet], open: 's', loans: [] }, sheet, move, 'ink', 'tutor', 0)
    return (own, held) => [...shaky(book, sheet, own, held).falls]
  }
  const system = page({ family: 'system', p: { e1: '2x + y = 11', e2: 'x - y = 1' } }, 'combine')
  assert.deepEqual(system(false, []), ['first', 'both'])
  assert.deepEqual(system(false, ['combine']), [])
  const line = page({ family: 'slope', p: { x1: 1, y1: 2, x2: 3, y2: 8 } }, 'slope')
  assert.deepEqual(line(true, []), ['place', 'line'])
  const triangle = page({ family: 'triangle', p: { s: 13, b: 10 } }, 'draw')
  assert.deepEqual(triangle(true, []), ['setup', 'solve'])
})
