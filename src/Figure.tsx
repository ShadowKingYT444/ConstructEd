import { useRef, useState } from 'react'
import type { Page, Pt } from './pages.ts'
import { mentions, readLine, same, show, value } from './math.ts'

const W = 460
const H = 340
export type Mark = { id: string; by: 'you' | 'lent'; pts: Pt[]; snap?: [Pt, Pt]; state?: 'gone' | 'miss' | 'sketch' | 'shown' }

function frame(page: Page) {
  const f = page.figure!
  let box: [number, number, number, number] = [-0.12, 1.12, -0.12, 1.05]
  if (f.kind === 'triangle') {
    const all = [f.a, f.b, f.c]
    box = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  } else if (f.kind === 'graph') {
    const y = f.a * f.x * f.x + f.b * f.x + f.c
    box = [f.x - 4.2, f.x + 4.2, y - 3.1, y + 3.1]
  } else if (f.kind === 'points') {
    // Both axes stay in the picture, because b is read off one of them.
    const [xs, ys] = [0, 1].map((i) => [Math.min(0, f.p[i], f.q[i]) - 1.2, Math.max(0, f.p[i], f.q[i]) + 1.2])
    const half = Math.max((xs[1] - xs[0]) / 2 / (W / H), (ys[1] - ys[0]) / 2)
    const [x, y] = [(xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2]
    box = [x - half * (W / H), x + half * (W / H), y - half, y + half]
  } else if (f.kind === 'shape') {
    const [xs, ys] = [0, 1].map((i) => f.pts.map((q) => q[i]))
    box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  } else if (f.kind === 'launch') box = [0, Math.max(f.tip[0], 0.62), 0, f.tip[1]]
  else {
    const r = ((f.kind === 'ladder' ? f.angle : 0) * Math.PI) / 180
    box = f.kind === 'right' ? [f.a[0], f.b[0], f.a[1], f.c[1]] : [0, Math.cos(r), 0, Math.sin(r)]
  }
  const pad = f.kind === 'graph' || f.kind === 'points' ? 0 : 48
  const k = Math.min((W - 2 * pad) / (box[1] - box[0]), (H - 2 * pad) / (box[3] - box[2]))
  const mid: Pt = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2]
  return {
    to: ([x, y]: Pt): Pt => [W / 2 + (x - mid[0]) * k, H / 2 - (y - mid[1]) * k],
    from: ([x, y]: Pt): Pt => [(x - W / 2) / k + mid[0], (H / 2 - y) / k + mid[1]],
  }
}
const path = (pts: Pt[]) => 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')
/** A straight line as a hand draws it: nearly straight. */
const wobble = ([a, b]: Pt[]) => {
  const n: Pt = [-(b[1] - a[1]) * 0.012, (b[0] - a[0]) * 0.012]
  return `M${a[0]} ${a[1]}C${a[0] + (b[0] - a[0]) * 0.3 + n[0] * 1.6} ${a[1] + (b[1] - a[1]) * 0.3 + n[1] * 1.6} ${a[0] + (b[0] - a[0]) * 0.7 - n[0]} ${a[1] + (b[1] - a[1]) * 0.7 - n[1]} ${b[0]} ${b[1]}`
}

/** An equation in x and y, as the stretch of its line that this grid shows. */
export function plot(page: Page, text: string): [Pt, Pt] | null {
  if (page.figure?.kind !== 'points') return null
  try {
    for (const sides of readLine(text, page.names, page.units).parts) {
      if (sides.length < 2 || !mentions(sides, 'y') || mentions(sides, 'm') || mentions(sides, 'b')) continue
      const f = (x: number, y: number) => value(sides[0], { x, y }) - value(sides[1], { x, y })
      const c = f(0, 0)
      const [p, q] = [f(1, 0) - c, f(0, 1) - c]
      if (Math.abs(q) < 1e-9 || ![[2, 3], [-1, 4]].every(([x, y]) => same(f(x, y), p * x + q * y + c))) continue
      const { from } = frame(page)
      const [lo, hi] = [from([0, H]), from([W, 0])]
      const at = (x: number): Pt => [x, (-p * x - c) / q]
      // Cut the line where it leaves the grid, at the side or at the top.
      const level = p ? [lo[1], hi[1]].map((y) => (-q * y - c) / p).sort((a, b) => a - b) : [lo[0], hi[0]]
      const [a, b] = [Math.max(lo[0], level[0]), Math.min(hi[0], level[1])]
      return a < b ? [at(a), at(b)] : null
    }
  } catch {
    /* not an equation */
  }
  return null
}

