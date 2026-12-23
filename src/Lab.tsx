import { useEffect, useRef, useState } from 'react'
import {
  Eraser,
  Sparkles,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  X,
  Orbit,
  ChartSpline,
} from 'lucide-react'
import type { Problem } from './curriculum'

type Flight = Extract<Problem['visual'], { speed: number }>
type Curve = Extract<Problem['visual'], { x: number }>

function flight({ speed, angle, g }: Flight) {
  const vy = speed * Math.sin((angle * Math.PI) / 180),
    vx = speed * Math.cos((angle * Math.PI) / 180)
  return { duration: (2 * vy) / g, distance: (2 * vy * vx) / g, height: (vy * vy) / (2 * g) }
}
function Trajectory({
  launch,
  t,
  width: w,
  height: h,
  ink,
}: {
  launch: Flight
  t: number
  width: number
  height: number
  ink: number | null
}) {
  const { distance, height } = flight(launch)
  const scale = Math.min((0.81 * w) / distance, (0.65 * h) / height)
  const span = distance * scale,
    rise = height * scale,
    left = (w - span) / 2,
    bottom = h * 0.855
  const x = left + t * span,
    y = bottom - 4 * rise * t * (1 - t)
  const theta = (launch.angle * Math.PI) / 180
  const arrow = Math.min(span * 0.23, 112, (rise * 0.95) / Math.sin(theta))
  const arc = Math.min(38, arrow * 0.5)
  const dx = arrow * Math.cos(theta),
    dy = arrow * Math.sin(theta)
  const path = 'M' + left + ' ' + bottom + ' q' + span / 2 + ' ' + -2 * rise + ' ' + span + ' 0'
  const fs = w < 490 ? 11.5 : 14
  return (
    <svg
      width="100%"
      height="100%"
      className="flight"
      role="img"
      aria-label={`A projectile launched at ${launch.speed} metres per second at ${launch.angle} degrees. Dashed path predicts motion under gravity.`}
    >
      <defs>
        <radialGradient id="glow">
          <stop stopColor="#eee6ff" />
          <stop offset=".22" stopColor="#c1a0ff" stopOpacity=".7" />
          <stop offset="1" stopColor="#8948ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ball" cx=".3" cy=".2" r=".85">
          <stop stopColor="#fff" />
          <stop offset=".5" stopColor="#e8deff" />
          <stop offset="1" stopColor="#9467ed" />
        </radialGradient>
        <linearGradient id="trail">
          <stop stopColor="#9870ff" />
          <stop offset="1" stopColor="#ecdbff" />
        </linearGradient>
        <linearGradient id="under" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#b894ff" stopOpacity=".15" />
          <stop offset="1" stopColor="#c1aaff" stopOpacity=".01" />
        </linearGradient>
        <clipPath id="passed">
          <rect width={x} height={h} />
        </clipPath>
      </defs>
      <path d={path + ' Z'} fill="url(#under)" />
      <path d={`M${left - 15},${bottom}h${span + 30}`} stroke="#e6dbff" strokeOpacity=".53" />
      <path
        d={path}
        stroke="#d9beff"
        strokeWidth="2"
        strokeDasharray="5 6"
        strokeLinecap="round"
        fill="none"
      />
      <g clipPath="url(#passed)">
        <path d={path} fill="none" stroke="#9853ff" strokeWidth="5" style={{ filter: 'blur(5px)' }} />
        <path d={path} fill="none" stroke="url(#trail)" strokeWidth="2.6" />
      </g>
      {ink !== null && (
        <g
          className="annotation"
          transform={`translate(${left} ${bottom})`}
          stroke="#74ffdd"
          strokeWidth="2"
          fill="none"
        >
          {ink === 0 ? (
            <>
              <path d={`M0 0H${dx}V${-dy}m0 ${dy - 9}h-9v9`} />
              <text x={dx + 9} y={-dy * 0.58} className="graph-label">
                vᵧ
              </text>
              <text x={dx * 0.47} y={17} className="graph-label">
                vₓ
              </text>
            </>
          ) : ink === 3 ? (
            <>
              <path d={`M0 0h${span}m-8 -6l8 6 -8 6M8 -6L0 0l8 6`} />
              <text className="graph-label" x={span * 0.5} y={-10} textAnchor="middle">
                Range
              </text>
            </>
          ) : (
            <>
              <path d={`M${span * 0.5} 0V${-rise}`} strokeDasharray={ink === 1 ? '5 4' : undefined} />
              <text x={span * 0.5} y={-rise - 14} textAnchor="middle" className="graph-label">
                {ink === 1 ? 'Peak · half the flight' : 'Maximum height'}
              </text>
            </>
          )}
        </g>
      )}
      <g transform={`translate(${left} ${bottom})`}>
        <path
          d={`M${arc} 0 A${arc} ${arc} 0 0 0 ${arc * Math.cos(theta)} ${-arc * Math.sin(theta)}`}
          stroke="#eadbff"
          fill="none"
        />
        <g transform={`rotate(${-launch.angle})`}>
          <path
            d={`M0 0H${arrow}l-9 -4m9 4l-9 4`}
            stroke="#faf8ff"
            strokeWidth="1.6"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
        <g className="graph-label" fontSize={fs}>
          <text x={-7} y={-arrow * Math.sin(theta) - 9}>
            {launch.speed} m/s
          </text>
          <text x={arc + 6} y={-5}>
            {launch.angle}°
          </text>
        </g>
        <circle r="6" stroke="white" strokeWidth="2" fill="#9f76fd" />
        <circle cx={span} r="5" stroke="#eadfff" strokeWidth="1.8" fill="#30224f" />
      </g>
      <line
        x1={x}
        x2={x}
        y1={y}
        y2={bottom}
        stroke="#ceb4ff"
        strokeDasharray="3 5"
        strokeOpacity=".56"
      />
      <circle cx={x} cy={y} r="29" fill="url(#glow)" />
      <circle cx={x} cy={y} r="8" stroke="#ffffff" strokeWidth="1.2" fill="url(#ball)" />
    </svg>
  )
}

