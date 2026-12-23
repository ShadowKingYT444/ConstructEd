import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { denied, gapsFrom, keysIn, known, like, mark, near, pointsIn, ready, swapped, words } from '../src/notes.ts'
import { finish, makeMock, plan, score } from '../src/exam.ts'

const bio = readFileSync(new URL('../e2e/files/biology.txt', import.meta.url), 'utf8')
const shown = (p, said) => words(p, said).filter((w) => w.key).map((w) => (w.had ? w.text : `[${w.text}]`)).join(' ')

test('finds terms, questions and lists in notes from different subjects', () => {
  assert.deepEqual(pointsIn(bio).map((p) => p.cue), ['Osmosis', 'Diffusion', 'Active transport', 'Parts of a plant cell', 'What is the function of ribosomes?', 'Mitosis'])
  const war = pointsIn('Causes of World War I\n1. Militarism: countries built up their armies and navies\n2. Alliances - two groups, the Triple Entente and the Triple Alliance\n\nTreaty of Versailles\nSigned in 1919. Germany had to accept blame and pay reparations of 6.6 billion pounds. The army was limited to 100,000 men.')
  assert.deepEqual(war.map((p) => p.cue), ['Militarism', 'Alliances', 'Treaty of Versailles, part 1 of 2', 'Treaty of Versailles, part 2 of 2'])
  assert.deepEqual(pointsIn('el perro - the dog\nla casa - the house').map((p) => [p.cue, p.text]), [['el perro', 'the dog'], ['la casa', 'the house']])
  assert.deepEqual(pointsIn('Q: Where does aerobic respiration happen?\nA: In the mitochondria.').map((p) => [p.cue, p.text]), [['Where does aerobic respiration happen?', 'In the mitochondria.']])
  assert.deepEqual(pointsIn('Term\tDefinition\nIonic bond\ttransfer of electrons between atoms\nCovalent bond   two atoms share electrons').map((p) => [p.cue, p.text]), [['Ionic bond', 'transfer of electrons between atoms'], ['Covalent bond', 'two atoms share electrons']])
  assert.deepEqual(pointsIn('Coefficient: the number in front of a variable\nConstant - a number that does not change\nVertex: the highest or lowest point of a parabola').map((p) => p.cue), ['Coefficient', 'Constant', 'Vertex'])
  assert.deepEqual(pointsIn('Photosynthesis\n- Plants use it to make glucose\n- Equation: carbon dioxide and water make glucose and oxygen\n- Takes place in chloroplasts').map((p) => p.cue).sort(), ['Photosynthesis', 'Photosynthesis: equation'])
  assert.deepEqual(pointsIn('Name: ______\nPage 2\nhttps://example.com'), [])
})

test('words match in any form, and words that only look alike do not', () => {
  for (const [a, b] of [['moving', 'movement'], ['cells', 'cell'], ['diffuse', 'diffusion'], ['recieve', 'receive'], ['two', '2'], ['100,000', '100000'], ['no', 'not'], ['doesn’t', 'not'], ['Países', 'paises']]) assert.ok(like(a, b), `${a} ${b}`)
  for (const [a, b] of [['nitrate', 'nitrite'], ['afferent', 'efferent'], ['hypotonic', 'hypertonic'], ['absorb', 'adsorb'], ['mitosis', 'meiosis'], ['alkane', 'alkene'], ['organ', 'organic'], ['1914', '1915'], ['increase', 'decrease']]) assert.ok(!like(a, b), `${a} ${b}`)
  assert.ok(near('nitrite', 'nitrate'))
})

test('the words a student had are theirs, and the rest is borrowed', () => {
  const [osmosis] = pointsIn(bio)
  assert.equal(shown(osmosis, 'water moves through a membrane from high to low concentration, no energy needed'), 'movement water [across] [partially] [permeable] membrane high low concentration not need energy')
  assert.equal(words(osmosis, '').filter((w) => w.had).length, 0)
  assert.equal(words(osmosis).map((w) => w.text).join(''), osmosis.text)
})

