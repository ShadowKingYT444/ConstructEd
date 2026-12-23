import { holdsUp } from '../src/book.ts'
import { story } from '../src/stories.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readAnswer, readGuide } from '../src/bring.ts'
import { printed } from '../src/rows.ts'
import { answer, bareAnswer, judgeLine } from '../src/check.ts'
import { build, fresh, starters } from '../src/pages.ts'

// Ordinary textbook sentences, and the answer that each page has to lead to.
const sentences = {
  'Solve for x: 5x + 3 = 28': 'x = 5',
  'Solve the equation 2(x + 3) = 14.': 'x = 4',
  'Find the value of x if 3x - 7 = 11': 'x = 6',
  'If 4x + 9 = 33, what is x?': 'x = 6',
  'What is x when 6x = 42?': 'x = 7',
  'Solve x/3 = 7': 'x = 21',
  'Solve: 7 = 2x - 1': 'x = 4',
  'Solve 5 - x = 2': 'x = 3',
  'Solve 3(2x - 1) = 5x + 4': 'x = 7',
  'Solve x^2 + 5x + 6 = 0 by factoring': 'x = −3 or x = −2',
  'Solve x² − 9 = 0': 'x = −3 or x = 3',
  'Use the quadratic formula to solve 2x^2 - 3x - 5 = 0': 'x = −1 or x = 2.5',
  'Factor x^2 + 7x + 12': '(x + 4)(x + 3)',
  'Factorise x² − 5x + 6': '(x − 2)(x − 3)',
  'Expand (x + 3)(x - 2)': 'x² + x − 6',
  'Expand and simplify (2x + 1)(x - 4)': '2x² − 7x − 4',
  'Simplify 4x + 3x - 2': '7x − 2',
  'Simplify 3(x + 2) - x': '2x + 6',
  'Solve the system: x + y = 10, x - y = 4': 'x = 7, y = 3',
  'Solve the system of equations y = 2x + 1 and y = -x + 7': 'x = 2, y = 5',
  'Solve the inequality 3x - 4 > 11': 'x > 5',
  'Solve -2x + 1 ≤ 9': 'x ≥ −4',
  'Find the area of a circle with radius 5 cm': '78.54 cm²',
  'What is the area of a circle with a diameter of 12 cm?': '113.1 cm²',
  'Find the circumference of a circle with radius 7 cm.': '43.98 cm',
  'Find the volume of a cylinder with radius 3 cm and height 10 cm': '282.74 cm³',
  'Find the hypotenuse of a right triangle with legs 6 and 8.': '10 units',
  'Find the hypotenuse if the legs are 6 and 8': '10 units',
  'In a right triangle the hypotenuse is 10 cm and one leg is 6 cm. Find the other leg.': '8 cm',
  'Find the missing side of a right triangle with hypotenuse 13 and leg 5': '12 units',
  'Find the other leg when the hypotenuse is 17 and one leg is 8': '15 units',
  'An isosceles triangle has equal sides of 10 cm and a base of 12 cm. Find the area.': '48 cm²',
  'A 10 foot ladder leans against a wall. The bottom is 6 feet from the wall. How high does it reach?': '8 ft',
  'What is 15% of 80?': '12',
  '30 is what percent of 120?': '25%',
  '45 is 30% of what number?': '150',
  'A shirt costs $40 and is on sale for 20% off. What is the sale price?': '$32',
  'A phone costs $300 plus 8% tax. What is the total?': '$324',
  'After a 20% discount a bag costs $48. What was the original price?': '$60',
  'A price goes up from $50 to $60. What is the percent increase?': '20%',
  'A TV was $400 and is now $300. What is the percentage decrease?': '25%',
  'By what percent does the price change when it goes to $45 from $60?': '25%',
  'What is 3/4 + 1/6?': '11/12',
  'Calculate 5/6 - 1/4': '7/12',
  'Work out 2/3 × 3/5': '2/5',
  '3/4 ÷ 2/5': '15/8',
  'What is the slope of the line through (1, 2) and (4, 8)?': 'm = 2',
  'Find the equation of the line through (1, 3) and (3, 7)': 'y = 2x + 1',
  'Find the derivative of x^3 - 4x': 'y′ = 3x² − 4',
  'Find the tangent line to f(x) = x^2 - 4x + 1 at x = 1': 'y = −2x',
  'A ball is thrown at 20 m/s at an angle of 30°. How long is it in the air?': '2.04 s',
  'A car travels 180 km in 3 hours. Find its average speed.': '60 km/h',
  'A car travels 60 miles in 90 minutes. What is its speed?': '40 mi/h',
  'A cyclist rides 12 km in 45 minutes. Find the speed in km/h.': '16 km/h',
  'How far does a car go in 90 minutes at 40 mph?': '60 mi',
  'How long does it take to drive 240 miles at 60 mph?': '4 h',
  'A snail crawls 90 cm in 3 minutes. What is its speed?': '30 cm/min',
  'A block has a mass of 54 g and a volume of 20 cm3. What is its density?': '2.7 g/cm³',
  'A 10 N force acts on a 2 kg object. What is the acceleration?': '5 m/s²',
  'A current of 2 A flows through a 6 ohm resistor. Find the voltage.': '12 V',
  'triangle with base 10 cm and height 4 cm': '20 cm²',
  'Find the area of a triangle with base 10 cm and height 4 cm.': '20 cm²',
  'Find the area of a rectangle with sides 4 cm and 7 cm': '28 cm²',
  'The area of a rectangle is 48 cm² and its length is 8 cm. Find the width.': '6 cm',
  'A square has side 6 cm. What is its area?': '36 cm²',
  'Find the volume of a cube with edge 4 cm': '64 cm³',
  'Find the area of a trapezoid with bases 6 and 10 and height 4': '32 units²',
}
for (const [text, answer] of Object.entries(sentences))
  test(`homework: ${text}`, () => {
    const [found] = readGuide(text)
    assert.ok(found?.ref, found?.why ?? 'nothing was found')
    assert.equal(build(found.ref).answer, answer)
  })

