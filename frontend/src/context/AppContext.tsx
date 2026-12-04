import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { CheckCircle2, XCircle, X } from 'lucide-react'
import { getGuestToken } from '../utils/api'

type Toast = { id: number; message: string; type: 'success' | 'error' }
interface AppContextValue { toasts: Toast[]; notify: (message: string, type?: 'success' | 'error') => void; dismiss: (id: number) => void }
const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = useCallback((id: number) => setToasts(t => t.filter(x => x.id !== id)), [])
  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    window.setTimeout(() => dismiss(id), 4500)
  }, [dismiss])
  useEffect(() => {
    const boot = async () => {
      if (!localStorage.getItem('salesai_token')) localStorage.setItem('salesai_token', await getGuestToken())
    }
    void boot()
  }, [])
  return <AppContext.Provider value={{ toasts, notify, dismiss }}>
    {children}
    <div className="fixed bottom-5 right-5 z-[100] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2">
      {toasts.map(t => <div key={t.id} className={`fade-in flex items-start gap-3 rounded-xl border bg-white p-4 shadow-xl ${t.type === 'error' ? 'border-red-200' : 'border-line'}`}>
        {t.type === 'error' ? <XCircle className="mt-0.5 text-red-500" size={19} /> : <CheckCircle2 className="mt-0.5 text-moss" size={19} />}
        <p className="flex-1 text-sm leading-6 text-ink">{t.message}</p>
        <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification"><X size={16} className="text-slate-400" /></button>
      </div>)}
    </div>
  </AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider missing')
  return ctx
}
