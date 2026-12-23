import type { Node } from './math.ts'
import { readLine } from './math.ts'
import type { Page } from './pages.ts'

/** Sets typed maths the way a hand writes it: real fractions, roots and powers, one token per span. */
export function Ink({ text, page }: { text: string; page: Page }) {
  let i = 0
  const t = (s: string, cls = '') => (
    <span key={i} className={`tk ${cls}`} style={{ '--i': i++ } as React.CSSProperties}>
      {s}
    </span>
  )
  /** The hook grows with what is under the bar, so the two always meet. */
  const root = (n: Node) => (
    <span className="root" key={`o${i}`}>
      <span className="tk hook" style={{ '--i': i++ } as React.CSSProperties}>
        <b>√</b>
        <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.6 12.4 L2.8 10.8 L5.2 19 L10 0.9" /></svg>
      </span>
      <span className="over">{draw(n)}</span>
    </span>
  )
  const small = (n: Node): boolean => n.k === 'num' || n.k === 'var' || n.k === 'par' || (n.k === 'unit' && small(n.a)) || (n.k === 'bin' && (n.op === '^' || (n.op === '*' && small(n.a) && small(n.b))))
  const draw = (n: Node): React.ReactNode => {
    switch (n.k) {
      case 'num':
        return t(n.s)
      case 'var':
        return /^v_?[xy]0?$/i.test(n.s) ? [t(n.s[0]), <sub key={`s${i}`}>{t(n.s.replace(/^v_?/i, ''))}</sub>] : t(n.s.replace(/'/g, '′'))
      case 'neg':
        return [t(n.s ?? '−'), draw(n.a)]
      case 'par':
        return [t('('), draw(n.a), t(')')]
      case 'unit':
        return [draw(n.a), t((n.s === '°' ? '' : '\u2009') + n.s, 'unit')]
      case 'fn':
        return n.n === 'sqrt' ? root(n.a) : [t(n.n), t('('), draw(n.a), t(')')]
      case 'bin':
        if (n.s === '%') return [draw(n.a), t('%')]
        if (n.op === '^') return [draw(n.a), <sup key={`p${i}`}>{draw(n.b)}</sup>]
        if (n.op === '/' && small(n.a) && small(n.b)) {
          const bare = (m: Node) => (m.k === 'par' ? m.a : m)
          return (
            <span className="frac" key={`f${i}`}>
              <span>{draw(bare(n.a))}</span>
              <span>{draw(bare(n.b))}</span>
            </span>
          )
        }
        return n.s === '' ? [draw(n.a), draw(n.b)] : [draw(n.a), t(n.s, 'op'), draw(n.b)]
    }
  }
  try {
    // "0.8 x p" is a multiplication on a page whose unknown is p.
    const line = readLine(page.ref.family === 'percent' ? text.replace(/([\dp%)]) x (?=[\dp$(])/gi, '$1 · ') : text, page.names, page.units, true)
    return (
      <span className="ink">
        {line.parts.map((sides, p) => (
          <span key={p}>
            {p > 0 && (/\bor\b|±/.test(text) ? t('or', 'op') : /\band\b/.test(text) ? t('and', 'op') : <span className="comma">{t(',')}</span>)}
            {sides.map((s, k) => (
              <span key={k} className="side">
                {k > 0 && t(line.rel[p]?.[k - 1] ?? '=', 'op')}
                {draw(s)}
              </span>
            ))}
          </span>
        ))}
      </span>
    )
  } catch {
    // A side note such as "D = 2^2 - 4*1" is not about x, but it can still look like maths.
    return <span className="ink">{t(text.replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/\s*\*\s*/g, ' · ').replace(/-/g, '−'))}</span>
  }
}
