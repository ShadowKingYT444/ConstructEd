// Units. 150 min is 2.5 h, and 60 m/s is not 60 km/h, so a number is only right together with its unit.

/** Every unit as powers of a length, a time and a mass, with its size. Electricity stands apart. */
const sizes: Record<string, [kind: string, size: number, power?: number]> = {
  mm: ['length', 1e-3], cm: ['length', 1e-2], m: ['length', 1], km: ['length', 1e3], in: ['length', 0.0254], ft: ['length', 0.3048], yd: ['length', 0.9144], mi: ['length', 1609.344],
  mL: ['length', 1e-6, 3], L: ['length', 1e-3, 3],
  s: ['time', 1], min: ['time', 60], h: ['time', 3600],
  mg: ['mass', 1e-3], g: ['mass', 1], kg: ['mass', 1e3],
  N: ['force', 1], kN: ['force', 1e3], V: ['voltage', 1], mA: ['current', 1e-3], A: ['current', 1], 'Ω': ['resistance', 1],
}
const spelled: [RegExp, string][] = [
  [/^(kilomet(er|re)s?|kms?)$/i, 'km'], [/^(centimet(er|re)s?|cms?)$/i, 'cm'], [/^(millimet(er|re)s?|mm)$/i, 'mm'], [/^met(er|re)s?$/i, 'm'], [/^(miles?|mi)$/i, 'mi'], [/^(inch(es)?|in)$/i, 'in'], [/^(feet|foot|ft)$/i, 'ft'], [/^(yards?|yd)$/i, 'yd'],
  [/^(hours?|hrs?|h)$/i, 'h'], [/^(minutes?|mins?)$/i, 'min'], [/^(seconds?|secs?|s)$/i, 's'],
  [/^(kilograms?|kg)$/i, 'kg'], [/^(grams?|g)$/i, 'g'], [/^(lit(er|re)s?|l)$/i, 'L'], [/^ml$/i, 'mL'], [/^newtons?$/i, 'N'], [/^volts?$/i, 'V'], [/^(amps?|amperes?)$/i, 'A'], [/^ohms?$/i, 'Ω'],
]
const one = '(?:kilomet(?:er|re)s?|centimet(?:er|re)s?|millimet(?:er|re)s?|met(?:er|re)s?|miles?|inch(?:es)?|feet|foot|yards?|hours?|hrs?|minutes?|mins?|seconds?|secs?|kilograms?|grams?|lit(?:er|re)s?|newtons?|volts?|amperes?|amps?|ohms?|kms?|cms?|mm|mi|mL|mg|mA|kN|kg|in|ft|yd|m|s|h|g|L|N|V|A|Ω)'
const power = '(?: ?\\^ ?[23]|[23²³])?'
/** A unit as people type it: km/h, mph, cm^2, square cm, m per s. */
export const unitText = `(?:(?:square|sq\\.?|cubic) ?)?(?:mph|km/?hr|kph|${one}${power}(?: ?(?:/| per ) ?${one}${power})?)`

export type Unit = { kind: string; size: number }
export function unitOf(text: string): Unit | null {
  let t = text.trim().replace(/^mph$/i, 'mi/h').replace(/^(kph|km\/?hr)$/i, 'km/h').replace(/ ?per ?/i, '/')
  const word = t.match(/^(square|sq\.?|cubic) ?/i)
  if (word) t = `${t.slice(word[0].length)}${/^c/i.test(word[0]) ? '³' : '²'}`
  const powers: Record<string, number> = {}
  let size = 1
  for (const [i, half] of t.split('/').entries()) {
    const m = half.trim().match(/^([a-zΩ]+?) ?\^? ?([23²³])?$/i)
    const name = m && (sizes[m[1]] ? m[1] : spelled.find(([p]) => p.test(m[1]))?.[1])
    if (!m || !name) return null
    const [kind, worth, own = 1] = sizes[name]
    const p = (i ? -1 : 1) * (m[2] ? (/[2²]/.test(m[2]) ? 2 : 3) : 1)
    powers[kind] = (powers[kind] ?? 0) + p * own
    size *= worth ** p
  }
  return { kind: Object.entries(powers).filter(([, p]) => p).sort().map(([k, p]) => `${k}${p}`).join(' '), size }
}

/**
 * Lengths in the unit the page thinks in. A page about feet still works with cm inside, so 12 ft becomes 12 cm there,
 * and 24 in becomes 2 cm. `own` is the unit of the homework, or "units" when it names none.
 */
export function inOwn(text: string, own: string, inside: string) {
  const one = unitOf(own)?.size
  const found = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+|\\)|π)(\\s*)(${unitText})(?![a-z0-9²³'(^])`, 'gi')
  return text
    .replace(/(?<=[\d)π])\s*(?:square |sq\.? ?)units?\b|(?<=[\d)π])\s*units?(?:²| ?\^ ?2| squared)/gi, ` ${inside}²`)
    .replace(/(?<=[\d)π])\s*units?\b/gi, ` ${inside}`)
    .replace(found, (all: string, end: string, gap: string, u: string) => {
      const got = unitOf(u)
      const power = Number(got?.kind.match(/^length([123])$/)?.[1])
      if (!got || !power) return all
      const times = one ? got.size / one ** power : 1
      const mark = ['', '²', '³'][power - 1]
      if (Math.abs(times - 1) < 1e-9) return `${end}${gap}${inside}${mark}`
      return /\d/.test(end) ? `${Number((Number(end.replace(/,/g, '')) * times).toFixed(6))} ${inside}${mark}` : all
    })
}

/** The names of the common kinds, for a reply such as "km measures a length". */
export const kindName: Record<string, string> = { length1: 'a length', length2: 'an area', length3: 'a volume', time1: 'a time', mass1: 'a mass', 'length1 time-1': 'a speed', 'length1 time-2': 'an acceleration', 'length-3 mass1': 'a density', force1: 'a force', voltage1: 'a voltage', current1: 'a current', resistance1: 'a resistance' }

/** The length, time and mass units that stand behind the numbers of a text, each once. "5 m/s for 2 minutes" has two times. */
export function unitsIn(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [, u] of text.matchAll(new RegExp(`\\d ?-?(${unitText})(?![a-z0-9²³'(^])`, 'gi'))) {
    const t = u.replace(/^mph$/i, 'mi/h').replace(/^(kph|km\/?hr)$/i, 'km/h').replace(/ ?per ?/i, '/').replace(/^(square|sq\.?|cubic) ?/i, '')
    for (const half of t.split('/')) {
      const m = half.trim().match(/^([a-zΩ]+)/i)
      const name = m && (sizes[m[1]] ? m[1] : spelled.find(([p]) => p.test(m[1]))?.[1])
      if (!name) continue
      const list = (out[sizes[name][0]] ??= [])
      if (!list.includes(name)) list.push(name)
    }
  }
  return out
}
