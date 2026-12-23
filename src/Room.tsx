import { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  CornerDownRight,
  Eraser,
  Eye,
  EyeOff,
  Lightbulb,
  LockKeyhole,
  PanelRightClose,
  SendHorizontal,
  Sparkles,
  Target,
  X,
  Zap,
  CheckCheck,
  Paperclip,
} from 'lucide-react'
import { type Course, type Problem, problemFor, decisionLabel } from './curriculum'
import {
  type Session,
  type Task,
  type Message,
  type Help,
  logHelp,
  submit,
  isRight,
  numericKey,
  readNumber,
  submitNumber,
} from './study'
import { propose, courseOf, type Proposal } from './study'
import type { Start } from './Overview'
import { Lab } from './Lab'

export type Runtime = { available: boolean; provider: 'ollama' | 'openai' | 'offline'; model: string }
type Fields = {
  course: Course
  session: Session
  task: Task
  problem: Problem
  update: (task: Task) => void
}
export function Orb() {
  return (
    <span className="orb" aria-hidden="true">
      <svg viewBox="0 0 40 40">
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse
            key={i}
            cx="20"
            cy="20"
            rx="17.7"
            ry={5 + i * 0.54}
            transform={`rotate(${i * 9 + 5} 20 20)`}
            fill="none"
            stroke={i % 2 ? '#e8ceff' : '#ccdcff'}
            strokeWidth=".7"
            opacity={0.36 + i * 0.025}
          />
        ))}
      </svg>
    </span>
  )
}

