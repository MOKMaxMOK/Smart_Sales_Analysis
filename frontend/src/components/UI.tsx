import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Inbox, Loader2 } from 'lucide-react'
import { percent } from '../utils/format'

export function MetricCard({ label, value, change, hint, icon, accent = false }: { label: string; value: string; change?: number; hint?: string; icon: ReactNode; accent?: boolean }) {
  return <div className={`rounded-2xl border p-5 shadow-card ${accent ? 'border-moss bg-moss text-white' : 'border-line bg-white'}`}>
    <div className="flex items-start justify-between"><span className={`text-xs font-medium ${accent ? 'text-white/65' : 'text-slate-500'}`}>{label}</span><span className={`grid h-8 w-8 place-items-center rounded-lg ${accent ? 'bg-white/10 text-lime' : 'bg-sage text-moss'}`}>{icon}</span></div>
    <div className="mt-3 text-[27px] font-bold tracking-tight">{value}</div>
    <div className="mt-2 flex items-center gap-2 text-[10px]">{change !== undefined && <span className={`flex items-center gap-0.5 font-semibold ${accent ? 'text-lime' : change >= 0 ? 'text-emerald-600' : 'text-orange'}`}>{change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{percent(change)}</span>}<span className={accent ? 'text-white/45' : 'text-slate-400'}>{hint || 'vs. previous period'}</span></div>
  </div>
}

export function Panel({ title, subtitle, action, children, className = '' }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white shadow-card ${className}`}>
    {(title || action) && <div className="flex items-start justify-between border-b border-line/70 px-5 py-4 sm:px-6"><div><h2 className="text-sm font-bold">{title}</h2>{subtitle && <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>}</div>{action}</div>}
    <div className="p-5 sm:p-6">{children}</div>
  </section>
}

export function Loading({ label = 'Analysing local data…' }: { label?: string }) {
  return <div className="flex min-h-[280px] items-center justify-center gap-3 text-sm text-slate-500"><Loader2 size={20} className="animate-spin text-moss" />{label}</div>
}

export function EmptyState({ title = 'No data yet', description = 'Import sales data and insights will appear here automatically.', action }: { title?: string; description?: string; action?: ReactNode }) {
  return <div className="flex min-h-[260px] flex-col items-center justify-center text-center"><div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-sage text-moss"><Inbox size={26} /></div><h3 className="text-sm font-bold">{title}</h3><p className="mt-2 max-w-sm text-xs leading-5 text-slate-400">{description}</p>{action && <div className="mt-4">{action}</div>}</div>
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-xs text-red-700">{message}{retry && <button onClick={retry} className="ml-3 font-bold underline">Retry</button>}</div>
}
