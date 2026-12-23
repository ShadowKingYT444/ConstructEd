// Problems that put numbers into one rule: areas, volumes, speed, force. One table holds every rule, and
// the figure, the tutor's lines, the checks and the usual slips are all worked out from its row.
import { has, letter, only, reaches, uses } from './pages.ts'
import type { Move, Page, Pt, Ref } from './pages.ts'
import { bare, isName, isPlain, mentions, readLine, same, show, Unreadable, value } from './math.ts'
import type { Env, Line, Names, Node } from './math.ts'
import { kindName, unitOf, unitText } from './units.ts'

type Rule = {
  title: string
  subject: string
  thing: string
  /** The letter on its own in the rule comes first. */
  letters: Record<string, [word: string, unit: string]>
  rule: string
  back: Record<string, string>
  idea: string
  nudge: string
  why: string
  /** Wrong rules people use, and what to say about each. */
  slips: [(v: Env) => number, string][]
  size: Record<string, [number, number, number?]>
  /** The question in its usual words, for each letter it can ask for. */
  /** `size` writes a letter with its number and the unit the student used. */
  asks?: Record<string, (v: Env, size: (l: string) => string) => string>
}
const shape = { subject: 'Geometry' }
const flat = 'That’s the distance around the edge. An area counts the squares inside.'
export const rules: Record<string, Rule> = {
  tri: { ...shape, title: 'Area of a triangle', thing: 'triangle', letters: { A: ['area', 'cm²'], b: ['base', 'cm'], h: ['height', 'cm'] }, rule: '1/2 * b * h', back: { b: '2 * A / h', h: '2 * A / b' }, idea: 'The area of a triangle is half of its base times its height.', nudge: 'Draw a rectangle around the triangle. How much of it does the triangle fill?', why: 'Base times height is the rectangle around it, and the triangle fills half.', slips: [[(v) => v.b * v.h, 'That’s the whole rectangle around the triangle. How much of it does the triangle fill?'], [(v) => v.b + v.h, 'Adding two lengths gives a length. An area comes from multiplying.'], [(v) => (v.b + v.h) / 2, 'Adding two lengths gives a length. An area comes from multiplying.']], size: { b: [4, 16], h: [3, 12] } },
  rect: { ...shape, title: 'Area of a rectangle', thing: 'rectangle', letters: { A: ['area', 'cm²'], l: ['length', 'cm'], w: ['width', 'cm'] }, rule: 'l * w', back: { l: 'A / w', w: 'A / l' }, idea: 'The area of a rectangle is its length times its width.', nudge: 'How many squares fit in one row, and how many rows are there?', why: 'Each row holds as many squares as the length, and the width says how many rows.', slips: [[(v) => 2 * (v.l + v.w), flat], [(v) => v.l + v.w, 'Adding two lengths gives a length. An area comes from multiplying.'], [(v) => 2 * v.l * v.w, 'That counts every square twice. The 2 belongs to the distance around the edge.']], size: { l: [6, 18], w: [2, 9] } },
  per: { ...shape, title: 'Perimeter of a rectangle', thing: 'rectangle', letters: { P: ['perimeter', 'cm'], l: ['length', 'cm'], w: ['width', 'cm'] }, rule: '2 * (l + w)', back: { l: 'P / 2 - w', w: 'P / 2 - l' }, idea: 'Walk around the edge: two lengths and two widths.', nudge: 'If you walk all the way around, how many sides do you pass?', why: 'A rectangle has two of each side.', slips: [[(v) => v.l * v.w, 'That counts the squares inside. The perimeter is the distance around the edge.'], [(v) => v.l + v.w, 'That’s halfway around. Two more sides are left.'], [(v) => 2 * v.l + v.w, 'Three sides are in there. A rectangle has four.'], [(v) => v.l + 2 * v.w, 'Three sides are in there. A rectangle has four.']], size: { l: [6, 18], w: [2, 9] } },
  trap: { ...shape, title: 'Area of a trapezoid', thing: 'trapezoid', letters: { A: ['area', 'cm²'], a: ['top side', 'cm'], b: ['bottom side', 'cm'], h: ['height', 'cm'] }, rule: '(a + b)/2 * h', back: { h: '2 * A / (a + b)' }, idea: 'Take the average of the two parallel sides, then multiply by the height.', nudge: 'If both parallel sides were the same length, what would the shape be? What single length could stand for both?', why: 'The average width times the height gives a rectangle of the same size.', slips: [[(v) => (v.a + v.b) * v.h, 'That’s two of these trapezoids put together. Take half.'], [(v) => (v.a * v.b * v.h) / 2, 'The two parallel sides get added, not multiplied.'], [(v) => v.a + (v.b / 2) * v.h, 'Add the two sides first. The half belongs to both of them.'], [(v) => v.b * v.h, 'That uses only one of the two parallel sides.'], [(v) => v.a * v.h, 'That uses only one of the two parallel sides.'], [(v) => (v.b * v.h) / 2, 'That uses only one of the two parallel sides.']], size: { a: [3, 8], b: [9, 15], h: [4, 10] } },
  circle: { ...shape, title: 'Area of a circle', thing: 'circle', letters: { A: ['area', 'cm²'], r: ['radius', 'cm'] }, rule: 'π * r^2', back: { r: '√(A / π)' }, idea: 'The area of a circle is π times the radius squared.', nudge: 'Draw a square on the radius. Roughly how many of those squares would cover the circle?', why: 'A little more than three squares built on the radius cover the circle, and that number is π.', slips: [[(v) => 2 * Math.PI * v.r, 'That’s the distance around the circle. The area uses the radius squared.'], [(v) => Math.PI * 4 * v.r ** 2, 'That squares the diameter. The rule uses the radius.'], [(v) => (Math.PI * v.r) ** 2, 'Only the radius is squared, not π.'], [(v) => v.r ** 2, 'That’s one square on the radius. How many of them does a circle need?']], size: { r: [2, 12] } },
  round: { ...shape, title: 'Distance around a circle', thing: 'circle', letters: { C: ['circumference', 'cm'], r: ['radius', 'cm'] }, rule: '2 * π * r', back: { r: 'C / (2 * π)' }, idea: 'The distance around a circle is π times the diameter, and the diameter is two radii.', nudge: 'If you roll a wheel once, about how many of its diameters does it travel?', why: 'Every circle is a little more than three diameters around, and that number is π.', slips: [[(v) => Math.PI * v.r, 'That’s halfway around. The rule needs the whole diameter.'], [(v) => Math.PI * v.r ** 2, 'That’s the area inside. The question asks for the distance around.'], [(v) => 2 * v.r, 'That’s the width of the circle. How many of those fit around it?'], [(v) => 4 * Math.PI * v.r, 'That doubles the radius twice. Two radii are already the whole width.']], size: { r: [2, 15] } },
  box: { ...shape, title: 'Volume of a box', thing: 'box', letters: { V: ['volume', 'cm³'], l: ['length', 'cm'], w: ['width', 'cm'], h: ['height', 'cm'] }, rule: 'l * w * h', back: { l: 'V / (w * h)', w: 'V / (l * h)', h: 'V / (l * w)' }, idea: 'Multiply length, width and height.', nudge: 'How many cubes lie in the bottom layer, and how many layers are there?', why: 'Length times width is one layer of cubes, and the height counts the layers.', slips: [[(v) => v.l * v.w, 'That’s only the bottom layer. How many layers are there?'], [(v) => v.l + v.w + v.h, 'Adding lengths gives a length. A volume comes from multiplying.'], [(v) => 2 * (v.l * v.w + v.w * v.h + v.l * v.h), 'That’s the area of the outside. A volume counts the cubes inside.']], size: { l: [5, 12], w: [2, 6], h: [3, 9] } },
  tube: { ...shape, title: 'Volume of a cylinder', thing: 'cylinder', letters: { V: ['volume', 'cm³'], r: ['radius', 'cm'], h: ['height', 'cm'] }, rule: 'π * r^2 * h', back: { h: 'V / (π * r^2)' }, idea: 'Find the area of the round bottom, then multiply by the height.', nudge: 'What shape is one thin slice, and how many slices are stacked up?', why: 'The bottom is a circle, and the height says how far it is stacked.', slips: [[(v) => 2 * Math.PI * v.r * v.h, 'That’s the area of the curved side. The volume starts from the area of the circle.'], [(v) => Math.PI * v.r * v.h, 'The radius has to be squared, because the bottom is an area.'], [(v) => Math.PI * v.r ** 2, 'That’s only the bottom. How high is it stacked?'], [(v) => 4 * Math.PI * v.r ** 2 * v.h, 'That squares the whole width. The rule uses the radius.'], [(v) => Math.PI * v.r * v.h ** 2, 'Only the radius is squared. The height is used once.'], [(v) => v.r ** 2 * v.h, 'That’s a box on the square of the radius. The bottom here is a circle.']], size: { r: [2, 8], h: [5, 14] } },
  part: { subject: 'Numbers', title: 'Percent of a number', thing: 'part', letters: { P: ['part', ''], p: ['percent', '%'], W: ['whole', ''] }, rule: 'p / 100 * W', back: { p: '100 * P / W', W: '100 * P / p' }, asks: { P: (v) => `What is ${show(v.p)}% of ${show(v.W)}?`, p: (v) => `What percent of ${show(v.W)} is ${show(v.P)}?`, W: (v) => `${show(v.P)} is ${show(v.p)}% of what number?` }, idea: 'Percent means out of 100. Divide by 100 to get one percent, then take as many of those as you need.', nudge: 'How much is one percent of the whole?', why: 'One percent is the whole divided by 100, and the percent says how many of those to take.', slips: [[(v) => v.p * v.W, 'A percent is out of 100, so there is a division by 100 missing.'], [(v) => v.W / v.p, 'Dividing by the percent splits the whole into that many parts. How big is one percent?'], [(v) => v.W * (1 - v.p / 100), 'That is what is left after taking the part away.'], [(v) => v.W * (1 + v.p / 100), 'That’s the whole with the part added on.'], [(v) => v.W - v.p, 'That takes the number of the percent away. A percent is so many out of every 100.'], [(v) => (v.p / 10) * v.W, 'The decimal point is one place off. A percent is out of 100.']], size: { p: [5, 60], W: [20, 200] } },
  off: { subject: 'Numbers', title: 'Price after a discount', thing: 'price', letters: { N: ['new price', '$'], W: ['old price', '$'], p: ['percent off', '%'] }, rule: 'W * (1 - p / 100)', back: {}, asks: { N: (v) => `Something costs $${show(v.W)} and is ${show(v.p)}% off. What does it cost now?` }, idea: 'If some percent is taken off, the rest of the 100 percent is what you pay.', nudge: 'What percent of the old price do you still pay?', why: 'Taking a percent off leaves the rest of the 100 percent to pay.', slips: [[(v) => v.W - v.p, 'That takes off dollars. The problem takes off a percent of the price.'], [(v) => (v.W * v.p) / 100, 'That’s the amount taken off. What is left to pay?'], [(v) => v.W * (1 + v.p / 100), 'That makes it more expensive, and this is a discount.'], [(v) => v.W / (1 - v.p / 100), 'That finds the price before the discount. The problem gives you that one.'], [(v) => v.W / (1 + v.p / 100), 'That undoes a rise, and this price goes down.'], [(v) => v.W - v.p / 100, 'A percent on its own isn’t money. It says which part of the price comes off.'], [(v) => v.W * v.p, 'A percent is out of 100, so there is a division by 100 missing.']], size: { W: [20, 120], p: [10, 60] } },
  up: { subject: 'Numbers', title: 'Price after a rise', thing: 'price', letters: { N: ['new price', '$'], W: ['old price', '$'], p: ['percent added', '%'] }, rule: 'W * (1 + p / 100)', back: {}, asks: { N: (v) => `Something costs $${show(v.W)} and goes up by ${show(v.p)}%. What does it cost now?` }, idea: 'You pay the whole old price, and the added percent of it on top.', nudge: 'What percent of the old price is the new price?', why: 'The old price is 100 percent, and the rise comes on top of it.', slips: [[(v) => v.W + v.p, 'That adds dollars. The problem adds a percent of the price.'], [(v) => (v.W * v.p) / 100, 'That’s only the amount added. What is the whole new price?'], [(v) => v.W * (1 - v.p / 100), 'That makes it cheaper, and this price went up.'], [(v) => v.W + v.p / 100, 'A percent on its own isn’t money. It says which part of the price is added.'], [(v) => v.W * v.p, 'A percent is out of 100, so there is a division by 100 missing.']], size: { W: [20, 120], p: [5, 40] } },
  grow: { subject: 'Numbers', title: 'Percent increase', thing: 'price', letters: { p: ['percent', '%'], W: ['old value', ''], N: ['new value', ''] }, rule: '100 * (N - W) / W', back: { N: 'W * (1 + p / 100)' }, asks: { p: (v) => `Something goes from ${show(v.W)} to ${show(v.N)}. By what percent did it go up?` }, idea: 'A percent change compares the change with where it started. Divide the change by the old value, then count out of 100.', nudge: 'How much did it change, and what was there before?', why: 'The old value is the 100 percent that the change is compared with.', slips: [[(v) => (100 * (v.N - v.W)) / v.N, 'That compares with the new value. The change started from the old one.'], [(v) => v.N - v.W, 'That is how much it changed. The question asks for a percent.'], [(v) => (v.N - v.W) / v.W, 'That’s the change as a decimal. A percent counts out of 100.'], [(v) => (100 * v.N) / v.W, 'That’s the new value as a percent of the old one. How much of it is the change?'], [(v) => (100 * v.W) / v.N, 'That compares the two values with each other. What has to be compared is the change.']], size: { W: [2, 12, 10], p: [1, 9, 5] } },
  drop: { subject: 'Numbers', title: 'Percent decrease', thing: 'price', letters: { p: ['percent', '%'], W: ['old value', ''], N: ['new value', ''] }, rule: '100 * (W - N) / W', back: { N: 'W * (1 - p / 100)' }, asks: { p: (v) => `Something goes from ${show(v.W)} to ${show(v.N)}. By what percent did it go down?` }, idea: 'A percent change compares the change with where it started. Divide the change by the old value, then count out of 100.', nudge: 'How much did it change, and what was there before?', why: 'The old value is the 100 percent that the change is compared with.', slips: [[(v) => (100 * (v.W - v.N)) / v.N, 'That compares with the new value. The change started from the old one.'], [(v) => v.W - v.N, 'That is how much it changed. The question asks for a percent.'], [(v) => (v.W - v.N) / v.W, 'That’s the change as a decimal. A percent counts out of 100.'], [(v) => (100 * v.N) / v.W, 'That’s the new value as a percent of the old one. How much of it is the change?'], [(v) => (100 * v.W) / v.N, 'That compares the two values with each other. What has to be compared is the change.']], size: { W: [2, 12, 10], p: [1, 9, 5] } },
  third: { subject: 'Geometry', title: 'Angles in a triangle', thing: 'triangle', letters: { c: ['third angle', '°'], a: ['first angle', '°'], b: ['second angle', '°'] }, rule: '180 - a - b', back: {}, asks: { c: (_, size) => `Two angles of a triangle are ${size('a')} and ${size('b')}. How big is the third angle? Call it c.` }, idea: 'The three angles of a triangle make 180° together, so take away the two you know.', nudge: 'Tear the corners off a paper triangle and put them side by side. What do the three make together?', why: 'The three corners of any triangle fit together into a straight line, and that is 180°.', slips: [[(v) => v.a + v.b, 'That’s what the two angles make together. How much is left for the third one?'], [(v) => 360 - v.a - v.b, 'A shape with four corners has 360°. A triangle has half of that.'], [(v) => 90 - v.a, 'That would need a right angle, and the problem doesn’t give one.'], [(v) => 90 - v.b, 'That would need a right angle, and the problem doesn’t give one.'], [(v) => 180 - v.a, 'Only one angle has been taken away so far. There are two.'], [(v) => 180 - v.b, 'Only one angle has been taken away so far. There are two.'], [(v) => 180 - (v.a + v.b) / 2, 'Take away both angles in full, not half of them.']], size: { a: [35, 85], b: [28, 74] } },
  fall: { subject: 'Physics', title: 'A dropped ball', thing: 'ball', letters: { h: ['height', 'm'], t: ['time', 's'] }, rule: '1/2 * 9.8 * t^2', back: { t: '√(2 * h / 9.8)' }, asks: { t: (_, size) => `A ball is dropped from a height of ${size('h')}. How long does it take to land? Use g = 9.8 m/s² and ignore drag.`, h: (_, size) => `A dropped ball lands after ${size('t')}. How high up did it start? Use g = 9.8 m/s² and ignore drag.` }, idea: 'From rest, the distance fallen is half of g times the time squared.', nudge: 'It starts at rest and gains 9.8 m/s of speed every second. Does it fall as far in the first second as in the next one?', why: 'The speed grows evenly from 0, so on average it is half of 9.8 · t. Multiply that by the time and you get ½ · 9.8 · t².', slips: [[(v) => 9.8 * v.t ** 2, 'The half is missing. The ball starts at rest, so its average speed is only half of its last speed.'], [(v) => 9.8 * v.t, 'That’s how fast it is going when it lands. The question asks how far it falls.'], [(v) => (9.8 * v.t) / 2, 'That’s its average speed. Multiply it by the time once more to get the distance.'], [(v) => (2 * v.h) / 9.8, 'That’s t squared. Take the square root.'], [(v) => Math.sqrt(v.h / 9.8), 'The half got lost. h is half of 9.8 · t², so 2h is 9.8 · t².'], [(v) => v.h / 9.8, 'It speeds up all the way, so dividing by 9.8 once doesn’t give the time.'], [(v) => Math.sqrt(2 * v.h * 9.8), 'That’s how fast it is going when it lands. The question asks for the time.']], size: { t: [10, 40, 0.1] } },
  speed: { subject: 'Physics', title: 'Speed, distance and time', thing: 'trip', letters: { v: ['speed', 'km/h'], d: ['distance', 'km'], t: ['time', 'h'] }, asks: { v: (_, size) => `A trip of ${size('d')} takes ${size('t')}. What is the average speed?`, d: (_, size) => `How far do you get in ${size('t')} at ${size('v')}?`, t: (_, size) => `How long does a trip of ${size('d')} take at ${size('v')}?` }, rule: 'd / t', back: { d: 'v * t', t: 'd / v' }, idea: 'Speed is the distance covered in one unit of time, so divide the distance by the time.', nudge: 'Read the unit of speed out loud. What does “per” tell you to do?', why: 'Dividing by the time gives the distance for one unit of time.', slips: [[(v) => v.t / v.d, 'That’s the time for one unit of distance. Turn the division around.'], [(v) => v.d * v.t, 'Going the same distance in more time is slower, so the time can’t multiply.'], [(v) => v.d - v.t, 'Distance and time are different things, so they can’t be added or taken away from each other.'], [(v) => v.d + v.t, 'Distance and time are different things, so they can’t be added or taken away from each other.']], size: { v: [30, 90], t: [2, 6] } },
  density: { subject: 'Physics', title: 'Density', thing: 'block', letters: { D: ['density', 'g/cm³'], m: ['mass', 'g'], V: ['volume', 'cm³'] }, asks: { D: (_, size) => `A block with a mass of ${size('m')} takes up ${size('V')}. What is its density?`, m: (_, size) => `A block with a density of ${size('D')} takes up ${size('V')}. What is its mass?`, V: (_, size) => `A block has a mass of ${size('m')} and a density of ${size('D')}. What is its volume?` }, rule: 'm / V', back: { m: 'D * V', V: 'm / D' }, idea: 'Density is the mass of one unit of volume, so divide the mass by the volume.', nudge: 'If you cut the block into cubes of 1 cm³, how heavy is each one?', why: 'Dividing by the volume gives the mass of one unit of volume.', slips: [[(v) => v.V / v.m, 'That’s the volume of one gram. Turn the division around.'], [(v) => v.m * v.V, 'The same mass in a bigger block is less dense, so the volume can’t multiply.'], [(v) => v.m - v.V, 'Mass and volume are different things, so they can’t be added or taken away from each other.'], [(v) => v.m + v.V, 'Mass and volume are different things, so they can’t be added or taken away from each other.']], size: { D: [2, 12], V: [5, 40] } },
  gain: { subject: 'Physics', title: 'Speeding up', thing: 'car', letters: { a: ['acceleration', 'm/s²'], v: ['end speed', 'm/s'], s: ['start speed', 'm/s'], t: ['time', 's'] }, asks: { a: (_, size) => `A car speeds up from ${size('s')} to ${size('v')} in ${size('t')}. What is its acceleration? Call it a.` }, rule: '(v - s) / t', back: { v: 's + a * t' }, idea: 'Take the start speed from the end speed. That change, divided by the time, is the acceleration.', nudge: 'How much faster is it at the end than at the start?', why: 'Acceleration is how much speed is gained each second, so only the change in speed counts.', slips: [[(v) => v.v / v.t, 'That uses the whole end speed. The car was already moving, so only the change counts.'], [(v) => (v.v + v.s) / v.t, 'The two speeds were added. How much did the speed change?'], [(v) => v.v - v.s, 'That’s the change in speed. How much of it happens in one second?'], [(v) => v.t / (v.v - v.s), 'That’s upside down. Divide the change in speed by the time.']], size: { a: [2, 6], s: [2, 12], t: [2, 9] } },
  ke: { subject: 'Physics', title: 'Kinetic energy', thing: 'object', letters: { E: ['kinetic energy', 'J'], m: ['mass', 'kg'], v: ['speed', 'm/s'] }, asks: { E: (_, size) => `An object with a mass of ${size('m')} moves at ${size('v')}. What is its kinetic energy? Call it E.` }, rule: '1/2 * m * v^2', back: {}, idea: 'Kinetic energy is half of the mass times the speed squared.', nudge: 'If the speed doubles, the energy gets four times as big. What does that say about the speed in the rule?', why: 'Stopping something twice as fast takes four times the distance, so the speed counts squared.', slips: [[(v) => v.m * v.v ** 2, 'The rule has a half in front.'], [(v) => (v.m * v.v) / 2, 'The speed counts squared.'], [(v) => v.m * v.v, 'That’s the momentum. The energy uses half the mass and the speed squared.'], [(v) => (v.m * v.v) ** 2 / 2, 'Only the speed is squared, not the mass.']], size: { m: [2, 9, 2], v: [2, 9] } },
  mom: { subject: 'Physics', title: 'Momentum', thing: 'object', letters: { p: ['momentum', ''], m: ['mass', 'kg'], v: ['speed', 'm/s'] }, asks: { p: (_, size) => `An object with a mass of ${size('m')} moves at ${size('v')}. What is its momentum in kg m/s? Call it p.` }, rule: 'm * v', back: {}, idea: 'Momentum is mass times speed.', nudge: 'What makes something harder to stop: more mass, more speed, or both?', why: 'Twice the mass or twice the speed makes it twice as hard to stop.', slips: [[(v) => (v.m * v.v ** 2) / 2, 'That’s the kinetic energy. The momentum is simpler than that.'], [(v) => v.m / v.v, 'These were divided. More speed means more momentum, not less.'], [(v) => v.v / v.m, 'These were divided. More mass means more momentum, not less.'], [(v) => v.m + v.v, 'Kilograms and metres per second can’t be added.']], size: { m: [2, 12], v: [3, 9] } },
  ball: { ...shape, title: 'Volume of a sphere', thing: 'sphere', letters: { V: ['volume', 'cm³'], r: ['radius', 'cm'] }, rule: '4/3 * π * r^3', back: {}, idea: 'The volume of a sphere is four thirds of π times the radius cubed.', nudge: 'A volume fills space in three directions. How often does the radius have to show up?', why: 'The ball fills a bit more than half of the box around it, and that works out to 4/3 of πr³.', slips: [[(v) => 4 * Math.PI * v.r ** 2, 'That’s the outside skin of the ball. The volume needs the radius three times.'], [(v) => Math.PI * v.r ** 3, 'The 4/3 in front is missing.'], [(v) => (4 / 3) * Math.PI * v.r ** 2, 'A volume needs the radius three times, so cube it.']], size: { r: [2, 9] } },
  cube: { ...shape, title: 'Surface of a cube', thing: 'cube', letters: { S: ['surface area', 'cm²'], a: ['side', 'cm'] }, rule: '6 * a^2', back: {}, idea: 'A cube has six equal faces, and each one is a square.', nudge: 'Unfold a cardboard cube. How many squares do you see?', why: 'Front and back, left and right, top and bottom make six squares.', slips: [[(v) => v.a ** 3, 'That’s the volume, the space inside. The surface is the outside.'], [(v) => v.a ** 2, 'That’s one face. How many are there?'], [(v) => 4 * v.a ** 2, 'That’s only the four sides. Count the top and the bottom as well.'], [(v) => 12 * v.a, 'That’s the length of all the edges. The surface is made of squares.']], size: { a: [2, 9] } },
  slant: { ...shape, title: 'Area of a parallelogram', thing: 'parallelogram', letters: { A: ['area', 'cm²'], b: ['base', 'cm'], h: ['height', 'cm'] }, rule: 'b * h', back: { b: 'A / h', h: 'A / b' }, idea: 'Multiply the base by the height that stands straight up on it.', nudge: 'Cut a triangle off one end and move it to the other. What shape do you get?', why: 'Moving that triangle turns it into a rectangle with the same base and height.', slips: [[(v) => (v.b * v.h) / 2, 'That’s half of it. Only a triangle needs the half.'], [(v) => 2 * (v.b + v.h), flat], [(v) => v.b + v.h, 'Adding two lengths gives a length. An area comes from multiplying.']], size: { b: [4, 14], h: [3, 9] } },
  interest: { subject: 'Numbers', title: 'Simple interest', thing: 'amount', letters: { I: ['interest', '$'], P: ['amount', '$'], r: ['yearly rate', '%'], t: ['time', 'years'] }, asks: { I: (v) => `You put $${show(v.P)} in a bank that pays ${show(v.r)}% simple interest a year. How much interest do you get in ${show(v.t)} ${v.t === 1 ? 'year' : 'years'}? Call it I.` }, rule: 'P * r / 100 * t', back: {}, idea: 'Find the interest for one year first. Then take it once for each year.', nudge: 'How much interest is there after one year?', why: 'With simple interest every year pays the same, so the years multiply it.', slips: [[(v) => (v.P * v.r) / 100, 'That’s the interest for one year. Count all the years.'], [(v) => v.P + (v.P * v.r * v.t) / 100, 'That’s everything you have at the end. The question is only about the interest.'], [(v) => v.P * v.r * v.t, 'A percent is out of 100, so there is a division by 100 missing.'], [(v) => (v.P * v.r) / 100 / v.t, 'More years give more interest, so the years multiply.']], size: { P: [2, 12, 50], r: [2, 8], t: [2, 6] } },
  share: { subject: 'Numbers', title: 'Fraction of a number', thing: 'part', letters: { P: ['part', ''], n: ['top number', ''], d: ['bottom number', ''], W: ['whole', ''] }, asks: { P: (v) => `What is ${show(v.n)}/${show(v.d)} of ${show(v.W)}? Call it P.` }, rule: 'n / d * W', back: {}, idea: 'Divide by the bottom number to get one part. Then take as many parts as the top number says.', nudge: 'How big is one part?', why: 'The bottom number says how many equal parts there are, and the top number how many you take.', slips: [[(v) => (v.W * v.d) / v.n, 'The fraction is upside down here.'], [(v) => v.W / v.d, 'That’s one part. The top number says how many to take.'], [(v) => v.W / v.n, 'The bottom number says how many equal parts there are, so divide by that one.'], [(v) => v.W * v.n, 'That still has to be divided by the bottom number.']], size: { n: [2, 4], d: [5, 6], W: [1, 8, 30] } },
  accel: { subject: 'Physics', title: 'Acceleration', thing: 'object', letters: { a: ['acceleration', 'm/s²'], v: ['change in speed', 'm/s'], t: ['time', 's'] }, asks: { a: (_, size) => `Something gains ${size('v')} of speed in ${size('t')}. What is its acceleration?`, v: (_, size) => `Something speeds up at ${size('a')} for ${size('t')}. How much speed does it gain?`, t: (_, size) => `How long does it take to gain ${size('v')} of speed at ${size('a')}?` }, rule: 'v / t', back: { v: 'a * t', t: 'v / a' }, idea: 'Acceleration is the speed gained in each second, so divide the change in speed by the time.', nudge: 'How much speed does it gain in one second?', why: 'Dividing by the time gives the speed gained in one second.', slips: [[(v) => v.t / v.v, 'That’s the time for each m/s. Turn the division around.'], [(v) => v.v * v.t, 'More time for the same change is a slower start, so the time can’t multiply.']], size: { a: [2, 9], t: [2, 9] } },
  force: { subject: 'Physics', title: 'Force', thing: 'object', letters: { F: ['force', 'N'], m: ['mass', 'kg'], a: ['acceleration', 'm/s²'] }, asks: { F: (_, size) => `What force does it take to speed up a mass of ${size('m')} at ${size('a')}?`, m: (_, size) => `A force of ${size('F')} speeds something up at ${size('a')}. What is its mass?`, a: (_, size) => `A force of ${size('F')} acts on a mass of ${size('m')}. What is its acceleration?` }, rule: 'm * a', back: { m: 'F / a', a: 'F / m' }, idea: 'Force is mass times acceleration.', nudge: 'What needs a bigger push: a heavier object, or the same object sped up faster?', why: 'Twice the mass or twice the acceleration needs twice the force.', slips: [[(v) => v.m / v.a, 'A faster start needs a bigger force, so the acceleration can’t divide.'], [(v) => v.m + v.a, 'Mass and acceleration are different things, so they can’t be added or taken away from each other.'], [(v) => v.a / v.m, 'A heavier object needs a bigger force, so the mass can’t divide.']], size: { m: [2, 30], a: [2, 9] } },
  ohm: { subject: 'Physics', title: 'Voltage, current and resistance', thing: 'resistor', letters: { V: ['voltage', 'V'], I: ['current', 'A'], R: ['resistance', 'Ω'] }, asks: { V: (_, size) => `A current of ${size('I')} flows through a resistor of ${size('R')}. What is the voltage across it?`, I: (_, size) => `A resistor of ${size('R')} has ${size('V')} across it. What current flows through it?`, R: (_, size) => `A voltage of ${size('V')} drives a current of ${size('I')}. What is the resistance?` }, rule: 'I * R', back: { I: 'V / R', R: 'V / I' }, idea: 'Voltage is current times resistance.', nudge: 'What takes more voltage: more current, or the same current through more resistance?', why: 'More current or more resistance both need more voltage.', slips: [[(v) => v.I / v.R, 'More resistance needs more voltage, so the resistance can’t divide.'], [(v) => v.I + v.R, 'Current and resistance are different things, so they can’t be added or taken away from each other.'], [(v) => v.R / v.I, 'More current needs more voltage, so the current can’t divide.']], size: { I: [2, 9], R: [3, 20] } },
}
const letters = /(?<![A-Za-z√])[A-Za-z](?![A-Za-z])/g
/** The row's own rule, read by the same reader that reads the student. */
export function solve(k: string, want: string, v: Env): number {
  const all = Object.keys(rules[k].letters)
  const names: Names = [[/^π/, 'pi'], ...all.map((l): Names[0] => [new RegExp(`^${l}`), l])]
  return value(readLine(want === all[0] ? rules[k].rule : rules[k].back[want], names).parts[0][0], { ...v, pi: Math.PI })
}
/** Other names people use for the letter a rule starts with. */
const also: Record<string, RegExp> = { speed: /^(speed|s)/i, density: /^(ρ|rho)/i, off: /^(new price|sale price|final price|price is|price|new cost|cost|total)/i, up: /^(new price|final price|price is|price|new cost|cost|total)/i }
/** 25π and 5/π are finished answers, and exact ones. */
const exact = (n: Node): boolean => {
  const m = bare(n)
  const [num, pi] = [(q: Node) => bare(q).k === 'num', (q: Node) => isName(bare(q), 'pi')]
  return pi(m) || (m.k === 'bin' && ((m.op === '*' && ((num(m.a) && pi(m.b)) || (pi(m.a) && num(m.b)))) || (m.op === '/' && num(m.a) && pi(m.b))))
}
const near = (v: number) => show(v, 4).replace('−', '-')

