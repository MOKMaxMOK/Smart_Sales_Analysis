import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api/v1', timeout: 60000 })
let guestPromise: Promise<string> | null = null

export async function getGuestToken(): Promise<string> {
  if (!guestPromise) guestPromise = api.post('/auth/guest').then(r => r.data.access_token).catch(e => { guestPromise = null; throw e })
  return guestPromise
}

api.interceptors.request.use(async config => {
  const token = localStorage.getItem('salesai_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(r => r, async error => {
  const original = error.config
  if (error.response?.status === 401 && !original._retried && !original.url?.includes('/auth/guest')) {
    original._retried = true
    const token = await getGuestToken()
    localStorage.setItem('salesai_token', token)
    original.headers.Authorization = `Bearer ${token}`
    return api(original)
  }
  return Promise.reject(error)
})

export default api
