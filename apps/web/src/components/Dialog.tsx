import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './ui'

const FOCUSABLE = 'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * A pop-up form or question. Keyboard focus stays inside while it's open and
 * goes back where it was afterwards. If anything was typed, closing it by
 * accident (outside click, Escape or the X) asks first.
 */
export function Dialog({ title, onClose, children, footer }: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)
  const typed = useRef(false)
  const [asking, setAsking] = useState(false)

  const tryClose = () => { if (typed.current) setAsking(true); else onClose() }
  const onEscape = useRef(tryClose)
  useEffect(() => { onEscape.current = () => (asking ? setAsking(false) : tryClose()) })

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const box = panel.current!
    if (!box.contains(document.activeElement)) box.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onEscape.current(); return }
      if (e.key !== 'Tab') return
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
      const first = items[0], last = items[items.length - 1]
      if (!first || !last) { e.preventDefault(); return }
      const at = document.activeElement
      if (!box.contains(at) || (e.shiftKey ? at === first || at === box : at === last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (before?.isConnected) before.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-[#141413]/40" onClick={tryClose} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onInput={() => { typed.current = true }}
        className="relative w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] flex flex-col outline-none">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECEAE6]">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button type="button" onClick={tryClose} aria-label="Close"
            className="w-8 h-8 grid place-items-center rounded-lg text-[#686661] hover:bg-[#F1EFEB]">
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {asking ? (
          <div role="alert" className="px-5 py-3 border-t border-[#FDE68A] bg-[#FFFBEB] rounded-b-2xl flex flex-wrap items-center justify-end gap-2">
            <span className="mr-auto text-[13px] font-medium text-[#92400E]">Discard what you entered?</span>
            <Button onClick={onClose}>Discard</Button>
            <Button variant="primary" autoFocus onClick={() => setAsking(false)}>Keep editing</Button>
          </div>
        ) : footer && <div className="px-5 py-3 border-t border-[#ECEAE6] flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}
