import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

/**
 * Axios instance terpusat dengan interceptor otomatis:
 * - Menyisipkan Authorization: Bearer <token> ke setiap request
 * - Redirect ke /login jika backend mengembalikan 401
 */
const api = axios.create({
  baseURL: API_BASE_URL,
})

// Request interceptor – sisipkan token dari localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor – tangani 401 (token expired / invalid)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Bersihkan sesi lokal lalu arahkan ke halaman login
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
