import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Check } from 'lucide-react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const show = useCallback((m: string) => {
    setMessage(m)
    window.setTimeout(() => setMessage((cur) => (cur === m ? null : cur)), 2600)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      {message && (
        <div role="status" className="fixed z-50 bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-[#141413] text-white text-[13px] px-4 py-2.5 rounded-xl shadow-lg">
          <Check size={15} /> {message}
        </div>
      )}
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)
