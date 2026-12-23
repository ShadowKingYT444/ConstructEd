// Every screen has an address, so Back, Forward and reload do what they do on any other site.
export type View = 'thread' | 'new' | 'card' | 'exam' | 'notes'
export type Place = { view: View; thread?: string; test?: string; loan?: string; notes?: string; example?: boolean }

export function address(p: Place): string {
  if (p.example) return p.loan ? '#/example/alone' : '#/example'
  if (p.loan) return `#/alone/${p.loan}`
  if (p.view === 'thread') return `#/thread/${p.thread}`
  if (p.view === 'notes') return `#/notes/${p.notes}`
  if (p.view === 'exam') return p.test ? `#/exam/${p.test}` : '#/exam'
  return p.view === 'card' ? '#/loans' : '#/'
}

export function placeOf(hash: string): Place {
  const [, name, id] = hash.match(/^#\/(\w+)(?:\/([\w-]+))?$/) ?? []
  if (name === 'example') return { view: 'new', example: true }
  if (name === 'alone' && id) return { view: 'thread', loan: id }
  if (name === 'thread' && id) return { view: 'thread', thread: id }
  if (name === 'notes' && id) return { view: 'notes', notes: id }
  if (name === 'exam') return { view: 'exam', test: id }
  return { view: name === 'loans' ? 'card' : 'new' }
}

/** The exam book and the example lie on top of a page. Once they are closed, Back does not open them again. */
export const onTop = (hash: string) => /^#\/(alone|example)/.test(hash)