function Plot({
  graph: { a, b, c, x },
  t,
  width: w,
  height: h,
  tangent,
  conceal,
  ink,
}: {
  graph: Curve
  t: number
  width: number
  height: number
  tangent: boolean
  conceal: boolean
  ink: number | null
}) {
  const k = -b / (2 * a)
  const f = (u: number) => a * u * u + b * u + c
  const radius = Math.max(Math.sqrt(Math.abs(f(k) / a)) + 1, Math.abs(k) + 1, Math.abs(x - k) + 1, 3)
  const ymax = Math.max(f(k), f(k + radius), 0),
    ymin = Math.min(f(k), f(k + radius), 0)
  const X = (u: number) => w / 2 + ((u - k) / radius) * w * 0.46
  const Y = (v: number) => h * 0.88 - ((v - ymin) / (ymax - ymin)) * h * 0.68
  const u = k + 2 * (t - 0.5) * radius,
    y = f(u),
    m = 2 * a * u + b
  const path = `M${X(k - radius)} ${Y(f(k - radius))}Q${w / 2} ${2 * Y(f(k)) - Y(f(k - radius))} ${X(k + radius)} ${Y(f(k + radius))}`
  const xtick = Math.ceil(radius / 5)
  return (
    <svg className="plot" width="100%" height="100%" role="img" aria-label="Interactive quadratic graph">
      {Array.from({ length: 11 }, (_, i) => (i - 5) * xtick).map((v) => (
        <g key={v}>
          <path d={`M${X(v)},0v${h}`} stroke="#ffffff12" />
          <text x={X(v)} y={Math.min(h - 2, Y(0) + 16)} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      {Array.from({ length: 14 }, (_, i) => i - 7)
        .map((i) => i * Math.ceil((ymax - ymin) / 6))
        .map(
          (v) =>
            v !== 0 && (
              <g key={v}>
                <path d={`M0,${Y(v)}h${w}`} stroke="#ffffff12" />
                <text x={X(0) - 6} y={Y(v) - 4} textAnchor="end">
                  {v}
                </text>
              </g>
            ),
        )}
      <path d={`M0 ${Y(0)}H${w}M${X(0)} 0V${h}`} stroke="#c9bfff7d" />
      <path
        d={path}
        fill="none"
        stroke="#ae89ff"
        strokeWidth="2.6"
        style={{ filter: 'drop-shadow(0 0 5px #945fff)' }}
      />
      {tangent && (
        <line
          x1={X(u - radius)}
          y1={Y(y - m * radius)}
          x2={X(u + radius)}
          y2={Y(y + m * radius)}
          stroke="#7de1e4"
          strokeDasharray="6 4"
          strokeWidth="1.8"
        />
      )}
      {ink !== null &&
        (tangent ? (
          <g stroke="#74ffdd" strokeWidth="2.3">
            <path d={`M${X(u)} ${Y(y)}h${X(u + 1) - X(u)}V${Y(y + m)}`} fill="none" />
            <text className="graph-label" x={X(u) + 8} y={Y(y) + 19}>
              Δx
            </text>
          </g>
        ) : (
          <g stroke="#74ffdd" strokeWidth="2">
            {ink === 3 ? (
              [-1, 1].map((sign) => (
                <circle key={sign} cx={X(k + sign * Math.sqrt(-f(k) / a))} cy={Y(0)} r={6} fill="none" />
              ))
            ) : (
              <>
                <line x1={X(k)} x2={X(k)} y1="0" y2={h} strokeDasharray="5 5" />
                <circle cx={X(k)} cy={Y(f(k))} r="5" fill="#74ffdd" />
              </>
            )}
          </g>
        ))}
      <circle cx={X(u)} cy={Y(y)} r="6" stroke="#af8eff" strokeWidth="3" fill="white" />
      {!conceal && (
        <text
          className="graph-label"
          x={Math.max(65, Math.min(w - 65, X(u)))}
          y={Y(y) - 14}
          fontSize="13"
          textAnchor="middle"
        >
          ({+u.toFixed(2)}, {+y.toFixed(2)})
        </text>
      )}
    </svg>
  )
}
export function Lab({
  visual: v,
  calculus,
  skill,
  assisted,
  conceal,
  lift,
  setLift,
}: {
  visual: Problem['visual']
  calculus: boolean
  skill: number
  assisted: boolean
  conceal: boolean
  lift: boolean
  setLift: (v: boolean) => void
}) {
  const show = !lift
  const ink = assisted && show ? skill : null
  const isFlight = 'speed' in v
  const duration = isFlight ? flight(v).duration : 5
  const vertex = isFlight ? 0 : -v.b / (2 * v.a)
  const radius = isFlight
    ? 1
    : Math.max(
        Math.sqrt(Math.abs((v.c - (v.b * v.b) / (4 * v.a)) / v.a)) + 1,
        Math.abs(vertex) + 1,
        Math.abs(v.x - vertex) + 1,
        3,
      )
  const start = isFlight ? 0.42 : 0.5 + (v.x - vertex) / (2 * radius)
  const [t, setT] = useState(start),
    [running, setRunning] = useState(false)
  const [rate, setRate] = useState(1),
    [full, setFull] = useState(false)
  const [size, resize] = useState({ width: 640, height: 236 })
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      if (width && height) resize({ width, height })
    })
    observer.observe(top.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!running) return
    let raf: number,
      prior = performance.now()
    function frame(now: number) {
      const dt = Math.max(0, Math.min(0.1, (now - prior) / 1000))
      prior = now
      setT((old) => Math.min(1, old + (dt / duration) * rate))
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, rate, duration])
  useEffect(() => {
    if (t >= 1) setRunning(false)
  }, [t])
  useEffect(() => {
    if (!full) return
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [full])
  return (
    <div className={'lab ' + (full ? 'expanded ' : '') + (isFlight ? 'scene' : 'chart')}>
      <div className="figure" ref={top}>
        <div className="lab-label">
          {isFlight ? (
            <>
              <Orbit /> Simulation
            </>
          ) : (
            <>
              <ChartSpline /> Function explorer
            </>
          )}
        </div>
        {assisted && (
          <button className="ink-switch" onClick={() => setLift(show)}>
            {show ? (
              <>
                <Eraser />
                Lift tutor ink
              </>
            ) : (
              <>
                <Sparkles />
                Restore ink
              </>
            )}
          </button>
        )}
        <button
          className="icon expand"
          aria-label={full ? 'Close full screen' : 'Expand visualization'}
          onClick={() => setFull(!full)}
        >
          {full ? <X /> : <Maximize2 />}
        </button>
        {isFlight ? (
          <Trajectory ink={ink} launch={v} t={t} {...size} />
        ) : (
          <Plot ink={ink} conceal={conceal} graph={v} t={t} {...size} tangent={calculus && !conceal} />
        )}
        {isFlight && <small>g = {v.g} m/s²</small>}
      </div>
      <div className="lab-controls">
        <button
          className="play"
          aria-label={running ? 'Pause simulation' : 'Play simulation'}
          onClick={() => {
            if (t >= 1) setT(0)
            setRunning(!running)
          }}
        >
          {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <button
          className="icon"
          aria-label="Reset simulation"
          onClick={() => {
            setT(isFlight ? 0 : start)
            setRunning(false)
          }}
        >
          <RotateCcw />
        </button>
        <input
          aria-label={isFlight ? 'Flight time' : 'Position along the curve'}
          aria-valuetext={
            conceal
              ? Math.round(t * 100) + '%'
              : isFlight
                ? (t * duration).toFixed(2) + ' seconds'
                : (vertex + (t - 0.5) * 2 * radius).toFixed(2)
          }
          type="range"
          min={0}
          max={1}
          step=".001"
          value={t}
          style={{
            background: `linear-gradient(to right, var(--accent) ${t * 100}%, #ffffff30 ${t * 100}%)`,
          }}
          onChange={(e) => {
            setRunning(false)
            setT(+e.target.value)
          }}
        />
        <span className="elapsed">
          {conceal
            ? Math.round(t * 100) + '%'
            : isFlight
              ? (duration * t).toFixed(2) + ' s'
              : 'x = ' + (vertex + 2 * (t - 0.5) * radius).toFixed(1)}
        </span>
        <button
          className="rate"
          title="Change playback speed"
          aria-label={`Playback speed ${rate}x, click to change`}
          onClick={() => setRate(rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1)}
        >
          {rate}×
        </button>
        {full && (
          <button className="icon" onClick={() => setFull(false)} aria-label="Collapse visualization">
            <Minimize2 />
          </button>
        )}
      </div>
    </div>
  )
}
