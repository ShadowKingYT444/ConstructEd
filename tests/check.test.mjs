import test from 'node:test'
import assert from 'node:assert/strict'
import { build, fresh, starters } from '../src/pages.ts'
import { equationRef, readAnswer, readGuide } from '../src/bring.ts'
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
    ['10/2 = 5', 'work'], ['5 x 12 = 60', 'ok:area'], ['h^2 + 10^2 = 13^2', 'no'], ['h = 13', 'no'], ['A = 1/2*10*13', 'no'], ['A = 120', 'no'], ['h^2 + ', 'huh'], ['k = 4', 'huh'], ['A = bh/2', 'work'], ['A = 1/2bh', 'work'], ['s = 18', 'work'], ['h = ±12', 'no'], ['altitude = 12', 'ok:solve'],
  ],
  launch: [
    ['vy = 20 sin 35', 'ok:part'], ['vy = 20sin(35°) = 11.5 m/s', 'ok:part'], ['0 = 11.5 - 9.8t', 'work'], ['t = vy/g', 'work'], ['0 = 11.5t - 4.9t^2', 'ok:time'], ['t = 0 or t = 2.34', 'ok:total'], ['t = 2*11.5/9.8', 'ok:time'],
    ['t = 2.34 s', 'ok:total'], ['t = 2.3', 'ok:total'], ['t = 1.17', 'work'], ['v sin(35)', 'ok:part'], ['vy = 20 sin(35) m/s', 'ok:part'], ['total time = 2.34 s', 'ok:total'], ['vsin35', 'ok:part'], ['v cos(35)', 'huh'], ['vy = 20 cos 35', 'no'], ['t = 2*20/9.8', 'no'],
  ],
  tangent: [
    ["f'(x) = 2x - 4", 'ok:derive'], ['dy/dx = 2x − 4', 'ok:derive'], ['m = 2(3) - 4 = 2', 'ok:slope'], ["f'(3) = 2", 'ok:slope'],
    ['y - 0 = 2(x - 3)', 'ok:line'], ['y = 2x - 6', 'ok:line'], ["f'(x) = 2x", 'no'], ['y = 2x', 'no'], ['y = mx + b', 'work'], ['0 = 2*3 + b', 'work'], ['b = 6', 'no'], ['y = x^2 - 4x + 3', 'no'],
  ],
  ladder: [['sin(65) = h/5', 'ok:ratio'], ['h = 5 sin 65', 'ok:ratio'], ['h = 4.53 m', 'ok:value'], ['cos(65) = h/5', 'no'], ['h = 4.5', 'ok:value'], ['h = 4.55', 'no'], ['sin65 = 0.906', 'work'], ['cos65 = 0.423', 'work'], ['h^2 + (5cos65)^2 = 25', 'ok:ratio'], ['h = 5cos65', 'no']],
  linear: [
    ['3x - 12 = x + 6', 'ok:open'], ['3x - 4 = x + 6', 'no'], ['2x = 18', 'ok:gather'], ['2x - 12 = 6', 'ok:open'], ['x = 9', 'ok:value'], ['x = 18/2', 'ok:gather'], ['3x - 12 = x - 6', 'no'], ['x = -9', 'no'], ['x = x', 'huh'],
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
        assert.ok(!new RegExp(m.ink.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\d.])').test(m.ask), `${m.ask} leaks ${m.ink}`)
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
  const [t, first] = [page('triangle'), page('triangle').moves[0]]
  assert.equal(answer(t, 'how do i start', undefined, first).offer, true)
  // Someone who is lost gets a question to think about, and the second time something else.
  const lost = answer(t, 'i dont get it', undefined, first).say
  assert.ok(lost.includes(first.nudge))
  assert.match(answer(t, 'still confused', undefined, first, undefined, [lost]).say, /Tell me the idea/)
  assert.match(answer(t, 'just give me the answer', undefined, first).say, /Draw it for me.*alone, with new numbers/)
  // 12 is the height, not the area that the problem asks for.
  assert.match(answer(t, 'is it 12?', undefined, first).say, /12 is right for h.*not the final answer/)
  assert.match(answer(t, 'is it 60?', undefined, first).say, /^Yes/)
  assert.match(answer(page('triangle'), 'who won the world cup?').say, /rather not guess/)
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
  assert.match(judgeLine(page('linear'), '3x - 12 = x - 6').note, /left side is right|picked up a minus sign/)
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
  for (const half of ['3x-12', 'x+6']) assert.match(judgeLine(page('linear'), half).note, /^That’s the (left|right) side/)
  assert.equal(judgeLine(page('linear'), 'x^2 = 81').move, undefined)
  assert.equal(judgeLine(page('percent'), '0.8 x p = 48').move, 'setup')
  assert.equal(judgeLine(page('percent'), 'p x 0.8 = 48').move, 'setup')
  assert.equal(judgeLine(page('tangent'), 'c = -6').status, 'work')
  assert.equal(judgeLine(page('tangent'), 'y = 2x + c').status, 'work')
})

