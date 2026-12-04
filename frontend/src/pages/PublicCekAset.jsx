import { useState, useEffect } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'
import { API_BASE_URL } from '../lib/api'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import {
  Boxes,
  QrCode,
  ShieldCheck,
  Building2,
  User,
  Search,
  Calendar,
  Laptop,
  Car,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Tag,
  ArrowLeft,
} from 'lucide-react'

export default function PublicCekAset() {
  const { kode: paramKode } = useParams()
  const [searchParams] = useSearchParams()
  const queryKode = searchParams.get('kode') || paramKode || ''

  const [inputCode, setInputCode] = useState(queryKode)
  const [loading, setLoading] = useState(Boolean(queryKode))
  const [assetData, setAssetData] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (queryKode) {
      fetchAsset(queryKode)
    }
  }, [queryKode])

  async function fetchAsset(kode) {
    if (!kode.trim()) return
    setLoading(true)
    setErrorMsg('')
    setAssetData(null)

    try {
      const res = await axios.get(`${API_BASE_URL}/public/cek-aset/${encodeURIComponent(kode.trim())}`)
      setAssetData(res.data)
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Barang Milik Negara dengan kode tersebut tidak ditemukan dalam katalog resmi.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(e) {
    e.preventDefault()
    fetchAsset(inputCode)
  }

  const item = assetData?.item

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans text-slate-800 antialiased selection:bg-navy selection:text-white">
      {/* Top Bar Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 py-4 px-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoKemendagri} alt="Logo Kemendagri" className="w-9 h-9 object-contain" />
            <div>
              <h1 className="font-extrabold text-sm sm:text-base tracking-wide uppercase">
                Inspektorat Jenderal Kemendagri
              </h1>
              <p className="text-[11px] text-slate-400">Kartu Identitas Digital Aset BMN (Stiker Barcode)</p>
            </div>
          </div>

          <Link
            to="/login"
            className="text-xs font-semibold bg-white/10 hover:bg-white/20 text-white px-3.5 py-1.5 rounded-xl transition-colors"
          >
            Masuk Sistem &rarr;
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl w-full mx-auto p-4 sm:p-6 my-auto space-y-6">
        {/* Form Input / Scan Ulang */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Scan / ketik NUP, Kode BMN, atau No Polisi..."
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputCode.trim()}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              {loading ? 'Mencari...' : 'Periksa'}
            </button>
          </form>
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="bg-white p-12 text-center rounded-2xl shadow-xs border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-900 border-t-transparent mb-3"></div>
            <p className="text-xs font-semibold text-slate-600">Mengambil data identitas aset dari katalog BMN...</p>
          </div>
        )}

        {/* Kartu Identitas Digital Aset (Sukses) */}
        {!loading && item && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header Identity Card */}
            <div className="bg-linear-to-r from-slate-900 via-navy to-slate-900 text-white p-6 relative">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-white/10 rounded-xl border border-white/20">
                    {item.nomor_polisi ? <Car size={20} className="text-amber-300" /> : <Boxes size={20} className="text-sky-300" />}
                  </span>
                  <div>
                    <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">
                      SAKTI KEMENKEU REPUBLIK INDONESIA
                    </span>
                    <h3 className="font-bold text-sm tracking-wide">KARTU INVENTARIS BMN RESMI</h3>
                  </div>
                </div>

                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-[10px] font-extrabold uppercase">
                  Terdaftar
                </span>
              </div>

              {/* Nama & NUP */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">{item.itemName}</h2>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 font-mono text-xs text-slate-300">
                  <span className="bg-white/10 px-2 py-0.5 rounded">NUP: {item.nup || '-'}</span>
                  <span>•</span>
                  <span>Kode BMN: {item.kode_bmn}</span>
                  {item.nomor_polisi && (
                    <>
                      <span>•</span>
                      <span className="bg-amber-400 text-slate-950 font-bold px-2 py-0.5 rounded">
                        {item.nomor_polisi}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Foto Fisik Aset (Jika Ada) */}
            {item.foto_url && (
              <div className="p-6 bg-slate-50 border-b border-slate-200 text-center">
                <img
                  src={item.foto_url}
                  alt={item.itemName}
                  className="max-h-56 mx-auto rounded-xl object-contain shadow-xs border border-slate-200 bg-white"
                />
              </div>
            )}

            {/* Detail Spesifikasi & Lokasi Resmi */}
            <div className="p-6 sm:p-8 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 text-[11px] block">Merk / Tipe:</span>
                  <span className="font-bold text-slate-900 block mt-0.5">{item.merk_tipe || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Tahun Perolehan:</span>
                  <span className="font-bold text-slate-900 block mt-0.5 font-mono">{item.tahunPerolehan}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Kondisi Fisik:</span>
                  <span className="inline-block mt-0.5 capitalize font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {item.kondisi}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">Status Penggunaan:</span>
                  <span className="inline-block mt-0.5 font-semibold text-slate-800 capitalize">
                    {item.status_penggunaan?.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Penempatan & Penanggung Jawab */}
              <div className="space-y-3 pt-2">
                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <MapPin size={14} className="text-rose-500" /> Lokasi Ruangan Resmi:
                  </span>
                  <span className="font-bold text-right text-slate-900">{item.lokasi_ruangan || '-'}</span>
                </div>

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Building2 size={14} className="text-blue-500" /> Unit Kerja Pengguna:
                  </span>
                  <span className="font-semibold text-right text-slate-800">{item.unit_kerja || 'Sekretariat Itjen'}</span>
                </div>

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <User size={14} className="text-emerald-500" /> Penanggung Jawab:
                  </span>
                  <span className="font-bold text-right text-slate-900">{item.penanggung_jawab || 'Subbag BMN & Rumah Tangga'}</span>
                </div>

                {item.nomor_seri && (
                  <div className="flex items-start justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500">Nomor Seri Pabrik (SN):</span>
                    <span className="font-mono text-right text-slate-800">{item.nomor_seri}</span>
                  </div>
                )}
              </div>

              {/* Lencana Legalitas */}
              <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center gap-3">
                <ShieldCheck size={24} className="text-emerald-700 shrink-0" />
                <p className="text-[11px] text-emerald-900 font-medium leading-relaxed">
                  {assetData.legalitas}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Not Found */}
        {!loading && errorMsg && (
          <div className="bg-white rounded-3xl shadow-lg border border-rose-200 text-center p-8 space-y-3">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl mx-auto flex items-center justify-center border border-rose-200">
              <AlertTriangle size={30} />
            </div>
            <h3 className="font-bold text-base text-rose-950">ASET TIDAK TERDAFTAR</h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{errorMsg}</p>
            <p className="text-[11px] text-slate-400">
              Pastikan Anda memindai barcode stiker resmi BMN Kemendagri yang masih terbaca dengan jelas.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-slate-400 text-[11px]">
        &copy; {new Date().getFullYear()} Inspektorat Jenderal Kementerian Dalam Negeri Republik Indonesia.
      </footer>
    </div>
  )
}
