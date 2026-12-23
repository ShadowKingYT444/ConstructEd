// Things a careful judge typed that went wrong once.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { equationRef, readGuide } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'
import { pointsIn, swapped, words } from '../src/notes.ts'
import { isRight, unfinished } from '../src/exam.ts'
import { build, proof } from '../src/pages.ts'

const page = (q) => { const one = equationRef(q); return build((one.ref ? one : readGuide(q)[0]).ref) }

test('test dates and things to bring are not turned into questions', () => {
  const guide = ['Cell biology study guide', 'Test on Friday', 'Test is Friday, January 9', 'Bring a calculator and two pencils', 'No notes allowed', '20 multiple choice questions', 'Study chapters 3 and 4', 'Osmosis: water moving through a membrane', 'Test cross: a cross with a recessive parent', 'Mitochondria: make energy for the cell'].join('\n')
  assert.deepEqual(pointsIn(guide, []).map((p) => p.cue), ['Osmosis', 'Test cross', 'Mitochondria'])
})

test('a third is checked as 1/3, and 0.33 is not the answer', () => {
  const p = page('3x = 1')
  assert.match(proof(p), /put 1\/3 back in for x\. Both sides come to 1\./)
  assert.equal(judgeLine(p, 'x = 1/3').status, 'ok')
  assert.match(judgeLine(p, 'x = 0.33').note, /rounded/)
  assert.equal(judgeLine(page('4x = 10'), 'x = 2.5').status, 'ok')
})

test('a true line on the way is not called a step you did already', () => {
  const p = page('5(x - 2) = 3x + 8')
  assert.match(judgeLine(p, '5x = 3x + 18', ['open'], ['5x - 10 = 3x + 8']).note, /on the way/)
  assert.match(judgeLine(p, '5x - 10 = 3x + 8', ['open'], ['5x - 10 = 3x + 8']).note, /already/)
})

test('the method gets its right name', () => {
  const p = page('x^2 - 5x + 6 = 0')
  assert.match(p.way(judgeLine(p, 'x = (5 ± 1)/2').line), /quadratic formula/)
  const q = page('(x + 1)^2 = 16')
  assert.match(q.way(judgeLine(q, 'x + 1 = ±4').line), /root of both sides/)
})

test('any letter works for the missing side, and so does the root on its own', () => {
  const p = build({ family: 'right', p: { a: 5, c: 13 } })
  for (const l of ['a^2 + 5^2 = 13^2', 'b^2 = 169 - 25', 'h^2 + 25 = 169', 'sqrt(169 - 25)', 'x = 12']) assert.equal(judgeLine(p, l).status, 'ok', l)
  assert.equal(judgeLine(p, 'a^2 = 5^2 + 13^2').status, 'no')
})

test('questions and slips are answered about the thing that was asked', () => {
  const f = page('Factor x^2 + 7x + 10')
  assert.match(JSON.stringify(f.first), /multiply to 10 and add up to 7/)
  const c = page('A bag has 4 red and 8 blue marbles. What is the probability of not picking a red one?')
  assert.match(judgeLine(c, 'P = 4/12').note, /chance for the red ones/)
})

test('a letter right behind the bottom number belongs under the line', () => {
  assert.match(page('Simplify 12x/4x').prompt, /12x\/\(4x\)/)
  assert.equal(judgeLine(page('Simplify 12x/4x'), '3').status, 'ok')
  assert.equal(judgeLine(page('Simplify (6x^2 + 9x)/3x'), '2x + 3').status, 'ok')
  assert.match(judgeLine(page('Simplify (6x^2 + 9x)/3x'), '2x + 9x').note, /Only one term was divided/)
  assert.equal(judgeLine(page('Simplify 1/2x + 3x'), '3.5x').status, 'ok')
})

test('notes written the other way round are not known', () => {
  const text = 'Osmosis is the movement of water across a membrane from a dilute solution to a concentrated solution.'
  assert.deepEqual(swapped(text, 'water moves across a membrane from a concentrated solution to a dilute solution'), ['dilute', 'concentrated'])
  assert.equal(swapped(text, 'water moves from a dilute solution to a concentrated solution'), undefined)
  const all = words({ cue: 'Osmosis', text }, 'the movement of water across a membrane from a concentrated solution to a dilute solution')
  assert.ok(all.some((w) => w.key && !w.had))
})

test('a right sum from a wrong method gets no tick', () => {
  const per = page('Find the perimeter of a rectangle that is 5 cm by 8 cm.')
  assert.match(judgeLine(per, '5*8 = 40').note, /doesn’t lead to the answer.*squares inside/)
  assert.equal(judgeLine(per, '5+8 = 13').loose, undefined)
  const v = page('A car travels 150 miles in 2.5 hours. What is its average speed?')
  assert.equal(judgeLine(v, '150 * 2.5 = 375').status, 'no')
  assert.equal(judgeLine(v, '150 - 2.5 = 147.5').status, 'no')
  assert.ok(judgeLine(page('Solve 3(x - 4) = x + 6'), '3 + 4 = 7').loose)
  assert.match(judgeLine(v, 'v = 60', ['put', 'value']).note, /already have the answer/)
})

test('a test answer left as a sum is right, and a number can be a word', () => {
  const ref = equationRef('7x - 7 = 28').ref
  assert.equal(isRight(ref, 'x = 35/7'), true)
  assert.equal(unfinished(ref, 'x = 35/7'), 'x = 5')
  assert.equal(isRight(ref, 'x = 36/7'), false)
  assert.equal(judgeLine(build(ref), 'x = five').status, 'ok')
})