/** Every number in a sum, and the same sum with other numbers in their places. */
const numbers = (n: unknown): { v: number }[] => (n && typeof n === 'object' ? ((n as Node).k === 'num' ? [n as { v: number }] : Object.values(n).flatMap(numbers)) : [])
const swap = (n: unknown, to: Map<unknown, number>): unknown => (n && typeof n === 'object' ? (to.has(n) ? { k: 'num', v: to.get(n), s: String(to.get(n)) } : Array.isArray(n) ? n.map((m) => swap(m, to)) : Object.fromEntries(Object.entries(n).map(([k, m]) => [k, swap(m, to)]))) : n)

/**
 * 2 + 2 gives the same as 2 · 2, so a wrong sum can be right by luck. Put other values in the same places:
 * a sum that follows the rule still gives what the rule gives.
 */
export function byLuck(sum: Node, given: Env, target: (v: Env) => number): 'mixed' | number | undefined {
  const spots = numbers(sum)
  const keys = Object.keys(given)
  const views: ((v: Env) => number)[] = keys.flatMap((g) => [(v: Env) => v[g], (v: Env) => v[g] ** 2, (v: Env) => v[g] ** 3, (v: Env) => v[g] / 2, (v: Env) => 2 * v[g], (v: Env) => v[g] / 100, (v: Env) => 1 - v[g] / 100, (v: Env) => 1 + v[g] / 100, (v: Env) => 100 - v[g], (v: Env) => 100 + v[g], ...keys.filter((h) => h !== g).flatMap((h) => [(v: Env) => v[g] * v[h], (v: Env) => v[g] / v[h], (v: Env) => (v[g] * v[h]) / 100, (v: Env) => v[g] + v[h], (v: Env) => v[g] - v[h]])])
  const near = (x: number, y: number) => same(x, y, 0.004)
  const usual = [0.5, 1, 2, 3, 4, 100, 180, 4.9, 3.14, 3.142, 3.1416, 9.8, 1000, 60, 22, 7]
  const roles = spots.map((q) => [...views.filter((f) => near(f(given), q.v)), ...(usual.includes(q.v) || Math.abs(q.v - Math.PI) < 0.002 ? [() => q.v] : [])])
  const strange = spots.find((_, i) => !roles[i].length)
  if (strange) return strange.v
  // 40/4*3 is a fair way to take 25% off. Only a sum of nothing but the given numbers can be blamed.
  if (!spots.every((q) => keys.some((g) => near(given[g], q.v)))) return
  const tries = [[0.83, 0.71, 0.91, 0.77], [0.93, 0.87, 0.67, 0.81]].map((by) => Object.fromEntries(keys.map((g, i) => [g, given[g] * by[i % 4]])) as Env)
  let left = 4000
  const search = (i: number, chosen: ((v: Env) => number)[]): boolean => {
    if (left-- < 0) return true
    if (i === spots.length) return tries.every((v) => near(value(swap(sum, new Map(spots.map((q, j) => [q, chosen[j](v)]))) as Node, { pi: Math.PI }), target(v)))
    return roles[i].some((f) => search(i + 1, [...chosen, f]))
  }
  return search(0, []) ? undefined : 'mixed'
}

