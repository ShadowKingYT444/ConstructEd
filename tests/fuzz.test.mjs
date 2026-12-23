import { equationRef } from '../src/bring.ts'
// True lines, built by rearranging the real values, must never be called false. False ones must never pass.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build, fresh, starters } from '../src/pages.ts'
import { judgeLine } from '../src/check.ts'
import { value } from '../src/math.ts'
const want = (p, line, ok) => {
  const m = judgeLine(p, line)
  assert.ok(
    ok ? m.status === 'ok' || m.status === 'work' : m.status === 'no',
    `${p.prompt} | ${line} should be ${ok ? 'true' : 'false'}, got ${m.status} ${m.note}`,
  )
}
const r = (v, d = 2) => Number(v.toFixed(d))
for (const s of starters)
  test(`${s.family}: 120 problems, no wrong verdict`, () => {
    for (let k = 0; k < 120; k++) {
      const p = build(k ? fresh(s, k) : s),
        q = p.ref.p,
        e = p.cases[0][0]
      if (s.family === 'triangle') {
        const h = e.h
        want(p, `${q.s}^2 - ${q.b / 2}^2 = h^2`, 1)
        want(p, `h = sqrt(${q.s ** 2} - ${(q.b / 2) ** 2}) = ${h}`, 1)
        want(p, `A = ${q.b}*${h}/2 = ${(q.b * h) / 2}`, 1)
        want(p, `h = ${h + 1}`, 0)
        want(p, `A = ${q.b * h}`, 0)
        want(p, `h^2 + ${q.b}^2 = ${q.s}^2`, 0)
      }
      if (s.family === 'launch') {
        const vy = e.y
        want(p, `${r(vy)} - 9.8t = 0`, 1)
        want(p, `t = ${r((2 * vy) / 9.8)}`, 1)
        want(p, `t = 2*${vy.toFixed(1)}/9.8 = ${((2 * vy) / 9.8).toFixed(2)}`, 1)
        want(p, `t = ${r(((2 * vy) / 9.8) * 1.1)}`, 0)
        if (Math.abs(q.angle - 45) > 3) want(p, `vy = ${q.v} cos ${q.angle}`, 0)
      }
      if (s.family === 'tangent') {
        const m = e.m
        want(p, `y = ${m}x + ${e.i}`, 1)
        want(p, `y = ${m}x + ${e.i + 1}`, 0)
        want(p, `f'(x) = ${2 * q.a}x + ${q.b}`, 1)
        want(p, `m = ${m + 1}`, 0)
      }
      if (s.family === 'ladder') {
        want(p, `h = ${r(e.h)}`, 1)
        want(p, `h = ${r(e.h * 1.05)}`, 0)
        want(p, `sin ${q.angle} = ${r(Math.sin((q.angle * Math.PI) / 180), 3)}`, 1)
        want(p, `cos ${q.angle} = ${r(Math.cos((q.angle * Math.PI) / 180), 3)}`, 1)
      }
      if (s.family === 'linear') {
        want(p, `x = ${e.x}`, 1)
        want(p, `x = ${e.x + 1}`, 0)
        want(p, `${e.x} + 4 = ${e.x + 4}`, 1)
        want(p, `2x = ${2 * e.x}`, 1)
        want(p, `2x = ${2 * e.x + 1}`, 0)
      }
      if (s.family === 'quadratic') {
        const [a, b] = p.cases.map((c) => c[0].x)
        want(p, `x = ${a} or x = ${b}`, 1)
        want(p, `(x - ${a})(x - ${b}) = 0`, 1)
        want(p, `x = ${a} or x = ${b + 1}`, 0)
        if (a !== -b) want(p, `(x + ${a})(x + ${b}) = 0`, 0)
        want(p, `x^2 = ${a + b}x - ${a * b}`, 1)
      }
      if (s.family === 'percent') {
        const w = e.p,
          k1 = q.after / w
        want(p, `p = ${r(w)}`, 1)
        want(p, `${r(k1 * 100)}% of p = ${q.after}`, 1)
        want(p, `1% = ${r(w / 100, 4)}`, 1)
        want(p, `${q.after} / ${r(k1, 4)} = ${r(w)}`, 1)
        want(p, `${q.after} ${q.dir === 'up' ? '-' : '+'} ${q.rate}% = p`, 0)
        want(p, `p = ${r(q.after * k1)}`, 0)
        want(p, `100% + ${q.rate}% = ${100 + q.rate}%`, 1)
      }
    }
  })

