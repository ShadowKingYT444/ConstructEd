import test from 'node:test'
import assert from 'node:assert/strict'
import { build, fresh, starters } from '../src/pages.ts'
import { equationRef } from '../src/bring.ts'
import { answer, judgeLine, judgeStroke } from '../src/check.ts'

const page = (family) => build(starters.find((s) => s.family === family))
const mark = (family, line) => {
  const m = judgeLine(page(family), line)
  return m.move ? `${m.status}:${m.move}` : m.status
}

const cases = {
  triangle: [
    ['h^2 + 5^2 = 13^2', 'ok:setup'], ['13² − 5² = h²', 'ok:setup'], ['h = sqrt(169 - 25)', 'ok:setup'], ['h = 12 cm', 'ok:solve'], ['12', 'ok:solve'], ['h = 13 sin 67.4', 'ok:setup'], ['cos(67.38°) = 5/13', 'work'],
    ['A = 1/2 * 10 * 12 = 60', 'ok:area'], ['area = 60 cm^2', 'ok:area'], ['60', 'ok:area'], ['A = sqrt(18*5*5*8)', 'work'], ['A = sqrt(18*5*5*8) = 60', 'ok:area'], ['A = 1/2 * 10 * 12', 'work'], ['1/2*13*12 = 78', 'no'], ['10 * 12 = 120', 'work'],
    ['10/2 = 5', 'work'], ['5 x 12 = 60', 'ok:area'], ['h^2 + 10^2 = 13^2', 'no'], ['h = 13', 'no'], ['A = 1/2*10*13', 'no'], ['A = 120', 'no'], ['h^2 + ', 'huh'], ['k = 4', 'huh'], ['A = bh/2', 'work'], ['A = 1/2bh', 'work'], ['s = 18', 'work'], ['h = ±12', 'ok:solve'], ['altitude = 12', 'ok:solve'],
  ],
  launch: [
    ['vy = 20 sin 35', 'ok:part'], ['vy = 20sin(35°) = 11.5 m/s', 'ok:part'], ['0 = 11.5 - 9.8t', 'work'], ['t = vy/g', 'work'], ['0 = 11.5t - 4.9t^2', 'ok:time'], ['t = 0 or t = 2.34', 'ok:total'], ['t = 2*11.5/9.8', 'ok:time'],
    ['t = 2.34 s', 'ok:total'], ['t = 2.3', 'ok:total'], ['t = 1.17', 'work'], ['v sin(35)', 'ok:part'], ['vy = 20 sin(35) m/s', 'ok:part'], ['total time = 2.34 s', 'ok:total'], ['vsin35', 'ok:part'], ['v cos(35)', 'work'], ['vy = 20 cos 35', 'no'], ['t = 2*20/9.8', 'no'],
  ],
  tangent: [
    ["f'(x) = 2x - 4", 'ok:derive'], ['dy/dx = 2x − 4', 'ok:derive'], ['m = 2(3) - 4 = 2', 'ok:slope'], ["f'(3) = 2", 'ok:slope'],
    ['y - 0 = 2(x - 3)', 'ok:line'], ['y = 2x - 6', 'ok:line'], ["f'(x) = 2x", 'no'], ['y = 2x', 'no'], ['y = mx + b', 'work'], ['0 = 2*3 + b', 'work'], ['b = 6', 'no'], ['y = x^2 - 4x + 3', 'no'],
  ],
  ladder: [['sin(65) = h/5', 'ok:ratio'], ['h = 5 sin 65', 'ok:ratio'], ['h = 4.53 m', 'ok:value'], ['cos(65) = h/5', 'no'], ['h = 4.5', 'ok:value'], ['h = 4.55', 'no'], ['sin65 = 0.906', 'work'], ['cos65 = 0.423', 'work'], ['h^2 + (5cos65)^2 = 25', 'ok:ratio'], ['h = 5cos65', 'no']],
  linear: [
    ['3x - 12 = x + 6', 'ok:open'], ['3x - 4 = x + 6', 'no'], ['2x = 18', 'ok:gather'], ['2x - 12 = 6', 'work'], ['x = 9', 'ok:value'], ['x = 18/2', 'ok:gather'], ['3x - 12 = x - 6', 'no'], ['x = -9', 'no'], ['x = x', 'work'],
  ],
  quadratic: [
    ['x^2 - 5x + 6 = 0', 'ok:zero'], ['(x - 2)(x - 3) = 0', 'ok:split'], ['(x+2)(x+3) = 0', 'no'], ['(x - 2)(x - 4) = 0', 'no'], ['x^2 = 4', 'no'], ['x - 2 = 0', 'work'], ['x = 2 or x = 3', 'ok:roots'], ['x = 2, x = 3', 'ok:roots'], ['x=2,3', 'ok:roots'], ['3 and 2', 'ok:roots'], ['x = 2', 'work'], ['x - 2 = 0 or x - 3 = 0', 'ok:split'], ['x = (5 ± 1)/2', 'ok:split'], ['x = (5 ± 3)/2', 'no'], ['x = 5', 'no'], ['x(x - 5) = -6', 'work'], ['x = (5 ± √1)/2', 'ok:split'],
  ],
  percent: [['0.8p = 48', 'ok:setup'], ['p - 20%p = 48', 'ok:setup'], ['48 / 0.8 = 60', 'ok:solve'], ['p = $60', 'ok:solve'], ['p = 48 x 1.25 = 60', 'ok:solve'], ['p = 57.60', 'no'], ['80% of p = 48', 'ok:setup'], ['80% = 48', 'ok:setup'], ['1% = 0.6', 'ok:setup'], ['100% = 60', 'ok:solve'], ['20% = 48', 'no'], ['p*80% = 48', 'ok:setup'], ['p = 48/0.8', 'ok:setup'], ['48 + 20% = p', 'no'], ['p = 48 + 20%', 'no'], ['100% - 20% = 80%', 'work'], ['48/80 = 0.6', 'work'], ['0.6 * 100 = 60', 'ok:solve'], ['48 * 1.2 = 57.6', 'no'], ['p = 38.4', 'no']],
}
for (const [family, list] of Object.entries(cases))
  for (const [line, want] of list) test(`${family}: ${line} is ${want}`, () => assert.equal(mark(family, line), want))