export function formula(p: Ref['p']): Page {
  const k = String(p.k)
  const r = rules[k]
  const all = Object.keys(r.letters)
  const out = all[0]
  const v: Env = { pi: Math.PI }
  for (const l of all) if (p[l] !== undefined) v[l] = Number(p[l])
  if (p.dia !== undefined) v.r = Number(p.dia) / 2
  const want = all.find((l) => v[l] === undefined)!
  v[want] = solve(k, want, v)
  const known = all.filter((l) => l !== want)
  /** Why a sum that comes to the right answer is still not the rule. */
  const luck = (line: Line, seen: string[] = []): string | undefined => {
    const given = Object.fromEntries(known.map((l) => [l, v[l]])) as Env
    for (const q of line.parts)
      for (const n of q) {
        if (isPlain(n) || !Number.isFinite(value(n, { pi: Math.PI })) || !same(value(n, { pi: Math.PI }), v[want], 0.004)) continue
        const odd = byLuck(n, given, (w) => solve(k, want, { pi: Math.PI, ...w }))
        // A cube has six faces, whoever draws it.
        if (k === 'cube' && odd === 6) continue
        if (odd === 'mixed') return 'That gives the right number only by luck. With other numbers in the problem, this sum would be wrong. What does the rule do with them?'
        if (odd !== undefined && !seen.some((t) => t.includes(String(odd)))) return `The total is right, but ${show(odd)} isn’t in the problem. Show where it comes from.`
      }
  }
  const put = (text: string) => text.replace(letters, (l) => (l === want ? l : near(v[l])))
  const unit = (l: string) => (k === 'speed' ? { d: String(p.du ?? 'km'), t: String(p.tu ?? 'h'), v: `${p.du ?? 'km'}/${p.tu ?? 'h'}` }[l]! : r.letters[l][1])
  const size = (l: string) => (unit(l) === '$' ? `$${show(v[l], 4)}` : `${show(v[l], 4)}${/^[%°]$/.test(unit(l)) ? unit(l) : unit(l) ? ` ${unit(l)}` : ''}`)
  const word = (l: string) => r.letters[l][0]
  const an = (w: string) => `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`
  const given = known.map((l) => (l === 'r' && p.dia !== undefined ? `a diameter of ${show(Number(p.dia))} ${unit('r')}` : `${an(word(l))} of ${size(l)}`))
  const one = (thing: string, side: string) => `A ${thing} has ${side} of ${size('l')}. Find its ${word(want)}.`
  const even = want !== out || v.l !== v.w ? undefined : k === 'rect' || k === 'per' ? one('square', 'a side') : k === 'box' && v.l === v.h ? one('cube', 'an edge') : undefined
  const ends = near(v[want]).length > 6 || !same(Number(near(v[want])), v[want], 1e-9)
  const answer = ends ? show(v[want]) : show(v[want], 4)
  const line = `${want === out ? out : near(v[out])} = ${put(r.rule)}`
  /** 30/8 is still the sum when 30 and 8 are the numbers of the problem. */
  const raw = (n: Node) => { const m = bare(n); return want !== out && m.k === 'bin' && m.op === '/' && [m.a, m.b].every((q) => known.some((l) => same(value(q, {}), v[l]))) }
  const pi = { pi: Math.PI }
  if (v.r !== undefined) v.dia = 2 * v.r
  /** The numbers a line may be built from. 25 is as good as 5² in a rule with a square in it. */
  const mine = [...known.map((l) => v[l]), ...(v.r === undefined ? [] : [v.r ** 2, v.dia])]
  const moves: Move[] = []
  if (p.dia !== undefined)
    moves.push({ id: 'half', name: 'Get the radius', ask: 'The rule uses the radius. Write it, starting r =', nudge: 'The problem gives the distance all the way across. Is that what the rule needs?', idea: 'The radius is half of the diameter.', ink: `r = ${near(v.r)}`, why: 'The diameter goes all the way across, and the radius stops at the middle.', needs: [], match: (l) => !has(l, want) && (reaches(l, 'r') || l.parts.some((q) => q.some((n) => isName(n, 'r')) && q.some((n) => same(value(n, {}), v.r))) || l.parts.some((q) => q.length > 1 && q.every((n) => same(value(n, {}), v.r)))) })
  moves.push({
    id: 'put',
    name: 'Put the numbers into the rule',
    ask: `Write the rule for the ${word(out)} with the numbers of this problem in it.`,
    nudge: r.nudge,
    idea: r.idea,
    ink: line,
    why: r.why,
    needs: moves.map((m) => m.id),
    match: (l) => (has(l, want) || want !== out || l.parts.some((q) => same(value(q[0], pi), v[want], 0.004))) && !(p.dia !== undefined && reaches(l, 'r')) && !l.parts.some((q) => q.some((n) => isName(n, want)) && q.length === 2 && q.some(isPlain)) && (want === out ? uses(l, ...mine) : has(l, want) && uses(l, v[out])) && (has(l, want) || l.parts[0].length > 1) && (want === out || !l.parts.some((q) => q.some((n) => isName(n, want)))),
  })
  if (want !== out)
    moves.push({
      id: 'alone',
      name: `Get the ${word(want)} on its own`,
      ask: `You have ${put(r.rule) && line.replace(/\*/g, '·').replace(/\^2/g, '²')}. Get ${want} on its own.`,
      nudge: `What is being done to ${want}, and what undoes it?`,
      idea: `Undo whatever stands next to ${want}, on both sides.`,
      ink: `${want} = ${put(r.back[want])}`,
      why: 'Doing the same to both sides keeps them equal.',
      needs: ['put'],
      match: (l) => l.parts.some((q) => q.some((n) => isName(n, want)) && q.some((n) => (!isPlain(n) || raw(n)) && Number.isFinite(value(n, { pi: Math.PI })))) && uses(l, ...Object.values(v)),
    })
  for (const m of moves) if (m.id === 'put' && m.match) { const fits = m.match; m.match = (l, seen) => fits(l, seen) && !luck(l, seen) }
  const rule = moves[moves.length - 1]
  moves.push({
    id: 'value',
    name: 'Work it out',
    ask: `You have ${moves[moves.length - 1].ink.replace(/ ?\* ?/g, ' · ').replace(/\^2/g, '²')}. Finish: ${want} =`,
    nudge: 'Which part of this has to be worked out first?',
    idea: 'Work out powers and brackets first, then multiply and divide.',
    ink: `${want} = ${answer.replace('−', '-')}`,
    why: ends ? 'Two decimals are close enough here.' : `Check the size: does ${size(want)} fit the problem?`,
    needs: [moves[moves.length - 1].id],
    match: (l) => (reaches(l, want) && !l.parts.every((q) => q.filter(isPlain).every(raw))) || only(l, v[want]) || (!!rule.match?.(l, []) && l.parts.some((q) => q.length > 1 && q.every((n) => Number.isFinite(value(n, pi))) && isPlain(q[q.length - 1]) && same(value(q[q.length - 1], pi), v[want], 0.004))) || l.parts.some((q) => q.some((n) => isName(n, want)) && q.some(exact)),
  })
  const last = moves[moves.length - 1]
  const fits = last.match!
  // p = 0.15 is true, and the page asks for 15%.
  const decimal = (l: Line) => want === 'p' && l.parts.some((q) => q.some((n) => isPlain(n) && same(value(n, {}), v.p / 100, 0.004)))
  // "10% of 80 = 8, 5% of 80 = 4, 8 + 4 = 12" adds up parts that are already on the page.
  const built = (l: Line, seen: string[] = []) =>
    want === out && /^(part|off|up|third)$/.test(k) &&
    l.parts.some((q) => q.length > 1 && !isPlain(q[0]) && isPlain(q[q.length - 1]) && same(value(q[q.length - 1], {}), v[want], 0.004)) &&
    (l.raw.match(/\d*\.?\d+/g) ?? []).slice(0, -1).every((m) => Number(m) === (k === 'third' ? 180 : v.W) || seen.some((t) => new RegExp(`(?:=|is|makes)\\s*\\$?\\s*${m.replace('.', '\\.')}(?![\\d.])`).test(t)))
  last.match = (l, seen) => (fits(l, seen) && !decimal(l) && !luck(l, seen)) || built(l, seen)
  const clash = (l: string) => all.some((o) => o !== l && o.toLowerCase() === l.toLowerCase())
  const names: Names = [[/^(π|pi)/i, 'pi'], ...(v.r === undefined ? [] : [[/^(diameter|d)/i, 'dia'] as Names[0]]), ...(also[k] ? [[also[k], out] as Names[0]] : []), ...all.map((l): Names[0] => (clash(l) ? [new RegExp(`^(${word(l)}|${l})`), l] : letter(l, word(l)))), ...(all.includes('x') ? [] : [[/^x/i, want] as Names[0]])]
  // A page about metres counts in metres, so 8 m stays 8.
  const inUse = (l: string) => (p.u && p.u !== 'units' ? unit(l).replace(/\bcm/g, String(p.u)) : unit(l))
  const at = Object.fromEntries(all.map((l) => [l, unitOf(inUse(l))]))
  /** The line with every number turned into the units of this page. 150 min is 2.5 h. */
  // Sums that are right and still mix up percent and money. The amount that comes off is a fair thing to work out.
  const wrongSum = (w: number) => r.slips.find(([f]) => same(w, f(v)) && !same(w, (v.W * v.p) / 100))?.[1]
  /** 0.67 is 0.6667 as people write it. One digit is not enough to tell. */
  const rounds = (typed: string, exact: number) => typed.replace(/^[0.]+|\./g, '').length > 1 && exact.toFixed(typed.split('.')[1]?.length ?? 0) === typed
  const inPage = (typed: string) => {
    const turned: { from: string; to: string; n: number; l: string }[] = []
    const plain = (n: number) => n.toFixed(12).replace(/\.?0+$/, '')
    // "2 h 30 min" is one time.
    const whole = typed.replace(/(\d+(?:\.\d+)?) ?h(?:(?:ou)?rs?)? ?(?:and )?(\d+(?:\.\d+)?) ?min(?:ute)?s?(?![a-z])/gi, (_, h, m) => `${plain(Number(h) + Number(m) / 60)} h`)
    const sides = whole.split(/([=≈<>≤≥])/)
    const lone = sides.map((q) => names.find(([pattern]) => q.trim() && q.trim().match(pattern)?.[0] === q.trim())?.[1]).find((l) => l && at[l])
    const found = new RegExp(`(?:(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)(\\s*(?:π|pi))?|(π|pi|\\)))\\s*(${unitText})(?![a-z0-9²³'(^])`, 'gi')
    const text = sides.map((side) => {
      const many = (side.match(found) ?? []).length > 1
      let scale = 1
      const out = side.replace(found, (all_: string, num: string | undefined, pie: string | undefined, end: string | undefined, u: string, start: number) => {
        // In 20 = 4a the a is the letter of this page, not amps.
        if (all.some((l) => l.toLowerCase() === u.toLowerCase()) && !(k === 'ohm' && /^v$/i.test(u))) return all_
        // 150 = 2.5s is about the speed s. Seconds only make sense in a line about a time.
        if (k === 'speed' && /^s$/i.test(u) && !lone && !many) return all_
        const got = unitOf(u)
        if (!got) return all_
        const l = all.find((q) => at[q]?.kind === got.kind)
        if (lone && !many && !side.slice(start + all_.length).trim() && at[lone]!.kind !== got.kind) throw new Unreadable(`${u} measures ${kindName[got.kind] ?? 'something else'}, and ${lone} is ${an(word(lone))}.`)
        if (!l) throw new Unreadable(`Nothing on this page is measured in ${u}.`)
        // Homework without a unit takes any unit of length as its own.
        const times = p.u === 'units' && /^length/.test(got.kind) ? 1 : got.size / at[l]!.size
        if (same(times, 1)) return `${num ?? end}${pie ?? ''}`
        if (num === undefined) {
          scale = times
          return end!
        }
        const n = Number(num.replace(/,/g, ''))
        const to = pie ? n * times : (all.filter((q) => at[q]?.kind === got.kind).map((q) => v[q]).find((w) => same(n * times, w, 0.002) || rounds(num, w / times)) ?? n * times)
        turned.push({ from: `${num}${pie ?? ''} ${u}`, to: `${show(to, 4)}${pie ?? ''} ${inUse(l)}`, n, l })
        return `${plain(to)}${pie ?? ''}`
      })
      return scale === 1 ? out : `(${out})*${plain(scale)}`
    })
    return { text: text.join(''), turned }
  }
  /** What was done with the two given numbers, when that is what went wrong. */
  const cause = (w: number) => {
    // A row can also name the slips for a letter that isn't the first one, such as t² for t.
    const named = k === 'fall' && r.slips.find(([f]) => Math.abs(f(v) - w) <= 0.006)?.[1]
    if (named) return ` ${named}`
    if (known.length !== 2) return ''
    const [a, b] = known.map((q) => v[q])
    const right = v[want]
    if (k === 'part' && want === 'p' && same(w, right / 100)) return ' That’s the part as a decimal. A percent counts out of 100.'
    if (k === 'part' && want === 'W' && same(w, (v.P * v.p) / 100)) return ` That takes ${show(v.p)}% of ${show(v.P)}, and ${show(v.P)} is already the ${show(v.p)}%.`
    if (same(w, 1 / right) || (k === 'part' && want === 'p' && (same(w, 100 / right) || same(w, 10000 / right)))) return ' The division is the wrong way round.'
    if (same(right, a * b) && (same(w, a / b) || same(w, b / a))) return ` ${show(a)} and ${show(b)} were divided here. Is that what the rule does with them?`
    if (!same(right, a * b) && same(w, a * b)) return ` ${show(a)} and ${show(b)} were multiplied here. Is that what the rule does with them?`
    if (k === 'part' && want === 'p' && same(w, Math.abs(a - b))) return ' That is how much is missing, and not a percent.'
    return unit(known[0]) !== unit(known[1]) && (same(w, a + b) || same(w, Math.abs(a - b))) ? ' Two different kinds of things can’t be added or taken away from each other.' : ''
  }
  return {
    ref: { family: 'formula', p },
    title: r.title,
    subject: r.subject,
    prompt: r.asks?.[want]?.(v, size) ?? even ?? `${an(r.thing)[0].toUpperCase()}${an(r.thing).slice(1)} has ${given.join(' and ').replace(/ and (?=.* and )/g, ', ')}. Find ${r.subject === 'Geometry' ? 'its' : 'the'} ${word(want)}.`,
    names,
    units: [],
    // p = 0.15 is how many people write 15%.
    cases: want === 'p' ? [[v], [{ ...v, p: v.p / 100 }]] : [[v]],
    loose: ends || /π/.test(r.rule) ? 0.0015 : 0,
    keys: [...(/π/.test(r.rule) ? ['π'] : []), want, ...(want === out ? [] : [out]), ...(p.dia === undefined ? [] : ['r']), '(', ')'],
    turned: (typed, note) => {
      const hit = inPage(typed).turned.find((t) => t.from !== t.to)
      return !hit ? note : same(hit.n, v[hit.l]) ? `The number fits, but ${hit.from} is ${hit.to}. Look at the unit.` : `${hit.from} is ${hit.to}. ${note}`
    },
    // "25π" on its own is the answer to the only question here.
    read: (typed) => {
      if (k === 'ke' || k === 'mom') typed = typed.replace(k === 'ke' ? /(?<=\d) ?(?:J|joules?)\b/g : /(?<=\d) ?(?:kg ?[·*.]? ?m ?\/ ?s|N ?s)\b/gi, '')
      if (k === 'fall') typed = typed.replace(/(?<![a-z])g(?![a-z])/g, ' (9.8) ')
      // "10% is 24" is about the whole on this page, and the page's own percent of it is the answer.
      const share = want === out && /^(part|off|up)$/.test(k) && typed.match(/^\s*(\d+(?:\.\d+)?) ?%(?: of (?:it|that|\$? ?(\d[\d,]*(?:\.\d+)?)))? ?(?:=|is|makes|comes to) ?\$? ?(\d[\d,]*(?:\.\d+)?)\s*$/i)
      if (share && (!share[2] || Number(share[2].replace(/,/g, '')) === v.W)) typed = Number(share[1]) === (k === 'part' ? v.p : k === 'off' ? 100 - v.p : 100 + v.p) ? `${out} = ${share[3]}` : `${share[1]}/100*${v.W} = ${share[3]}`
      // In "v = 60/90 = 0.667 mi/min" the unit at the end belongs to the whole line.
      const tail = typed.match(/^([^=]*=)\s*([\d.\s/*·()]+?)\s*=\s*(\d*\.?\d+)\s*([a-z][a-z/²³ ]*)\s*$/i)
      const sum = tail ? tail[2].replace(/·/g, '*').split(/([*/])/).map((x) => x.trim()) : []
      const comes = sum.length === 3 && sum[1] === '/' ? Number(sum[0]) / Number(sum[2]) : NaN
      let raw = inPage(tail && rounds(tail[3], comes) ? `${tail[1]} ${tail[3]} ${tail[4]}` : typed).text
      // 79 for 78.54 is ordinary rounding. A price or a number that ends has to be exact.
      const near = raw.match(/^\s*(?:([a-zρ]+)\s*[=≈]\s*)?(\d{2,})(?![\d.,]*[\d=+*/^(-])/i)
      if (near && !/^(off|up|part)$/.test(k) && Math.abs(v[want] * 100 - Math.round(v[want] * 100)) > 1e-6 && Math.round(v[want]) === Number(near[2]) && (!near[1] || names.some(([q, l]) => l === want && near[1].match(q)?.[0] === near[1]))) raw = raw.replace(near[2], v[want].toFixed(2))
      // "15%" answers "what percent", and "10% = 8" is short for "10% of the whole is 8".
      if (/^(part|grow|drop)$/.test(k) && want === 'p') {
        // "10/50 = 0.2 = 20%" and "10/50 × 100% = 20%" both end in the percent itself.
        const end = raw.match(/^\s*(?:p\s*=\s*)?([^=]*\d[^=]*)(?:=[^=]*)?=\s*([\d.]+)\s*%\s*$/i)
        // "100% − 75% = 25%" is in percent from start to end.
        if (end && !/\d(?![\d.]*\s*%)(?!\d|\.)/.test(raw)) raw = raw.replace(/\s*%/g, '')
        else if (end && /%/.test(end[1])) raw = raw.replace(/100\s*%/g, '100').replace(/\s*%\s*$/, '')
        else if (end) {
          try {
            const part = value(readLine(`0 = ${end[1]}`, []).parts[0][1], {})
            const fits = (n: number) => rounds(end[2], n) || same(Number(end[2]), n, 1e-6)
            // "20/80 × 100 = 25%" already counts in percent.
            if (fits(part)) raw = raw.replace(/\s*%\s*$/, '')
            else if (fits(part * 100)) raw = /[/*·×÷]/.test(end[1]) ? `(${end[1].trim()}) * 100 = ${end[2]}` : `p = ${end[2]}`
          } catch {
            // It stays as it was typed.
          }
        }
        raw = raw.replace(/^\s*(?:p\s*=\s*)?([\d.]+)\s*%\s*$/, 'p = $1')
      }
      if (k === 'part') raw = raw.replace(/^\s*([\d.]+)\s*%\s*=\s*(?=[\d.]+\s*$)/, '$1/100 * W = ')
      if (/[=<>≤≥≈]/.test(raw)) return raw
      try {
        const q = readLine(raw, names).parts
        return q.length === 1 && !isPlain(q[0][0]) && same(value(q[0][0], pi), v[want], 0.004) ? `${want} = ${raw}` : raw
      } catch {
        return raw
      }
    },
    partly: (l, _done, seen) => luck(l, seen) ?? (decimal(l) ? 'True as a decimal. Now write it as a percent.' : undefined) ?? (/\d/.test(l.raw) ? undefined : 'True. That’s the rule. Now put the numbers of this problem in it.'),
    figure: figure(k, v, (l) => (l === want ? l : l === 'r' && p.dia !== undefined ? 'r' : show(v[l]))),
    // 40 − 10 = 30 works from the size of the change, not from the rule.
    instead: (text) => { const n = (text.match(/\d*\.?\d+/g) ?? []).map(Number); return /^(off|up)$/.test(k) && want === out && n.includes(v.W) && n.some((m) => same(m, (v.W * v.p) / 100)) && /\d\s*[-−+]\s*\$?\d/.test(text) ? 'put' : undefined },
    answer: unit(want) === '$' ? `$${answer}` : `${answer}${unit(want) === '%' ? '' : ' '}${unit(want)}`.trim(),
    facts: [
      ...(/^(off|up)$/.test(k) ? [[/subtract|take|minus|\badd\b/, 'A percent isn’t an amount of money yet. It’s a part of the old price, so work out how much that part is first.'] as [RegExp, string]] : []),
      [/\bunits?\b/, r.subject === 'Geometry' ? 'Multiply the units along with the numbers. Centimetres times centimetres are square centimetres.' : unit(want) && !/[$%]/.test(unit(want)) ? `The ${word(want)} is measured in ${unit(want)} here.` : 'Keep the kind of number the problem uses.'],
      [/why|half|square|multipl|divid/, r.why],
    ],
    asks: want,
    terms: [...(/^(off|up|part|grow|drop)$/.test(k) ? [[/%|percent/, 'Percent means out of every 100. One percent of an amount is that amount divided by 100.'] as [RegExp, string]] : []), ...(p.dia === undefined ? [] : [[/radius|\br\b/, 'The radius goes from the middle of the circle to its edge. Compare that with the distance the problem gives.'] as [RegExp, string]]), ...(/π/.test(r.rule) ? [[/\bpi\b|π/, 'π is a little more than 3.14. It says how many diameters fit around a circle.'] as [RegExp, string]] : []), ...all.map((l): [RegExp, string] => [new RegExp(`\\b${word(l)}\\b|\\b${l}\\b`), `${l} stands for the ${word(l)}${l === want ? ', which is what you are looking for' : ` here, and it is ${size(l)}`}.`])],
    moves,
    // 40 − 25 = 15 is a true sum, but the 25 was a percent and not dollars.
    bare: (w) => (/^(grow|drop)$/.test(k) && same(w, v.p / 100, 0.001) ? 'True. That’s the change as a decimal, and a percent counts out of 100.' : k === 'part' && want === 'p' && same(w, v.p / 100, 0.001) ? 'True. That’s the part as a decimal, and a percent counts out of 100.' : undefined),
    // 40 km/h is 11.1 m/s. The number alone does not say which one is meant.
    odd: (l) => {
      if (k !== 'speed' || !l.parts.some((q) => q.some((n) => isName(n, want)))) return
      const w = l.parts.flat().filter((n) => !isName(n, want)).map((n) => value(n, pi)).filter(Number.isFinite).pop()
      if (w === undefined) return
      const [du, tu] = [String(p.du ?? 'km'), String(p.tu ?? 'h')]
      const [far, long] = [{ km: 1000, m: 1, cm: 0.01, mi: 1609.344, ft: 0.3048 } as Record<string, number>, { h: 3600, min: 60, s: 1 } as Record<string, number>]
      if (!far[du] || !long[tu]) return
      const ways: [string, number][] =
        want === 't' ? Object.keys(long).map((b) => [b, (v.t * long[tu]) / long[b]])
        : want === 'd' ? (/^k?m$/.test(du) ? ['km', 'm'] : []).map((a) => [a, (v.d * far[du]) / far[a]])
        : [...Object.keys(long).filter((b) => b !== 's' || !/^(km|mi)$/.test(du)).map((b) => [du, b]), ...(/^k?m$/.test(du) ? [['km', 'h'], ['m', 's']] : [])].map(([a, b]) => [`${a}/${b}`, (((v.v * far[du]) / long[tu]) * long[b]) / far[a]])
      const hit = ways.find(([u, x]) => u !== unit(want) && !same(x, v[want], 0.004) && (same(w, x, 0.006) || rounds(String(w), x)))
      return hit && `That’s the ${word(want)} in ${hit[0]}. Write that unit behind it, or give it in ${unit(want)}.`
    },
    stray: (w) => (want === out ? r.slips.find(([f]) => same(w, f(v), 0.004))?.[1] : cause(w).trim()) || undefined,
    trap: (l) => (/^(off|up)$/.test(k) && !has(l, want) && (uses(l, v.p) || uses(l, v.p / 100) || uses(l, 1 + v.p / 100) || uses(l, 1 - v.p / 100)) && l.parts.some((q) => q.some((n) => !!wrongSum(value(n, pi)))) ? wrongSum(l.parts.flat().map((n) => value(n, pi)).find((w) => wrongSum(w))!) : undefined),
    wrong: (l, done = []) => {
      // A line that would be true for a usual wrong answer names that mistake.
      const usual = k === 'fall' && want !== out && !l.parts.some((q) => q.some((n) => isName(n, want))) && r.slips.find(([f]) => { const e = { ...v, [want]: f(v) }; return l.parts.some((q) => q.length > 1 && mentions(q, want) && q.every((n) => same(value(n, e), value(q[0], e), 0.004))) })?.[1]
      if (usual) return usual
      if (k === 'third') {
        const w = l.parts.flatMap((q) => (q.some((n) => isName(n, want)) ? q.filter((n) => !isName(n, want)).map((n) => value(n, pi)) : []))[0]
        if (Number.isFinite(w) && !wrongSum(w)) return `Add up all three: ${show(v.a)} + ${show(v.b)} + ${show(w)} is ${show(v.a + v.b + w)}, and it has to be 180.`
      }
      const said = l.parts.flat().filter((n) => !isName(n, want)).map((n) => value(n, pi))
      const about = l.parts.some((q) => q.some((n) => isName(n, want)))
      if (p.dia !== undefined && l.parts[0].some((n) => isName(n, 'r')) && said.some((w) => same(w, 2 * v.r))) return 'That’s the diameter, all the way across. The radius stops at the middle.'
      if (p.dia !== undefined && about && /d\s*(\^\s*2|²)/i.test(l.raw) && !/\/\s*4|\/\s*2/.test(l.raw)) return 'That squares the diameter. The rule uses the radius.'
      if (want === out && about && /\+/.test(l.raw) && /[²³]/.test(unit(want)) && known.length > 1 && said.some((w) => same(w, known.reduce((t, q) => t + v[q], 0)))) return `Adding lengths gives a length. ${/³/.test(unit(want)) ? 'A volume' : 'An area'} comes from multiplying.`
      if (k === 'speed' && want === 'd' && about && said.some((w) => same(w, v.d * 60, 0.004) || same(w, v.d * 3600, 0.004))) return `That counts the time in smaller units than the speed does. The time is ${show(v.t)} ${unit('t')}.`
      if (want === out && about) for (const [f, note] of r.slips) if (said.some((w) => same(w, f(v), 0.004))) return note
      if (want === out && p.dia !== undefined && said.some((w) => same(w, solve(k, out, { ...v, r: 2 * v.r }), 0.004))) return 'That uses the diameter where the rule needs the radius.'
      if (want !== out && about) {
        const w = said.find(Number.isFinite)
        if (w !== undefined && w > 0) return `Put it back into the rule. With ${want} = ${show(w)} the ${word(out)} would be ${show(solve(k, out, { ...v, [want]: w }))}, and it is ${show(v[out], 4)}.${cause(w)}`
      }
      if (done.includes('put') && about && l.parts.every((q) => q.every((n) => isName(n, want) || bare(n).k === 'num'))) return 'The rule and its numbers were right. Work the sum out again.'
      if (want === out && about) return `The rule doesn’t give that with ${known.map((q) => (q === 'r' && p.dia !== undefined ? `a diameter of ${show(Number(p.dia))}` : show(v[q]))).join(' and ')} in it. Write the rule with the numbers in it first.`
      const other = known.find((q) => l.parts.some((s) => s.some((n) => isName(n, q)) && s.some(isPlain)))
      if (other === 'r' && p.dia !== undefined) return `The diameter is ${show(Number(p.dia))} ${unit('r')}, all the way across. How far is it from the middle to the edge?`
      if (other) return `The problem gives the ${word(other)} as ${show(v[other])}.`
    },
  }
}

function figure(k: string, v: Env, name: (l: string) => string): Page['figure'] {
  if (k === 'tri') return { kind: 'shape', pts: [[0, 0], [v.b, 0], [v.b * 0.34, v.h]], inner: [[v.b * 0.34, v.h], [v.b * 0.34, 0]], labels: [[[v.b / 2, 0], name('b'), 0, 24], [[v.b * 0.34, v.h * 0.42], name('h'), 20, 0]] }
  if (k === 'rect' || k === 'per') return { kind: 'shape', pts: [[0, 0], [v.l, 0], [v.l, v.w], [0, v.w]], labels: [[[v.l / 2, 0], name('l'), 0, 24], [[v.l, v.w / 2], name('w'), 24, 0]] }
  if (k === 'trap') return { kind: 'shape', pts: [[0, 0], [v.b, 0], [v.a + (v.b - v.a) * 0.3, v.h], [(v.b - v.a) * 0.3, v.h]], inner: [[(v.b - v.a) * 0.3, v.h], [(v.b - v.a) * 0.3, 0]], labels: [[[v.b / 2, 0], name('b'), 0, 24], [[(v.b - v.a) * 0.3 + v.a / 2, v.h], name('a'), 0, -20], [[(v.b - v.a) * 0.3, v.h * 0.5], name('h'), 20, 0]] }
  if (k === 'circle' || k === 'round') return { kind: 'shape', pts: [[-v.r, -v.r], [v.r, v.r]] as Pt[], round: v.r, inner: [[0, 0], [v.r, 0]], labels: [[[v.r / 2, 0], name('r'), 0, -18]] }
}
