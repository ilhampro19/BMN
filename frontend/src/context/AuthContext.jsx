import { createContext, useState, useContext } from 'react'
import api from '../lib/api'
import { API_BASE_URL } from '../lib/api'

// Context ini "papan pengumuman" tempat data auth disimpan,
// bisa diakses komponen mana aja tanpa perlu dioper lewat props
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Coba baca token & user dari localStorage saat pertama kali app dibuka.
  // Ini penting supaya kalau user refresh halaman, mereka nggak otomatis
  // ke-logout - status login mereka "diingat" browser.
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  async function login(email, password) {
    const response = await api.post(`${API_BASE_URL}/users/login`, {
      email,
      password,
    })

    const { token, user } = response.data

    // Simpan ke localStorage supaya bertahan meskipun halaman di-refresh
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))

    // Simpan juga ke state supaya komponen yang pakai Context ini
    // langsung update tanpa perlu refresh halaman
    setToken(token)
    setUser(user)
  }

  function logout() {
    api.post('/users/logout').catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
  }

  function updateUserProfile(updatedUserData) {
    const merged = { ...user, ...updatedUserData }
    localStorage.setItem('user', JSON.stringify(merged))
    setUser(merged)
  }

  const value = {
    token,
    user,
    login,
    logout,
    updateUserProfile,
    isAuthenticated: !!token, // true kalau ada token, false kalau null
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Custom hook biar komponen lain tinggal pakai useAuth()
// daripada harus import useContext + AuthContext tiap kali
export function useAuth() {
  return useContext(AuthContext)
}