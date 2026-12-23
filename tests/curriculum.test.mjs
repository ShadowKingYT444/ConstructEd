import assert from 'node:assert/strict'
import test from 'node:test'
import { courses, problemFor, decisionLabel, nextVariant } from '../src/curriculum.ts'

test('course plans have stable IDs with prerequisites earlier in their own plan', () => {
  assert.deepEqual(
    courses.map((c) => c.id),
    ['physics', 'calculus', 'algebra'],
  )
  const ids = new Set()
  for (const { skills } of courses) {
    assert.equal(skills.length, 4)
    const earlier = new Set()
    for (const skill of skills) {
      assert.ok(!ids.has(skill.id))
      assert.ok(skill.requires.every((id) => earlier.has(id)))
      for (const key of ['goal', 'concept', 'formula', 'title']) assert.ok(skill[key].length)
      earlier.add(skill.id)
      ids.add(skill.id)
    }
  }
})

test('each skill has 12 distinct, repeatable problems with aligned feedback', () => {
  for (const { id, skills } of courses) {
    for (const i of skills.keys()) {
      const prompts = new Set()
      const positions = new Set()
      for (let v = 0; v < 12; v++) {
        const p = problemFor(id, i, v)
        assert.deepEqual(p, problemFor(id, i, v))
        assert.equal(p.choices.length, 4)
        assert.equal(new Set(p.choices).size, 4, p.prompt)
        assert.equal(p.why.length, 4)
        assert.ok(p.choices[p.correct])
        assert.ok(
          p.choices.every((choice) => choice.length <= 27),
          p.prompt,
        )
        assert.ok(
          [p.prompt, p.solution, p.hint, p.step, ...p.why].every(
            (text) => text.length && !/NaN|undefined|Infinity/.test(text),
          ),
        )
        positions.add(p.correct)
        prompts.add(p.prompt)
      }
      assert.equal(prompts.size, 12)
      assert.equal(positions.size, 4)
    }
  }
})

test('numerical launch answers match the visual trajectory', () => {
  const first = problemFor('physics', 0, 0)
  assert.deepEqual(first.visual, { speed: 20, angle: 35, g: 9.8 })
  assert.equal(first.choices[first.correct], '11.5 m/s')
  for (let v = 0; v < 12; v++) {
    const { speed, angle, g } = problemFor('physics', 0, v).visual
    const vy = speed * Math.sin((angle * Math.PI) / 180)
    const vx = speed * Math.cos((angle * Math.PI) / 180)
    const mode = Math.floor(v / 3)
    const expected = [
      [vy, vx, -vy, null],
      [(2 * vy) / g, vy / g, null, vy / g],
      [(vy * vy) / (2 * g), vy, null, null],
      [(2 * vx * vy) / g, (vx * vy) / g, 90 - angle, null],
    ]
    for (const [i, row] of expected.entries()) {
      const p = problemFor('physics', i, v)
      assert.deepEqual(p.visual, { speed, angle, g })
      if (row[mode] === null) continue
      const actual = parseFloat(p.choices[p.correct].replace('−', '-'))
      assert.ok(Math.abs(actual - row[mode]) <= 0.051, p.prompt)
    }
  }
})

test('quadratic visuals agree with calculated vertices, zeros, derivatives and tangents', () => {
  for (let v = 0; v < 12; v++) {
    const { a, b, c, x } = problemFor('calculus', 0, v).visual
    const h = -b / (2 * a)
    const value = (t) => a * t * t + b * t + c
    const radius = Math.sqrt(-value(h) / a)
    assert.equal(value(h - radius), 0)
    assert.equal(value(h + radius), 0)
    const slope = 2 * a * x + b
    const answer = (course, skill) => {
      const p = problemFor(course, skill, v)
      assert.deepEqual(p.visual, { a, b, c, x })
      return p.choices[p.correct].replaceAll('−', '-')
    }
    if (Math.floor(v / 3) === 0) {
      assert.equal(answer('algebra', 2), '(' + h + ', ' + value(h) + ')')
      assert.equal(Number(answer('calculus', 1)), slope)
    } else if (Math.floor(v / 3) === 1) {
      assert.equal(Number(answer('calculus', 2)), value(x) - slope * x)
    } else if (Math.floor(v / 3) === 2) {
      assert.equal(value(Number(answer('algebra', 3))), 0)
    } else {
      assert.equal(Number(answer('calculus', 2)), value(x) + slope)
      assert.equal(Number(answer('calculus', 3)), value(h))
    }
  }
})

test('assisted retries keep the decision and change the item, new guided work rotates the decision', () => {
  for (const { id, skills } of courses) {
    for (const i of skills.keys()) {
      for (let v = 0; v < 12; v++) {
        const retry = nextVariant(v, true)
        const fresh = nextVariant(v, false)
        assert.notEqual(problemFor(id, i, retry).prompt, problemFor(id, i, v).prompt)
        assert.equal(decisionLabel(id, i, retry), decisionLabel(id, i, v))
        assert.notEqual(decisionLabel(id, i, fresh), decisionLabel(id, i, v))
        assert.equal(nextVariant(nextVariant(retry, true), true), v)
        assert.equal(fresh, (Math.floor(v / 3) * 3 + 3) % 12)
      }
    }
  }
})
