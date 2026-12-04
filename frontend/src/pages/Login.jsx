import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import { Eye, EyeOff, KeyRound, X, Copy, Info, Award, ClipboardList, Shield, User } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { role: 'Pimpinan', sub: 'Irjen', email: 'irjen@kemendagri.go.id', icon: Award },
  { role: 'Operator TU', sub: 'Irwil 1', email: 'operator.irwil1@kemendagri.go.id', icon: ClipboardList },
  { role: 'Admin BMN', sub: 'Super', email: 'admin.bmn@kemendagri.go.id', icon: Shield },
  { role: 'Staf Pegawai', sub: 'Auditor', email: 'staf.budi@kemendagri.go.id', icon: User },
]

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [copied, setCopied] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Email atau kata sandi salah.')
    } finally {
      setLoading(false)
    }
  }

  async function handleQuickLogin(demoEmail, demoPassword = 'password123') {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError('')
    setLoading(true)
    try {
      await login(demoEmail, demoPassword)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal login cepat.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 lg:p-8 2xl:p-12 font-sans bg-[#eceae5]">
      <div className="w-full max-w-md sm:max-w-lg lg:max-w-4xl 2xl:max-w-5xl rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-2 my-auto bg-[#f7f5f2]">

        <div className="flex flex-col justify-center px-6 sm:px-10 py-8 sm:py-12 lg:py-14 2xl:px-14 2xl:py-16 bg-[#f7f5f2]">
          <div className="flex flex-col items-center mb-7 text-center">
            <img src={logoKemendagri} alt="Logo Kemendagri" className="w-14 h-14 object-contain mb-3" />
            <h1 className="text-2xl font-bold text-ink tracking-tight">Masuk ke Sistem BMN</h1>
            <p className="text-[11px] text-gray-500 mt-1 tracking-wide">INSPEKTORAT JENDERAL KEMENDAGRI</p>
          </div>

          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-[10px] text-gray-400 tracking-widest uppercase">Gunakan akun kedinasan</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full h-11 px-4 text-sm rounded-xl border-0 bg-[#eceae5] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-navy transition"
            />

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-11 px-4 pr-11 text-sm rounded-xl border-0 bg-[#eceae5] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-navy transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-gray-500 hover:text-gray-800 transition-colors font-medium cursor-pointer"
              >
                Lupa kata sandi?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-navy hover:bg-navy-light text-white font-bold text-sm rounded-full transition-colors shadow-sm cursor-pointer disabled:opacity-60 mt-1"
            >
              {loading ? 'MEMVERIFIKASI...' : 'MASUK'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-200/80">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10px] font-bold text-navy/70 uppercase tracking-wider">
                Akses Demo
              </span>
              <span className="text-[10px] text-gray-400">1-Klik Langsung Masuk</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleQuickLogin(acc.email)}
                    disabled={loading}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200/90 hover:border-navy/30 text-left transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-[11px] font-semibold text-navy flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 truncate">
                        <Icon size={12} className="shrink-0 text-navy/70" />
                        {acc.role}
                      </span>
                      <span className="text-[9px] text-gray-400 font-normal shrink-0">{acc.sub}</span>
                    </div>
                    <div className="text-[10px] text-gray-500 truncate mt-0.5">{acc.email}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <p className="mt-6 text-center text-[10px] text-gray-400">
            &copy; {new Date().getFullYear()} Inspektorat Jenderal Kementerian Dalam Negeri
          </p>
        </div>

        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 border border-gray-100">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-600">
                    <KeyRound size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Lupa Kata Sandi?</h3>
                    <p className="text-xs text-gray-500">Bantuan Akses Akun Kedinasan</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 text-xs text-gray-600 space-y-2.5 border border-gray-100 leading-relaxed">
                <p>
                  Untuk menjaga keamanan aset dan data Barang Milik Negara (BMN), pengaturan ulang kata sandi akun kedinasan dilakukan secara terpusat oleh <strong className="text-gray-900">Administrator BMN</strong>.
                </p>
                <div className="pt-2 border-t border-gray-200/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Unit Pengelola:</span>
                    <span className="font-semibold text-gray-800">Subbag BMN &amp; Rumah Tangga</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Email Admin:</span>
                    <span className="font-mono font-semibold text-gray-800 text-[11px]">admin.bmn@kemendagri.go.id</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Lokasi:</span>
                    <span className="font-semibold text-gray-800">Gedung Itjen Kemendagri</span>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-gray-600 bg-blue-50/60 border border-blue-100 p-3 rounded-xl flex items-start gap-2">
                <Info size={14} className="text-blue-600 shrink-0 mt-0.5" />
                <p>Silakan hubungi Administrator atau Operator TU di unit kerja Anda untuk melakukan reset kata sandi ke sandi default.</p>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText('admin.bmn@kemendagri.go.id')
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  }}
                  className="flex-1 h-10 border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy size={14} />
                  {copied ? 'Tersalin!' : 'Salin Email Admin'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 h-10 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="relative hidden lg:flex flex-col items-center justify-center overflow-hidden px-12 py-14 bg-[#eceae5]">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full border-[40px] border-[#dedad4]" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full border-[40px] border-[#dedad4]" />
          <div className="absolute top-1/2 -left-14 w-44 h-44 rounded-full -translate-y-1/2 border-[30px] border-[#dedad4]" />

          <div className="relative z-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-lg bg-navy">
              <img src={logoKemendagri} alt="Logo" className="w-11 h-11 object-contain" />
            </div>

            <h2 className="text-3xl font-bold text-ink leading-tight">
              Selamat Datang!
            </h2>

            <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
              Platform resmi pengelolaan Barang Milik Negara (BMN) Itjen Kemendagri. Masukkan akun kedinasan Anda untuk melanjutkan.
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

export default Login
