import test from 'node:test'
import assert from 'node:assert/strict'
import { build, fresh, starters } from '../src/pages.ts'
import { newSheet } from '../src/book.ts'
import { daysLeft, finish, isRight, makeMock, need, onTest, plan, topicOf, topics } from '../src/exam.ts'

const now = new Date(2026, 11, 23, 15).getTime()
const day = (n) => { const d = new Date(now + n * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const refs = [starters[0], ...['linear', 'quadratic', 'right', 'percent'].map((f) => starters.find((r) => r.family === f))]
const bookOf = (n, over = {}) => ({ v: 2, sheets: [newSheet(refs[0], now)], open: '', loans: [], exam: { name: 'Algebra', day: day(n), keys: refs.map(topicOf) }, ...over })

test('days are counted by the calendar, not by the hour', () => {
  assert.equal(daysLeft(day(0), now), 0)
  assert.equal(daysLeft(day(3), now), 3)
  assert.equal(daysLeft(day(-1), now), -1)
})

test('the right final answer is right in every topic, and a wrong or empty one is not', () => {
  for (const r of starters)
    for (let seed = 1; seed < 12; seed++) {
      const ref = fresh(r, seed * 17)
      const last = build(ref).moves.at(-1)
      assert.ok(isRight(ref, last.ink), `${build(ref).prompt} ${last.ink}`)
      assert.ok(!isRight(ref, ''))
      assert.ok(!isRight(ref, 'x = 12345.5'), build(ref).prompt)
    }
})

test('the plan covers each day, brings topics back after a gap and puts a practice test on the last day', () => {
  const days = plan(bookOf(7), now)
  assert.equal(days.length, 7)
  assert.ok(days.every((d) => d.tasks.length > 0 && d.tasks.length <= 6))
  assert.ok(days[6].tasks.some((t) => t.kind === 'test'))
  const seen = days.flatMap((d, i) => d.tasks.filter((t) => t.topic).map((t) => [t.topic.key, i]))
  for (const r of refs) assert.ok(seen.filter(([k]) => k === topicOf(r)).length >= 2, `${topicOf(r)} comes back`)
  assert.equal(plan(bookOf(0), now).length, 1)
})

test('a missed question moves its topic to the front, and nothing is counted that did not happen', () => {
  const b = bookOf(5)
  assert.ok(topics(b).every((t) => t.tried + t.finished + t.right + t.wrong === 0))
  const m = finish({ id: 'm', t: now, items: refs.map((ref, i) => ({ ref, said: i === 2 ? 'x = 999' : build(ref).moves.at(-1).ink })) })
  assert.deepEqual(m.items.map((i) => i.ok), [true, true, false, true, true])
  b.mocks = [m]
  assert.equal(onTest(b)[0].key, topicOf(refs[2]))
  assert.ok(need(onTest(b)[0]) > need(onTest(b)[1]))
})

test('a practice test mixes topics and uses new numbers', () => {
  const b = bookOf(3)
  for (let seed = 0; seed < 60; seed++) {
    const m = makeMock(b, 8, seed)
    assert.equal(m.items.length, 8)
    for (let i = 1; i < 8; i++) assert.notEqual(topicOf(m.items[i].ref), topicOf(m.items[i - 1].ref), `seed ${seed}`)
    assert.ok(m.items.every((i) => !refs.some((r) => JSON.stringify(r) === JSON.stringify(i.ref))))
  }
})
