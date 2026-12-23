// Word problems: writing the equation is a step, and code checks it against the story.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { equationRef } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'
import { build, fresh, proof } from '../src/pages.ts'

const plan = 'A phone plan costs $20 a month plus $5 per GB. The bill was $45. How many GB were used?'
const trains = 'Two trains are 300 miles apart and travel toward each other at 60 mph and 40 mph. When do they meet?'
const row = 'The sum of three consecutive integers is 48. Find them.'
const apples = 'Sam has twice as many apples as Ana. Together they have 36. How many does Ana have?'
const riddle = 'Three less than four times a number is 21. What is the number?'
const sides = 'The length of a rectangle is 3 cm more than its width. The perimeter is 26 cm. Find the width.'
const page = (q) => build(equationRef(q).ref)
const mark = (q, l, done = []) => judgeLine(page(q), l, done, [])

test('a story is read, and its right equation is accepted in any letter and order', () => {
  // Written by hand from the stories.
  for (const [q, lines] of [
    [plan, ['20 + 5x = 45', '5g + 20 = 45', '$45 = $20 + $5x']],
    [trains, ['60t + 40t = 300', '300 = 40x + 60x', '60t = 300 - 40t', 't = 300/(60+40)']],
    [row, ['x + (x+1) + (x+2) = 48', '3n + 3 = 48']],
    [apples, ['x + 2x = 36', '2a + a = 36']],
    [riddle, ['4x - 3 = 21', '21 = 4n - 3']],
    [sides, ['2x + 2(x+3) = 26', '2(x + x + 3) = 26']],
  ]) for (const l of lines) assert.equal(mark(q, l).move, 'write', `${q}: ${l}`)
})

test('the usual wrong equation gets its own reason', () => {
  for (const [q, l, why] of [
    [plan, '20x + 5 = 45', /paid only once/],
    [plan, '5x = 45', /part of the total/],
    [trains, '60t - 40t = 300', /from both sides/],
    [row, '3x = 48', /1 more than x/],
    [apples, '2x = 36', /Ana’s own apples/],
    [riddle, '3 - 4x = 21', /comes second/],
    [sides, 'x + x + 3 = 26', /four sides/],
    [sides, 'x(x+3) = 26', /area/],
  ]) { const m = mark(q, l); assert.equal(m.status, 'no', l); assert.match(m.note, why, l) }
  // Any other number is put into the story, and the right answer stays hidden.
  assert.match(mark(plan, 'x = 7').note, /With x = 7, the total is 20 \+ 7 · 5 = 55, not 45/)
  assert.match(mark(plan, 'x + 1 = 6').note, /isn’t what the story says/)
})

test('a story that can’t be true, or doesn’t fit a known shape, is turned down', () => {
  assert.match(equationRef('The sum of three consecutive integers is 47.').why, /add up to 47/)
  for (const q of ['A train leaves at 60 mph. Two hours later a second train leaves at 90 mph. When does it catch up?', 'There are 3 more boys than girls in a class of 27. How many girls are there?', 'A phone plan costs $20 a month plus $5 per GB after the first 3. The bill was $45. How many GB were used?'])
    assert.equal(equationRef(q).ref, undefined, q)
})

test('a retry is a new story that can be read back from its own words', () => {
  for (const q of [plan, trains, row, apples, riddle, sides]) for (let s = 1; s < 40; s++) {
    const p = build(fresh(equationRef(q).ref, s))
    assert.notEqual(p.prompt, q)
    assert.equal(build(equationRef(p.prompt).ref).moves[0].ink, p.moves[0].ink, p.prompt)
  }
})

test('the finished page puts the answer back into the story', () => {
  assert.match(proof(page(row)), /15, 16 and 17, and they add up to 48/)
  assert.match(proof(page(trains)), /180 miles and the other 120, so 300 together/)
})
