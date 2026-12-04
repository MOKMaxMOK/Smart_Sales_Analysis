import { useState } from 'react'
import { Bar, Line } from 'react-chartjs-2'
import { BarChart3, RefreshCw, CalendarDays, Layers3 } from 'lucide-react'
import api from '../utils/api'
import { useApi } from '../hooks/useApi'
import { chartOptions } from '../utils/charts'
import { money, number, errorMessage } from '../utils/format'
import { Panel, Loading, EmptyState, ErrorState } from '../components/UI'
import type { SalesResponse } from '../types'

const localDate = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10) }
export default function Analysis() {
  const [group, setGroup] = useState<'month' | 'category' | 'region'>('month')
  const [type, setType] = useState<'bar' | 'line'>('bar')
  const [start, setStart] = useState(localDate(-365))
  const [end, setEnd] = useState(localDate())
  const { data, loading, error, reload } = useApi<SalesResponse>(() => api.get('/analysis/sales', { params: { start_date: start, end_date: end, group_by: group } }).then(r => r.data), [start, end, group])
  const chart = { labels: data?.labels || [], datasets: [{ label: 'Revenue', data: data?.datasets[0]?.data || [], backgroundColor: type === 'bar' ? '#2f5d46' : 'rgba(47,93,70,.08)', borderColor: '#2f5d46', borderWidth: 2, fill: true, tension: .35, borderRadius: 7, maxBarThickness: 48, pointRadius: 3 }] }
  const maxValue = Math.max(...(data?.datasets[0]?.data || [0]))
  const total = data?.datasets[0]?.data.reduce((a, b) => a + b, 0) || 0
  return <div className="fade-in space-y-6">
    <Panel title="Analysis Filters" subtitle="All queries run directly against your PostgreSQL database">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-[11px] font-medium text-slate-500">Start Date<input type="date" value={start} max={end} onChange={e => setStart(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-xs text-ink outline-none focus:border-moss" /></label>
        <label className="text-[11px] font-medium text-slate-500">End Date<input type="date" value={end} min={start} onChange={e => setEnd(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-xs text-ink outline-none focus:border-moss" /></label>
        <label className="text-[11px] font-medium text-slate-500">Group By<select value={group} onChange={e => setGroup(e.target.value as typeof group)} className="mt-2 w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-xs text-ink outline-none focus:border-moss"><option value="month">Month</option><option value="category">Product Category</option><option value="region">Region</option></select></label>
        <div className="flex items-end"><button onClick={reload} className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-xs font-semibold text-white hover:bg-moss"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Update Analysis</button></div>
      </div>
    </Panel>
    {error && <ErrorState message={errorMessage(error)} retry={reload} />}
    <div className="grid gap-4 sm:grid-cols-3">
      {[{ label: 'Total Revenue', value: money(total), icon: BarChart3 }, { label: 'Average Order Value', value: money(data?.summary.avg_order_value || 0), icon: CalendarDays }, { label: 'Items in View', value: number(data?.labels.length || 0), icon: Layers3 }].map(x => <div key={x.label} className="rounded-2xl border border-line bg-white p-5 shadow-card"><div className="flex items-center justify-between text-xs text-slate-500">{x.label}<x.icon size={17} className="text-moss" /></div><div className="mt-3 text-2xl font-bold">{x.value}</div></div>)}
    </div>
    <Panel title={group === 'month' ? 'Monthly Revenue Trend' : group === 'category' ? 'Revenue by Category' : 'Revenue by Region'} subtitle={`${start} to ${end} · Total ${number(data?.summary.total_orders || 0)} orders`} action={<div className="flex rounded-lg bg-cream p-1"><button onClick={() => setType('bar')} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${type === 'bar' ? 'bg-white shadow-sm' : 'text-slate-400'}`}>Bar</button><button onClick={() => setType('line')} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${type === 'line' ? 'bg-white shadow-sm' : 'text-slate-400'}`}>Line</button></div>}>
      {loading ? <Loading /> : data?.labels.length ? <div className="h-[380px]">{type === 'bar' ? <Bar data={chart} options={chartOptions(true)} /> : <Line data={chart} options={chartOptions(true)} />}</div> : <EmptyState title="No sales data in this period" description="Try a wider date range or import sales data first." />}
    </Panel>
    {!!data?.labels.length && <Panel title="Detailed Ranking" subtitle="Ranked by revenue from highest to lowest"><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-line text-[10px] uppercase tracking-wider text-slate-400"><th className="pb-3">Rank</th><th className="pb-3">{group === 'month' ? 'Month' : group === 'category' ? 'Category' : 'Region'}</th><th className="pb-3 text-right">Revenue</th><th className="pb-3 text-right">Share</th></tr></thead><tbody>{data.labels.map((label, i) => { const value = data.datasets[0].data[i]; return <tr key={label} className="border-b border-line/60 last:border-0"><td className="py-3.5 text-slate-400">{String(i + 1).padStart(2, '0')}</td><td className="font-medium">{label}</td><td className="text-right font-semibold">{money(value)}</td><td className="text-right"><div className="flex items-center justify-end gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-sage"><div className="h-full rounded-full bg-moss" style={{ width: `${maxValue ? value / maxValue * 100 : 0}%` }} /></div><span className="w-10 text-slate-500">{total ? (value / total * 100).toFixed(1) : 0}%</span></div></td></tr> })}</tbody></table></div></Panel>}
  </div>
}
