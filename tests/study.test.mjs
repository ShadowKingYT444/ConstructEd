import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  makeSession,
  logHelp,
  submit,
  evidence,
  prioritize,
  chooseCourse,
  buildPlan,
  initial,
  current,
  setTask,
} from '../src/study.ts'
import { problemFor, courses } from '../src/curriculum.ts'

const physics = courses[0]
const date = new Date(2026, 11, 22, 10).getTime()
const correct = (task) => problemFor('physics', task.skill, task.variant).correct

test('a supplied decision becomes a new problem even after an early exit', () => {
  const state = initial(date)
  const original = current(state).tasks[0]
  const session = setTask(current(state), logHelp(original, 'hint', 'Try a triangle.'))
  const queue = evidence([session], 'physics', date)
  assert.equal(queue[0].status, 'retry')
  assert.equal(queue[0].reason, 'Try a triangle.')
  const solo = makeSession('physics', 'solo', [0], [session], date)
  assert.notEqual(solo.tasks[0].variant, original.variant)
  assert.deepEqual(solo.tasks[0].help, [])
  assert.throws(() => logHelp(solo.tasks[0], 'hint', 'Not allowed'))
})
test('correct after help remains assisted until a fresh correct attempt, with a one-day return', () => {
  const s = current(initial(date))
  const t = logHelp(s.tasks[0], 'step', 'Use sine')
  const guided = setTask(s, submit(t, correct(t), date))
  assert.equal(evidence([guided], 'physics', date)[0].status, 'retry')
  const solo = makeSession('physics', 'solo', [0], [guided], date)
  const clean = setTask(solo, submit(solo.tasks[0], correct(solo.tasks[0]), date))
  assert.equal(evidence([clean, guided], 'physics', date)[0].status, 'solo')
  assert.equal(evidence([clean, guided], 'physics', date + 86400000)[0].status, 'due')
  assert.throws(() => submit(clean.tasks[0], 1, date))
})
test('a wrong solo answer remains in the queue and a blank new session does not erase it', () => {
  const s = makeSession('physics', 'solo', [3], [], date)
  const attempted = setTask(s, submit(s.tasks[0], (correct(s.tasks[0]) + 1) % 4, date))
  const list = [current(initial(date)), attempted]
  assert.equal(evidence(list, 'physics', date)[3].status, 'retry')
  assert.equal(prioritize(physics, list, date)[0], 3)
})
test('planning matches a goal to available topics, with prerequisites', () => {
  assert.equal(chooseCourse('practice derivatives and tangent lines', 'physics'), 'calculus')
  assert.equal(chooseCourse('new test tomorrow', 'physics'), 'physics')
  assert.deepEqual(buildPlan(physics, 'velocity components', [], date), [0])
  assert.ok(buildPlan(physics, 'horizontal range', [], date).includes(3))
  assert.equal(buildPlan(physics, 'review everything', [], date).length, 4)
})

test('numeric solo grading accepts precision, separates arbitrary wrong answers and avoids formulas', async () => {
  const { numericKey, submitNumber } = await import('../src/study.ts')
  const task = makeSession('physics', 'solo', [0], [], date).tasks[0]
  const p = problemFor('physics', 0, task.variant)
  assert.deepEqual(numericKey({ ...task, solo: false }, p), null)
  assert.equal(numericKey(task, p).unit, 'm/s')
  assert.equal(submitNumber(task, p, '11.47153', date).answer, p.correct)
  assert.equal(submitNumber(task, p, '125', date).answer, -1)
  assert.equal(submitNumber(task, p, '0', date).written, '0')
  assert.throws(() => submitNumber(task, p, '', date))
  assert.equal(numericKey(task, problemFor('calculus', 0, 0)), null)
})

test('tutor proposes a focused quiz without leaking answers or changing the current session', async () => {
  const { propose } = await import('../src/study.ts')
  const s = current(initial(date))
  const guided = setTask(s, logHelp(s.tasks[0], 'step', 'Use sine'))
  const review = propose('Quiz me on what I missed', physics, [guided], date)
  assert.deepEqual(review.skills, [0])
  assert.equal(review.mode, 'solo')
  const switchPlan = propose('Help me study tangent lines', physics, [guided], date)
  assert.equal(switchPlan.id, 'calculus')
  assert.deepEqual(switchPlan.skills, [0, 1, 2])
  assert.equal(switchPlan.mode, 'guided')
  assert.deepEqual(propose('Test me on maximum height', physics, [guided], date).skills, [2])
  assert.equal(propose('Why use sine with this angle?', physics, [guided], date), null)
  assert.equal(guided.ended, null)
})
