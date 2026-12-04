import { useCallback, useEffect, useState } from 'react'

export function useApi<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const run = useCallback(async () => {
    setLoading(true); setError('')
    try { setData(await loader()) } catch (e) { setError((e as { response?: { data?: { detail?: string } } }).response?.data?.detail || (e as Error).message) } finally { setLoading(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { void run() }, [run])
  return { data, setData, loading, error, reload: run }
}