const eq = (text) => build(equationRef(text).ref)
const table = (name, p, rows) => {
  for (const [line, want, ...seen] of rows)
    test(`${name}: ${line} is ${want}`, () => {
      const m = judgeLine(p, line, [], seen)
      assert.equal(m.move ? `${m.status}:${m.move}` : m.status, want, m.note)
    })
}
table('system', page('system'), [
  ['3x = 12', 'ok:combine'], ['2x + x = 11 + 1', 'ok:combine'], ['2(y + 1) + y = 11', 'ok:combine'], ['x = 12/3', 'ok:combine'],
  ['x = 4', 'ok:first'], ['y = 3', 'ok:first'], ['x = 4, y = 3', 'ok:both'], ['y = 3', 'ok:both', 'x = 4'], ['x = 4', 'ok:both', 'y = 3'], ['x = 4', 'ok:first', 'x = 4'],
  ['y = 11 - 2x', 'work'], ['x = y + 1', 'work'], ['2*4 + y = 11', 'ok:combine'], ['3x = 10', 'no'], ['x = 10', 'no'], ['x = 3', 'no'], ['y = 4', 'no'], ['x = 4, y = 2', 'no'], ['x = y - 1', 'no'], ['4 - 3 = 1', 'work'], ['3x', 'huh'],
])
table('right', page('right'), [
  ['x^2 + 5^2 = 13^2', 'ok:setup'], ['x^2 = 169 - 25', 'ok:setup'], ['x² = 144', 'ok:setup'], ['5^2 + b^2 = 13^2', 'ok:setup'], ['x = sqrt(144)', 'ok:setup'], ['x = 12', 'ok:solve'], ['x = 12 cm', 'ok:solve'], ['12', 'ok:solve'], ['x = √144 = 12', 'ok:solve'],
  ['x = 8', 'no'], ['x^2 = 13^2 + 5^2', 'no'], ['x = 144', 'no'], ['x = 72', 'no'], ['x = 18', 'no'], ['169 - 25 = 144', 'work'],
])
table('right, longest side', build({ family: 'right', p: { a: 6, b: 8 } }), [['x^2 = 6^2 + 8^2', 'ok:setup'], ['c^2 = 36 + 64', 'ok:setup'], ['hypotenuse = 10', 'ok:solve'], ['x = 14', 'no'], ['x = 100', 'no'], ['x^2 + 6^2 = 8^2', 'no'], ['x = 5.29', 'no']])
table('fractions', eq('x/3 + 2 = 7'), [['x/3 = 5', 'ok:gather'], ['x = 15', 'ok:value'], ['x = 5*3 = 15', 'ok:value'], ['x + 6 = 21', 'work'], ['x/3 = 9', 'no'], ['x = 5/3', 'no']])
table('fraction over a bracket', eq('(x + 1)/2 = 4'), [['x + 1 = 8', 'ok:open'], ['x = 8 - 1', 'ok:gather'], ['x = 7', 'ok:value'], ['x + 1 = 4', 'no'], ['x + 1 = 2', 'no']])
table('another letter', eq('6 = 2(n + 1)'), [['6 = 2n + 2', 'ok:open'], ['2n = 4', 'ok:gather'], ['n = 2', 'ok:value'], ['n = 3', 'no'], ['x = 2', 'huh'], ['2n + 2', 'huh']])
table('already factored', eq('(x+1)(x+2) = 0'), [['x = -1 or x = -2', 'ok:roots'], ['x = 1 or x = 2', 'no'], ['x + 1 = 0', 'work']])
table('tangent, at the point', page('tangent'), [['y=3²-4*3+3=0', 'work'], ['dy/dx = 2', 'ok:slope'], ["f'(x) = 2x - 4 = 2", 'no'], ['c = 3', 'no'], ['m = 2 x 3 - 4', 'ok:slope'], ['y = 2(3) + b', 'work'], ['dy/dx = 6', 'no']])