export function Room({
  course,
  session,
  task,
  problem: p,
  update,
  advance,
  help,
  openTutor,
}: Fields & { advance: () => void; help: (kind: Help['kind']) => void; openTutor: () => void }) {
  const done = task.completed !== null
  const right = isRight(course.id, task)
  const numeric = numericKey(task, p)

  const typed = task.written ?? ''
  const end = session.tasks.every((t) => t.completed !== null)
  const [showHelp, setShowHelp] = useState(true)
  const [lift, setLift] = useState(false)
  useEffect(() => {
    setLift(false)
    setShowHelp(true)
  }, [task.help.length])
  const result = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (done || task.help.length)
      result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [done, task.help.length])
  const choose = (i: number) => {
    if (!done && !numeric) update({ ...task, selected: i })
  }
  function check() {
    if (done) return
    if (numeric) {
      if (readNumber(typed) !== null) update(submitNumber(task, p, typed))
    } else if (task.selected !== null) update(submit(task, task.selected))
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        document.querySelector('dialog, .expanded, .drawer-shade') ||
        !(e.target instanceof HTMLElement) ||
        e.target.closest('input,textarea,select,[contenteditable]')
      )
        return
      if (/^[a-d]$/i.test(e.key)) choose(e.key.toUpperCase().charCodeAt(0) - 65)
      if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault()
        if (done) advance()
        else check()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  return (
    <article className="room">
      <div className="heading">
        <div>
          <div className="eyebrow">
            <span className="violet">{task.solo ? 'Solo check' : 'Guided practice'}</span>
            <i />
            Question {session.cursor + 1} of {session.tasks.length}
          </div>
          <h1>{course.topic}</h1>
        </div>
        <button
          className={'square ' + (task.flagged ? 'saved' : '')}
          aria-pressed={task.flagged}
          aria-label={task.flagged ? 'Remove from review' : 'Save for review'}
          title={task.flagged ? 'Remove from review' : 'Save for review'}
          onClick={() => update({ ...task, flagged: !task.flagged })}
        >
          <Bookmark fill={task.flagged ? 'currentColor' : 'none'} />
        </button>
      </div>
      <Lab
        visual={p.visual}
        calculus={course.id === 'calculus'}
        skill={task.skill}
        lift={lift}
        setLift={setLift}
        assisted={task.help.length > 0}
        conceal={!done && (task.solo || (course.id === 'physics' && task.skill === 1))}
      />
      <div className="question">
        <h2>{p.prompt}</h2>
        {numeric ? (
          <div className="numeric">
            <label htmlFor="number">
              Your answer
              {numeric.digits
                ? ' · Round to ' + numeric.digits + ' decimal place' + (numeric.digits === 1 ? '' : 's')
                : ''}
            </label>
            <div className="inline">
              <input
                id="number"
                inputMode="decimal"
                autoComplete="off"
                maxLength={25}
                value={done ? task.written : typed}
                readOnly={done}
                placeholder="Enter a number"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') check()
                }}
                onChange={(e) => update({ ...task, written: e.target.value })}
              />
              {numeric.unit}
            </div>
            {typed && readNumber(typed) === null && <small>Enter a number without units.</small>}
          </div>
        ) : (
          <div className="choices" role="group" aria-label="Answer choices">
            {p.choices.map((c, i) => (
              <button
                key={i}
                className={
                  'choice ' +
                  (done
                    ? i === p.correct
                      ? 'correct'
                      : i === task.answer
                        ? 'incorrect'
                        : ''
                    : task.selected === i
                      ? 'picked'
                      : '')
                }
                aria-pressed={task.selected === i}
                aria-disabled={done}
                onClick={() => choose(i)}
              >
                <span className="letter">{'ABCD'[i]}</span>
                <span>{c}</span>
                {done && i === p.correct ? <Check /> : done && i === task.answer ? <X /> : null}
              </button>
            ))}
          </div>
        )}
        {done ? (
          <div className={'feedback ' + (right ? 'good' : '')} role="status">
            <strong>
              {right ? <CheckCircle2 /> : <CornerDownRight />}
              {right
                ? task.help.length
                  ? 'Correct with help'
                  : 'Correct on your own'
                : 'Let’s look at that step'}
            </strong>
            {!right && <p>{p.why[task.answer!] ?? 'Check the setup and round only the final value.'}</p>}
            <p>{p.solution}</p>
            {(task.help.length > 0 || !right || task.flagged) && (
              <small>
                <Target /> Added to solo practice
              </small>
            )}
          </div>
        ) : task.help.length > 0 && !lift ? (
          <div className="hint">
            <button className="inline" onClick={() => setShowHelp(!showHelp)}>
              <Sparkles />
              Tutor ink{showHelp ? <ChevronUp /> : <ChevronDown />}
            </button>
            {showHelp && <p>{task.help.at(-1)?.text}</p>}
          </div>
        ) : null}
        <div className="answer-actions" ref={result}>
          {done ? (
            <button className="inline help" onClick={openTutor}>
              <CircleHelp />
              Ask Ink
            </button>
          ) : task.solo ? (
            <span className="muted inline">
              <LockKeyhole />
              Without hints
            </span>
          ) : (
            <button
              className="inline help"
              onClick={() => {
                setShowHelp(true)
                if (task.help.some((h) => h.kind === 'step')) openTutor()
                else help(task.help.length ? 'step' : 'hint')
              }}
            >
              <Lightbulb />
              {!task.help.length
                ? 'Get a hint'
                : task.help.some((h) => h.kind === 'step')
                  ? 'Ask Ink'
                  : 'Show next step'}
            </button>
          )}
          <button
            className="primary"
            disabled={!done && (numeric ? readNumber(typed) === null : task.selected === null)}
            onClick={done ? advance : check}
          >
            {done ? (end ? 'Finish session' : 'Next question') : 'Check answer'} <ArrowRight />
          </button>
        </div>
      </div>
    </article>
  )
}

export function contribution(t: Task, p: Problem, course: Course, kind: Help['kind']) {
  const skill = course.skills[t.skill]
  return kind === 'concept'
    ? skill.concept
    : kind === 'step'
      ? p.step
      : kind === 'hint'
        ? p.hint
        : skill.formula
}
export function helpWith(t: Task, kind: Help['kind'], reply: string, question: string): Task {
  const next = t.completed !== null ? t : logHelp(t, kind, reply)
  return {
    ...next,
    messages: [
      ...next.messages,
      { role: 'user' as const, content: question },
      { role: 'assistant' as const, content: reply },
    ].slice(-24),
  }
}

