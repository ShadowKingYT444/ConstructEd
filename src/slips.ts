// The usual slips with brackets, each made on purpose, so a wrong line can be matched to the slip that
// gives exactly that line.
import { bare, mentions, show, value } from './math.ts'
import type { Node } from './math.ts'
import { isSum } from './whole.ts'

const bin = (op: '+' | '-' | '*' | '^', a: Node, b: Node): Node => ({ k: 'bin', op, a, b, s: op })
const reach = 'What stands in front of a bracket has to multiply every term inside it.'
const minus = 'The minus in front of the bracket changes the sign of every term inside it.'
const corners = 'Every term of one bracket has to meet every term of the other. That makes four products, and two of them are missing.'
const square = 'Squaring a bracket means the bracket times itself, so there is a middle term too.'

/** The problem again with one slip in it, for every place where that slip can happen. */
export function bends(n: Node): [string, Node][] {
  if (n.k === 'par' || n.k === 'unit' || n.k === 'neg') {
    const s = bare(n.a)
    const inside = bends(n.a).map(([t, m]): [string, Node] => [t, { ...n, a: m }])
    return n.k === 'neg' && isSum(s) ? [[minus, bin(s.op as '+', { k: 'neg', a: s.a }, s.b)], ...inside] : inside
  }
  if (n.k !== 'bin') return []
  const out: [string, Node][] = [...bends(n.a).map(([t, m]): [string, Node] => [t, { ...n, a: m }]), ...bends(n.b).map(([t, m]): [string, Node] => [t, { ...n, b: m }])]
  const [a, b] = [bare(n.a), bare(n.b)]
  if (n.op === '*') {
    const [k, s] = isSum(b) ? [a, b] : [b, a]
    if (isSum(a) && isSum(b)) {
      const sign = (a.op === '-') !== (b.op === '-') ? '-' : '+'
      out.push([corners, bin(sign, bin('*', a.a, b.a), bin('*', a.b, b.b))], [corners, bin('+', bin('*', a.a, b.a), bin('*', a.b, b.b))], [corners, bin('-', bin('*', a.a, b.a), bin('*', a.b, b.b))])
    } else if (isSum(s)) {
      out.push([reach, bin(s.op as '+', bin('*', k, s.a), s.b)])
      const v = mentions([k], 'x') ? NaN : value(k, {})
      if (v < 0) out.push([minus, bin(s.op as '+', bin('*', k, s.a), bin('*', { k: 'neg', a: k }, s.b))])
    }
  }
  if (n.op === '^' && isSum(a) && !mentions([b], 'x') && value(b, {}) === 2) for (const op of ['+', '-'] as const) out.push([square, bin(op, bin('^', a.a, b), bin('^', a.b, b))])
  if (n.op === '-' && isSum(b)) out.push([minus, bin(b.op as '+', bin('-', n.a, b.a), b.b)])
  if ((n.op === '-' || n.op === '+') && b.k === 'bin' && b.op === '*') {
    const [k, s] = isSum(bare(b.b)) ? [b.a, bare(b.b)] : [b.b, bare(b.a)]
    if (isSum(s) && !isSum(bare(k))) {
      if (n.op === '-') out.push([minus, bin(s.op as '+', bin('-', n.a, bin('*', k, s.a)), bin('*', k, s.b))])
      if (!mentions([a, k], 'x') && !isSum(a)) out.push([`Multiplying comes before ${n.op === '+' ? 'adding' : 'subtracting'}. The ${show(value(k, {}))} belongs to the bracket, so it cannot be joined with the ${show(value(a, {}))} first.`, bin('*', bin(n.op, n.a, k), s)])
    }
  }
  return out
}