test('the right words the wrong way round are not counted', () => {
  const [osmosis] = pointsIn(bio)
  assert.deepEqual(swapped(osmosis.text, 'water goes from low to high concentration'), ['high', 'low'])
  assert.match(shown(osmosis, 'water goes from low to high concentration'), /\[high\] \[low\]/)
  assert.deepEqual(swapped('Enzymes increase the rate of a reaction', 'they decrease the rate'), ['increase', ''])
  assert.equal(swapped(osmosis.text, 'water goes from high to low'), undefined)
  assert.ok(denied('Active transport needs energy', 'it does not need energy'))
})

test('a point comes back after a longer gap each time, and tomorrow when it was shaky', () => {
  const day = 86_400_000, now = new Date(2026, 11, 23, 15).getTime()
  const [p] = pointsIn(bio)
  const once = mark(p, 10, 12, now)
  assert.equal(once.kept, 1)
  assert.ok(once.due > now && once.due <= now + day)
  const twice = mark(once, 12, 12, once.due + 1000)
  assert.ok(twice.due - once.due > 2 * day)
  assert.equal(mark(twice, 3, 12, twice.due + 1000).kept, 0)
  const set = { id: 'n', name: 'Cells', t: now, points: [once, ...pointsIn(bio).slice(1)] }
  assert.equal(known(set), 1)
  assert.equal(ready(set, now).length, 5)
})

test('notes are part of the plan and of the practice test, and code marks the missing words', () => {
  const now = Date.now(), d = new Date(now + 4 * 86_400_000)
  const book = { v: 2, sheets: [], open: '', loans: [], notes: [{ id: 'n', name: 'Cells', t: now, points: pointsIn(bio) }], exam: { name: 'Biology', day: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, keys: ['notes.n'] } }
  const days = plan(book)
  assert.equal(days[0].tasks.find((t) => t.kind === 'notes').text, 'Write 2 points from “Cells” from memory')
  assert.ok(days.at(-1).tasks.every((t) => t.kind !== 'notes'), 'nothing new the night before')
  const m = makeMock(book, 6, 5)
  assert.equal(m.items.length, 0)
  assert.equal(m.gaps.length, 6)
  for (const g of m.gaps) assert.ok(!g.before.concat(g.cue).split(/\W+/).includes(g.word), g.word)
  assert.deepEqual(score(finish({ ...m, gaps: m.gaps.map((g, i) => ({ ...g, said: i < 4 ? g.word : i === 4 ? 'banana' : '' })) })), { right: 4, of: 6 })
  assert.ok(gapsFrom(book.notes, 3, 1).every((g) => keysIn({ cue: g.cue, text: g.word }) === 1))
})

test('questions and titles never become something to learn', () => {
  for (const q of ['A bag has 3 red and 5 blue marbles. What is the probability of picking a red one?', 'Unit 3 review\nWhat is osmosis?\nWhat is diffusion?\nDefine respiration.\nExplain why cells need energy.', 'Two angles of a triangle are 50° and 60°. Find the third angle.']) assert.deepEqual(pointsIn(q), [], q)
  assert.deepEqual(pointsIn('Cell energy, my notes for Friday’s test\nMitochondria: the place where respiration happens').map((p) => p.cue), ['Mitochondria'])
  assert.deepEqual(pointsIn('Photosynthesis notes\n- Plants use light to make glucose').map((p) => p.cue), ['Photosynthesis'])
})
test('CO2 is carbon dioxide, and "happens" is no key word', () => {
  const had = (cue, text, said) => words({ cue, text }, said).filter((w) => w.key && w.had).map((w) => w.text)
  assert.deepEqual(had('Photosynthesis', 'plants take in carbon dioxide and release oxygen', 'they take in CO₂ and give off O2'), ['carbon', 'dioxide', 'oxygen'])
  assert.deepEqual(had('War', 'The United States joined in 1917', 'they told us in 1917'), ['1917'])
  assert.equal(words({ cue: 'Mitochondria', text: 'the place where respiration happens' }).filter((w) => w.key).length, 1)
})
