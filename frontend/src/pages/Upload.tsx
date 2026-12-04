import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2, ShieldCheck, Sparkles, ArrowRight, Database, Clock3 } from 'lucide-react'
import api from '../utils/api'
import { number, errorMessage } from '../utils/format'
import { useApp } from '../context/AppContext'
import { Panel, EmptyState } from '../components/UI'
import type { UploadReport } from '../types'

export default function Upload() {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<UploadReport | null>(null)
  const [error, setError] = useState('')
  const { notify } = useApp()
  const choose = (f?: File) => {
    if (!f) return
    if (!/\.(csv|xlsx|xls)$/i.test(f.name)) { setError('Please upload a CSV or Excel file'); return }
    if (f.size > 50 * 1024 * 1024) { setError('Files cannot exceed 50 MB'); return }
    setError(''); setFile(f); setReport(null)
  }
  const upload = async () => {
    if (!file) return
    setLoading(true); setError('')
    const form = new FormData(); form.append('file', file)
    try {
      const { data } = await api.post<UploadReport>('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      setReport(data)
      notify(data.status === 'queued' ? 'File queued with the local Celery worker' : `Successfully cleaned ${number(data.rows_after || 0)} rows`)
    } catch (e) { setError(errorMessage(e)); notify(errorMessage(e), 'error') } finally { setLoading(false) }
  }
  const columns = ['order_number', 'order_date', 'member_code', 'region', 'sku', 'product_name', 'category', 'quantity', 'unit_price']
  return <div className="fade-in space-y-6">
    <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
      <Panel title="Upload Sales Data" subtitle="CSV and XLSX supported · 50 MB maximum per file">
        <input ref={input} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e => choose(e.target.files?.[0])} />
        <div onDragOver={e => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]) }} onClick={() => input.current?.click()} className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${dragging ? 'border-moss bg-sage' : 'border-line bg-cream/60 hover:border-moss/50 hover:bg-sage/40'}`}>
          <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-white text-moss shadow-card"><UploadCloud size={29} strokeWidth={1.7} /></div>
          <h3 className="text-sm font-bold">Drag and drop a file here, or click to browse</h3><p className="mt-2 text-xs text-slate-400">CSV / XLSX · Up to 50 MB</p>
          <span className="mt-5 rounded-lg border border-line bg-white px-4 py-2 text-[11px] font-semibold text-moss">Choose File</span>
        </div>
        {file && <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-white p-4"><div className="grid h-10 w-10 place-items-center rounded-lg bg-sage text-moss"><FileSpreadsheet size={19} /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{file.name}</p><p className="mt-1 text-[10px] text-slate-400">{(file.size / 1024).toFixed(1)} KB · Ready to upload</p></div>{file && <button onClick={() => { setFile(null); setReport(null) }} className="text-[10px] text-slate-400 hover:text-red-500">Remove</button>}</div>}
        {error && <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600"><AlertTriangle size={15} />{error}</div>}
        <button disabled={!file || loading} onClick={upload} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 text-xs font-bold text-white transition hover:bg-moss disabled:cursor-not-allowed disabled:opacity-35">{loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{loading ? 'Cleaning and writing to your local database…' : 'Upload and Clean Data'}{!loading && <ArrowRight size={15} />}</button>
      </Panel>
      <div className="space-y-4">
        <div className="rounded-2xl bg-moss p-6 text-white"><ShieldCheck size={25} className="text-lime" /><h3 className="mt-4 text-lg font-bold">Your data stays in your environment</h3><p className="mt-2 text-xs leading-6 text-white/60">Cleaning, outlier detection and database writes run locally. Only aggregate metrics are sent to your configured AI provider when you request recommendations.</p><div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-[11px] text-white/65"><div className="flex items-center gap-2"><Database size={13} className="text-lime" />Transactional PostgreSQL writes</div><div className="flex items-center gap-2"><Clock3 size={13} className="text-lime" />Files over 5 MB use Celery automatically</div></div></div>
        <Panel title="Automatic Cleaning Pipeline"><ol className="space-y-4">{['Remove exact duplicate rows', 'Fill missing values with median or mode', 'Convert date, quantity and price data types', 'Detect and flag outliers with IQR', 'Write orders, members and products'].map((x, i) => <li key={x} className="flex items-center gap-3 text-xs text-slate-600"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage text-[10px] font-bold text-moss">{i + 1}</span>{x}</li>)}</ol></Panel>
      </div>
    </div>
    {report && <Panel title={report.status === 'queued' ? 'Background Task Created' : 'Cleaning and Import Complete'} subtitle={report.message || 'Data was safely written to local PostgreSQL'} action={<span className={`rounded-full px-3 py-1 text-[10px] font-bold ${report.status === 'queued' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{report.status === 'queued' ? 'QUEUED' : 'COMPLETED'}</span>}>
      {report.task_id ? <div className="rounded-xl bg-cream p-4 text-xs"><p className="font-semibold">Task ID: {report.task_id}</p><p className="mt-2 text-slate-500">Use GET /api/v1/upload/tasks/{report.task_id} to check progress.</p></div> : <><div className="grid gap-4 sm:grid-cols-3">{[{ label: 'Rows Before', value: number(report.rows_before || 0) }, { label: 'Rows After', value: number(report.rows_after || 0) }, { label: 'Orders Imported', value: number(report.orders_imported || 0) }].map(x => <div key={x.label} className="rounded-xl bg-cream p-4"><p className="text-[10px] text-slate-500">{x.label}</p><p className="mt-2 text-2xl font-bold">{x.value}</p></div>)}</div>
      {!!report.columns_fixed?.length && <div className="mt-5"><p className="text-xs font-bold">Corrected Columns</p><div className="mt-2 flex flex-wrap gap-2">{report.columns_fixed.map(c => <span key={c} className="rounded-md bg-sage px-2 py-1 font-mono text-[10px] text-moss">{c}</span>)}</div></div>}
      {!!report.issues?.length && <div className="mt-5 space-y-2">{report.issues.map((issue, i) => <div key={i} className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50/60 p-3 text-[11px] text-amber-800"><AlertTriangle size={14} className="mt-0.5 shrink-0" /><span><b>{issue.type}{issue.column ? ` · ${issue.column}` : ''}</b>: {issue.count} rows{issue.action ? ` — ${issue.action}` : ''}</span></div>)}</div>}
      {!report.issues?.length && <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs text-emerald-700"><CheckCircle2 size={17} />Data quality looks good. No issues were found.</div>}</>}
    </Panel>}
    <Panel title="CSV Column Format" subtitle="Common English and Traditional Chinese column aliases are also supported"><div className="overflow-x-auto"><div className="flex min-w-max gap-2 rounded-xl bg-cream p-4 font-mono text-[10px] text-slate-600">{columns.map(c => <span key={c} className="rounded-md border border-line bg-white px-2 py-1.5">{c}</span>)}</div></div><p className="mt-3 text-[11px] text-slate-400">The <b className="text-moss">sample_data/</b> folder contains 3 ready-to-use sample CSV files.</p></Panel>
    {!report && <EmptyState title="Ready to get started?" description="Import sales data to generate a cleaning report and update every analysis." />}
  </div>
}