test('a question without numbers is refused out loud', () => assert.match(readGuide('What is the capital of France?')[0].why, /nothing to work out/))

// Numbers that cannot happen are refused with the reason, and never opened as a page.
const impossible = {
  'Find the area of a circle with radius -5 cm': /negative/,
  'Find the area of a circle with radius 0 cm': /0 in it/,
  'A car travels 180 km in 0 hours. Find its speed.': /0 in it/,
  'What percent of 0 is 20?': /0 in it/,
  'A price goes up from $0 to $60. What is the percent increase?': /starts at 0/,
  'A 5 m ladder makes an angle of 95° with the ground. How high up the wall does it reach?': /between 0° and 90°/,
  'A shirt costs $40 and is on sale for 120% off. What is the sale price?': /drop by all/,
  'Find the slope of the line through (2, 3) and (2, 3)': /same point/,
  'Differentiate y = 5': /derivative is 0/,
}
for (const [text, why] of Object.entries(impossible))
  test(`refused: ${text}`, () => {
    const [found] = readGuide(text)
    assert.equal(found.ref, undefined)
    assert.match(found.why, why)
  })
test('endless lines are refused quickly and nothing breaks', () => {
  const page = build(readGuide('Solve 5x + 3 = 28')[0].ref)
  const deep = `${'('.repeat(3000)}x${')'.repeat(3000)} = 5`
  assert.match(judgeLine(page, deep).note, /too long/)
  assert.match(readGuide(deep)[0].why, /too long/)
  const started = performance.now()
  readAnswer(page, `${'word '.repeat(300)}x = 5 ${'word '.repeat(300)}`)
  assert.ok(performance.now() - started < 1000)
})

const lines = (text, rows) =>
  test(`lines for: ${text}`, () => {
    const page = build(readGuide(text)[0].ref)
    for (const [line, want] of Object.entries(rows)) {
      const mark = judgeLine(page, line)
      assert.match(`${mark.status}${mark.move ? `:${mark.move}` : ''} ${mark.note}`, want, line)
    }
  })
