import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Check, CircleAlert } from 'lucide-react'

type ToastTone = 'done' | 'warn'
type Show = (message: string, tone?: ToastTone) => void

const ToastContext = createContext<Show>(() => {})

/** Short messages at the bottom of the screen. Use the "warn" tone when something could not be done: it stays longer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null)
  const timer = useRef(0)
  const show = useCallback<Show>((message, tone = 'done') => {
    window.clearTimeout(timer.current)
    setToast({ message, tone })
    timer.current = window.setTimeout(() => setToast(null), tone === 'warn' ? 6000 : 3500)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div role={toast.tone === 'warn' ? 'alert' : 'status'}
          className="fixed z-50 bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 w-max max-w-[min(92vw,32rem)] flex items-start gap-2 bg-[#141413] text-white text-[13px] px-4 py-2.5 rounded-xl shadow-lg">
          {toast.tone === 'warn' ? <CircleAlert size={15} className="mt-0.5 shrink-0 text-[#FBBF24]" /> : <Check size={15} className="mt-0.5 shrink-0" />} {toast.message}
        </div>
      )}
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)
