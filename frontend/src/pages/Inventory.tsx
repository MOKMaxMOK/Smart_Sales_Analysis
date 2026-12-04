import { useEffect, useState } from 'react'
import { PackageSearch, AlertTriangle, Search, TrendingDown, ShieldCheck, RefreshCw, Boxes } from 'lucide-react'
import api from '../utils/api'
import { useApi } from '../hooks/useApi'
import { number, errorMessage } from '../utils/format'
import { useApp } from '../context/AppContext'
import { Panel, Loading, EmptyState, ErrorState } from '../components/UI'
import type { Product, InventoryPrediction } from '../types'

export default function Inventory() {
  const { notify } = useApp()
  const [products, setProducts] = useState<Product[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [days, setDays] = useState(30)
  const [prediction, setPrediction] = useState<InventoryPrediction | null>(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const productsApi = useApi<{ items: Product[] }>(() => api.get('/inventory/products', { params: { limit: 500 } }).then(r => r.data), [])
  useEffect(() => { if (productsApi.data) { setProducts(productsApi.data.items); if (!selected && productsApi.data.items[0]) setSelected(productsApi.data.items[0].id) } }, [productsApi.data])
  const predict = async () => {
    if (!selected) return
    setLoading(true)
    try { const { data } = await api.post<InventoryPrediction>('/inventory/predict', { product_id: selected, forecast_days: days }); setPrediction(data) }
    catch (e) { notify(errorMessage(e), 'error') } finally { setLoading(false) }
  }
  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
  return <div className="fade-in space-y-6">
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <Panel title="Select Product" subtitle="Search your local product database"><div className="relative mb-4"><Search size={15} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search product name or SKU" className="w-full rounded-xl border border-line bg-cream py-2.5 pl-9 pr-3 text-xs outline-none focus:border-moss" /></div>
        {productsApi.loading ? <Loading /> : productsApi.error ? <ErrorState message={productsApi.error} retry={productsApi.reload} /> : <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">{filtered.map(p => <button key={p.id} onClick={() => { setSelected(p.id); setPrediction(null) }} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selected === p.id ? 'border-moss bg-sage/60' : 'border-line hover:bg-cream'}`}><div className="grid h-10 w-10 place-items-center rounded-lg bg-white text-moss"><Boxes size={18} /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{p.name}</p><p className="mt-1 text-[10px] text-slate-400">{p.sku} · {p.category}</p></div><div className="text-right"><p className="text-xs font-bold">{number(p.current_stock)}</p><p className="text-[9px] text-slate-400">Current Stock</p></div></button>)}{!filtered.length && <EmptyState title="No products found" description="Import sales data containing SKUs first." />}</div>}
      </Panel>
      <div className="space-y-4">
        <Panel title="Forecast Settings" subtitle="Local linear regression using daily sales from the past 90 days"><div className="grid gap-4 sm:grid-cols-[1fr_130px]"><label className="text-[11px] font-medium text-slate-500">Forecast Horizon<div className="mt-2 flex items-center gap-3"><input type="range" min="7" max="180" step="1" value={days} onChange={e => { setDays(Number(e.target.value)); setPrediction(null) }} className="w-full accent-moss" /><span className="w-12 rounded-lg bg-cream px-2 py-1.5 text-center text-xs font-bold">{days} days</span></div></label><button onClick={predict} disabled={!selected || loading} className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-xs font-bold text-white hover:bg-moss disabled:opacity-40">{loading ? <RefreshCw size={14} className="animate-spin" /> : <TrendingDown size={14} />}Run Forecast</button></div></Panel>
        {prediction ? <><div className={`rounded-2xl border p-5 ${prediction.warning ? 'border-orange/30 bg-[#fff5ef]' : 'border-emerald-200 bg-[#f0f8f2]'}`}><div className="flex items-start gap-3">{prediction.warning ? <AlertTriangle size={21} className="mt-0.5 text-orange" /> : <ShieldCheck size={21} className="mt-0.5 text-moss" />}<div><h3 className={`text-sm font-bold ${prediction.warning ? 'text-orange' : 'text-moss'}`}>{prediction.warning ? 'Low Stock Warning: Replenish Soon' : 'Inventory Levels Are Healthy'}</h3><p className="mt-1.5 text-xs leading-5 text-slate-600">{prediction.product_name} over the next {days} days is expected to be <b>{prediction.predicted_30d}</b> units, with projected closing stock of <b>{prediction.projected_stock}</b> units.</p></div></div></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[{ label: 'Current Stock', value: prediction.current_stock }, { label: `${days}-day Forecast`, value: prediction.predicted_30d }, { label: 'Safety Stock', value: prediction.safety_stock }, { label: 'Suggested Restock', value: prediction.suggested_restock }].map(x => <div key={x.label} className="rounded-xl border border-line bg-white p-4 shadow-card"><p className="text-[10px] text-slate-400">{x.label}</p><p className={`mt-2 text-xl font-bold ${x.label === 'Suggested Restock' && prediction.warning ? 'text-orange' : ''}`}>{number(x.value)}</p></div>)}</div>
        <p className="text-[10px] text-slate-400">Model: {prediction.model} · Safety stock = average daily sales × 7</p></> : <EmptyState title="Waiting for Inventory Forecast" description="Select a product and forecast horizon to calculate future demand and replenishment advice locally." />}
      </div>
    </div>
    <Panel title="How the Forecast Works"><div className="grid gap-4 sm:grid-cols-3">{[{ icon: PackageSearch, title: '90-day Sales History', text: 'Aggregate daily quantities by product and include days with no sales.' }, { icon: TrendingDown, title: 'Linear Regression Trend', text: 'Use scikit-learn LinearRegression to estimate the daily demand trend.' }, { icon: ShieldCheck, title: 'Safety Stock Protection', text: 'Use seven days of average demand as a buffer and flag stock below this threshold.' }].map(x => <div key={x.title} className="rounded-xl bg-cream p-4"><x.icon size={18} className="text-moss" /><h4 className="mt-3 text-xs font-bold">{x.title}</h4><p className="mt-1.5 text-[11px] leading-5 text-slate-500">{x.text}</p></div>)}</div></Panel>
  </div>
}
