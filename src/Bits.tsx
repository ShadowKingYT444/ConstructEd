import { useEffect, useRef } from 'react'

export function Dialog({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    box.current?.showModal()
  }, [])
  return (
    <dialog ref={box} onClose={close} onClick={(e) => e.target === box.current && close()} aria-label={title}>
      <div className="dialog">
        <header>
          <h2>{title}</h2>
          <button className="quiet" onClick={close}>Close</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

/** Symbols that are slow to reach on a phone keyboard. */
/** Typed powers and minus signs, the way print shows them. */
export const written = (t: string) => t.replace(/\^(\d)(?!\d)/g, (_, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace(/(^|[\s(=])-(?=[\s\d(x])/g, '$1−')

export function Keys({ keys, press, erase }: { keys: string[]; press: (k: string) => void; erase: () => void }) {
  const all = [...keys, '²', '√(', '(', ')', '·', '/', '='].filter((k, i, a) => a.indexOf(k) === i)
  // One row, or two rows of the same length, so no key is left alone on a line.
  const n = all.length + 1
  const half = Math.ceil(n / 2)
  return (
    <div className="keys" aria-label="Maths keys" style={{ '--row': n > 10 || all.some((k) => k.length > 2) ? half : n, '--half': n > 7 ? half : n } as React.CSSProperties}>
      {all.map((k) => (
        <button key={k} type="button" className={/^[\w()/=+.,<>-]$/.test(k) ? 'typed' : undefined} onClick={() => press(k === 'or' ? ' or ' : k)}>{k === '√(' ? '√' : k}</button>
      ))}
      <button type="button" className="typed" onClick={erase} aria-label="Delete the last character">⌫</button>
    </div>
  )
}
