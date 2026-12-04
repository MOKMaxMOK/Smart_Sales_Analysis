import { useState } from 'react'
import { Sparkles, TrendingDown, UsersRound, ShoppingBasket, RefreshCw, ShieldCheck, Clock3, KeyRound } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import api from '../utils/api'
import { errorMessage } from '../utils/format'
import { useApp } from '../context/AppContext'
import { Panel, EmptyState } from '../components/UI'
import type { AIResponse } from '../types'

const types = [
  { id: 'sales_drop', label: 'Revenue Decline', description: 'Identify causes of revenue changes and key improvements', icon: TrendingDown },
  { id: 'member_churn', label: 'Member Churn', description: 'Find at-risk segments and retention actions', icon: UsersRound },
  { id: 'basket', label: 'Market Basket Analysis', description: 'Discover product combinations with Apriori', icon: ShoppingBasket },
] as const
export default function AIAdvisor() {
  const [type, setType] = useState<typeof types[number]['id']>('sales_drop')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AIResponse | null>(null)
  const [error, setError] = useState('')
  const { notify } = useApp()
  const generate = async (regenerate = false) => {
    setLoading(true); setError('')
    try { const { data } = await api.post<AIResponse>('/ai/recommend', { analysis_type: type, regenerate }); setResult(data); notify(regenerate ? 'AI recommendations regenerated' : data.cached ? 'Loaded recommendations from the 24-hour cache' : 'AI recommendations generated') }
    catch (e) { const message = errorMessage(e); setError(message); notify(message, 'error') } finally { setLoading(false) }
  }
  return <div className="fade-in space-y-6">
    <div className="rounded-2xl bg-ink p-6 text-white sm:p-8"><div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold text-lime"><Sparkles size={12} />POWERED BY DEEPSEEK / GEMINI</span><h2 className="mt-4 text-2xl font-bold tracking-tight">From business data to your next best action.</h2><p className="mt-3 text-xs leading-6 text-white/55">Choose an analysis type. SalesAI aggregates metrics and association rules locally, then sends only the required metrics to the AI model. Raw orders and member records are never sent.</p></div><div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-lime text-ink"><Sparkles size={35} /></div></div></div>
    <div className="grid gap-4 md:grid-cols-3">{types.map(x => <button key={x.id} onClick={() => { setType(x.id); setResult(null); setError('') }} className={`rounded-2xl border p-5 text-left shadow-card transition hover:-translate-y-0.5 ${type === x.id ? 'border-moss bg-sage/50 ring-2 ring-moss/10' : 'border-line bg-white'}`}><div className="flex items-center justify-between"><span className={`grid h-10 w-10 place-items-center rounded-xl ${type === x.id ? 'bg-moss text-lime' : 'bg-sage text-moss'}`}><x.icon size={19} /></span>{type === x.id && <span className="rounded-full bg-moss px-2 py-1 text-[9px] font-bold text-white">Selected</span>}</div><h3 className="mt-4 text-sm font-bold">{x.label}</h3><p className="mt-1.5 text-[11px] leading-5 text-slate-500">{x.description}</p></button>)}</div>
    <Panel title="AI Business Recommendations" subtitle="Results are cached for 24 hours to reduce repeat API calls" action={<button onClick={() => generate(!!result)} disabled={loading} className="flex items-center gap-2 rounded-lg bg-ink px-3 py-2 text-[10px] font-bold text-white hover:bg-moss disabled:opacity-50">{loading ? <RefreshCw size={13} className="animate-spin" /> : result ? <RefreshCw size={13} /> : <Sparkles size={13} />}{loading ? 'Generating…' : result ? 'Regenerate' : 'Generate Recommendations'}</button>}>
      {error ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs leading-6 text-amber-800"><div className="flex items-center gap-2 font-bold"><KeyRound size={16} />AI Service Is Not Configured</div><p className="mt-2">{error}</p><p className="mt-2">Set the corresponding API key and <code className="rounded bg-white px-1.5 py-0.5">.env</code> in the project root, along with <code className="rounded bg-white px-1.5 py-0.5">AI_PROVIDER</code>, then restart the backend service. Keys are never included in the frontend.</p></div> : loading ? <div className="flex min-h-[300px] flex-col items-center justify-center"><div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-sage text-moss"><Sparkles size={27} className="animate-pulse" /><span className="absolute inset-0 animate-ping rounded-2xl border border-moss/30" /></div><h3 className="mt-5 text-sm font-bold">Analysing your business data…</h3><p className="mt-2 text-xs text-slate-400">Aggregating local metrics → Building prompt → Calling AI model</p></div> : result ? <div className="fade-in"><div className="mb-5 flex flex-wrap items-center gap-4 rounded-xl bg-cream p-4 text-[10px] text-slate-500"><span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-moss" />Confidence {Math.round(result.confidence * 100)}%</span><span className="flex items-center gap-1.5"><Clock3 size={13} className="text-moss" />{new Date(result.generated_at).toLocaleString('en-HK')}</span>{result.cached && <span className="rounded-full bg-sage px-2 py-1 font-semibold text-moss">Cached result</span>}</div><article className="markdown text-[13px] text-slate-600"><ReactMarkdown>{result.recommendation_text}</ReactMarkdown></article></div> : <EmptyState title="Ready to explore what your data is telling you?" description="Choose an analysis type above and select Generate Recommendations. All other features work without an AI key." />}
    </Panel>
    <div className="grid gap-4 sm:grid-cols-3">{[{ icon: ShieldCheck, title: ' Privacy by Design', text: 'Only aggregate metrics are sent. Raw member data is not shared.' }, { icon: ShoppingBasket, title: 'Open-source Association Analysis', text: 'Market basket analysis runs locally with mlxtend Apriori.' }, { icon: Clock3, title: 'Smart Caching', text: 'MongoDB caching for 24 hours balances performance and cost.' }].map(x => <div key={x.title} className="rounded-xl border border-line bg-white p-4"><x.icon size={17} className="text-moss" /><h4 className="mt-2 text-xs font-bold">{x.title.trim()}</h4><p className="mt-1 text-[10px] leading-5 text-slate-400">{x.text}</p></div>)}</div>
  </div>
}