test('every tutor line is true, takes its own step, and gives nothing away in the retry question', () => {
  for (const start of starters)
    for (let seed = 0; seed < 60; seed++) {
      const p = build(seed ? fresh(start, seed) : start)
      const done = []
      for (const m of p.moves) {
        if (m.ink === 'draw') continue
        const got = judgeLine(p, m.ink, done)
        assert.equal(got.move, m.id, `${p.prompt} | ${m.ink} | ${JSON.stringify({ s: got.status, m: got.move, n: got.note })}`)
        assert.ok(!m.ask.includes(m.ink), `${m.ask} leaks ${m.ink}`)
        done.push(m.id)
      }
    }
})
test('homework equations of many shapes all get true tutor lines', () => {
  for (const eq of ['x/2 + 1 = 5', '2(x+1) - 3(x-2) = 4', '7 - 2(x + 1) = x', '0.5x = 3', '3 = 7 - 2x', '-x + 4 = 2', 'x^2 = 16', 'x^2+2x-1=0', '2x^2 - 8 = 0', 'x(x+2) = 15', 'x^2 - 6x + 9 = 0', '5 - x = 3x - 1']) {
    const { ref } = equationRef(eq)
    const p = build(ref)
    const done = []
    for (const m of p.moves) {
      const got = judgeLine(p, m.ink, done)
      assert.equal(got.move, m.id, `${eq} | ${m.id}: ${m.ink} | ${got.status} ${got.note}`)
      done.push(m.id)
    }
  }
  assert.ok(equationRef('5 = x').why)
})
test('a new problem never repeats the numbers it came from', () => {
  for (const start of starters) for (let seed = 1; seed < 80; seed++) assert.notDeepEqual(fresh(start, seed).p, start.p)
})
test('strokes are measured, not guessed', () => {
  const t = page('triangle')
  const { a, b, c, foot } = t.figure
  const mid = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
  assert.equal(judgeStroke(t, [a, foot]).move, 'draw')
  assert.equal(judgeStroke(t, [foot, a]).move, 'draw')
  assert.equal(judgeStroke(t, [a, mid(b, c, 0.2)]).status, 'no')
  assert.equal(judgeStroke(t, [a, b]).status, 'work')
  assert.equal(judgeStroke(t, [b, mid(a, c, 0.75)]).move, undefined)
  const l = page('launch')
  assert.equal(judgeStroke(l, [l.figure.tip, [l.figure.tip[0], 0]]).move, 'draw')
  assert.equal(judgeStroke(l, [[0, 0], [l.figure.tip[0], 0]]).status, 'no')
  const g = page('tangent')
  assert.equal(judgeStroke(g, [[2, -2], [4, 2]]).move, 'draw')
  assert.equal(judgeStroke(g, [[2, 0], [4, 0]]).status, 'no')
})
test('small talk is free, and the Moon gets a real answer', () => {
  assert.equal(answer(page('launch'), 'ok thanks').offer, undefined)
  assert.match(answer(page('launch'), 'what happens on the moon?').say, /1\.62.*6 times as long/)
  assert.equal(answer(page('triangle'), 'how do i start').offer, true)
  assert.match(answer(page('triangle'), 'who won the world cup?').say, /will not guess/)
})

