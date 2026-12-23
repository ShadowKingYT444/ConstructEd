import type { Page } from './pages.ts'

/**
 * The same problem in another setting. A step that was paid back once comes back like this,
 * because knowing it on the same kind of question is not yet knowing it.
 */
export function story(page: Page, seed: number): string | undefined {
  const { family, p } = page.ref
  const pick = (...all: string[]) => all[Math.abs(seed) % all.length]
  const n = (k: string) => String(p[k]).replace('-', '−')
  const unit = page.prompt.match(/\d (mm|cm|m|km|in|ft)\b/)?.[1]
  const small = /^(mm|cm|in)$/.test(unit ?? '')
  const math = (t: string) => t.replace(/-/g, '−')
  if (family === 'triangle' && unit)
    return pick(
      `A paper sail has two edges of ${n('s')} ${unit}. The bottom edge is ${n('b')} ${unit}. How much paper is in it?`,
      `A flag is a triangle with sides of ${n('b')} ${unit}, ${n('s')} ${unit} and ${n('s')} ${unit}. One face gets painted. How big is the painted part?`,
    )
  if (family === 'right' && unit)
    return p.c !== undefined
      ? pick(
          `A straight ${small ? 'thread' : 'wire'} runs from the top of a ${small ? 'candle to the table' : 'mast to the ground'}. It is ${n('c')} ${unit} long and lands ${n('a')} ${unit} from the foot of the ${small ? 'candle' : 'mast'}. How tall is the ${small ? 'candle' : 'mast'}? Call it x.`,
          `A screen is ${n('c')} ${unit} from corner to corner and ${n('a')} ${unit} high. How wide is it? Call it x.`,
        )
      : pick(
          `${small ? 'An ant' : 'A walker'} goes ${n('a')} ${unit} east and then ${n('b')} ${unit} north. How far is that from the start in a straight line? Call it x.`,
          `A screen is ${n('a')} ${unit} high and ${n('b')} ${unit} wide. How long is it from corner to corner? Call it x.`,
        )
  if (family === 'ladder' && p.want === 'top' && unit)
    return pick(
      `A kite string is ${n('length')} ${unit} long and pulled tight. It makes an angle of ${n('angle')}° with the ground. How high is the kite? Call that h.`,
      `A straight slide is ${n('length')} ${unit} long and makes an angle of ${n('angle')}° with the ground. How high is its top? Call that h.`,
    )
  if (family === 'launch') return `You kick a football off the grass at ${n('v')} m/s, ${n('angle')}° above the ground. How long until it lands on the grass again? Use g = 9.8 m/s² and ignore drag.`
  if (family === 'percent')
    return p.dir === 'up'
      ? `Prices went up by ${n('rate')}%. A bus ticket is $${n('after')} now. What did it cost before? Call it p.`
      : pick(`Your card gives you ${n('rate')}% off, and you paid $${n('after')} for shoes. What does the price tag say? Call it p.`, `Everything in a shop is ${n('rate')}% cheaper today. A lamp is $${n('after')} today. What is it on a normal day? Call it p.`)
  if (family === 'expand') {
    const sides = String(p.e).match(/^\((x [+-] \d+)\)\((x [+-] \d+)\)$/)
    return sides ? `A rectangle is ${math(sides[1])} long and ${math(sides[2])} wide. Write its area without brackets.` : undefined
  }
  if (family === 'factor' && [p.a, p.b, p.c].every((v) => Number(v) > 0)) return `${page.prompt.replace(/^Factor (.*)\.$/, 'The area of a rectangle is $1.')} Its two sides are brackets with an x in them. What are they?`
  if (family === 'slope' && /y = mx/.test(page.prompt)) {
    const [x1, y1, x2, y2] = [p.x1, p.y1, p.x2, p.y2].map(Number)
    const [a, ya, b, yb] = x1 < x2 ? [x1, y1, x2, y2] : [x2, y2, x1, y1]
    if ([a, ya, b, yb].some((v) => v < 0 || !Number.isInteger(v)) || a === 0 || ya === yb) return
    const hours = (v: number) => `${v} ${v === 1 ? 'hour' : 'hours'}`
    return yb > ya
      ? `Rain falls steadily into a bucket. The water is ${ya} cm deep after ${hours(a)} and ${yb} cm deep after ${hours(b)}. Write the depth y after x hours as y = mx + b.`
      : `A candle burns steadily. It is ${ya} cm tall after ${hours(a)} and ${yb} cm tall after ${hours(b)}. Write the height y after x hours as y = mx + b.`
  }
  if (family === 'fraction') {
    const [a, b, c, d] = [p.a, p.b, p.c, p.d].map(Number)
    if ([a, b, c, d].some((v) => v <= 0)) return
    const [u, w] = [`${a}/${b}`, `${c}/${d}`]
    if (p.op === '+') return `You pour ${u} of a litre of milk and ${w} of a litre of water into one jug. How many litres are in it?`
    if (p.op === '-') return a / b > c / d ? `A jug holds ${u} of a litre. You drink ${w} of a litre. How many litres are left?` : undefined
    if (p.op === '*') return `A garden bed is ${u} of a metre long and ${w} of a metre wide. How many square metres is it?`
    return `You paint ${u} of a wall in ${w} of an hour. How much wall is that in one hour?`
  }
  if (family === 'formula') {
    if (p.k === 'off' && p.W !== undefined && p.p !== undefined) return `The price tag says $${n('W')}. At the till they take ${n('p')}% off. How much do you pay?`
    if (p.k === 'up' && p.W !== undefined && p.p !== undefined) return `A meal costs $${n('W')}, and you add ${n('p')}% on top as a tip. How much do you pay?`
    if (p.k === 'circle' && unit && p.dia !== undefined) return `A round lid is ${n('dia')} ${unit} across. How much does it cover?`
    if (p.k === 'circle' && unit && p.r !== undefined) return `You open a compass to ${n('r')} ${unit} and draw a circle. How big is the space inside it?`
    const trip = page.prompt.match(/distance of ([\d.,]+ \w+) and a time of ([\d.,]+ \w+)/)
    if (p.k === 'speed' && trip) return `A train goes ${trip[1]} in ${trip[2]} without a stop. How fast is it on average?`
  }
}