lines('A car travels 60 miles in 90 minutes. What is its speed?', { '90 min = 1.5 h': /^work/, 'v=60/1.5': /^ok:put/, 'v = 40 mph': /^ok:value/, 'v = 60/90': /^huh .*mi\/min/, 'v = 60/90 = 0.667 mi/min': /^ok:value/, 'v = 0.67 miles per minute': /^ok:value/, '1.5': /^huh .*already gives/ })
lines('How far does a car go in 90 minutes at 40 mph?', { 'd = 40*1.5': /^ok/, 'd = 40*90': /^no .*smaller units/ })
lines('A price goes up from $50 to $60. What is the percent increase?', { '20%': /^ok:value/, 'p = 10/60*100': /^no .*old one/, 'p = 10': /^no .*how much it changed/, 'p = 0.2': /^work .*as a percent/, '0.2': /^work/ })
lines('Find the area of a circle with diameter 10 cm', { 'A = 79': /^ok:value/, 'A = 78': /^no/, 'A = 80': /^no/ })
lines('What percent of 80 is 20?', { '20/80': /^work .*decimal/, '20/80 = 0.25': /^work/ })
lines('A shirt costs $40 and is on sale for 25% off. What is the sale price?', { 30: /^ok:value/, 32: /^huh .*undoes a rise/, 10: /^huh .*taken off/, '40*0.25 = 10': /^work/, '40-0.25=39.75': /^no .*isn’t money/, '40*0.75 = 30': /^ok|^work/ })
lines('A 5 m ladder makes an angle of 65° with the ground. How high up the wall does it reach?', { 'h=453 cm': /^ok:value/, 'h = 453': /^no/ })
lines('Work out 3/4 + 2/5', { '1 and 3/20': /^ok/ })
lines('Solve 7 - 2x > 1', { 'x = 3': /^huh .*edge/ })
lines('Find the equation of the tangent to y = x^2 - 4x + 3 at x = 3', { 'y=(2x-4)(x-3)': /^no .*curve/, 'y = 2x - 6': /^ok/ })

const pasted = (text, answer, want) =>
  test(`pasted answer to: ${text}`, () => {
    const got = readAnswer(build(readGuide(text)[0].ref), answer).lines
    assert.deepEqual(got.map((l) => `${l.mark.status}${l.mark.move ? `:${l.mark.move}` : ''} ${l.text}`), want)
  })
pasted('Find the area of a circle with radius 5 cm', String.raw`The area is $A = \pi r^2$. Substituting $r = 5$ cm: $$A = \pi (5)^2 = 25\pi \approx 78.54 \text{ cm}^2$$`, ['work A = π r^2', 'work r = 5 cm', 'ok:value A = π (5)^2 = 25π = 78.54 cm^2'])
pasted('Solve x^2 + 5x + 6 = 0', String.raw`We factor: $(x+2)(x+3) = 0$

So $x + 2 = 0$ or $x + 3 = 0$, which gives $x = -2$ or $x = -3$.`, ['ok:split (x+2)(x+3) = 0', 'work x + 2 = 0 or x + 3 = 0', 'ok:roots x = -2 or x = -3'])
pasted('Solve 4(x + 3) = 2x + 20', String.raw`\begin{aligned} 4x + 12 &= 2x + 20 \\ 2x &= 8 \\ x &= \boxed{4} \end{aligned}`, ['ok:open 4x + 12 = 2x + 20', 'ok:gather 2x = 8', 'ok:value x = 4'])
pasted('Solve 4(x + 3) = 2x + 20', 'First 4x + 3 = 2x + 20, so 2x = 17 and x = 8.5.', ['no 4x + 3 = 2x + 20', 'no 2x = 17 and x = 8.5'])

const asked = (text, rows) =>
  test(`questions about: ${text}`, () => {
    const page = build(readGuide(text)[0].ref)
    for (const [q, want] of Object.entries(rows)) {
      const reply = answer(page, q, undefined, page.moves[0])
      assert.match(`${reply.offer ? '[offer] ' : ''}${reply.say}`, want, q)
    }
  })
