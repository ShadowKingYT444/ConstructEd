// The flat figures. Blue is what the student moves, everything else is printed.
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { third } from './kinds.ts'
import type { State } from './kinds.ts'

type Props = { s: State; set: (next: Partial<State>) => void }
const snap = (n: number, step: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n / step) * step))
const raise = (n: number) => (n === 1 ? '' : [...String(n)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join(''))
const r2 = (n: number) => String(Number(n.toFixed(2))).replace('-', '−')

/** An SVG whose handles follow the pointer. */
function Board({ name, move, children, w = 460, h = 300 }: { name: string; move?: (x: number, y: number) => void; children: ReactNode; w?: number; h?: number }) {
  const svg = useRef<SVGSVGElement>(null)
  const on = useRef(false)
  const at = (e: React.PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    move?.(p.x, p.y)
  }
  return (
    <svg ref={svg} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={name} className={move ? 'board grab' : 'board'}
      onPointerDown={(e) => { if (!move) return; on.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e) }}
      onPointerMove={(e) => on.current && at(e)} onPointerUp={() => (on.current = false)} onPointerCancel={() => (on.current = false)}>
      {children}
    </svg>
  )
}
const Handle = ({ x, y }: { x: number; y: number }) => <g className="handle"><circle cx={x} cy={y} r="17" /><circle cx={x} cy={y} r="8" /></g>
const Word = ({ x, y, children, of = 'middle', you }: { x: number; y: number; children: ReactNode; of?: 'start' | 'middle' | 'end'; you?: boolean }) => <text x={x} y={y} textAnchor={of} className={you ? 'mine' : ''}>{children}</text>

/** Squared paper from −6 to 6, with the origin in the middle. */
const G = { x: (n: number) => 230 + n * 24, y: (n: number) => 150 - n * 24 }
const Grid = () => (
  <g className="grid">
    {Array.from({ length: 19 }, (_, i) => i - 9).map((n) => <line key={`v${n}`} x1={G.x(n)} x2={G.x(n)} y1="-120" y2="300" className={n ? '' : 'axis'} />)}
    {Array.from({ length: 17 }, (_, i) => i - 6).map((n) => <line key={`h${n}`} y1={G.y(n)} y2={G.y(n)} x1="0" x2="460" className={n ? '' : 'axis'} />)}
  </g>
)
const through = (m: number, c: number) => ({ x1: G.x(-10), y1: G.y(-10 * m + c), x2: G.x(10), y2: G.y(10 * m + c) })
const curve = (y: (x: number) => number) => Array.from({ length: 121 }, (_, i) => i / 6 - 10).map((x, i) => `${i ? 'L' : 'M'}${G.x(x).toFixed(1)} ${G.y(y(x)).toFixed(1)}`).join('')