test('no page ever shows a rounded third, and each speaks in its own letter', () => {
  for (const text of ['x/3 + 2 = 7', 'x/7 = 2x/3 - 11', '2x/3 + 1 = 5', '(2x + 1)/3 = x - 4', '3n - 7 = 11', '5 - t = 2t + 1/2'])
    for (const m of eq(text).moves) {
      assert.doesNotMatch(m.ink + m.ask + m.idea, /\d\.\d{3}/, text)
      if (/n/.test(text)) assert.doesNotMatch(m.ink + m.ask + m.idea + m.why + m.nudge, /(?<![a-z])x(?![a-z])/, text)
    }
})
test('a question with a claim in it gets checked, and a why gets a reason', () => {
  const ask = (f, q, next) => answer(page(f), q, undefined, page(f).moves[next ?? 0]).say
  assert.match(ask('triangle', 'why can i not use 13 as the height?'), /slanted side/)
  assert.match(ask('triangle', "why can't h be 13"), /slanted side/)
  assert.match(ask('triangle', 'is the height 13?'), /^No.*slanted/)
  assert.match(ask('triangle', 'is the height 12?'), /^Yes/)
  assert.match(ask('triangle', 'is it 60?', 3), /^Yes/)
  assert.match(ask('triangle', 'why do we divide by 2?'), /half of that box/)
  assert.match(ask('triangle', 'what is the area of a circle?'), /part of this problem/)
  assert.match(ask('launch', 'should i use sin or cos?', 1), /This should help you decide/)
  assert.match(ask('launch', 'why sin and not cos?', 1), /./)
  assert.match(ask('percent', 'why cant i just add 20% back?'), /different number/)
  assert.match(ask('linear', 'why does the sign change?'), /doesn’t jump/)
  assert.match(ask('system', 'why can i add the equations?'), /keeps the result true/)
  assert.match(ask('right', 'why cant i just add the sides?'), /around a corner/)
})

table('one line, two statements', page('triangle'), [['h = 12, so A = 60', 'ok:area'], ['h = 12 so A = 60', 'ok:area'], ['cos(B) = 5/13', 'huh'], ['so h = 12', 'ok:solve']])
table('one line, two letters', page('system'), [['x=4 y=3', 'ok:both'], ['x = 4 y = 2', 'no']])
table('factored flight', page('launch'), [['t(11.47 - 4.9t) = 0', 'ok:time'], ['t(11.47 - 9.8t) = 0', 'work'], ['t(16.4 - 4.9t) = 0', 'no']])
table('x terms apart', eq('x/2 + x/3 = 10'), [['5x/6 = 10', 'ok:gather'], ['5x = 60', 'ok:gather'], ['3x + 2x = 60', 'work'], ['x = 12', 'ok:value'], ['2x/5 = 10', 'no']])
test('a claim about the wrong quantity is corrected, and a question about a move is not a claim', () => {
  assert.match(answer(page('launch'), 'is t 1.17?', undefined, page('launch').moves[2]).say, /way up/)
  assert.doesNotMatch(answer(page('linear'), 'can i divide by 3 first', undefined, page('linear').moves[0]).say, /^No/)
  assert.match(answer(page('percent'), 'why is it not 57.6?', undefined, page('percent').moves[0]).say, /price now/)
  assert.match(answer(page('right'), 'why not 18', undefined, page('right').moves[0]).say, /corner/)
})