/** Where the tutor would draw on this figure. */
export function tutorStroke(page: Page): [Pt, Pt] {
  const f = page.figure!
  if (f.kind === 'triangle') return [f.a, f.foot]
  if (f.kind === 'launch') return [f.tip, [f.tip[0], 0]]
  if (f.kind !== 'graph') return [[0, 0], [0, 0]]
  const y = f.a * f.x * f.x + f.b * f.x + f.c
  const m = 2 * f.a * f.x + f.b
  const reach = 2.6 / Math.hypot(1, m)
  return [[f.x - reach, y - m * reach], [f.x + reach, y + m * reach]]
}

export function Figure({ page, marks, onStroke, label }: { page: Page; marks: Mark[]; onStroke?: (pts: Pt[]) => void; label?: string }) {
  const f = page.figure!
  const { to, from } = frame(page)
  const svg = useRef<SVGSVGElement>(null)
  const [live, setLive] = useState<Pt[]>([])
  const [tap, setTap] = useState<Pt | null>(null)
  const [cursor, setCursor] = useState<Pt | null>(null)
  const join = (a: Pt, b: Pt) => {
    onStroke?.([from(a), from([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), from(b)])
    setTap(null)
  }
  /** Arrow keys move a point, Enter sets each end of a line. Shift moves in small steps. */
  const type = (e: React.KeyboardEvent) => {
    if (!onStroke) return
    const by = e.shiftKey ? 2 : 10
    const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key]
    const c = cursor ?? [W / 2, H / 2]
    if (step) setCursor([Math.min(W, Math.max(0, c[0] + step[0])), Math.min(H, Math.max(0, c[1] + step[1]))])
    else if (e.key === 'Enter' || e.key === ' ') {
      if (tap && Math.hypot(tap[0] - c[0], tap[1] - c[1]) > 14) join(tap, c)
      else setTap(c)
    } else if (e.key === 'Escape') setTap(null)
    else return
    e.preventDefault()
  }
  const at = (e: React.PointerEvent): Pt => {
    // The picture keeps its shape inside its frame, so the frame's own width is not a safe ruler.
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return [p.x, p.y]
  }
  const finish = () => {
    if (!live.length) return
    const long = Math.hypot(live[live.length - 1][0] - live[0][0], live[live.length - 1][1] - live[0][1])
    if (live.length < 3 || long < 9) {
      // Two taps draw a straight line, which is easier than dragging on a phone.
      if (tap && Math.hypot(tap[0] - live[0][0], tap[1] - live[0][1]) > 14) {
        join(tap, live[0])
      } else setTap(live[0])
    } else {
      setTap(null)
      onStroke?.(live.map(from))
    }
    setLive([])
  }
  const text = (p: Pt, s: string, dx = 0, dy = 0, anchor: 'middle' | 'start' | 'end' = 'middle') => {
    const [x, y] = to(p)
    return (
      <text key={s + x + y} x={x + dx} y={y + dy} textAnchor={anchor} dominantBaseline="middle" className="fig-text">
        {s}
      </text>
    )
  }
  const seg = (a: Pt, b: Pt, cls = 'fig-line') => <path key={cls + a + b} d={path([to(a), to(b)])} className={cls} />
  const out = (a: Pt, b: Pt, c: Pt, s: string) => {
    // Places a side label on the outside of the triangle, whichever way it is turned.
    const [m, o] = [to([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), to(c)]
    const [A, B] = [to(a), to(b)]
    let n: Pt = [-(B[1] - A[1]), B[0] - A[0]]
    const l = Math.hypot(n[0], n[1])
    n = [n[0] / l, n[1] / l]
    if ((o[0] - m[0]) * n[0] + (o[1] - m[1]) * n[1] > 0) n = [-n[0], -n[1]]
    return (
      <text key={s + m} x={m[0] + n[0] * 22} y={m[1] + n[1] * 20} textAnchor="middle" dominantBaseline="middle" className="fig-text">
        {s}
      </text>
    )
  }
  const arc = (r: number, deg: number) => {
    const o = to([0, 0])
    const e: Pt = [o[0] + r * Math.cos((deg * Math.PI) / 180), o[1] - r * Math.sin((deg * Math.PI) / 180)]
    return <path d={`M${o[0] + r} ${o[1]}A${r} ${r} 0 0 0 ${e[0]} ${e[1]}`} className="fig-thin" />
  }
  const body = () => {
    if (f.kind === 'shape') {
      const [o, e] = [to([0, 0]), to([f.round ?? 0, 0])]
      return (
        <>
          {f.round ? <circle cx={o[0]} cy={o[1]} r={e[0] - o[0]} className="fig-line" /> : <path d={`${path(f.pts.map(to))}Z`} className="fig-line" />}
          {f.inner && <path d={path(f.inner.map(to))} className="fig-thin" />}
          {f.round && <circle cx={o[0]} cy={o[1]} r="5" className="fig-dot" />}
          {f.labels.map(([q, t, dx, dy]) => text(q, t, dx, dy))}
        </>
      )
    }
    if (f.kind === 'triangle')
      return (
        <>
          <path d={path([f.a, f.b, f.c].map(to)) + 'Z'} className="fig-line" />
          {out(f.a, f.b, f.c, `${f.side}`)}
          {out(f.a, f.c, f.b, `${f.side}`)}
          {out(f.b, f.c, f.a, `${f.base}`)}
        </>
      )
    if (f.kind === 'launch') {
      const [tail, tip] = [to(f.tail), to(f.tip)]
      const d = Math.atan2(tip[1] - tail[1], tip[0] - tail[0])
      const barb = (s: number): Pt => [tip[0] - 15 * Math.cos(d + s), tip[1] - 15 * Math.sin(d + s)]
      return (
        <>
          <path d={`M14 ${tail[1]}H${W - 14}`} className="fig-ground" />
          {seg(f.tail, f.tip)}
          <path d={path([barb(0.42), tip, barb(-0.42)])} className="fig-line" />
          {arc(44, f.angle)}
          {text(f.tail, `${f.angle}°`, 66 * Math.cos((f.angle * Math.PI) / 360), -62 * Math.sin((f.angle * Math.PI) / 360) + 2)}
          {text([f.tip[0] / 2, f.tip[1] / 2], `${f.speed} m/s`, -20, -18, 'end')}
          <circle cx={tail[0]} cy={tail[1]} r="6" className="fig-dot" />
        </>
      )
    }
    if (f.kind === 'ladder') {
      const r = (f.angle * Math.PI) / 180
      const [top, foot, wall]: Pt[] = [[Math.cos(r), Math.sin(r)], [0, 0], [Math.cos(r), 0]]
      const [w, p] = [to(wall), to(top)]
      return (
        <>
          <path d={`M14 ${w[1]}H${w[0]}V14`} className="fig-ground" />
          {seg(foot, top, 'fig-ladder')}
          <path d={`M${w[0] - 13} ${w[1]}v-13h13`} className="fig-thin" />
          {arc(40, f.angle)}
          {text(foot, `${f.angle}°`, 60, -18)}
          {text([Math.cos(r) / 2, Math.sin(r) / 2], `${f.length} ${page.ref.p.u ?? 'm'}`, -16, -14, 'end')}
          {f.want === 'top' ? text([top[0], top[1] / 2], 'h', 20) : text([top[0] / 2, 0], 'h', 0, 22)}
          <circle cx={p[0]} cy={p[1]} r="4" className="fig-dot" />
        </>
      )
    }
    if (f.kind === 'right') {
      const q = to(f.b)
      return (
        <>
          <path d={path([f.a, f.b, f.c].map(to)) + 'Z'} className="fig-line" />
          <path d={`M${q[0] - 14} ${q[1]}v-14h14`} className="fig-thin" />
          {out(f.a, f.b, f.c, f.labels[0])}
          {out(f.b, f.c, f.a, f.labels[1])}
          {out(f.a, f.c, f.b, f.labels[2])}
        </>
      )
    }
    const [lo, hi] = [from([0, H]), from([W, 0])]
    const ticks = (a: number, b: number) => Array.from({ length: Math.floor(b) - Math.ceil(a) + 1 }, (_, i) => Math.ceil(a) + i)
    const grid = (
      <>
        {ticks(lo[0], hi[0]).map((x) => <path key={`x${x}`} d={`M${to([x, 0])[0]} 0V${H}`} className={x ? 'fig-grid' : 'fig-axis'} />)}
        {ticks(lo[1], hi[1]).map((y) => <path key={`y${y}`} d={`M0 ${to([0, y])[1]}H${W}`} className={y ? 'fig-grid' : 'fig-axis'} />)}
      </>
    )
    if (f.kind === 'points')
      return (
        <>
          {grid}
          {[f.p, f.q].map((q) => { const [x, y] = to(q); return <g key={q.join()}><circle cx={x} cy={y} r="6" className="fig-dot" /><text x={x + 12} y={y + 22} className="fig-text sm">({show(q[0])}, {show(q[1])})</text></g> })}
        </>
      )
    const fx = (x: number) => f.a * x * x + f.b * x + f.c
    const xs = Array.from({ length: 121 }, (_, i) => lo[0] + ((hi[0] - lo[0]) * i) / 120)
    const p = to([f.x, fx(f.x)])
    return (
      <>
        {grid}
        <path d={path(xs.filter((x) => Math.abs(fx(x) - fx(f.x)) < 9).map((x) => to([x, fx(x)])))} className="fig-line" />
        <circle cx={p[0]} cy={p[1]} r="6" className="fig-dot" />
        <text x={p[0] + (2 * f.a * f.x + f.b >= 0 ? 16 : -16)} y={p[1] + 20} textAnchor={2 * f.a * f.x + f.b >= 0 ? 'start' : 'end'} className="fig-text sm">
          ({show(f.x)}, {show(fx(f.x))})
        </text>
      </>
    )
  }
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${W} ${H}`}
      className={`figure ${f.kind} ${onStroke ? 'drawable' : ''}`}
      role="img"
      aria-label={label ?? `Figure for: ${page.prompt}${onStroke ? ' Draw on it by dragging, or tap two points. With a keyboard, move with the arrow keys and press Enter at each end of the line.' : ''}`}
      tabIndex={onStroke ? 0 : undefined}
      onKeyDown={type}
      onBlur={() => setCursor(null)}
      onPointerDown={(e) => {
        if (!onStroke) return
        e.currentTarget.setPointerCapture(e.pointerId)
        setLive([at(e)])
      }}
      onPointerMove={(e) => live.length > 0 && setLive([...live, at(e)])}
      onPointerUp={finish}
      onPointerCancel={() => setLive([])}
    >
      {body()}
      {marks.map((m) => {
        const pts = (m.by === 'lent' && m.snap ? m.snap : m.pts).map(to)
        const foot = m.snap && f.kind === 'triangle' ? m.snap : null
        let corner = null
        if (foot) {
          const [a, o, c] = [to(f.kind === 'triangle' ? f.a : [0, 0]), to(foot[1]), to(f.kind === 'triangle' ? f.c : [0, 0])]
          const unit = (p: Pt): Pt => {
            const l = Math.hypot(p[0] - o[0], p[1] - o[1])
            return [((p[0] - o[0]) / l) * 14, ((p[1] - o[1]) / l) * 14]
          }
          const [u, v] = [unit(a), unit(c)]
          corner = <path d={path([[o[0] + u[0], o[1] + u[1]], [o[0] + u[0] + v[0], o[1] + u[1] + v[1]], [o[0] + v[0], o[1] + v[1]]])} className="stroke thin" />
        }
        return (
          <g key={m.id} className={`mark ${m.by} ${m.state ?? ''}`}>
            <path d={m.by === 'lent' && m.snap ? wobble(pts) : path(pts)} className="stroke" pathLength={1} />
            {corner}
          </g>
        )
      })}
      {live.length > 1 && <path d={path(live)} className="stroke live" />}
      {cursor && onStroke && <path d={`M${cursor[0] - 9} ${cursor[1]}h18M${cursor[0]} ${cursor[1] - 9}v18`} className="stroke thin" />}
      {tap && <circle cx={tap[0]} cy={tap[1]} r="5" className="tap" />}
    </svg>
  )
}
