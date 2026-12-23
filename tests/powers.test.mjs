// Exponents, study guides that only name topics, and the wording that depends on what a student did.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readGuide, equationRef } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'
import { kindFor } from '../src/checks/kinds.ts'
import { named, topicOf } from '../src/exam.ts'
import { pointsIn } from '../src/notes.ts'
import { build, fresh, proof, starters } from '../src/pages.ts'

const read = (q) => { const one = equationRef(q); return one?.ref ? one : readGuide(q)[0] ?? one }
const page = (q) => build(read(q).ref)

test('a product or quotient of powers is a problem, not "as short as it gets"', () => {
  // Worked out by hand.
  for (const [q, answer, wrong] of [
    ['Simplify x^2 * x^3', 'x^5', 'x^6'],
    ['Simplify (2x^3)(4x^2)', '8x^5', '6x^5'],
    ['Simplify (2x)^3', '8x^3', '2x^3'],
    ['Simplify (x^2)^3', 'x^6', 'x^5'],
    ['Simplify (3x^2)^2', '9x^4', '6x^4'],
    ['Simplify x^5/x^2', 'x^3', 'x^7'],
    ['Simplify 6x^5/(2x^2)', '3x^3', '4x^3'],
    ['x^4 * x^6', 'x^10', 'x^24'],
    ['Simplify 4x/2', '2x', '4x'],
    ['Simplify a^3 * a^4', 'a^7', 'a^12'],
  ]) {
    const p = page(q)
    assert.equal(judgeLine(p, answer, [], []).status, 'ok', `${q}: ${answer}`)
    const no = judgeLine(p, wrong, [], [])
    assert.equal(no.status, 'no', `${q}: ${wrong}`)
    assert.ok(no.note.length > 12, q)
    assert.doesNotMatch(no.note, new RegExp(answer.replace('^', '\\^')), 'the reason does not give the answer away')
  }
  for (const q of ['Simplify 5x', 'Simplify 3x/2', 'Simplify x^5', 'Simplify 3x + 5']) assert.match(read(q).why, /as short as it gets/)
  assert.match(judgeLine(page('Simplify x^2 * x^3'), 'x*x*x*x*x', [], []).note, /shorter/)
})

test('a retry changes the exponents, so the last answer can’t be copied', () => {
  const ref = read('Simplify (2x^3)(4x^2)').ref
  const answers = new Set(Array.from({ length: 30 }, (_, i) => build(fresh(ref, i + 1)).answer))
  assert.ok(answers.size > 15, String(answers.size))
})

test('the figure fits the problem', () => {
  assert.equal(kindFor(read('Simplify x^2 * x^3').ref), 'rows')
  assert.equal(kindFor(read('Expand 3(x + 4)').ref), 'reach')
  assert.equal(kindFor(read('Expand (x + 4)(x - 3)').ref), 'tiles')
})

test('a study guide that only names its topics ticks them', () => {
  const guide = 'Algebra final\n- Pythagorean theorem\n- Inequalities\n- Systems of equations\n- Exponents\n- Quadratic equations\n- Absolute value equations'
  const got = named(guide).map(topicOf)
  for (const k of ['right', 'inequality', 'system', 'expand.powers', 'quadratic', 'turn.abs']) assert.ok(got.includes(k), k)
  assert.equal(got.length, 6, got.join())
  // A sentence in other notes is not a list of maths topics.
  assert.deepEqual(named('Enzymes speed up reactions by lowering the activation energy that a reaction needs.\nAbout 70 percent of the earth is covered by water, and most of it is salty.'), [])
})

test('each shape of equation is its own topic', () => {
  assert.equal(new Set(starters.map(topicOf)).size, starters.length)
})

test('a finished equation says how to check it on a test', () => {
  assert.match(proof(page('3(x - 4) = x + 6')), /put 9 back in for x\. Both sides come to 15/)
  assert.match(proof(page('|x - 3| = 5')), /put 8 and then -?−?2 back in|put −2 and then 8 back in/)
  assert.match(proof(page('Simplify x^2 * x^3')), /Both come to 32/)
  assert.equal(proof(build({ family: 'percent', p: { after: 48, rate: 20, dir: 'down', item: 'jacket' } })), undefined)
})

test('a title or a quiz date in notes is not something to learn', () => {
  const terms = pointsIn('APUSH Ch. 5 terms - quiz Friday\nStamp Act: a 1765 tax on paper goods in the colonies\nTownshend Acts: taxes on glass, lead, paint and tea', [])
  assert.equal(terms.length, 2)
  assert.ok(terms.every((p) => !/quiz/i.test(JSON.stringify(p))))
  const bio = pointsIn('Bio - Cell respiration\nThe Krebs cycle takes place in the matrix of the mitochondria.\nGlycolysis takes place in the cytoplasm.', [])
  assert.equal(bio.length, 2)
  assert.match(JSON.stringify(bio[0]), /Krebs cycle/)
})
