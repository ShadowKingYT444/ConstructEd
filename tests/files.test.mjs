import test from 'node:test'
import assert from 'node:assert/strict'
import { mendPhoto } from '../src/files.ts'
import { readGuide } from '../src/bring.ts'

test('misread powers and minus signs from a photo are put right', () => {
  const eq = (t) => readGuide(mendPhoto(t))[0]?.ref?.p.eq
  assert.equal(eq('2.Solvex* = 7x +12=0'), 'x^2 - 7x +12=0')
  assert.equal(eq('x? + 5x + 6 = 0'), 'x^2 + 5x + 6 = 0')
  assert.equal(eq('x2 = 16'), 'x^2 = 16')
  assert.equal(eq('l. Solve 2x = 1O'), '2x = 10')
  assert.equal(mendPhoto('Find the area of a circle.'), 'Find the area of a circle.')
})

test('a line that could mean two things is asked about, not guessed', () => {
  assert.match(readGuide('x2 = 16')[0].why, /power or a product/)
  assert.equal(readGuide('Solve x = 7x + 12 = 0')[0].ref, undefined)
  assert.equal(readGuide('y = 3 * 7x + 12 = 0')[0].ref, undefined)
})