asked('Solve 5x + 3 = 28', { 'what is a variable?': /letter that stands for a number/, 'whats a like term': /same letter part/, 'what does coefficient mean': /multiplying a letter/, 'is 5*5 25?': /^Yes/, 'is 5 squared 10?': /^No/ })
asked('A price goes up from $50 to $60. What is the percent increase?', { 'what is percent increase?': /value it started from/, 'is the change 10?': /^Yes/, 'is it 10?': /^No/, 'is it 20?': /^Yes/ })
asked('A car travels 60 miles in 90 minutes. What is its speed?', { 'what is speed?': /one unit of time/, 'how many minutes are in an hour?': /60 minutes/, 'what does mph mean?': /miles per hour/ })
asked('A square has side 6 cm. What is its area?', { 'what is area?': /flat space/, 'is it 24?': /^No/ })
test('asking for the area itself is not a question about a word', () => {
  const page = build(readGuide('Find the area of a circle with radius 5 cm')[0].ref)
  assert.doesNotMatch(answer(page, 'what is the area?', undefined, page.moves[0]).say, /flat space|78/)
})

// A right final answer has to finish the page in any of the ways that people write it.
const finals = {
  'Solve x^2 - 5x + 6 = 0': ['x = 2 or x = 3', '{2, 3}', 'x₁ = 2, x₂ = 3', 'x=2 x=3', '2 and 3'],
  'Solve the system: x + y = 5, x - y = 1': ['(3, 2)', '(x, y) = (3, 2)', 'x: 3, y: 2', 'y = 2, x = 3'],
  'Solve 3x - 4 > 11': ['x > 5', '5 < x', '(5, ∞)', 'x is greater than 5'],
  'Differentiate y = 3x^2 + 2x - 5': ['dy/dx = 6x + 2', 'd/dx = 6x + 2', "f'(x) = 6x + 2", 'y prime = 6x + 2'],
  'Work out 3/4 + 1/6': ['11/12', 'x = 11/12', '0.9167', '0.91666'],
  'A shirt costs $40 and is on sale for 20% off. What is the sale price?': ['$32', '32 dollars', 'the sale price is $32'],
  'A price goes up from $50 to $60. What is the percent increase?': ['20 percent', '20% increase', 'p = 20'],
  'Find the area of a circle with radius 5 cm': ['25π', '78.5 square centimeters', '≈ 78.5', 'Area = 78.54 cm^2'],
  'A 5 m ladder makes an angle of 65° with the ground. How high up the wall does it reach?': ['4.5 m', 'h ≈ 4.5', '453 cm'],
  'Solve 5x + 3 = 28': ['x: 5', 'x == 5', 'so x = 5', '5'],
  'Factor x^2 + 7x + 12': ['(x + 3) x (x + 4)', '(4 + x)(3 + x)'],
}
for (const [text, answers] of Object.entries(finals))
  test(`final answers to: ${text}`, () => {
    const page = build(readGuide(text)[0].ref)
    for (const line of answers) assert.equal(judgeLine(page, line).move, page.moves.at(-1).id, line)
  })

lines('Find the equation of the line through (1, 2) and (3, 8)', { 'm = 3, b = -1': /^ok:place/, 'b = -1, m = 3': /^ok:place/, 'm = 3, b = 2': /^no/ })
lines('In a right triangle the hypotenuse is 13 cm and one leg is 5 cm. Find the other leg.', { '5, 12, 13': /^ok:solve/, '5-12-13': /^ok:solve/, '5, 11, 13': /^no/ })
lines('Find the derivative of y = 2x^3 - 5x^2 + 4x - 7 at x = 2', { 8: /^ok:value/, 9: /^no/ })
lines('A car travels 180 km in 3 hours. Find its average speed.', { '180/3 = 60': /^ok:value/, '180/3': /^ok:put/, '180/3 = 90': /^no/ })

