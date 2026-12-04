import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, UploadCloud, BarChart3, UsersRound, PackageSearch, Sparkles, Leaf, Menu, X, Database, ChevronDown, Bell, CircleHelp } from 'lucide-react'
import { useApp } from '../context/AppContext'

const nav = [
  { to: '/', label: 'Overview', en: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/upload', label: 'Data Import', en: 'Data import', icon: UploadCloud },
  { to: '/analysis', label: 'Sales Analysis', en: 'Sales analysis', icon: BarChart3 },
  { to: '/members', label: 'Member Segments', en: 'Members', icon: UsersRound },
  { to: '/inventory', label: 'Inventory Forecast', en: 'Inventory', icon: PackageSearch },
  { to: '/ai', label: 'AI Advisor', en: 'AI advisor', icon: Sparkles },
]
const titles: Record<string, { title: string; sub: string }> = {
  '/': { title: 'Overview', sub: 'Understand performance and make every decision with evidence' },
  '/upload': { title: 'Data Import & Cleaning', sub: 'Upload CSV or Excel and automatically check data quality' },
  '/analysis': { title: 'Multi-dimensional Sales Analysis', sub: 'Explore sales across time, categories and regions' },
  '/members': { title: 'RFM Member Segments', sub: 'Identify the customers who matter most through purchasing behaviour' },
  '/inventory': { title: 'Intelligent Inventory Forecast', sub: 'Anticipate replenishment needs and reduce stockouts and overstock' },
  '/ai': { title: 'AI Business Advisor', sub: 'Turn your local business data into actionable recommendations' },
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const current = titles[pathname] || titles['/']
  return <div className="min-h-screen bg-cream">
    {open && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[256px] flex-col bg-ink text-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-24 items-center gap-3 px-7">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-lime text-ink"><BarChart3 size={22} strokeWidth={2.5} /></div>
        <div><div className="text-[21px] font-bold tracking-tight">Sales<span className="text-lime">AI</span></div><div className="text-[10px] uppercase tracking-[.19em] text-white/45">Analytics Platform</div></div>
        <button className="ml-auto text-white/60 lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
      </div>
      <div className="mx-5 mb-6 rounded-xl border border-white/10 bg-white/[.04] p-3.5">
        <div className="flex items-center gap-2 text-[11px] text-white/50"><span className="h-1.5 w-1.5 rounded-full bg-lime" />LOCAL WORKSPACE</div>
        <div className="mt-2 flex items-center justify-between"><span className="text-sm font-medium">My Store</span><ChevronDown size={14} className="text-white/40" /></div>
      </div>
      <nav className="flex-1 space-y-1 px-4">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Workspace</p>
        {nav.map(item => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] transition ${isActive ? 'bg-lime font-semibold text-ink' : 'text-white/60 hover:bg-white/[.06] hover:text-white'}`}>
          <item.icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.to === '/ai' && <span className="ml-auto rounded bg-orange/20 px-1.5 py-0.5 text-[9px] font-bold text-orange">AI</span>}
        </NavLink>)}
      </nav>
      <div className="m-4 rounded-xl border border-white/10 bg-gradient-to-br from-white/[.07] to-transparent p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Leaf size={16} className="text-lime" />Local-first. Your data stays yours.</div>
        <p className="text-[11px] leading-5 text-white/45">Analytics and forecasts run in your environment. Only AI recommendations use your configured API.</p>
        <div className="mt-3 flex items-center gap-1.5 text-[10px] text-lime"><span className="h-1.5 w-1.5 rounded-full bg-lime" />PostgreSQL · MongoDB · Redis</div>
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-6 py-5">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-[#385444] text-xs font-semibold text-lime">GU</div>
        <div><div className="text-xs font-medium">Guest Workspace</div><div className="text-[10px] text-white/35">Anonymous · No sign-in required</div></div>
        <CircleHelp size={16} className="ml-auto text-white/30" />
      </div>
    </aside>
    <div className="lg:pl-[256px]">
      <header className="sticky top-0 z-30 flex h-[76px] items-center border-b border-line bg-cream/90 px-5 backdrop-blur-xl sm:px-8">
        <button className="mr-3 rounded-lg p-2 hover:bg-sage lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
        <div><h1 className="text-[17px] font-bold tracking-tight sm:text-lg">{current.title}</h1><p className="hidden text-[11px] text-slate-500 sm:block">{current.sub}</p></div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] text-slate-600 md:flex"><Database size={13} className="text-moss" />Local Database<span className="ml-1 h-1.5 w-1.5 rounded-full bg-emerald-500" /></div>
          <button className="rounded-full border border-line bg-white p-2.5 text-slate-500 hover:text-ink" aria-label="Notifications"><Bell size={16} /></button>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-moss text-[11px] font-bold text-white">SA</div>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] p-5 sm:p-8"><Outlet /></main>
    </div>
  </div>
}