function Plan({
  course,
  session,
  jump,
}: {
  course: Course
  session: Session
  jump: (i: number) => void
}) {
  const count = session.tasks.filter((t) => t.completed !== null).length
  return (
    <div className="mini-plan">
      <div className="inline plan-heading">
        <span>Session plan</span>
        <span>
          {count} / {session.tasks.length}
        </span>
      </div>
      {session.tasks.map((task, i) => (
        <button
          key={i}
          onClick={() => jump(i)}
          className={
            'step ' +
            (i === session.cursor ? 'active ' : '') +
            (task.completed !== null ? 'complete' : '')
          }
        >
          <span className="node">
            {task.completed !== null ? <Check /> : i === session.cursor ? <b /> : null}
          </span>
          <span>{course.skills[task.skill].title}</span>
          {task.completed !== null && (task.help.length > 0 || !isRight(course.id, task)) ? (
            <Target />
          ) : null}
        </button>
      ))}
    </div>
  )
}

export function Tutor({
  course,
  session,
  task,
  problem: p,
  update,
  jump,
  close,
  runtime,
  openPlan,
  wasHelped,
  history,
  start,
}: Fields & {
  start: Start
  history: Session[]
  jump: (i: number) => void
  close: () => void
  runtime: Runtime
  openPlan: () => void
  wasHelped: boolean
}) {
  const s = course.skills[task.skill],
    done = task.completed !== null,
    locked = task.solo && !done
  const [value, setValue] = useState(''),
    [waiting, setWaiting] = useState(false)
  const [temp, setTemp] = useState<Message | null>(null)
  const [failed, setFailed] = useState(false)
  const [proposal, preview] = useState<Proposal | null>(null)
  function plan(q: string) {
    const action = propose(q, course, history)
    preview(action)
    return !!action
  }
  const log = useRef<HTMLDivElement>(null)
  const abort = useRef<AbortController | null>(null)
  const latest = useRef(task)
  latest.current = task
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => {
    if (task.messages.length || waiting || done || proposal)
      log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' })
  }, [task.messages.length, done, waiting, proposal])
  function suggest(kind: Help['kind'], q: string) {
    if (locked || waiting) return
    preview(null)
    const reply = kind === 'step' && done ? p.solution : contribution(task, p, course, kind)
    update(helpWith(task, kind, reply, q))
  }
  async function ask() {
    const q = value.trim()
    if (!q || waiting || locked) return
    setValue('')
    const normalized = q.toLowerCase()
    if (plan(q)) return
    if (/draw|annotate|diagram|visualize|sketch/.test(normalized)) return suggest('step', q)
    if (/^(hint|give me (a )?hint|help|nudge me)[.?!]*$/i.test(q)) return suggest('hint', q)
    if (/formula|equation do i need/.test(normalized)) return suggest('chat', q)
    if (/show (me )?(the )?(next )?step|walk me through/.test(normalized)) return suggest('step', q)
    const fallback = done ? p.solution : s.concept + ' ' + p.hint
    let reply = fallback
    setFailed(false)
    if (runtime.available) {
      setWaiting(true)
      setTemp({ role: 'user', content: q })
      const controller = new AbortController()
      abort.current = controller
      const context = [
        course.title + ' / ' + s.title,
        'Status: ' + (done ? 'completed' : 'active'),
        p.prompt,
        s.concept,
        s.formula,
        'Hint: ' + p.hint,
        done ? 'Worked solution: ' + p.solution : '',
      ].join('\n')
      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: q, history: task.messages.slice(-6), context }),
          signal: controller.signal,
        })
        const body = await res.json()
        if (!res.ok || !body.reply) throw Error()
        reply = body.reply
      } catch {
        if (controller.signal.aborted) return
        setFailed(true)
      }
      if (controller.signal.aborted) return
      setWaiting(false)
      setTemp(null)
    }
    update(helpWith(latest.current, 'chat', reply, q))
  }
  const queue = task.help.length || (!isRight(course.id, task) && done) || task.flagged
  return (
    <aside className="tutor" aria-label="Ink tutor">
      <div className="tutor-top">
        <Orb />
        <div className="tutor-name">
          Ink <span>Tutor</span>
        </div>
        <button className="icon" title="Hide tutor" aria-label="Hide tutor" onClick={close}>
          <PanelRightClose />
        </button>
      </div>
      <div className="tutor-feed" ref={log}>
        <p className="intro-text">
          {task.solo && !done ? (
            'I’ll stay quiet while you try this on your own. Your solution will appear after you check your answer.'
          ) : task.solo ? (
            'You’ve finished this check. Ask me about any part of the solution.'
          ) : wasHelped ? (
            'This skill came up for review. Let’s see what you remember.'
          ) : session.cursor === 0 ? (
            <>
              I’ve built a {session.tasks.length === 1 ? 'focused' : session.tasks.length + '-step'} plan
              for <strong>{course.topic.toLowerCase()}</strong>. We’ll start with{' '}
              {s.title === 'Power rule' ? 'the ' : ''}
              {s.title.toLowerCase()}.
            </>
          ) : (
            <>
              Up next, <strong>{s.title.toLowerCase()}</strong>. {s.goal}
            </>
          )}
        </p>
        <Plan course={course} session={session} jump={jump} />
        {!task.solo && task.messages.length === 0 && !done && (
          <p>
            Try this one first. I’ll turn any steps we work through together into{' '}
            <strong>solo practice</strong>.
          </p>
        )}
        {[...task.messages, ...(temp ? [temp] : [])].map((m, i) => (
          <div className={m.role} key={i}>
            {m.content}
          </div>
        ))}
        {waiting && (
          <p className="inline thinking">
            <Sparkles />
            Ink is thinking…
          </p>
        )}
        {failed && <small>The model couldn’t respond. This explanation comes from the lesson.</small>}
        {done && !proposal && (
          <div className="adaption">
            <div className="inline">
              <CheckCheck />
              {queue ? 'Solo check queued' : 'Progress recorded'}
            </div>
            <p>
              {queue
                ? `New question, same decision. ${decisionLabel(course.id, task.skill, task.variant)} without hints.`
                : 'You solved this without help. I’ll schedule a follow-up to see what sticks.'}
            </p>
            {queue && (
              <button className="action-link" onClick={() => plan('Quiz me on what I missed')}>
                Prepare my quiz <ArrowRight />
              </button>
            )}
          </div>
        )}
        {proposal && (
          <div className="adaption proposal">
            <div className="between">
              <strong>
                {courseOf(proposal.id).title} · {proposal.mode === 'solo' ? 'Solo' : 'Guided'}
              </strong>
              <button className="icon" aria-label="Dismiss plan" onClick={() => preview(null)}>
                <X />
              </button>
            </div>
            <p>{proposal.rationale}</p>
            <ol>
              {proposal.skills.map((i) => (
                <li key={i}>{courseOf(proposal.id).skills[i].title}</li>
              ))}
            </ol>
            <button
              className="primary wide"
              onClick={() => start(proposal.mode, proposal.skills, proposal.id)}
            >
              Start {proposal.mode === 'solo' ? 'quiz' : 'plan'}
              <ArrowRight />
            </button>
            <small>Your progress will be saved.</small>
          </div>
        )}
      </div>
      {locked ? (
        <div className="muted solo-lock">
          <LockKeyhole /> Solo check in progress
        </div>
      ) : (
        <div className="composer">
          <div className="suggestions">
            <button disabled={waiting} onClick={() => suggest('concept', 'Explain the concept')}>
              <BookOpen />
              Explain concept
            </button>
            <button
              disabled={waiting}
              onClick={() => suggest('step', done ? 'Show the solution' : 'Show me the first step')}
            >
              <Zap />
              {done ? 'Explain solution' : 'Show first step'}
            </button>
          </div>
          <div className="ask">
            <textarea
              rows={2}
              aria-label="Ask Ink"
              maxLength={1000}
              placeholder={runtime.available ? 'Ask Ink anything…' : 'Ask for a hint, formula or quiz…'}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  ask()
                }
              }}
            />
            <div>
              <button
                className="icon"
                aria-label="Plan from notes"
                title="Plan from notes"
                onClick={openPlan}
              >
                <Paperclip />
              </button>
              <button
                className="icon quiz-command"
                title="Build a quiz from my gaps"
                aria-label="Build a quiz from my gaps"
                disabled={waiting}
                onClick={() => plan('Quiz me on what I missed')}
              >
                <Target />
              </button>
              <small>
                {waiting
                  ? 'Thinking…'
                  : runtime.available
                    ? runtime.provider === 'ollama'
                      ? 'Local AI'
                      : 'Cloud AI'
                    : 'Lesson guide'}
              </small>
              <button
                className="send"
                aria-label="Send message"
                disabled={!value.trim() || waiting}
                onClick={ask}
              >
                <SendHorizontal />
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}