// A step that comes back is told in another setting. The numbers have to be the same ones.
test('every story asks for the same numbers as its page', () => {
  const numbers = (text) => (text.replace(/−/g, '-').match(/\d+(\.\d+)?/g) ?? []).filter((d) => d !== '9.8' && d !== '2').sort()
  let told = 0
  for (const ref of starters)
    for (let seed = 1; seed <= 40; seed++) {
      const page = build(fresh(ref, seed))
      const text = story(page, seed)
      if (!text) continue
      told++
      assert.doesNotMatch(text, /undefined|NaN|-\d/, text)
      if (ref.family === 'slope') continue
      assert.deepEqual([...new Set(numbers(text))], [...new Set(numbers(page.prompt))], text)
    }
  assert.ok(told > 300, String(told))
})

// Judge 13: which way a price went, what a discount is a part of, and sums that are right by luck.
for (const [text, want] of Object.entries({
  'After a 10% raise she earns $44 an hour. What did she earn before?': 'p = 40',
  'After gaining 10%, a stock is worth $55. What was it worth before?': 'p = 50',
  'A shirt is on sale for $30. It was $40. What percent is the discount?': '25%',
  'A jacket is $60 after a 25% discount. What was the original price?': 'p = 80',
  'A $40 shirt is 25% off. How much do you save?': '10',
  'What percent of 80 is 12?': '15%',
  'Increase 80 by 15%': '92',
  'Decrease £60 by 25%': '45',
  'Write 18 out of 24 as a percentage': '75%',
  'A meal costs $50. How much is a 20% tip?': '10',
  'A bag was $80 and is now $60. What percent was it reduced?': '25%',
  'A stock went from $20 to $25. What percent did it gain?': '25%',
  'A bag is now $60. It used to cost $80. What percent off is that?': '25%',
  'After losing 20% of its value, a car is worth $8000. What was it worth before?': 'p = 10000',
  'With 8% tax a book costs $27. What was the price before tax?': 'p = 25',
}))
  test(`the answer to: ${text}`, () => {
    const page = build(readGuide(text)[0].ref)
    assert.equal(judgeLine(page, want).move, page.moves.at(-1).id)
  })
test('a price that moved in no known direction, or takes two steps, is refused with a reason', () => {
  assert.match(readGuide('I paid $90 for shoes that were 10% off. How much did I save?')[0].why, /two steps/)
  assert.match(readGuide('A 10% change left the price at $90. What was it before?')[0].why, /up or down/)
})
lines('What percent of 80 is 12?', { '12 = p*80': /^ok:put/, 'p = 0.15': /^work .*as a percent/, 'p = 12/80 = 0.15': /^ok:alone/, 'p = 15': /^ok:value/, 'p = 0.51': /^no/ })
lines('Find the voltage when the current is 2 A and the resistance is 2 ohms', { 'V = 2 + 2': /^work .*by luck/, 'V = 2 * 2': /^ok/, 'V = 4': /^ok:value/ })
lines('Find the force on a 15 kg box with an acceleration of 8 m/s^2', { 'F = 15 + 105': /^work .*105 isn’t in the problem/, 'F = 15 * 8': /^ok:put/, 'F = 15*8 = 120': /^ok:value/ })
lines('Work out 2/3 + 1/4', { '22/24': /^work .*simpler/, '8/12 + 3/12': /^ok:common/, '11/12': /^ok:work/ })

