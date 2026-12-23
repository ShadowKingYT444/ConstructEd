import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from '../src/pages.ts'
import { judgeLine } from '../src/check.ts'
import { readGuide } from '../src/bring.ts'
import { address, placeOf } from '../src/where.ts'

const say = (problem, ...lines) => {
  const page = build(readGuide(problem)[0].ref)
  const done = []
  let m
  lines.forEach((l, i) => {
    m = judgeLine(page, l, done, lines.slice(0, i))
    if (m.status === 'ok' && m.move) done.push(m.move)
  })
  return `${m.status} ${m.note}`
}

test('the second letter of a pair is tried together with the first one', () => {
  assert.equal(say('Solve x + y = 10 and x - y = 4', 'x = 7', 'y = 4'), 'no You have x = 7. Put y = 4 next to it, and the first equation says 11 = 10.')
  assert.equal(say('Solve 2x + y = 10 and x - y = 2', 'x = 4', 'y = 4'), 'no You have x = 4. Put y = 4 next to it, and the first equation says 12 = 10.')
  assert.match(say('Solve x + y = 10 and x - y = 4', 'x = 6'), /the first equation makes y 4/)
})

test('a derivative with the wrong power is told about the power', () => {
  assert.match(say('Differentiate y = 4x^3 - 2x', '12x^3 - 2'), /^no The 12 in front is right, but the power/)
  assert.match(say('Differentiate y = 4x^3 - 2x', '7x^2 - 2'), /^no The power on the x³ term is right now/)
  assert.match(say('Differentiate y = 4x^3 - 2x', '12x^2'), /^ok/)
})

test('a line that says nothing gets no tick, and a remark beside a line is no problem', () => {
  for (const l of ['0 = 0', '5 = 5', '3x + 5 = 3x + 5']) assert.match(say('Solve 3x + 5 = 20', l), /^huh That’s always true/)
  for (const l of ['3x=15 (subtract 5)', '3x = 15 subtract 5', '3x = 15, because I took 5 away', 'subtract 5: 3x = 15', 'so 3x = 15', '→ 3x = 15']) assert.match(say('Solve 3x + 5 = 20', l), /^ok/, l)
  assert.match(say('Solve 3x + 5 = 20', '3x = 25 (add 5)'), /^no/)
})

test('a line through two points means its equation, unless the slope is asked for', () => {
  assert.match(say('line through (2, 3) and (4, 11)', 'y = 4x - 5'), /^ok/)
  assert.match(say('Find the slope of the line through (2, 3) and (4, 11)', 'y = 4x - 5'), /^work True, that’s the whole line/)
})

test('every screen has an address that leads back to it', () => {
  for (const p of [{ view: 'new' }, { view: 'thread', thread: 'ab-12' }, { view: 'card' }, { view: 'exam' }, { view: 'exam', test: 'q1' }, { view: 'thread', loan: 'z9' }, { view: 'new', example: true }]) assert.equal(address(placeOf(address(p))), address(p))
  assert.equal(address(placeOf('#/nonsense/1/2')), '#/')
})
