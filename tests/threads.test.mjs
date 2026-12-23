import test from 'node:test'
import assert from 'node:assert/strict'
import { newSheet } from '../src/book.ts'
import { drop, groups, pin, rename, stateOf, titleOf, undo, untouched } from '../src/threads.ts'

const DAY = 86_400_000
const noon = new Date(2026, 11, 23, 12).getTime()
const line = (t, text = 'x = 4') => ({ id: 'e' + t, t, by: 'you', kind: 'line', text, status: 'work', note: '' })
const sheetOf = (ref, daysAgo, over = {}) => ({ ...newSheet(ref, noon - daysAgo * DAY), entries: [line(noon - daysAgo * DAY)], ...over })
import { starters } from '../src/pages.ts'
const some = starters.slice(0, 5)
const bookOf = (...sheets) => ({ v: 2, sheets, open: sheets[0].id, loans: [] })

test('threads are grouped by the day they were last used, with pinned ones first', () => {
  const b = bookOf(sheetOf(some[0], 0), sheetOf(some[1], 1), sheetOf(some[2], 4), sheetOf(some[3], 30), sheetOf(some[4], 30, { pin: true }))
  assert.deepEqual(groups(b, '', noon).map((g) => [g.name, g.threads.length]), [['Pinned', 1], ['Today', 1], ['Yesterday', 1], ['Last 7 days', 1], ['Older', 1]])
})

test('search looks at the name, the problem, the lines and the talk', () => {
  const b = bookOf(sheetOf(some[0], 0, { name: 'Quiz on Friday' }), sheetOf(some[1], 0, { entries: [line(noon, '5x = 35')] }), sheetOf(some[2], 0, { talk: [{ t: noon, by: 'you', text: 'why does the sign flip' }] }))
  const found = (q) => groups(b, q, noon).flatMap((g) => g.threads.map((s) => s.id))
  assert.deepEqual(found('friday'), [b.sheets[0].id])
  assert.deepEqual(found('5x = 35'), [b.sheets[1].id])
  assert.deepEqual(found('SIGN flip'), [b.sheets[2].id])
  assert.deepEqual(found('zebra'), [])
})

test('a thread can be named, and an empty name gives the old one back', () => {
  let b = bookOf(sheetOf(some[0], 0))
  const before = titleOf(b.sheets[0])
  b = rename(b, b.sheets[0].id, '  Chapter 4, number 12 ')
  assert.equal(titleOf(b.sheets[0]), 'Chapter 4, number 12')
  assert.equal(titleOf(rename(b, b.sheets[0].id, '   ').sheets[0]), before)
  assert.equal(pin(b, b.sheets[0].id).sheets[0].pin, true)
})

test('delete takes the borrowed steps along, and undo brings all of it back', () => {
  const b = bookOf(sheetOf(some[0], 0), sheetOf(some[1], 0), sheetOf(some[2], 1))
  b.loans = [{ id: 'l1', sheet: b.sheets[1].id, ref: some[1], move: 'x', level: 'ink', from: 'tutor', t: noon, tries: [], kept: 0, due: 0 }]
  b.open = b.sheets[1].id
  assert.equal(stateOf(b, b.sheets[1], noon), '1 borrowed')
  const { book, gone } = drop(b, b.sheets[1].id, () => newSheet(some[0]))
  assert.equal(book.sheets.length, 2)
  assert.equal(book.loans.length, 0)
  assert.equal(book.open, b.sheets[0].id)
  assert.deepEqual(undo(book, gone), b)
})

test('deleting the last thread leaves a clean one, which undo takes away again', () => {
  const b = bookOf(sheetOf(some[0], 0))
  const { book, gone } = drop(b, b.sheets[0].id, () => newSheet(some[1]))
  assert.equal(book.sheets.length, 1)
  assert.ok(untouched(book, book.sheets[0]))
  const back = undo(book, gone)
  assert.equal(back.open, b.open)
  assert.ok(back.sheets.some((s) => s.id === b.open))
})
