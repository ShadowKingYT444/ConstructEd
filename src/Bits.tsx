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
export function Keys({ keys, press, erase }: { keys: string[]; press: (k: string) => void; erase: () => void }) {
  const all = [...keys, '²', '√(', '(', ')', '·', '/', '='].filter((k, i, a) => a.indexOf(k) === i)
  return (
    <div className="keys" aria-label="Maths keys">
      {all.map((k) => (
        <button key={k} type="button" onClick={() => press(k === 'or' ? ' or ' : k)}>{k === '√(' ? '√' : k}</button>
      ))}
      <button type="button" onClick={erase} aria-label="Delete the last character">⌫</button>
    </div>
  )
}