test('an empty statement never counts as a step, on any page', () => {
  for (const [f, ...lines] of [['triangle', 'h = h', 'A = A', 'h - h = 0', 'h/h = 1', '0*h = 0'], ['percent', 'p = p', 'p*1 = p'], ['launch', 't = t', 'vy = vy', 'vy + t = t + vy'], ['tangent', "y' = y'", 'm = m', 'y + x = x + y'], ['ladder', 'h = h', 'h/5 = h/5'], ['linear', 'x = x', '3x - 12 = 3x - 12', '3(x - 4) = 3x - 12'], ['quadratic', '0*(x - 1)(x - 5) = 0', 'x = 2 or x = x', '(x-2)(x-3) = x^2 - 5x + 6'], ['right', 'x = x'], ['system', 'x = x', 'x + y = y + x']])
    for (const line of lines) assert.equal(judgeLine(page(f), line).move, undefined, `${f}: ${line}`)
})
table('every value after "or"', page('quadratic'), [['x=2 or -3', 'no'], ['x=2 or 3 or 4', 'no'], ['x = 2 or 3', 'ok:roots'], ['2 or 3', 'ok:roots'], ['2 or 4', 'no'], ['x = 2*1 or x = 2*1', 'work']])
table('only one value fits', page('linear'), [['x=9 or 10', 'no'], ['x = ±9', 'no'], ['3x = x - 6', 'no']])
table('a length has one sign', page('right'), [['x = ±12', 'no'], ['x = ±√144', 'no'], ['x^2 = 144', 'ok:setup'], ['a^2+b^2=c^2', 'huh']])
test('slips in trigonometry, physics and calculus are named', () => {
  const note = (f, line, done) => judgeLine(page(f), line, done).note
  assert.match(judgeLine(page('triangle'), 'A=60 or 65').status, /no/)
  assert.match(note('ladder', 'h=5 tan 65'), /Tangent compares/)
  assert.match(note('ladder', 'h = 5/sin 65'), /longer than/)
  assert.match(note('launch', 'vy = 20 tan 35'), /Tangent compares/)
  assert.match(note('launch', 't = 2*9.8/11.5'), /upside down/)
  assert.match(note('tangent', "y'=2x"), /slope of its own/)
  assert.match(note('tangent', "y' = 2x - 4 + 3"), /flat/)
  assert.match(note('tangent', "y' = x - 4"), /in front/)
  assert.match(note('tangent', "y' = 2x^2 - 4x"), /go down by one/)
  assert.match(note('linear', '3x = x - 6', ['open']), /kept its sign/)
  assert.match(note('linear', '3x - 4 = x + 6'), /every term inside/)
  assert.match(note('quadratic', 'x = (-b ± sqrt(b^2-4ac))/2a'), /own numbers/)
})

test('nothing passes without an equals sign, by dividing by zero, or by only restating the answer', () => {
  for (const [f, ...lines] of [['launch', 'vy', 'vy + 3', 'vy = 11.47/0', 't = 2.34/0', 't - 2.34 = 0', '2.34 or 7.34'], ['tangent', 'm', "f'(x)", 'y'], ['percent', 'p = 60/0', '60 or 65', 'p - 60 = 0', 'p = 67 - 7'], ['triangle', '60 or 65', 'h + 0 = 12', 'h - 12 = 0', 'h = 19 - 7'], ['ladder', 'h = 4.53/0', 'h - 4.53 = 0'], ['right', 'x - 12 = 0', 'x + 0 = 12', 'x = 19 - 7']])
    for (const line of lines) assert.equal(judgeLine(page(f), line).move, undefined, `${f}: ${line}`)
})

test('steps are credited for the method, not for landing on the right value', () => {
  const t = build({ family: 'triangle', p: { s: 15, b: 18 } })
  for (const line of ['h = 15 - 3', 'h + 3 = 15']) assert.equal(judgeLine(t, line).move, undefined, line)
  for (const line of ['h^2 = 15^2 - 9^2', 'h = sqrt(225 - 81)', '225 = h*h + 81']) assert.equal(judgeLine(t, line).move, 'setup', line)
  assert.equal(judgeLine(eq('7x + 14 = 3x + 30'), 'x = 2 + 2').move, undefined)
  assert.equal(judgeLine(page('linear'), 'x = 6 + 3').move, undefined)
  assert.equal(judgeLine(page('percent'), 'p - 12 = 48').move, undefined)
  assert.equal(judgeLine(page('percent'), 'p*4/5 = 48').move, 'setup')
  assert.equal(judgeLine(page('system'), 'x = 2 + 2').move, undefined)
})
test('what the fifth judge typed is read correctly', () => {
  assert.equal(judgeLine(eq('3/4 x - 2 = 7'), 'x = 9 ÷ 3/4').status, 'ok')
  assert.equal(judgeLine(page('system'), '(4, 3)').move, 'both')
  assert.equal(judgeLine(page('linear'), '2x=18, x=9').move, 'value')
  assert.equal(judgeLine(page('quadratic'), 'x=(5+-sqrt(1))/2').move, 'split')
  assert.equal(judgeLine(eq('7x = 3'), 'x = 0.4').status, 'no')
  // Rounded is not wrong, but an equation asks for the number itself.
  assert.match(judgeLine(eq('7x = 3'), 'x = 0.43').note, /Right, but rounded/)
  assert.match(judgeLine(page('linear'), '1/0 = 1/0').note, /divides by zero/)
  assert.match(answer(page('linear'), 'why do I multiply the 4 by 3?').say, /everything inside/)
})

