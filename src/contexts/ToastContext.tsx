import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'

type Kind = 'success' | 'error' | 'info'
interface Toast { id: number; kind: Kind; message: string }

const ToastContext = createContext<((kind: Kind, message: string) => void) | null>(null)

const STYLE: Record<Kind, { cls: string; Icon: typeof Info }> = {
  success: { cls: 'bg-success-bg text-success-fg', Icon: CheckCircle2 },
  error: { cls: 'bg-danger-bg text-danger-fg', Icon: XCircle },
  info: { cls: 'bg-info-bg text-info-fg', Icon: Info },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, kind, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3500)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[100] flex flex-col gap-2 sm:w-96" role="status" aria-live="polite">
        {toasts.map((t) => {
          const { cls, Icon } = STYLE[t.kind]
          return (
            <div key={t.id} className={`animate-pop flex items-start gap-3 rounded-2xl border border-line px-4 py-3 shadow-soft ${cls}`}>
              <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
              <p className="flex-1 text-sm font-medium">{t.message}</p>
              <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Tutup notifikasi" className="rounded-lg p-0.5 hover:bg-white/60">
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const push = useContext(ToastContext)
  if (!push) throw new Error('useToast harus di dalam ToastProvider')
  return {
    success: (m: string) => push('success', m),
    error: (m: string) => push('error', m),
    info: (m: string) => push('info', m),
  }
}