export function Summary({
  course,
  session,
  start,
  setup,
}: {
  course: Course
  session: Session
  start: (order: number[]) => void
  setup: () => void
}) {
  const [lift, setLift] = useState(false)
  const attempted = session.tasks.filter((t) => t.completed !== null || t.flagged || t.help.length)
  const pending = attempted.filter((t) => t.help.length || !isRight(course.id, t) || t.flagged)
  return (
    <article className="page summary">
      <div className="eyebrow violet">
        <CheckCircle2 />
        Session review
      </div>
      <h1>{pending.length ? 'Take away the tutor.' : 'Session complete'}</h1>
      <p className="lead">
        {pending.length
          ? 'See which decisions you made and which ones Ink helped with. Lift the help and try those steps on fresh questions.'
          : attempted.length
            ? 'You solved each attempted step on your own. Your next checks are on the study plan.'
            : 'No questions answered yet. You can start a new session whenever you’re ready.'}
      </p>
      <div className="metrics">
        {[
          [attempted.filter((t) => !t.help.length && isRight(course.id, t)).length, 'Unaided'],
          [attempted.filter((t) => t.help.length).length, 'With help'],
          [pending.length, 'To revisit'],
        ].map(([v, l]) => (
          <div key={l}>
            <strong>{v}</strong>
            <span>{l}</span>
          </div>
        ))}
      </div>
      {attempted.some((t) => t.help.length > 0) && (
        <button className="secondary" onClick={() => setLift(!lift)}>
          {lift ? <Eye /> : <Eraser />}
          {lift ? 'Restore tutor ink' : 'Lift tutor ink'}
        </button>
      )}
      <div className="rows">
        {attempted.map((t) => {
          const p = problemFor(course.id, t.skill, t.variant)
          const numeric = numericKey(t, p)
          return (
            <div className="row summary-row" key={t.skill}>
              <div className="inline">
                <h3>{course.skills[t.skill].title}</h3>
                <small>
                  {t.help.length
                    ? 'With help'
                    : t.answer === null
                      ? 'Saved'
                      : isRight(course.id, t)
                        ? 'Unaided'
                        : 'Missed'}
                </small>
              </div>
              <p>{p.prompt}</p>
              {t.help.length > 0 && (
                <p className="move">Recheck · {decisionLabel(course.id, t.skill, t.variant)}</p>
              )}
              {t.help.length > 0 && (
                <div className={'provided ' + (lift ? 'lifted' : '')}>
                  {lift ? (
                    <>
                      <EyeOff />
                      Can you find this step on your own?
                    </>
                  ) : (
                    <>
                      <Sparkles />
                      {t.help.at(-1)?.text}
                    </>
                  )}
                </div>
              )}
              {t.answer !== null && (
                <div className="inline">
                  <CornerDownRight />
                  Your answer · {numeric ? t.written + ' ' + numeric.unit : p.choices[t.answer]}{' '}
                  {isRight(course.id, t) ? <Check color="var(--mint)" /> : <X color="var(--rose)" />}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="actions">
        {pending.length > 0 && (
          <button className="primary" onClick={() => start(pending.map((t) => t.skill))}>
            <Target />
            Start solo practice
          </button>
        )}
        <button className="secondary" onClick={setup}>
          New session <ArrowRight />
        </button>
      </div>
    </article>
  )
}