const wrongLines = {
  triangle: ['h = 10', 'h = 11', 'h^2 = 26 - 10', 'h^2 = 13 - 5', 'h = 144', 'h = 72', 'h + 5 = 13', 'A = 50', 'A = 1/2*5*12', 'A = 10*13/2', 'h = sqrt(169-25) = 11'],
  linear: ['x = 5', '2x = 6', '4x = 18', '3x - 4 = x + 6', '3x + 12 = x + 6', 'x = 18 - 2', '12x = x + 6', 'x - 4 = x + 2'],
  right: ['x = 10', 'x = 14', 'x = 7', 'x^2 = 194', 'x^2 = 13 - 5', 'x = 144', 'x = 8'],
  system: ['x = 5', 'y = 2', 'x = 5 and y = 1', 'y = 11 + 2x', 'x = 1 - y', '3x + 2y = 12', '2x + x - 1 = 12'],
  percent: ['p = 50', '0.2p = 48', 'p - 20 = 48', '1.2p = 48', 'p = 9.6', 'p = 57.60'],
  launch: ['vy = 12', 'vy = 20*35', 't = 3', 't = 11.5*9.8', 't = 11.5 - 9.8', 'vy = 20 cos 35'],
  quadratic: ['x = 1', 'x^2 - 5x = 6', 'x^2 - 5x + 14 = 0', '(x-1)(x-6) = 0', 'x = -2 or x = -3', 'x = 2 or x = 4'],
  ladder: ['h = 4', 'h = 65/5', 'h = 5 cos 65', 'h = sin 65'],
  tangent: ['m = 3', 'y = 2x - 5', "y' = 2x + 4", 'y = 3x - 9', 'm = 2*0 - 4', 'y = 3'],
  inequality: ['x > 3', 'x ≤ 3', 'x < 4', '-2x > 8', 'x = 4', '7 < 1'],
  slope: ['m = 1/3', 'm = -3', 'm = 4', 'b = 5', '1 = 3*2 + b', 'y = 3x + 2', 'y = x + 1'],
}
test('a typical mistake is never met with a bare "not true"', () => {
  for (const s of starters)
    for (const line of wrongLines[s.family] ?? []) {
      const m = judgeLine(build(s), line)
      assert.equal(m.status, 'no', `${s.family}: ${line}`)
      assert.doesNotMatch(m.note, /^Not true here|^$/, `${s.family}: ${line}`)
      assert.doesNotMatch(m.note, /NaN|Infinity|undefined/, `${s.family}: ${line}`)
    }
})
test('testing the student’s number never names the right one', () => {
  for (const [f, line, answer] of [['linear', 'x = 5', /\b9\b/], ['percent', 'p = 50', /\b60\b/], ['right', 'x = 10', /\b12\b/], ['system', 'x = 5', /\b4\.|\b3\b/], ['ladder', 'h = 4', /4\.5/], ['slope', 'm = 4', /slope 3/], ['tangent', 'm = 3', /slope 2/]]) assert.doesNotMatch(judgeLine(page(f), line).note, answer, f)
})
table('inequality', page('inequality'), [['-2x > -6', 'ok:gather'], ['2x < 6', 'ok:gather'], ['x < 3', 'ok:value'], ['3 > x', 'ok:value'], ['x < -6/-2 = 3', 'ok:value'], ['x = 3', 'huh'], ['x', 'huh'], ['1 < x < 3', 'huh'], ['x < x + 1', 'work'], ['-2x > -6 => x < 3', 'huh'], ['x is less than 3', 'ok:value'], ['x < 3 + 0', 'work']])
table('equation of a line', page('slope'), [['m = (8-2)/(3-1)', 'ok:setup'], ['m = 6/2 = 3', 'ok:slope'], ['2 = 3*1 + b', 'ok:place'], ['b = 2 - 3', 'ok:place'], ['b = -1', 'ok:place'], ['m + b = 2', 'work'], ['3m + b = 8', 'work'], ['y = 3x + b', 'work'], ['y = 3x - 1', 'ok:line'], ['y - 2 = 3(x - 1)', 'work'], ['y = 3(x - 1) + 2', 'work'], ['3x - y = 1', 'work'], ['m = (y2 - y1)/(x2 - x1)', 'huh']])
test('an inequality sign has no place in an equation, and fractions below zero are finished', () => {
  assert.equal(judgeLine(page('linear'), 'x > 3').status, 'huh')
  assert.equal(judgeLine(eq('3x = -5'), 'x = -5/3').move, 'value')
})
table('words and arrows around the maths', page('linear'), [['2x = 18 → x = 9', 'ok:value'], ['2x = 18 => x = 9', 'ok:value'], ['x = 9 ✓', 'ok:value'], ['answer: x = 9', 'ok:value'], ['x is 9', 'ok:value'], ['3x - 12 = x + 6 (expand)', 'ok:open'], ['check: 3(9-4) = 9+6', 'work']])