// Judge 14: lists of questions, and an answer that only repeats itself.
test('a numbered list keeps its questions apart and drops none of them', () => {
  const list = readGuide('1. Find the slope of y = x^2 at x = 3\n2. Find the slope of y = x^3 at x = 2\n3. Describe the water cycle.\n4. Find the derivative of sin(x)')
  assert.deepEqual(list.map((f) => !!f.ref), [true, true, false, false])
  assert.match(list[3].why, /sin, cos/)
  assert.equal(readGuide('1. y = x + 2\n2. y = 3x - 4').length, 2)
  assert.equal(readGuide('x + y = 5\nx - y = 1').length, 1)
  const system = readGuide('Solve the system:\n1. x + y = 5\n2. x - y = 1')
  assert.equal(system.length, 1)
  assert.equal(build(system[0].ref).answer, 'x = 3, y = 2')
  assert.match(readGuide('If 3x + 5 = 20, what is 6x?')[0].why, /asks for 6x/)
  assert.ok(readGuide('If 3x + 5 = 20, what is x?')[0].ref)
})
test('repeating an answer is not working', () => {
  const page = build(starters[0])
  const bare = (line) => bareAnswer(judgeLine(page, line).line)
  assert.deepEqual(['A = 60', 'A = 60 = 60', 'A = 120/2 = 60'].map(bare), [true, true, false])
  assert.match(judgeLine(page, 'A = sqrt(s(s-a)(s-b)(s-c))').note, /Heron/)
})
test('side notes a student writes are checked too', () => {
  const quad = build(readGuide('Solve x^2 + 2x - 15 = 0')[0].ref)
  // 2² − 4 · 1 · (−15) = 4 + 60 = 64
  for (const line of ['D = 64', 'D = 4 + 60 = 64', 'Δ = 64', 'b^2 - 4ac = 64', 'D = (2)^2 - 4(1)(-15)']) assert.equal(judgeLine(quad, line).status, 'work', line)
  for (const line of ['D = -56', 'D = 4 - 60']) assert.equal(judgeLine(quad, line).status, 'no', line)
  const sum = build(readGuide('Work out 5/6 - 1/4')[0].ref)
  assert.equal(judgeLine(sum, 'LCD = 12').status, 'work')
  assert.equal(judgeLine(sum, 'LCD = 10').status, 'no')
})
test('two conversions on one line are read, and a wrong one says what to do', () => {
  const page = build(readGuide('Work out 3/4 + 2/5')[0].ref)
  assert.equal(judgeLine(page, '3/4 = 15/20 and 2/5 = 8/20').status, 'work')
  assert.match(judgeLine(page, '3/4 = 15/20 and 2/5 = 9/20').note, /multiply the top by 4 too/)
  assert.match(judgeLine(page, '3/4 = 3/20').note, /multiply the top by 5 too/)
})
test('a chatbot answer in LaTeX is read line by line', () => {
  const page = build(readGuide('Differentiate y = 3x^4 - 2x')[0].ref)
  const { lines } = readAnswer(page, 'Using the power rule:\n\n\\[ \\frac{dy}{dx} = 3 \\cdot 4x^{3} - 2 \\]\n\\[ \\frac{dy}{dx} = 12x^3 - 2 \\]')
  assert.deepEqual(lines.map((l) => l.mark.status), ['work', 'ok'])
})
test('hours and minutes are read together', () => {
  for (const [text, want] of [['A car travels 180 km in 2 h 15 min. Find its speed.', '80 km/h'], ['A car travels 180 km in 2h 15m. Find its speed.', '80 km/h'], ['A bus goes 90 km in 1 hr 30 min. What is its average speed?', '60 km/h']]) assert.equal(build(readGuide(text)[0].ref).answer, want)
})
test('a percent shorthand says how it was read', () => {
  const page = build(starters.find((r) => r.family === 'percent'))
  for (const line of ['48 = 80%', '80% = 48', '80% = $48']) assert.match(judgeLine(page, line).note, /80% of the price before is \$48/)
  assert.equal(judgeLine(page, '0.8p = 48').note, '')
})

