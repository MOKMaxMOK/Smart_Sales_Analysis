import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import Analysis from './pages/Analysis'
import Members from './pages/Members'
import Inventory from './pages/Inventory'
import AIAdvisor from './pages/AIAdvisor'

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route index element={<Dashboard />} /><Route path="upload" element={<Upload />} /><Route path="analysis" element={<Analysis />} />
    <Route path="members" element={<Members />} /><Route path="inventory" element={<Inventory />} /><Route path="ai" element={<AIAdvisor />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes>
}