test('a minus or a decimal at the start of a line is not a bullet', () => {
  const prompt = (t) => build(readGuide(t)[0].ref).prompt
  assert.equal(prompt('-2x + 3 = 7'), 'Solve −2x + 3 = 7')
  assert.equal(prompt('0.5x + 1.2 = 3.7'), 'Solve 0.5x + 1.2 = 3.7')
  assert.equal(prompt('3. 2x + 3 = 7'), 'Solve 2x + 3 = 7')
  assert.equal(prompt('b) 2x + 3 = 7'), 'Solve 2x + 3 = 7')
  assert.equal(prompt('- 2x + 3 = 7'), 'Solve 2x + 3 = 7')
  assert.deepEqual(readAnswer(page('percent'), '0.8 × P = 48\nP = 48 ÷ 0.8 = 60').lines.map((l) => l.mark.move), ['setup', 'solve'])
  assert.equal(readAnswer(page('linear'), '-2x = -18').lines[0].mark.move, 'gather')
  assert.deepEqual(readAnswer(page('slope'), 'm = \\frac{8-2}{3-1} = 3\nUse (1, 2): 2 = 3(1) + b, so b = -1.\nThe equation is y = 3x - 1.').lines.flatMap((l) => l.mark.move ?? []), ['slope', 'place', 'line'])
})

test('homework keeps its words, its order and its unit', () => {
  const got = (t) => { const f = readGuide(t)[0]; return f?.ref ? `${build(f.ref).prompt} ${build(f.ref).answer}` : f?.why }
  assert.match(got('What is x if 3x + 1 = 10?'), /Solve 3x \+ 1 = 10 x = 3/)
  assert.match(got('Solve by factoring: x^2 - x - 6 = 0'), /Solve x² − x − 6 = 0 x = −2 or x = 3/)
  assert.match(got('Find x: 6x-4=20'), /Solve 6x − 4 = 20/)
  assert.match(got('After a 10% increase, rent is $880. What was it before?'), /\$800/)
  assert.match(got('A 10 ft ladder leans against a wall at an angle of 70° with the ground. How high does it reach?'), /10 ft ladder.* 9\.4 ft/)
  assert.match(got('A right triangle has legs 6 in and 8 in. Find the hypotenuse.'), /6 in and 8 in.* 10 in/)
  assert.match(got('Find the area of an isosceles triangle with equal sides 10 and base 12.'), /48 units²/)
  assert.match(got('A ladder 6 m long makes a 65 degree angle with the ground. How far is its foot from the wall?'), /6 m ladder/)
  assert.match(got('After a 10% increase, rent is $880. What was it before?'), /^An item/)
  const feet = build(fresh({ family: 'ladder', p: { length: 10, angle: 70, want: 'top', u: 'ft' } }, 5))
  assert.match(feet.prompt, / ft ladder/)
  assert.equal(judgeLine(build({ family: 'ladder', p: { length: 10, angle: 70, want: 'top', u: 'ft' } }), 'h = 9.4 ft').move, 'value')
})