// Real worksheets: the instruction stands above the questions, and a PDF breaks sentences in the middle.
const sheets = {
  'Factor each expression.\n1) x^2 + 5x + 6\n2) x^2 - 9': ['(x + 3)(x + 2)', '(x + 3)(x − 3)'],
  'Find the derivative.\n1) f(x) = 3x^2 + 2x\n2) y = 4x^3 - x': ['y′ = 6x + 2', 'y′ = 12x² − 1'],
  'Find the slope of the line through each pair of points.\n1) (1,2) and (3,8)\n2) (0,1), (4,9)': ['m = 3', 'm = 2'],
  'Find the area of each triangle.\n1) base 10 cm, height 6 cm\n2) b = 8 cm, h = 5 cm': ['30 cm²', '20 cm²'],
  'Solve each system.\n1) x + y = 5, x - y = 1\n2) 2x + y = 7 and x - y = 2': ['x = 3, y = 2', 'x = 3, y = 1'],
  'What is 20% of each number?\n1) 50\n2) 80': ['10', '16'],
  'A car travels 150 km in 2.5\nhours. Find its average\nspeed.': ['60 km/h'],
  'A rectangle has a length of 8 cm and a width of 5 cm.\na) Find its area.\nb) Find its perimeter.': ['40 cm²', '26 cm'],
  'a) 3x+5=20 b) 2x-7=9 c) x^2-5x+6=0': ['x = 5', 'x = 8', 'x = 2 or x = 3'],
  '1. 3x+5=20 2. 2x-7=9': ['x = 5', 'x = 8'],
  'Solve for x: 3x+5=20, 2x-7=9': ['x = 5', 'x = 8'],
  'Q1. Solve x^2 - 7x + 12 = 0\nQ2. Solve 5x - 3 = 2x + 9': ['x = 3 or x = 4', 'x = 4'],
  '1. $3x+5=20$\n2. $\\frac{2x+1}{3} = 5$': ['x = 5', 'x = 7'],
  'Work out \\frac{3}{4} \\div \\frac{2}{5}': ['15/8'],
}
for (const [text, want] of Object.entries(sheets)) test(`worksheet: ${text.split('\n')[0]}`, () => {
  const found = readGuide(text)
  assert.deepEqual(found.map((f) => (f.ref ? build(f.ref).answer : f.why)), want)
})
test('a question on two lines is one question, and a title ends the instruction above it', () => {
  const found = readGuide('Factor each expression.\n1. x^2 + 5x + 6\nWord problems\n2. A ladder 5 m long leans against a wall. It makes an angle of 60° with the ground.\nHow high up the wall does the ladder reach?\nShow your work.\n3. A jacket is on sale for $48 after a 20% discount. What was the original price of the\njacket before the sale started?')
  assert.deepEqual(found.map((f) => (f.ref ? build(f.ref).answer : f.why)), ['(x + 3)(x + 2)', '4.33 m', '$60'])
})
test('a printed page with two columns and powers is read in order', () => {
  // Taken from a real worksheet printed to PDF: text, left edge, baseline, size, width.
  const items = [['5. x', 25.5, 418.2, 10.5, 15.7], ['2', 41.2, 421.9, 6.7, 3.4], [' ', 44.6, 421.9, 6.7, 2.6], ['+ 5x + 6', 47.2, 417.7, 10.5, 35.5], [' ', 82.7, 417.7, 10.5, 128], ['6. x', 210.7, 424.2, 10.5, 15.8], ['2', 226.5, 427.9, 6.7, 3.4], [' ', 229.9, 427.9, 6.7, 2.6], ['− 9', 232.5, 423.7, 10.5, 15]]
  assert.equal(printed(items.map(([str, x, y, size, width]) => ({ str, width, transform: [size, 0, 0, size, x, y] }))), '5. x^2 + 5x + 6\n6. x^2 − 9')
  const stacked = [['1.', 25.5, 558.4, 10.5, 7.9], [' ', 33.4, 558.4, 10.5, 2.6], ['𝑥', 37.1, 561.4, 7.4, 3.6], ['3', 36.7, 554.7, 7.4, 3.8], [' ', 40.5, 554.7, 7.4, 2], ['+ 2 = 5', 43.6, 558.4, 10.5, 34]]
  assert.equal(printed(stacked.map(([str, x, y, size, width]) => ({ str, width, transform: [size, 0, 0, size, x, y] }))), '1. x/3 + 2 = 5')
})
test('a numbered question that can’t be read is never dropped in silence', () => {
  const found = readGuide('Convert each fraction to a decimal.\n1) 3/4\n2) 2/5')
  assert.equal(found.length, 2)
  assert.ok(found.every((f) => !f.ref && f.why))
})