test('the wrong verdicts the first judge found stay fixed', () => {
  const up = build({ family: 'percent', p: { after: 100, rate: 25, dir: 'up', item: 'bike' } })
  assert.equal(judgeLine(up, '100 - 25% = p').status, 'no')
  assert.match(judgeLine(up, '100 - 25% = p').note, /of what/)
  assert.equal(judgeLine(up, 'p*125% = 100').move, 'setup')
  assert.equal(judgeLine(up, '100% + 25% = 125%').status, 'work')
  const root = build(equationRef('x^2 - 3 = 0').ref)
  assert.equal(judgeLine(root, 'x = ±√3').move, 'roots')
  assert.equal(judgeLine(build(equationRef('x^2 - 2x - 1 = 0').ref), 'x = (2 ± √8)/2').move, 'split')
  assert.equal(judgeLine(build(equationRef('2x = 11').ref), 'x = 5 1/2').move, 'value')
  assert.match(judgeLine(page('linear'), '3x - 12 = x - 6').note, /left side is right/)
  assert.match(judgeLine(build(equationRef('3(x - 3) = 2x - 7').ref), '3x - 3 = 2x - 7').note, /every term inside/)
  assert.match(judgeLine(build(equationRef('x^2 = 9').ref), 'x = sqrt(9)').note, /another answer/)
  assert.match(answer(page('triangle'), 'is h 12?').say, /^Yes/)
  assert.match(answer(page('triangle'), 'is h 13?').say, /^No/)
  assert.match(answer(page('triangle'), 'what is a height?').say, /90°/)
  assert.match(answer(page('triangle'), 'what is a derivative').say, /steep/)
  assert.match(answer(page('launch'), 'what is vy?').say, /upward/)
  assert.match(answer(page('triangle'), 'explain my line', 'setup').say, /height cuts the base/)
})

test('the crash and the wrong verdicts the third judge found stay fixed', () => {
  for (const half of ['3x-12', 'x+6']) assert.equal(judgeLine(page('linear'), half).status, 'work', half)
  assert.equal(judgeLine(page('linear'), 'x^2 = 81').move, undefined)
  assert.equal(judgeLine(page('percent'), '0.8 x p = 48').move, 'setup')
  assert.equal(judgeLine(page('percent'), 'p x 0.8 = 48').move, 'setup')
  assert.equal(judgeLine(page('tangent'), 'c = -6').status, 'work')
  assert.equal(judgeLine(page('tangent'), 'y = 2x + c').status, 'work')
})