test('homework with a condition the page would drop is refused with a reason', () => {
  const got = (t) => { const f = readGuide(t)[0]; return f?.ref ? build(f.ref).prompt : `NO ${f?.why}` }
  for (const t of ['A ball is thrown at 20 m/s at 30° from a cliff 50 m high. How long is it in the air?', 'A 10 m ladder makes an angle of 20° with the wall. How high does it reach?', 'A jacket costs $48 after 20% off and then another 10% off. What was the original price?', 'A ball is kicked at 20 m/s at 30° on the Moon. How long is it in the air?', 'Two sides of a triangle are 13 cm and the third is 10 cm. Find its perimeter.', 'A 5 m ladder makes an angle of 65° with the ground. A man climbs 2 m. How high is the top?', 'Factor x^2 + x + 6']) assert.match(got(t), /^NO [A-Z]/, t)
  assert.match(got('A ball is kicked at 20 m/s at 30° on the Moon, where g = 1.6 m/s^2. How long is it in the air?'), /g = 1\.6 /)
  assert.match(got('A ball is thrown at 25 m/s at 40 degrees. How long is it in the air? Use g = 9.8 m/s² and ignore drag.'), /25 m\/s/)
  for (const s of starters) if (!/tangent|inequality/.test(s.family)) assert.equal(got(build(s).prompt), build(s).prompt, s.family)
})
test('help follows substitution once the student has started it', () => {
  const p = page('system')
  const start = p.follow(p.moves[0], ['x = y + 1'])
  assert.equal(start.ink, '2(y + 1) + y = 11')
  assert.equal(judgeLine(p, start.ink).move, 'combine')
  assert.equal(p.follow(p.moves[1], ['x = y + 1', start.ink]).ink, 'y = 3')
  const other = p.follow(p.moves[0], ['y = 11 - 2x']).ink
  assert.equal(judgeLine(p, other).move, 'combine', other)
  assert.equal(p.follow(p.moves[0], []).ink, p.moves[0].ink)
  assert.match(page('triangle').aside(['s = 18']), /Heron/)
  assert.equal(page('triangle').aside(['h^2 + 25 = 169']), undefined)
})
test('a right number in the wrong kind of unit is sent back', () => {
  for (const [f, line] of [['triangle', 'A = 60 cm'], ['triangle', 'h = 12 cm²'], ['right', 'x = 12 cm^2'], ['launch', 't = 2.34 m/s']]) assert.equal(judgeLine(page(f), line).status, 'huh', line)
  assert.equal(judgeLine(page('triangle'), 'A = 1/2 * 10 cm * 12 cm = 60 cm²').move, 'area')
})
test('free answers do not hand over a step', () => {
  const q = page('quadratic')
  assert.doesNotMatch(judgeLine(q, '(x-1)(x-1) = 0').note, /\+ 6/)
  for (const s of starters) {
    const p = build(s)
    for (const [t, text] of [...p.terms, ...p.facts]) for (const m of p.moves) if (m.ink !== 'draw') assert.ok(!text.replace(/\s/g, '').includes(m.ink.replace(/\^2/g, '²').replace(/-/g, '−').replace(/\s/g, '')), `${s.family} ${t}: ${text}`)
  }
  assert.match(answer(page('triangle'), 'do i split the base in half?').say, /middle/)
})

test('a payback always needs the skill that was borrowed', () => {
  const last = (ref) => { const p = build(ref); return p.moves[p.moves.length - 1] }
  for (let k = 1; k < 200; k++) {
    for (const e of ['3(x - 4) = x + 6', '5x = 3x + 14', '4x + 3 = 27']) assert.match(last(fresh({ family: 'linear', p: { eq: e } }, k)).idea, /Divide/, `${e} ${k}`)
    assert.match(last(fresh({ family: 'inequality', p: { eq: '7 - 2x > 1' } }, k)).idea, /turns the sign around/)
    assert.match(last(fresh({ family: 'inequality', p: { eq: '2x + 1 > 5' } }, k)).idea, /positive/)
    assert.ok('c' in fresh({ family: 'right', p: { a: 5, c: 13 } }, k).p)
    assert.match(build(fresh({ family: 'system', p: { e1: '2x + 3y = 12', e2: '3x - y = 7' } }, k)).moves[0].idea, /Multiply/)
    assert.doesNotMatch(build(fresh({ family: 'system', p: { e1: '2x + y = 11', e2: 'x - y = 1' } }, k)).moves[0].idea, /Multiply/)
  }
})
test('what the seventh judge typed gets the right reply', () => {
  const m = (p, line, done) => judgeLine(p, line, done)
  assert.match(m(page('inequality'), 'x < 2.99').note, /x = 2\.99\d* works/)
  assert.equal(m(page('inequality'), 'x < 3.001').status, 'no')
  assert.equal(m(build({ family: 'inequality', p: { eq: '3x > 7' } }), 'x > 2.33').move, 'value')
  for (const line of ['(8-y)/(3-x) = 3', '(y-2)/(x-1) = 3']) assert.match(m(page('slope'), line).note, /as y = mx \+ b/, line)
  const two = eq('2(x+1)-3(x-2)=4')
  assert.match(m(two, '2x + 2 - 3x - 6 = 4').note, /Look at the signs/)
  assert.match(m(two, '2x + 1 - 3x + 6 = 4').note, /every term inside/)
  assert.match(m(page('triangle'), 'A = 1/2 * 10 * 12 = 65').note, /last equals sign/)
  assert.equal(m(page('tangent'), 'x^2-4x+3 = 2x-6').status, 'work')
  assert.match(m(page('launch'), 'v = 20 sin 35').note, /Call the part that points up vy/)
  assert.match(readGuide('Two sides of a triangle are 5 cm and the third is 12 cm. Find its area.')[0].why, /can’t meet/)
})