// Judge 15: pieces of a sentence, two letters that differ only in size, and problems it declined.
test('a piece cut out of a longer sentence is never called wrong', () => {
  const page = build(starters[0])
  const { lines } = readAnswer(page, 'Half the base is 10/2 = 5 cm. Then h^2 = 13^2 - 5^2 = 144, so h = 12.')
  assert.deepEqual(lines.map((l) => l.mark.status), ['work', 'ok', 'ok'])
  const sum = build(readGuide('Solve 4(x+3) = 2x+20')[0].ref)
  assert.deepEqual(readAnswer(sum, 'Then take away 2x and 12: 2x = 6.').lines.map((l) => l.mark.status), ['no'])
})
test('on a launch, T is the whole flight and t the way up', () => {
  const page = build(readGuide('A ball leaves the ground at 20 m/s at 35°. How long is it in the air?')[0].ref)
  // 20 sin 35° = 11.47, 11.47 / 9.8 = 1.17, twice that is 2.34
  assert.equal(judgeLine(page, 'v_y = v₀ sin θ = 20 sin 35° = 11.47').status, 'ok')
  assert.equal(judgeLine(page, 'T = 2t = 2.34', [], ['t = vy/g = 1.17']).status, 'ok')
  assert.equal(judgeLine(page, 'T = 2t = 1.17', [], ['t = vy/g = 1.17']).status, 'no')
})
test('acceleration from rest is read, and an equation without one answer gets a reason', () => {
  for (const from of ['rest', '0', '0 m/s']) assert.equal(build(readGuide(`A car accelerates from ${from} to 20 m/s in 5 s. Find its acceleration.`)[0].ref).answer, '4 m/s²')
  assert.match(readGuide('Solve 2x + 3 = 2x + 5')[0].why, /two different numbers are left/)
  assert.match(readGuide('Solve 2(x+1) = 2x + 2')[0].why, /the same number is left on both sides/)
})

test('two equations in other letters get the true reason', () => {
  assert.match(readGuide('Solve 3a + 2b = 12 and a - b = -1')[0].why, /in x and y so far/)
  assert.equal(readGuide('Solve 3x + 2y = 12 and x - y = -1')[0].ref.family, 'system')
})

test('a bracket that ends in a number does not start question 2', () => {
  assert.deepEqual(readGuide('1) 4(x + 2) = 20\n2) 3(x - 3) = 6').map((g) => g.text), ['4(x + 2) = 20', '3(x - 3) = 6'])
  assert.equal(readGuide('1) 4(x + 2) = 20 2) 3(x - 3) = 6').filter((g) => g.ref).length, 2)
  assert.equal(readGuide('A triangle has two sides of 17 cm and one side of 16 cm. Find its area.')[0].ref.family, 'triangle')
})

test('a true sum that answers a different question gets a reason, not a tick', () => {
  const judge = (q, l, seen = []) => judgeLine(build(readGuide(q)[0].ref), l, [], seen)
  assert.equal(judge('A right triangle has legs 6 cm and 8 cm. Find the hypotenuse.', '6 + 8 = 14').status, 'no')
  assert.equal(judge('A right triangle has legs 6 cm and 8 cm. Find the hypotenuse.', '36 + 64 = 100').status, 'work')
  assert.equal(judge('A $40 shirt is 25% off. What is the sale price?', '40 * 1.25 = 50').status, 'no')
  assert.equal(judge('Find 15% of 80', '8 + 4 = 12', ['10% of 80 = 8', '5% of 80 = 4']).move, 'value')
  assert.notEqual(judge('Find 15% of 80', '8 + 4 = 12').move, 'value')
})

test('any real line of working lets the answer finish the page, but the question copied out does not', () => {
  const e = (text) => ({ id: text, t: 0, by: 'you', kind: 'line', text, status: 'work', note: '' })
  assert.ok(holdsUp([e('3x - 3 = 12')], 'Solve 5x − 3 = 2x + 12.'))
  assert.ok(holdsUp([e('10% of 80 = 8')], 'Find 15% of 80.'))
  assert.ok(!holdsUp([e('5x-3=2x+12')], 'Solve 5x − 3 = 2x + 12.'))
  assert.ok(!holdsUp([{ ...e('x = 5'), waits: 'value' }], 'Solve 5x − 3 = 2x + 12.'))
})
