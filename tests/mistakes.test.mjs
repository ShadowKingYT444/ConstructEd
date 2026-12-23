// The mistakes students make most. Each one has to get a reply that names it, and not only "not true".
import assert from 'node:assert/strict'
import test from 'node:test'
import { judgeLine } from '../src/check.ts'
import { build } from '../src/pages.ts'

const eq = (family) => (text) => build({ family, p: { eq: text } })
const [lin, quad, less] = ['linear', 'quadratic', 'inequality'].map(eq)
const two = (e1, e2) => build({ family: 'system', p: { e1, e2 } })
const rule = (p) => build({ family: 'formula', p })
const table = [
  [lin('2x + 5 = 13'), { '2x = 18': /changed sides and kept its sign/, 'x = 6': /means 2 times x/, 'x = 16': /means 2 times x/, 'x + 5 = 6.5': /divided by 2, but the 5 did not change/, 'x = 9': /kept its sign/, 'x = 1/4': /other way round/, '7x = 13': /not alike/ }],
  [lin('x/3 + 2 = 7'), { 'x + 2 = 21': /multiplied by 3, but the 2 did not change/, 'x = 5/3': /undoes a division/, 'x = 8': /undoes a division/ }],
  [lin('4x - 7 = 2x + 5'), { '6x = 12': /x term changed sides and kept its sign/, 'x = 12': /what 2x comes to/ }],
  [lin('5 - 2x = 11'), { '2x = 6': /One side changed its sign/, '-2x = 16': /kept its sign/ }],
  [lin('2(x + 3) + 4 = 20'), { 'x + 3 + 4 = 10': /the 4 did not change/, '2x + 3 + 4 = 20': /reach every term/ }],
  [lin('x/2 + x/3 = 10'), { '2x/5 = 10': /adding the bottoms/, 'x + x = 60': /What is 6 times x\/2/ }],
  [lin('(2x + 1)/3 = 5'), { '2x = 16': /kept its sign/, '2x + 3 = 15': /The 1 stays as it is/, '2x + 1 = 5/3': /every term on both sides/ }],
  [quad('x^2 - 5x + 10 = 4'), { 'x^2 - 5x + 14 = 0': /kept its sign/, '(x - 2)(x - 3) = 4': /What does that leave on the other side/, '(x-1)(x-6) = 0': /multiply out to x² − 7x \+ 6/, 'x = -2 or x = -3': /Both signs/, 'x = (-5 ± √(25 - 24))/2': /starts with −b/, 'x = (5 ± √(25 + 24))/2': /b² − 4ac/, 'x = 5 ± √1/2': /whole top/, '-4x = -6': /not alike/ }],
  [quad('(x - 2)(x - 3) = 2'), { 'x - 2 = 2 or x - 3 = 2': /only splits like that when it equals 0/, 'x = 4 or x = 5': /only splits like that when it equals 0/, 'x = 2 or x = 3': /has to be 2/ }],
  [quad('x^2 + 6x + 5 = 0'), { '(x+3)^2 = -5': /also makes a 9/, '(x+3)^2 + 5 = 0': /also makes a 9/, '(x+3)^2 = 14': /kept its sign/, '(x+6)^2 = 31': /12x in the middle/ }],
  [quad('2x^2 - 7x + 3 = 0'), { 'x = 1 or x = 3': /One of them is right/, 'x = (7 ± √(49 - 24))/2': /bottom of the formula is 2a/ }],
  [quad('x^2 - 2x - 35 = 0'), { 'x = (2 ± √(4 - 140))/2': /b² − 4ac/, 'x = (2 ± √(-2^2 + 140))/2': /−2 squared is 4/ }],
  [two('4x - y = 15', 'x + y = 0'), { '4x - 0 - x = 15': /changes the sign of both terms/ }],
  [quad('x^2 = 9'), { 'x = 4.5': /not 2 times x/, 'x = 81': /undoes a square/, '(x-3)^2 = 0': /multiply out to x² − 6x \+ 9/ }],
  [quad('x^2 + 6x = 0'), { '7x = 0': /not alike/ }],
  [two('2x + y = 11', 'x - y = 1'), { '2 + y + y = 11': /reach every term/, '3x = 10': /add the right sides/ }],
  [two('3x + 2y = 16', 'x - y = 2'), { '5x = 18': /Multiply the whole line/, '2x - 2y = 2': /right side has to be multiplied by 2/ }],
  [less('7 - 2x > 1'), { 'x > 3': /The 3 is right. Look at which way the sign points/, '2x > 6': /numbers are right. Look at which way/, '-2x > 8': /kept its sign/ }],
  [rule({ k: 'part', P: 18, W: 72 }), { 'p = 0.25': /part as a decimal/, 'p = 4': /wrong way round/ }],
  [rule({ k: 'speed', v: 60, t: 2 }), { 'd = 30': /were divided here/, 'd = 62': /cannot be added/ }],
  [rule({ k: 'round', r: 6 }), { 'C = 2*6': /width of the circle/, 'C = 2*π*12': /doubles the radius twice/ }],
  [rule({ k: 'trap', a: 4, b: 10, h: 5 }), { 'A = 10*5': /only one of the two parallel sides/ }],
  [build({ family: 'percent', p: { after: 48, rate: 20, dir: 'down', item: 'jacket' } }), { '0.2p = 48': /only the part that came off/, '1.2p = 48': /rises, and this one fell/, 'p - 20 = 48': /not an amount of money/ }],
  [build({ family: 'expand', p: { e: '(x + 4)(x - 3)' } }), { 'x^2 + 7x - 12': /signs are not the same/, 'x^2 + x + 12': /sign of the plain number/ }],
  [build({ family: 'expand', p: { e: '(x + 3)^2' } }), { 'x^2 + 3x + 9': /only one of them is here/, 'x^2 + 6x + 6': /multiplying, not from adding/ }],
  [build({ family: 'derive', p: { e: '2x^3 - 5x^2 + 4x - 7', x: 2 } }), { "y' = 6x^2 - 10x + 4x": /No x is left in that term/ }],
  [build({ family: 'right', p: { a: 5, c: 13 } }), { 'x = -12': /cannot be negative/ }],
]

for (const [page, lines] of table)
  test(`the usual mistakes are named: ${page.prompt}`, () => {
    for (const [line, reply] of Object.entries(lines)) {
      const mark = judgeLine(page, line, [], [])
      assert.equal(mark.status, 'no', line)
      assert.match(mark.note, reply, line)
    }
  })

test('a true line that throws an answer away says so', () => {
  assert.match(judgeLine(quad('x^2 + 6x = 0'), 'x + 6 = 0').note, /x = 0 solves the problem too/)
  assert.match(judgeLine(quad('x^2 + 6x + 5 = 0'), 'x + 3 = 2').note, /keeps only one of the two answers/)
  assert.equal(judgeLine(quad('x^2 + 6x = 0'), 'x + 6 = 0', ['split']).note, 'True. Kept as working.')
})

test('splitting a product that is not 0 is caught when the student wrote that product', () => {
  assert.match(judgeLine(quad('x^2 - 5x + 10 = 4'), 'x = -6 or x = -1', [], ['x(x - 5) = -6']).note, /only splits like that when it equals 0/)
})