export const figures: Record<string, (p: Props) => ReactNode> = {
  shear: ({ s, set }) => {
    const [X, Y] = [(n: number) => 230 + (n - s.b / 2) * 22, (n: number) => 262 - n * 24]
    return (
      <Board name={`Triangle with base ${s.b} and height ${s.h}`} move={(x, y) => set({ x: snap((x - 230) / 22 + s.b / 2, 0.5, -3, s.b + 3), h: snap((262 - y) / 24, 0.5, 1, 9) })}>
        <line x1="0" x2="460" y1={Y(s.h)} y2={Y(s.h)} className="faint" />
        <polygon points={`${X(0)},${Y(0)} ${X(s.b)},${Y(0)} ${X(s.x)},${Y(s.h)}`} className="fill" />
        <line x1={X(s.x)} x2={X(s.x)} y1={Y(0)} y2={Y(s.h)} className="dash" />
        <line x1={Math.min(X(0), X(s.x))} x2={Math.max(X(s.b), X(s.x))} y1={Y(0)} y2={Y(0)} className="dash" />
        <line x1={X(0)} x2={X(s.b)} y1={Y(0)} y2={Y(0)} className="solid-line" />
        <Word x={230} y={286}>base {s.b}</Word>
        <Word x={X(s.x) + 8} y={(Y(0) + Y(s.h)) / 2} of="start">height {r2(s.h)}</Word>
        <Handle x={X(s.x)} y={Y(s.h)} />
      </Board>
    )
  },
  squares: ({ s, set }) => {
    // The size stays the same while the angle moves, so it's chosen to fit the widest angle.
    const tall = Math.max(...[30, 60, 90, 110, 130, 150].map((d) => { const r = (d * Math.PI) / 180; return s.b * Math.sin(r) + Math.max(0, s.a - s.b * Math.cos(r)) }))
    const k = Math.min(21, 184 / tall)
    const o = [205, 196]
    const t = (s.angle * Math.PI) / 180
    const [A, B] = [[o[0] + s.a * k, o[1]], [o[0] + s.b * k * Math.cos(t), o[1] - s.b * k * Math.sin(t)]]
    const sq = (p: number[], q: number[], dir: number) => { const [dx, dy] = [q[0] - p[0], q[1] - p[1]]; return [p, q, [q[0] + dir * dy, q[1] - dir * dx], [p[0] + dir * dy, p[1] - dir * dx]] }
    const show = (pts: number[][], name: string, n: number, mine?: boolean) => <g key={name}><polygon points={pts.map((p) => p.join(',')).join(' ')} className={mine ? 'fill' : 'plain'} /><Word x={pts.reduce((x, p) => x + p[0] / 4, 0)} y={pts.reduce((y, p) => y + p[1] / 4, 0) + 5}>{r2(Number(n.toFixed(1)))}</Word></g>
    return (
      <Board name={`Triangle with an angle of ${s.angle} degrees and a square on each side`} h={340} move={(x, y) => set({ angle: snap((Math.atan2(o[1] - y, x - o[0]) * 180) / Math.PI, 1, 30, 150) })}>
        {show(sq(o, A, -1), 'a', s.a ** 2)}
        {show(sq(o, B, 1).map((p) => p), 'b', s.b ** 2)}
        {show(sq(A, B, -1), 'c', third(s) ** 2, true)}
        <polygon points={[o, A, B].map((p) => p.join(',')).join(' ')} className="solid-line" />
        <Word x={o[0] + 26 * Math.cos(t / 2)} y={o[1] - 18 * Math.sin(t / 2) + 4}>{s.angle}°</Word>
        <Handle x={B[0]} y={B[1]} />
      </Board>
    )
  },
  lean: ({ s, set }) => {
    const [L, t] = [235, (s.angle * Math.PI) / 180]
    const foot = [400 - L * Math.cos(t), 270]
    const top = 270 - L * Math.sin(t)
    return (
      <Board name={`Ladder at ${s.angle} degrees`} move={(_, y) => set({ angle: snap((Math.asin(Math.min(1, Math.max(0, (270 - y) / L))) * 180) / Math.PI, 1, 5, 85) })}>
        <path d="M20 270H400V10" className="solid-line" />
        <line x1="392" x2="408" y1={270 - L / 2} y2={270 - L / 2} className="solid-line" /><Word x={414} y={270 - L / 2 + 5} of="start">half</Word>
        <line x1={foot[0]} y1={foot[1]} x2="400" y2={top} className="you-line" />
        <Word x={foot[0] + 44} y={262} of="start">{s.angle}°</Word>
        <Word x={390} y={top + (270 - top) * 0.25} of="end" you>{r2(s.l * Math.sin(t))} m up</Word>
        <Handle x={400} y={top} />
      </Board>
    )
  },
  balance: ({ s }) => {
    const diff = s.lx * s.x + s.ln - s.rx * s.x - s.rn
    const tilt = Math.max(-9, Math.min(9, -diff * 3))
    const pan = (cx: number, xs: number, ns: number) => {
      const drop = Math.sin((tilt * Math.PI) / 180) * (cx - 230)
      return (
        <g key={cx} style={{ transform: `translateY(${drop}px)`, transition: 'transform .35s ease-out' }}>
          <path d={`M${cx} 74L${cx - 82} 214M${cx} 74L${cx + 82} 214`} className="faint" /><path d={`M${cx - 92} 214H${cx + 92}`} className="solid-line" />
          {Array.from({ length: xs }, (_, i) => <g key={`x${i}`}><rect x={cx - 84 + i * 42} y="178" width="36" height="36" className="fill" /><Word x={cx - 66 + i * 42} y={202} you>x</Word></g>)}
          {Array.from({ length: ns }, (_, i) => <circle key={`n${i}`} cx={cx - 76 + (i % 8) * 21} cy={(xs ? 166 : 204) - Math.floor(i / 8) * 21} r="9" className="weight" />)}
        </g>
      )
    }
    return (
      <Board name={`Scale with ${s.lx} x boxes and ${s.ln} weights on the left, ${s.rx} x boxes and ${s.rn} weights on the right. ${diff ? 'Not level' : 'Level'}`}>
        <path d="M230 74V262M170 262H290" className="solid-line" />
        <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: '230px 74px', transition: 'transform .35s ease-out' }}><path d="M110 74H350" className="solid-line thick" /></g>
        {pan(110, s.lx, s.ln)}{pan(350, s.rx, s.rn)}
        <Word x={230} y={286}>{diff ? 'Not level' : 'Level'}</Word>
      </Board>
    )
  },
  rows: ({ s }) => (
    <Board name={`${s.a} x's in one row and ${s.b} in the next`}>
      {[s.a, s.b].map((n, r) => Array.from({ length: n }, (_, i) => (
        <g key={`${r}-${i}`}><rect x={36 + i * 56} y={54 + r * 84} width="48" height="48" className={r ? 'fill' : 'plain'} /><Word x={60 + i * 56} y={84 + r * 84}>x</Word></g>
      )))}
      <Word x={230} y={262} you>{`x${raise(s.a)} · x${raise(s.b)} is ${s.a + s.b} x’s, so x${raise(s.a + s.b)}`}</Word>
    </Board>
  ),
  reach: ({ s }) => (
    <Board name={`${s.rows} rows with one x and ${s.dots} dots in each`}>
      {Array.from({ length: s.rows }, (_, r) => (
        <g key={r}>
          <rect x="30" y={22 + r * 44} width="150" height="34" className="fill" /><Word x={105} y={45 + r * 44}>x</Word>
          {Array.from({ length: s.dots }, (_, i) => <circle key={i} cx={214 + i * 38} cy={39 + r * 44} r="13" className="weight" />)}
        </g>
      ))}
      <Word x={230} y={278} you>{`${s.rows}(x + ${s.dots}) = ${s.rows === 1 ? '' : s.rows}x + ${s.rows * s.dots}`}</Word>
    </Board>
  ),
  level: ({ s, set }) => {
    const Y = (n: number) => 290 - n * 24
    return (
      <Board h={330} name={`Four piles of ${s.a}, ${s.b}, ${s.c} and ${s.d} blocks, and a line at ${s.line}`} move={(_, y) => set({ line: snap((290 - y) / 24, 1, 0, 10) })}>
        {[s.a, s.b, s.c, s.d].map((h, i) => (
          <g key={i}>
            {Array.from({ length: 10 }, (_, k) => (k < h || k < s.line) && <rect key={k} x={72 + i * 84} y={Y(k + 1) + 2} width="64" height="20" className={k >= h ? 'gap' : k >= s.line ? 'weight' : 'plain'} />)}
            <Word x={104 + i * 84} y={316}>{h}</Word>
          </g>
        ))}
        <path d={`M44 ${Y(s.line)}H424`} className="solid-line wide" />
        <Word x={442} y={Y(s.line) + 5} you>{s.line}</Word>
      </Board>
    )
  },
  glue: ({ s }) => {
    const w = 396 / s.b
    return (
      <Board name={`A bar of ${s.b} pieces, ${s.a} of them dark, glued in groups of ${s.g}`}>
        {Array.from({ length: s.b }, (_, i) => <rect key={i} x={32 + i * w} y="110" width={w} height="96" className={i < s.a ? 'weight' : 'plain'} />)}
        {Array.from({ length: Math.ceil(s.b / s.g) }, (_, i) => <rect key={i} x={32 + i * s.g * w} y="102" width={Math.min(s.g, s.b - i * s.g) * w} height="112" className="group" />)}
        <Word x={230} y={74} you>{s.b % s.g || s.a % s.g ? `groups of ${s.g} don’t fit` : `${s.a / s.g} of ${s.b / s.g}`}</Word>
        <Word x={230} y={250}>{`${s.a} of ${s.b} small pieces`}</Word>
      </Board>
    )
  },
  dots: ({ s }) => (
    <Board h={320} name={`${s.one} loose dots and ${s.rows} rows with ${s.each} dots in each`}>
      {Array.from({ length: s.one }, (_, i) => <circle key={i} cx="60" cy={82 + i * 38} r="13" className="plain" />)}
      <Word x={104} y={164}>+</Word>
      {Array.from({ length: s.rows }, (_, r) => Array.from({ length: s.each }, (_, i) => <circle key={`${r}-${i}`} cx={150 + i * 36} cy={82 + r * 38} r="13" className="weight" />))}
      <Word x={230} y={300} you>{`${s.one} + ${s.rows} · ${s.each} = ${s.one + s.rows * s.each}`}</Word>
    </Board>
  ),
  bag: ({ s }) => (
    <Board name={`A bag with ${s.dark} dark and ${s.white} white marbles`}>
      <path d="M90 60Q60 280 120 284H340Q400 280 370 60" className="solid-line" />
      {Array.from({ length: s.dark + s.white }, (_, i) => <circle key={i} cx={128 + (i % 6) * 41} cy={262 - Math.floor(i / 6) * 42} r="16" className={i < s.dark ? 'weight' : 'plain'} />)}
      <Word x={230} y={36} you>{s.dark} out of {s.dark + s.white}</Word>
    </Board>
  ),
  apart: ({ s, set }) => {
    const X = (n: number) => 230 + n * 20
    return (
      <Board name={`x is at ${s.x}, and ${Math.abs(s.x - s.c)} away from ${s.c}`} move={(x) => set({ x: snap((x - 230) / 20, 1, -10, 10) })}>
        <path d="M20 170H440" className="solid-line" />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((n) => <g key={n}><path d={`M${X(n)} 164V176`} className="solid-line" />{n % 5 === 0 && <Word x={X(n)} y={200}>{r2(n)}</Word>}</g>)}
        <circle cx={X(s.c)} cy="170" r="6" className="weight" /><Word x={X(s.c)} y={228}>{r2(s.c)}</Word>
        <path d={`M${X(s.c)} 160Q${(X(s.c) + X(s.x)) / 2} ${160 - Math.abs(s.x - s.c) * 12} ${X(s.x)} 160`} className="you-line" />
        <Word x={(X(s.c) + X(s.x)) / 2} y={140 - Math.abs(s.x - s.c) * 6} you>{Math.abs(s.x - s.c)}</Word>
        <Handle x={X(s.x)} y={170} />
      </Board>
    )
  },
  corners: ({ s, set }) => {
    const [a, b] = [(s.a * Math.PI) / 180, (s.b * Math.PI) / 180]
    const c = Math.PI - a - b
    // The triangle is drawn as large as the box allows.
    const base = c > 0.01 ? Math.min(330, (225 * Math.sin(c)) / (Math.sin(a) * Math.sin(b)), 330) : 330
    const [x0, y0] = [230 - base / 2, 270]
    const side = c > 0.01 ? (base * Math.sin(b)) / Math.sin(c) : 600
    const top = [x0 + side * Math.cos(a), y0 - side * Math.sin(a)]
    return (
      <Board name={`Triangle with corners of ${s.a}, ${s.b} and ${180 - s.a - s.b} degrees`} move={(x, y) => { const left = snap((Math.atan2(y0 - y, x - x0) * 180) / Math.PI, 5, 20, 110); const right = snap((Math.atan2(y0 - y, x0 + base - x) * 180) / Math.PI, 5, 20, 110); if (left + right < 170) set({ a: left, b: right }) }}>
        {c > 0.01 && <polygon points={`${x0},${y0} ${x0 + base},${y0} ${top.join(',')}`} className="fill" />}
        <Word x={x0 + 6} y={y0 + 24} of="start">{s.a}°</Word><Word x={x0 + base - 6} y={y0 + 24} of="end">{s.b}°</Word>
        {c > 0.01 && <><Word x={top[0]} y={top[1] - 14} you>{180 - s.a - s.b}°</Word><Handle x={top[0]} y={top[1]} /></>}
      </Board>
    )
  },
  drop: ({ s, set }) => {
    const Y = (t: number) => 24 + 4.9 * t * t * 3.15
    return (
      <Board name={`After ${s.t} seconds the ball has fallen ${r2(4.9 * s.t * s.t)} metres`} move={(_, y) => set({ t: snap(Math.sqrt(Math.max(0, y - 24) / 3.15 / 4.9), 0.1, 0, 4) })}>
        <path d="M150 24H190M170 24V286" className="solid-line" />
        {[0, 1, 2, 3, 4].filter((t) => t <= s.t).map((t) => <g key={t}><circle cx="230" cy={Y(t)} r="9" className="plain" /><Word x={258} y={Y(t) + 5} of="start">{t} s</Word></g>)}
        <circle cx="230" cy={Y(s.t)} r="10" className="weight" /><Handle x={230} y={Y(s.t)} />
        <Word x={140} y={Math.max(40, Y(s.t) / 2 + 12)} of="end" you>{r2(Number((4.9 * s.t * s.t).toFixed(1)))} m</Word>
      </Board>
    )
  },
  rooted: ({ s, set }) => {
    const w = Math.sqrt(s.area) * 26
    return (
      <Board name={`A square with an area of ${s.area}`} move={(x, y) => set({ area: snap((Math.max(20, Math.max(x - 110, 270 - y)) / 26) ** 2, 1, 1, 81) })}>
        <rect x="110" y={270 - w} width={w} height={w} className="fill" />
        <Word x={110 + w / 2} y={Math.min(276 - w / 2, 266)}>{s.area}</Word><Word x={110 + w / 2} y={292} you>{r2(Number(Math.sqrt(s.area).toFixed(2)))}</Word>
        <Handle x={110 + w} y={270 - w} />
      </Board>
    )
  },
  share: ({ s }) => (
    <Board name={`24 shared by ${s.x}`}>
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={52 + (i % 8) * 51} cy={70 + Math.floor(i / 8) * 54} r="18" className={i < Math.floor(24 / s.x) ? 'weight' : 'plain'} />)}
      <Word x={230} y={246} you>24/{s.x} = {r2(Number((24 / s.x).toFixed(2)))}</Word><Word x={230} y={274}>one share is dark</Word>
    </Board>
  ),
  flip: ({ s, set }) => {
    const X = (n: number) => 230 + n * 11.5
    const dot = (n: number, name: string, up: number) => <g key={name}><path d={`M${X(n)} 150Q${(X(n) + X(n * s.m)) / 2} ${150 - up} ${X(n * s.m)} 150`} className="faint" /><circle cx={X(n)} cy="150" r="5" className="weight" /><Word x={X(n)} y={178}>{name}</Word><circle cx={X(n * s.m)} cy="150" r="9" className="you-dot" /><Word x={X(n * s.m)} y={130 - up / 3} you>{r2(n * s.m)}</Word></g>
    return (
      <Board name={`${s.a} and ${s.b} multiplied by ${s.m}`} move={(x) => set({ m: snap((x - 230) / 11.5 / s.b, 0.5, -3, 3) })}>
        <path d="M10 150H450" className="solid-line" />
        {[-15, -10, -5, 0, 5, 10, 15].map((n) => <g key={n}><path d={`M${X(n)} 144V156`} className="solid-line" /><Word x={X(n)} y={202}>{r2(n)}</Word></g>)}
        {dot(s.a, String(s.a), 40)}{dot(s.b, String(s.b), 84)}
        <Word x={230} y={250}>{r2(s.a * s.m)} {s.m > 0 ? '<' : s.m < 0 ? '>' : '='} {r2(s.b * s.m)}</Word>
      </Board>
    )
  },
  line: ({ s, set }) => (
    <Board name={`Line through (0, ${s.y0}) and (1, ${s.y1})`} move={(x, y) => set({ [x < G.x(0.5) ? 'y0' : 'y1']: snap((150 - y) / 24, 1, -5, 5) })}>
      <Grid /><line {...through(s.y1 - s.y0, s.y0)} className="you-line" />
      <Handle x={G.x(0)} y={G.y(s.y0)} /><Handle x={G.x(1)} y={G.y(s.y1)} />
    </Board>
  ),
  meet: ({ s, set }) => {
    const m = s.y1 - s.y0
    const x = (s.c - s.y0) / (m - s.m)
    return (
      <Board name="Two lines on squared paper" move={(x, y) => set({ [x < G.x(0.5) ? 'y0' : 'y1']: snap((150 - y) / 24, 1, -5, 5) })}>
        <Grid /><line {...through(s.m, s.c)} className="solid-line" /><line {...through(m, s.y0)} className="you-line" />
        {Number.isFinite(x) && Math.abs(x) < 9 && <circle cx={G.x(x)} cy={G.y(s.m * x + s.c)} r="8" className="ring" />}
        <Handle x={G.x(0)} y={G.y(s.y0)} /><Handle x={G.x(1)} y={G.y(s.y1)} />
      </Board>
    )
  },
  roots: ({ s, set }) => (
    <Board name={`Curve with its lowest point at (${s.p}, ${s.q})`} move={(x, y) => set({ p: snap((x - 230) / 24, 0.5, -3, 3), q: snap((150 - y) / 24, 0.5, -4, 4) })}>
      <Grid /><path d={curve((x) => (x - s.p) ** 2 + s.q)} className="you-line" />
      {s.q <= 0 && [-1, 1].map((i) => <circle key={i} cx={G.x(s.p + i * Math.sqrt(-s.q))} cy={G.y(0)} r="8" className="ring" />)}
      <Handle x={G.x(s.p)} y={G.y(s.q)} />
    </Board>
  ),
  tiles: ({ s }) => {
    const [X, u] = [120, 20]
    const [w, h] = [X + s.a * u, X + s.b * u]
    const tile = (x: number, y: number, tw: number, th: number, t: string) => tw > 0 && th > 0 && <g key={t}><rect x={x} y={y} width={tw} height={th} className="fill" /><Word x={x + tw / 2} y={y + th / 2 + 6}>{t}</Word></g>
    return (
      <Board name={`Rectangle with sides x + ${s.a} and x + ${s.b}`}>
        <g transform="translate(110 24)">
          {tile(0, 0, X, X, 'x²')}{tile(X, 0, s.a * u, X, s.a > 1 ? `${s.a}x` : 'x')}{tile(0, X, X, s.b * u, s.b > 1 ? `${s.b}x` : s.b ? 'x ' : '')}{tile(X, X, s.a * u, s.b * u, String(s.a * s.b))}
          <Word x={w / 2} y={-8}>x + {s.a}</Word><Word x={-12} y={h / 2} of="end">x + {s.b}</Word>
        </g>
      </Board>
    )
  },
  touch: ({ s, set }) => (
    <Board name={`Curve y = x²/2 with a point at x = ${s.x}`} move={(x) => set({ x: snap((x - 230) / 24, 0.5, -4, 4) })}>
      <g transform="translate(0 96)"><Grid /><path d={curve((x) => (x * x) / 2)} className="solid-line" /><line {...through(s.x, (-s.x * s.x) / 2)} className="you-line" /></g>
      <Handle x={G.x(s.x)} y={G.y((s.x * s.x) / 2) + 96} />
      <Word x={14} y={26} of="start" you>slope {r2(s.x)}</Word>
    </Board>
  ),
  updown: ({ s }) => {
    const end = (100 + s.up) * (1 - s.off / 100)
    const bar = (i: number, v: number, name: string, mine?: boolean) => <g key={name}><rect x={40 + i * 140} y={254 - v} width="96" height={v} className={mine ? 'fill' : 'plain'} /><Word x={88 + i * 140} y={244 - v} you={mine}>${r2(v)}</Word><Word x={88 + i * 140} y={276}>{name}</Word></g>
    return <Board name={`$100, then $${100 + s.up}, then $${r2(end)}`}><path d="M20 154H440" className="dash" />{bar(0, 100, 'at first')}{bar(1, 100 + s.up, `${s.up}% up`)}{bar(2, end, `${r2(s.off)}% off`, true)}</Board>
  },
  bars: ({ s }) => {
    const bar = (y: number, top: number, low: number, n: number) => (
      <g key={y}>
        <rect x="20" y={y} width={(420 * top) / low} height="64" className="fill" /><rect x="20" y={y} width="420" height="64" className="plain" />
        {Array.from({ length: n - 1 }, (_, i) => <path key={i} d={`M${20 + (420 * (i + 1)) / n} ${y}v64`} className="cut" />)}
        <path d={`M${20 + (420 * top) / low} ${y - 8}v80`} className="you-line" /><Word x={20} y={y - 12} of="start">{top}/{low} of the bar, in {n} pieces</Word>
      </g>
    )
    return <Board name={`Bars cut into ${s.m} and ${s.n} pieces`} h={270}>{bar(40, s.a, s.b, s.m)}{bar(172, s.c, s.d, s.n)}</Board>
  },
}
/** The formula check needs the result as well, so it is drawn from two numbers. */
export function Pull({ now, was, before, after, input, output }: { now: number; was: number; before: number; after: number; input: string; output: string }) {
  const top = Math.max(now, was * 4, 1e-9)
  const high = Math.max(before, after) * 1.08
  const bar = (y: number, v: number, of: number, name: string, mine?: boolean) => <g key={y}><rect x="20" y={y} width={Math.max(2, (300 * v) / of)} height="30" className={mine ? 'fill' : 'plain'} /><Word x={30 + (300 * v) / of} y={y + 21} of="start" you={mine}>{r2(v)}</Word>{name && <Word x={20} y={y - 10} of="start">{name}</Word>}</g>
  return <Board name={`${input} ${r2(now)}, ${output} ${r2(after)}`} h={250}>{bar(34, was, top, `${input}: in your problem, and now`)}{bar(70, now, top, '', true)}{bar(154, before, high, `${output}: in your problem, and now`)}{bar(190, after, high, '', true)}</Board>
}