const homework = ['x/3 + 2 = 7', '(x + 1)/2 = 4', '6 = 2(n + 1)', '(x+1)(x+2) = 0', 'x^2 + 4x + 1 = 0', '2x = 11', 'x^2 = 49', 'x/2 + x/3 = 10'].map((t) => equationRef(t).ref)
for (const s of [...starters, ...homework])
  test(`${build(s).prompt.slice(0, 50)}: the tutor's lines are true on 120 new problems, and each takes its own step`, () => {
    for (let k = 0; k < 120; k++) {
      const p = build(k ? fresh(s, k) : s)
      const seen = []
      for (const m of p.moves.filter((x) => x.ink !== 'draw')) {
        const r = judgeLine(p, m.ink, [], seen)
        assert.equal(`${r.status}:${r.move}`, `ok:${m.id}`, `${p.prompt} | ${m.ink} | ${r.note}`)
        seen.push(m.ink)
      }
      assert.doesNotMatch(JSON.stringify([p.prompt, p.answer, p.moves]), /NaN|undefined|Infinity|\d\.\d{4,}/, p.prompt)
    }
  })
test('pairs of equations and right triangles: 200 problems, no wrong verdict', () => {
  for (let k = 0; k < 200; k++) {
    const two = build(fresh(starters.find((s) => s.family === 'system'), k))
    const { x, y } = two.cases[0][0]
    want(two, `x = ${x}, y = ${y}`, 1)
    want(two, `x = ${x}, y = ${y + 1}`, 0)
    want(two, `x = ${x + 2}`, 0)
    want(two, `x + y = ${x + y}`, 1)
    want(two, `3x - 2y = ${3 * x - 2 * y + 1}`, 0)
    const side = build(fresh(starters.find((s) => s.family === 'right'), k))
    const { a, b, c } = side.ref.p
    const v = side.cases[0][0].x
    want(side, c ? `x^2 = ${c}^2 - ${a}^2` : `x^2 = ${a ** 2} + ${b ** 2}`, 1)
    want(side, c ? `x^2 = ${c}^2 + ${a}^2` : `x^2 + ${a}^2 = ${b}^2`, 0)
    want(side, `x = ${v}`, 1)
    want(side, `x = ${v * v}`, 0)
    want(side, `x = ${a + (b ?? c)}`, 0)
  }
})

test('a line from another problem, or with one number changed, never pays a step back', () => {
  let tried = 0
  for (const s of starters)
    for (let k = 1; k < 120; k++) {
      const [p, q] = [build(fresh(s, k)), build(fresh(s, k + 1))]
      const done = []
      p.moves.forEach((own, i) => {
        const near = own.ink.replace(/\d+(\.\d+)?(?!.*\d)/, (d) => String(Number(d) + 1))
        for (const line of [q.moves[i]?.ink, near]) {
          if (!line || line === 'draw' || line === own.ink) continue
          tried++
          const m = judgeLine(p, line, done)
          // A line that happens to be true here as well is not a wrong line.
          if (m.status === 'ok') assert.equal(judgeLine(p, own.ink, done).status, 'ok')
          if (m.status === 'ok') assert.ok(m.line.parts.every((x) => p.cases.some((c) => c.every((e) => x.slice(1).every((n, j) => Math.abs(value(n, e) - value(x[j], e)) <= 0.012 * Math.max(1, Math.abs(value(n, e))))))) || p.ref.family === 'inequality', `${p.prompt} | ${line}`)
        }
        done.push(own.id)
      })
    }
  assert.ok(tried > 5000, `${tried} lines`)
})
