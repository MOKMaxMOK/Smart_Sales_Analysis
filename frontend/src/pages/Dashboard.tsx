import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { Wallet, ShoppingBag, UsersRound, ReceiptText, ArrowRight, Sparkles, TrendingUp, Layers3, UploadCloud } from 'lucide-react'
import api from '../utils/api'
import { useApi } from '../hooks/useApi'
import { money, number } from '../utils/format'
import { chartOptions, segmentColors } from '../utils/charts'
import { MetricCard, Panel, Loading, EmptyState, ErrorState } from '../components/UI'
import { useApp } from '../context/AppContext'
import type { RFMResponse, SalesResponse } from '../types'

export default function Dashboard() {
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar')
  const { notify } = useApp()
  const sales = useApi<SalesResponse>(() => api.get('/analysis/sales', { params: { group_by: 'month' } }).then(r => r.data))
  const regions = useApi<SalesResponse>(() => api.get('/analysis/sales', { params: { group_by: 'region' } }).then(r => r.data))
  const rfm = useApi<RFMResponse>(async () => { const r = await api.post('/analysis/rfm'); notify('RFM member segments updated'); return r.data }, [])
  const summary = sales.data?.summary
  const groupData = rfm.data?.groups || []
  const segmentChart = { labels: groupData.map(g => g.name), datasets: [{ data: groupData.map(g => g.count), backgroundColor: segmentColors, borderWidth: 3, borderColor: '#fff', hoverOffset: 5 }] }
  const revenueChart = { labels: sales.data?.labels || [], datasets: [{ label: 'Revenue', data: sales.data?.datasets[0]?.data || [], backgroundColor: chartType === 'bar' ? '#2f5d46' : 'rgba(47,93,70,.08)', borderColor: '#2f5d46', borderWidth: 2, borderRadius: 6, maxBarThickness: 38, fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: '#fff' }] }
  if (sales.loading) return <Loading />
  return <div className="fade-in space-y-6">
    <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#eaf0e8] p-5 sm:flex-row sm:items-center sm:p-6">
      <div><div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-moss"><span className="h-1.5 w-1.5 rounded-full bg-moss" />Business overview</div><h2 className="text-xl font-bold tracking-tight sm:text-2xl">{(summary?.total_orders || 0) > 0 ? 'Hello. Let’s explore your business performance.' : 'Your workspace is ready for its first import.'}</h2><p className="mt-1.5 text-xs text-slate-500">{(summary?.total_orders || 0) > 0 ? `Data period: ${summary?.start_date} to ${summary?.end_date}` : 'No sales data has been imported. All metrics are currently empty.'}</p></div>
      <Link to="/upload" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-xs font-semibold text-white transition hover:bg-moss"><UploadCloud size={16} />Import New Data</Link>
    </div>
    {sales.error && <ErrorState message={sales.error} retry={sales.reload} />}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Total Revenue" value={money(summary?.total_revenue || 0)} hint="Current filter period" icon={<Wallet size={17} />} accent />
      <MetricCard label="Total Orders" value={number(summary?.total_orders || 0)} hint="Completed orders" icon={<ShoppingBag size={17} />} />
      <MetricCard label="Average Order Value" value={money(summary?.avg_order_value || 0)} hint="Average per order" icon={<ReceiptText size={17} />} />
      <MetricCard label="Total Members" value={number(rfm.data?.total_members || 0)} hint="Local member records" icon={<UsersRound size={17} />} />
    </div>
    <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
      <Panel title="Revenue Trend" subtitle="Monthly revenue performance" action={<div className="flex rounded-lg bg-cream p-1"><button onClick={() => setChartType('bar')} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${chartType === 'bar' ? 'bg-white text-ink shadow-sm' : 'text-slate-400'}`}>Bar</button><button onClick={() => setChartType('line')} className={`rounded-md px-3 py-1.5 text-[10px] font-semibold ${chartType === 'line' ? 'bg-white text-ink shadow-sm' : 'text-slate-400'}`}>Line</button></div>}>
        {(sales.data?.labels.length || 0) > 0 ? <div className="h-[300px]">{chartType === 'bar' ? <Bar data={revenueChart} options={chartOptions(true)} /> : <Line data={revenueChart} options={chartOptions(true)} />}</div> : <EmptyState title="No revenue data yet" description="Import sales data to see your monthly revenue trend." action={<Link to="/upload" className="text-xs font-bold text-moss">Go to Import →</Link>} />}
      </Panel>
      <Panel title="Member Value Segments" subtitle="RFM behavioural segments · Local K-Means" action={<Link to="/members" className="text-[10px] font-bold text-moss">View All</Link>}>
        {rfm.loading ? <Loading label="Calculating RFM segments…" /> : groupData.length ? <><div className="relative mx-auto h-[210px]"><Doughnut data={segmentChart} options={{ responsive: true, maintainAspectRatio: false, cutout: '72%', plugins: { legend: { display: false } } }} /><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-bold">{number(rfm.data?.total_members || 0)}</span><span className="text-[10px] text-slate-400">Total Members</span></div></div><div className="mt-4 space-y-2.5">{groupData.map((g, i) => <div key={g.name} className="flex items-center gap-2 text-xs"><span className="h-2 w-2 rounded-full" style={{ background: segmentColors[i] }} /><span className="text-slate-600">{g.name}</span><span className="ml-auto font-semibold">{number(g.count)}</span><span className="w-9 text-right text-[10px] text-slate-400">{Math.round(g.count / (rfm.data?.total_members || 1) * 100)}%</span></div>)}</div></> : <EmptyState title="No member segments yet" description="Import member and order data to run RFM analysis." />}
      </Panel>
    </div>
    <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
      <Panel title="Regional Sales Performance" subtitle="Compare revenue across regions">
        {(regions.data?.labels.length || 0) > 0 ? <div className="h-[260px]"><Bar data={{ labels: regions.data?.labels, datasets: [{ data: regions.data?.datasets[0].data, backgroundColor: '#a8c8b1', borderRadius: 5, maxBarThickness: 36 }] }} options={chartOptions(true)} /></div> : <EmptyState />}
      </Panel>
      <div className="space-y-4">
        <div className="rounded-2xl bg-ink p-6 text-white"><div className="mb-4 flex items-center justify-between"><span className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-ink"><Sparkles size={18} /></span><span className="rounded-full bg-white/10 px-2 py-1 text-[9px] text-lime">OPTIONAL AI</span></div><h3 className="text-lg font-bold">Turn insights into your next action</h3><p className="mt-2 text-xs leading-6 text-white/50">Your AI advisor turns revenue, member and market basket analysis into practical recommendations.</p><Link to="/ai" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-lime">Open AI Advisor <ArrowRight size={14} /></Link></div>
        <div className="rounded-2xl border border-line bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold"><TrendingUp size={16} className="text-moss" />Local Real-time Analytics</div><p className="mt-2 text-[11px] leading-5 text-slate-500">All reports, segments and forecasts run locally. Raw data never leaves your environment for analysis.</p><Link to="/analysis" className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-moss">Explore Sales Analysis<ArrowRight size={12} /></Link></div>
      </div>
    </div>
  </div>
}
