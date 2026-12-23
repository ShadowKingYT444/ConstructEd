// Roots, absolute values, x at the bottom of a fraction, probability, the third angle and a dropped ball.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build, fresh } from '../src/pages.ts'
import { equationRef, readGuide } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'

const read = (q) => { const one = equationRef(q); return one?.ref ? one : readGuide(q)[0] }
const work = (q, lines) => {
  const page = build(read(q).ref)
  const done = []
  const seen = []
  return lines.map((l) => {
    const m = judgeLine(page, l, done, seen)
    if (m.status === 'ok') done.push(m.move, ...(m.also ?? []))
    if (m.status === 'ok' || m.status === 'work') seen.push(l)
    return m
  })
}
const verdicts = (q, lines) => work(q, lines).map((m) => m.status).join(' ')
const note = (q, line) => { const [m] = work(q, [line]); assert.equal(m.status, 'no', `${line} should be wrong`); return m.note }

test('an equation with a root is squared on both sides', () => {
  assert.equal(verdicts('sqrt(x + 3) = 4', ['x + 3 = 16', 'x = 13']), 'ok ok')
  assert.equal(verdicts('√(2x + 1) − 2 = 3', ['√(2x+1) = 5', '2x + 1 = 25', '2x = 24', 'x = 12']), 'ok ok ok ok')
  assert.match(note('sqrt(x + 3) = 4', 'x + 3 = 4'), /Square both sides/)
  assert.match(note('sqrt(x + 3) = 4', 'x + 3 = 8'), /4 times 4/)
  assert.match(read('sqrt(x) = -2').why, /never negative/)
})
test('an absolute value has two answers, on one line or on two', () => {
  assert.equal(verdicts('|x - 3| = 5', ['x - 3 = 5 or x - 3 = -5', 'x = 8 or x = -2']), 'ok ok')
  assert.equal(verdicts('|x - 3| = 5', ['x - 3 = 5', 'x - 3 = -5', 'x = 8', 'x = -2']), 'work ok work ok')
  assert.match(work('|x - 3| = 5', ['x = 8'])[0].note, /second one/)
  assert.match(note('|x - 3| = 5', 'x = 8 or x = -8'), /isn’t the first one with a minus sign/)
  assert.match(note('2|x + 1| = 6', '|x + 1| = 4'), /You subtracted/)
  assert.match(read('|2x - 1| + 3 = 1').why, /never negative/)
})
test('x at the bottom of a fraction is multiplied away', () => {
  assert.equal(verdicts('6/(x - 1) = 3', ['6 = 3(x - 1)', '6 = 3x - 3', '9 = 3x', 'x = 3']), 'ok ok ok ok')
  assert.equal(verdicts('3/(x+1) = 2/(x-1)', ['3(x-1) = 2(x+1)', 'x = 5']), 'ok ok')
  assert.match(note('6/(x - 1) = 3', '6 = 3x - 1'), /both parts/)
  assert.match(read('1/(x-2) = 3/(x-2)').why, /no|cancels/)
  assert.match(read('4/x = x').why, /quadratic/)
})
test('a probability counts everything at the bottom', () => {
  const bag = 'A bag has 3 red and 5 blue marbles. What is the probability of picking a red one?'
  for (const right of ['3/8', 'P = 0.375', 'P(red) = 37.5%', '3 out of 8', 'P = 0.38']) assert.equal(verdicts(bag, ['3 + 5 = 8', right]), 'ok ok', right)
  assert.match(note(bag, 'P = 3/5'), /with the rest/)
  assert.match(note(bag, 'P = 5/8'), /not getting/)
  assert.match(note(bag, 'P = 8/3'), /upside down/)
  assert.equal(build(read('What is the probability of rolling an even number on a fair die?').ref).answer, 'P = 3/6')
  assert.equal(build(read('A box contains 4 green, 6 yellow and 2 white balls. Find the probability of drawing a ball that is not green.').ref).answer, 'P = 8/12')
  assert.equal(build(read('A bag has 10 marbles, 4 of them are red. What is the probability of picking a red marble?').ref).answer, 'P = 4/10')
  assert.match(readGuide('A bag has 3 red and 5 blue marbles. Two are drawn without replacement. What is the probability both are red?')[0].why, /one pick/)
})
test('the third angle and a dropped ball', () => {
  assert.equal(verdicts('Two angles of a triangle are 50° and 60°. Find the third angle.', ['50 + 60 = 110', '180 - 110 = 70']), 'work ok')
  assert.match(note('Two angles of a triangle are 50° and 60°. Find the third angle.', 'c = 110'), /two angles make together/)
  assert.equal(verdicts('A ball is dropped from 20 m. How long does it take to land?', ['20 = 1/2 * 9.8 * t^2', 't = 2.02']), 'ok ok')
  assert.match(note('A ball is dropped from 20 m. How long does it take to land?', '20 = 9.8 t^2'), /half/)
})
test('a retry has new numbers and every line of its own is accepted', () => {
  for (const q of ['sqrt(2x + 1) - 2 = 3', '|3x - 6| + 1 = 10', 'x/(x + 2) = 3/5', 'A bag has 3 red, 4 blue and 5 green marbles. What is the probability of picking a red or blue marble?', 'Two angles of a triangle are 50° and 60°. Find the third angle.', 'A stone falls for 3 s. How high was the cliff?'])
    for (let seed = 1; seed < 9; seed++) {
      const { ref } = read(q)
      const next = fresh(ref, seed)
      assert.notDeepEqual(next.p, ref.p)
      const page = build(next)
      const done = []
      for (const m of page.moves) {
        const got = judgeLine(page, m.ink, done, [])
        assert.equal(got.status, 'ok', `${page.prompt} ${m.ink}: ${got.note}`)
        done.push(m.id)
      }
    }
})
test('tax and tips make a price bigger, and a sale makes it smaller', () => {
  assert.equal(read('A shirt costs $40 and sales tax is 8%. What is the total?').ref.p.k, 'up')
  assert.equal(verdicts('A shirt costs $40 and sales tax is 8%. What is the total?', ['40 * 1.08 = 43.2']), 'ok')
  assert.equal(read('A meal is $50 plus a 20% tip. How much do you pay?').ref.p.k, 'up')
  assert.equal(read('A coat costs $60 and is on sale for 15% off. What does it cost now?').ref.p.k, 'off')
})
test('"10% is 24" is a step on the way to 15%, and "15% = 36" is the answer', () => {
  assert.equal(verdicts('What is 15% of 240?', ['10% is 24', '5% is 12', '24 + 12 = 36']), 'work work ok')
  assert.equal(verdicts('What is 15% of 240?', ['15% = 36']), 'ok')
  assert.equal(verdicts('What is 15% of 240?', ['10% is 26']), 'no')
})
test('the second letter of a pair counts as progress', () => {
  const [, , m] = [null, ...work('Solve 2x + 3y = 16 and x - y = 3', ['5x = 25', '5y = 10'])]
  assert.match(m.note, /Only y is left/)
})