test('what the tenth judge typed gets the right reply', () => {
  const [lin, quad] = ['linear', 'quadratic'].map((family) => (eq) => build({ family, p: { eq } }))
  const note = (p, line) => judgeLine(p, line).note
  assert.match(note(lin('5 - 4(x + 3) = 1'), '5 - 4x + 12 = 1'), /both terms in it are taken away/)
  assert.match(note(lin('5 - 4(x - 3) = 1'), '5 - 4x - 12 = 1'), /minus times a minus/)
  assert.match(note(lin('5(x + 2) = 3x - 4'), '5x + 2 = 3x - 4'), /every term inside/)
  assert.equal(judgeLine(quad('2x^2 = 8x'), '2x = 8').status, 'no')
  assert.match(note(quad('2x^2 = 8x'), '2x = 8'), /lost it/)
  assert.equal(judgeLine(quad('2x^2 = 8x'), 'x - 4 = 0').status, 'work')
  assert.equal(judgeLine(quad('2x^2 + 3x - 7 = 0'), 'x = (-3 + √65)/4 or x = (-3 - √65)/4', ['split']).move, 'roots')
  assert.notEqual(judgeLine(quad('x^2 - 2x - 1 = 0'), 'x = (2 ± √8)/2').move, 'roots')
  assert.equal(judgeLine(build({ family: 'formula', p: { k: 'speed', d: 150, t: 2.5 } }), '150 = 2.5s').move, 'put')
  assert.match(answer(lin('6x - 5 = 2x + 11'), 'is the answer 7?').say, /With x = 7|with x = 7/)
})

test('a line inside a question gets the same check as a line', () => {
  const lin = build({ family: 'linear', p: { eq: '3(x - 4) = x + 6' } })
  const quad = build({ family: 'quadratic', p: { eq: 'x^2 - 5x + 10 = 4' } })
  const tri = build({ family: 'triangle', p: { s: 13, b: 10 } })
  const ask = (p, q, refused) => answer(p, q, undefined, p.moves[0], refused).say
  assert.match(ask(lin, 'is 3x-12 = x+6 correct?'), /^Yes/)
  assert.match(ask(lin, 'is 3x - 12 right?'), /same as the left side/)
  assert.match(ask(lin, 'is 3x - 4 right?'), /^No/)
  assert.match(ask(lin, 'is 3x - 4 = x + 6 right?'), /^No.*bracket/)
  assert.match(ask(quad, 'is it 2 and 3?'), /^Yes/)
  assert.match(ask(quad, 'is it 1 and 6?'), /^No/)
  assert.match(ask(quad, 'what is the quadratic formula'), /b² − 4ac/)
  assert.match(ask(tri, 'is the base 10'), /^Yes/)
  assert.match(ask(tri, 'why is it a right angle'), /shortest way/)
  assert.match(ask(lin, 'why is that wrong?', { line: '2x = 6', note: 'A plain number changed sides and kept its sign.' }), /You wrote 2x = 6\. A plain number/)
  assert.match(ask(lin, 'why is that wrong?'), /Nothing on the page is wrong/)
})

test('one line that shows the working and the answer takes both steps', () => {
  const also = (ref, line) => { const m = judgeLine(build(ref), line); return [m.move, ...(m.also ?? [])] }
  assert.deepEqual(also({ family: 'formula', p: { k: 'speed', d: 150, t: 2.5 } }, 'v = 150/2.5 = 60'), ['value', 'put'])
  assert.deepEqual(also({ family: 'formula', p: { k: 'speed', d: 150, t: 2.5 } }, 'v = 60'), ['value'])
  assert.deepEqual(also({ family: 'fraction', p: { a: 3, b: 4, c: 2, d: 5, op: '+' } }, '15/20 + 8/20 = 23/20'), ['work', 'common'])
  assert.deepEqual(also({ family: 'fraction', p: { a: 3, b: 4, c: 2, d: 5, op: '+' } }, '3/4 + 2/5 = 23/20'), ['work'])
  assert.deepEqual(also({ family: 'right', p: { a: 5, c: 13 } }, 'x = sqrt(13^2 - 5^2) = 12'), ['solve', 'setup'])
  assert.deepEqual(also({ family: 'triangle', p: { s: 13, b: 10 } }, 'h = 12'), ['solve'])
})
