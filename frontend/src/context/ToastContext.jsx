import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from '../lib/utils'

const ToastContext = createContext(null)

const tones = {
  success: {
    icon: CheckCircle2,
    style: 'border-emerald-200 bg-white text-emerald-800',
    iconStyle: 'bg-emerald-100 text-emerald-600',
  },
  error: {
    icon: AlertTriangle,
    style: 'border-red-200 bg-white text-red-800',
    iconStyle: 'bg-red-100 text-red-600',
  },
  info: {
    icon: Info,
    style: 'border-slate-200 bg-white text-navy-900',
    iconStyle: 'bg-blue-50 text-blue-600',
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((items) => items.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (message, type = 'info') => {
      const id = ++counter.current
      setToasts((items) => [...items, { id, message, type }])
      window.setTimeout(() => dismiss(id), 4500)
      return id
    },
    [dismiss],
  )

  const value = {
    toast,
    success: (message) => toast(message, 'success'),
    error: (message) => toast(message, 'error'),
    info: (message) => toast(message, 'info'),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2">
        {toasts.map((item) => {
          const tone = tones[item.type] || tones.info
          const Icon = tone.icon
          return (
            <div
              key={item.id}
              className={cn(
                'pointer-events-auto flex animate-fadeUp items-start gap-3 rounded-2xl border p-3.5 shadow-soft',
                tone.style,
              )}
            >
              <span className={cn('mt-0.5 rounded-full p-1.5', tone.iconStyle)}>
                <Icon size={16} />
              </span>
              <p className="flex-1 pt-0.5 text-sm font-semibold leading-5">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
