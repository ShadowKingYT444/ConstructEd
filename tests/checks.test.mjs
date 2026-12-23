import test from 'node:test'
import assert from 'node:assert/strict'
import { allKinds, checkFor, kindFor } from '../src/checks/kinds.ts'
import { starters } from '../src/pages.ts'
import { readGuide } from '../src/bring.ts'

const refs = [...starters, { family: 'expand', p: { e: '3(x + 4)' } }, ...['A car drives 150 km in 2 hours. Find its speed.', 'Find the area of a circle with radius 5 cm.', 'Find the volume of a cylinder with radius 3 cm and height 10 cm.', 'Find the volume of a box 3 cm by 4 cm by 5 cm.', 'A force of 20 N acts on a 4 kg mass. Find the acceleration.', 'Find the perimeter of a rectangle with length 8 cm and width 3 cm.'].map((t) => readGuide(t)[0].ref)]
/** Every setting the sliders can reach. */
const settings = (c) => c.controls.reduce((all, k) => all.flatMap((s) => Array.from({ length: Math.round((k.max - k.min) / k.step) + 1 }, (_, i) => ({ ...s, [k.key]: Number((k.min + i * k.step).toFixed(6)) }))), [c.start])
/** Every state the buttons can reach. */
const presses = (c) => {
  const seen = new Map([[JSON.stringify(c.start), c.start]])
  for (const s of seen.values()) for (const b of c.buttons) { const n = b.go(s); if (!seen.has(JSON.stringify(n))) seen.set(JSON.stringify(n), n) }
  return [...seen.values()]
}

test('every page has a check that starts unsolved, can be solved, and answers every setting', () => {
  const met = new Set()
  for (const ref of refs)
    for (let seed = 0; seed < 24; seed++) {
      const c = checkFor(ref, seed)
      met.add(c.kind)
      assert.ok(!c.ok(c.start), `${c.kind} ${seed} starts solved`)
      assert.ok(c.guess.options[c.guess.right], c.kind)
      assert.equal(new Set(c.guess.options).size, c.guess.options.length)
      const all = c.buttons ? presses(c) : settings(c)
      const good = all.filter(c.ok)
      assert.ok(good.length, `${c.kind} ${seed} ${c.task} can’t be done`)
      assert.ok(good.length < all.length / 3, `${c.kind} ${seed} is too easy to hit by chance`)
      for (const s of all) assert.doesNotMatch(c.hint(s) + c.task + c.done + c.guess.why, /NaN|undefined|Infinity/, c.kind)
    }
  assert.deepEqual(allKinds.filter((k) => !met.has(k)), [])
})

test('the scale stays level only when both sides lose the same', () => {
  const c = checkFor({ family: 'linear', p: { eq: '3x + 2 = x + 8' } }, 3)
  const [takeXLeft, , takeXRight] = c.buttons
  const once = takeXLeft.go(c.start)
  assert.match(c.hint(once), /isn’t level/)
  assert.match(c.hint(takeXRight.go(once)), /It’s level/)
})

test('formula pages ask about their own numbers', () => {
  const c = checkFor(readGuide('Find the area of a circle with radius 5 cm.')[0].ref, 1)
  assert.equal(c.guess.options[c.guess.right], 'Four times as big')
  assert.equal(kindFor(readGuide('Find the volume of a box 3 cm by 4 cm by 5 cm.')[0].ref), 'can')
})
