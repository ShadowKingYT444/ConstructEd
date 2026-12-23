// Simplest form, square roots, the mean, and putting a number into an expression.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { equationRef, readGuide } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'
import { build, fresh, starters } from '../src/pages.ts'

const page = (q) => { const ref = equationRef(q).ref ?? readGuide(q)[0]?.ref; assert.ok(ref, `not read: ${q}`); return build(ref) }
const says = (q, lines) => {
  const p = page(q)
  for (const [line, want, note] of lines) {
    const m = judgeLine(p, line)
    assert.equal(m.status === 'ok' ? `ok:${m.move}` : m.status, want, `${q} | ${line} | ${m.note}`)
    if (note) assert.match(m.note, note, line)
  }
}

test('questions about plain numbers are read', () => {
  for (const [q, title] of [
    ['Simplify 12/18', 'Simplest form'], ['Reduce 45/60 to lowest terms.', 'Simplest form'], ['Write 8/12 in simplest form', 'Simplest form'],
    ['Simplify √50', 'Square roots'], ['Simplify sqrt(72)', 'Square roots'], ['What is the square root of 81?', 'Square roots'],
    ['Find the mean of 4, 8, 6 and 10.', 'Mean of a list'], ['What is the average of 70, 80 and 96?', 'Mean of a list'], ['Test scores: 80, 90, 70. What is the mean?', 'Mean of a list'],
    ['Evaluate 3x + 5 when x = 4.', 'Put a number in'], ['If f(x) = 2x^2 - 3, find f(3).', 'Put a number in'], ['Find the value of 2a² + 1 if a = 3', 'Put a number in'],
    ['Calculate 3 + 4 × 2.', 'Order of operations'], ['What is 7 - 3 x 2?', 'Order of operations'], ['Work out 20 ÷ (2 + 3)', 'Order of operations'],
  ]) assert.equal(page(q).title, title, q)
  for (const q of ['Osmosis: what does it mean?', 'What does the mean tell you?', 'Mean: the total shared out equally', 'Simplify 5/7', 'Simplify √30', 'Find the median of 3, 9, 4']) assert.ok(!(equationRef(q).ref ?? readGuide(q)[0]?.ref), q)
  assert.equal(page('Work out 3/4 + 2/5').title, 'Add fractions')
})

test('simplest form', () => says('Simplify 12/18', [
  ['(6*2)/(6*3)', 'ok:split'], ['(2·6)/(3·6)', 'ok:split'], ['12/18 = 2/3', 'ok:value'], ['2/3', 'ok:value'], ['6/9', 'work', /simpler/],
  ['18/12', 'no', /upside down/], ['6/12', 'no', /away from both/], ['2/18', 'no', /Only one/], ['6/6', 'no'], ['0.67', 'work', /rounded/], ['4/9', 'no', /same number for both/],
]))

test('square roots', () => {
  says('Simplify √50', [
    ['√(25*2)', 'ok:split'], ['√25 * √2', 'ok:split'], ['5√2', 'ok:value'], ['√50 = √(25·2) = 5√2', 'ok:value'], ['5*sqrt(2)', 'ok:value'],
    ['25√2', 'no', /25 is 5/], ['2√5', 'no', /traded places/], ['5 + √2', 'no', /not over plus/], ['7.07', 'work', /rounded/], ['7.3', 'no', /should give 50/], ['25', 'no', /half of 50/], ['10', 'no', /stay under/],
  ])
  says('Simplify √72', [['2√18', 'work', /inside 18/], ['3√8', 'work', /inside 8/], ['6√2', 'ok:value']])
  says('What is the square root of 81?', [['9', 'ok:value'], ['9*9 = 81', 'work'], ['40.5', 'no', /half of 81/]])
})

test('the mean', () => {
  says('Find the mean of 4, 8, 6 and 10.', [
    ['4 + 8 + 6 + 10 = 28', 'ok:total'], ['total = 28', 'ok:total'], ['4 + 8 = 12', 'work', /until all 4/], ['28/4 = 7', 'ok:value'], ['mean = 7', 'ok:value'], ['7', 'ok:value'], ['(4+8+6+10)/4 = 7', 'ok:value'],
    ['4 + 8 + 6 + 10 = 27', 'no', /Add them up again/], ['28/3 = 9.33', 'no', /4 numbers/], ['14', 'no', /divides by 2/], ['mean = 12', 'no', /between 4 and 10/], ['8', 'no', /add up to 28/],
  ])
  says('Find the mean of 2, 3, 10', [['3', 'no', /median/], ['15/3 = 5', 'ok:value']])
  says('Find the average of 3, 5 and 9', [['17/3', 'ok:value'], ['5.67', 'ok:value'], ['5.7', 'ok:value'], ['5.6', 'no']])
})

test('putting a number in', () => {
  says('Evaluate 3x^2 - 5 when x = 4', [
    ['3*4^2 - 5', 'ok:put'], ['3(4)^2 - 5', 'ok:put'], ['3*16 - 5', 'ok:put'], ['48 - 5 = 43', 'ok:value'], ['43', 'ok:value'],
    ['139', 'no', /Only the x/], ['19', 'no', /times itself/], ['34^2 - 5', 'no'], ['4^2 = 16', 'work'], ['3*16 = 48', 'work'], ['3*4 = 12', 'no', /out of order/],
  ])
  says('If f(x) = 2x + 1, find f(-3)', [['2(-3) + 1', 'ok:put'], ['f(-3) = -5', 'ok:value'], ['7', 'no', /minus sign/], ['-6 + 1', 'ok:put']])
  says('Evaluate x^2 + 1 when x = -3', [['10', 'ok:value'], ['-8', 'no', /positive/]])
})

test('order of operations', () => {
  says('Calculate 3 + 4 × 2.', [['3 + 8', 'ok:first'], ['11', 'ok:value'], ['3 + 8 = 11', 'ok:value'], ['14', 'no', /left to right/], ['7*2', 'no', /left to right/], ['3 + 4 = 7', 'no', /out of order/], ['4*2 = 8', 'work']])
  says('Work out 20 ÷ (2 + 3)', [['20/5', 'work'], ['4', 'ok:value']])
})

test('every retry has the same steps, and the tutor’s lines are true on it', () => {
  for (const ref of starters.filter((r) => r.family === 'number')) for (let seed = 1; seed <= 150; seed++) {
    const r = fresh(ref, seed)
    const p = build(r)
    const done = []
    assert.deepEqual(p.moves.map((m) => m.id), build(ref).moves.map((m) => m.id), JSON.stringify(r))
    for (const m of p.moves) { const v = judgeLine(p, m.ink, done); assert.equal(`${v.status}:${v.move}`, `ok:${m.id}`, `${p.prompt} | ${m.ink} | ${v.note}`); done.push(m.id) }
  }
})
