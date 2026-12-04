import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'
import { API_BASE_URL } from '../lib/api'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import {
  ShieldCheck,
  AlertTriangle,
  FileText,
  Calendar,
  User,
  Building2,
  CheckCircle2,
  ExternalLink,
  Search,
  ArrowLeft,
  QrCode,
  Laptop,
  Car,
} from 'lucide-react'

export default function PublicValidasiDokumen() {
  const [searchParams] = useSearchParams()
  const docNoParam = searchParams.get('no') || ''
  const nipParam = searchParams.get('nip') || ''

  const [inputNo, setInputNo] = useState(docNoParam)
  const [loading, setLoading] = useState(Boolean(docNoParam))
  const [result, setResult] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (docNoParam) {
      verifyDocument(docNoParam, nipParam)
    }
  }, [docNoParam, nipParam])

  async function verifyDocument(nomor, nip = '') {
    if (!nomor.trim()) return
    setLoading(true)
    setErrorMsg('')
    setResult(null)

    try {
      const res = await axios.get(`${API_BASE_URL}/public/validasi-dokumen`, {
        params: { no: nomor.trim(), nip: nip.trim() },
      })
      setResult(res.data)
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'Dokumen dengan nomor tersebut tidak ditemukan atau belum terdaftar resmi dalam sistem BMN.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(e) {
    e.preventDefault()
    verifyDocument(inputNo)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans text-slate-800 antialiased selection:bg-purple-600 selection:text-white">
      {/* Top Bar Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 py-4 px-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoKemendagri} alt="Logo Kemendagri" className="w-9 h-9 object-contain" />
            <div>
              <h1 className="font-extrabold text-sm sm:text-base tracking-wide uppercase">
                Inspektorat Jenderal Kementerian Dalam Negeri
              </h1>
              <p className="text-[11px] text-slate-400">Portal Publik Verifikasi Dokumen &amp; Tanda Tangan Elektronik</p>
            </div>
          </div>

          <Link
            to="/login"
            className="text-xs font-semibold bg-white/10 hover:bg-white/20 text-white px-3.5 py-1.5 rounded-xl transition-colors flex items-center gap-1.5"
          >
            Masuk Sistem &rarr;
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-2xl w-full mx-auto p-4 sm:p-6 my-auto space-y-6">
        {/* Form Pencarian / Scan Manual */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Masukkan Nomor Dokumen / Nomor Surat Tugas / SK..."
                value={inputNo}
                onChange={(e) => setInputNo(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputNo.trim()}
              className="px-4 py-2.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
            >
              {loading ? 'Memeriksa...' : 'Cek Keabsahan'}
            </button>
          </form>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white p-12 text-center rounded-2xl shadow-xs border border-slate-200">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-purple-600 border-t-transparent mb-3"></div>
            <p className="text-xs font-semibold text-slate-600">
              Sedang memverifikasi keabsahan sertifikat dokumen pada pangkalan data resmi...
            </p>
          </div>
        )}

        {/* Hasil Verifikasi Sukses (Valid Document) */}
        {!loading && result && result.is_valid && (
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header Sertifikasi */}
            <div className="bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-900 text-white p-6 text-center relative">
              <div className="w-14 h-14 bg-white/10 rounded-2xl mx-auto flex items-center justify-center border border-white/20 mb-2">
                <ShieldCheck size={32} className="text-emerald-300" />
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest bg-emerald-950/60 text-emerald-200 px-3 py-1 rounded-full border border-emerald-400/30">
                Sertifikasi TTE Terverifikasi
              </span>
              <h2 className="text-lg font-bold mt-2 tracking-tight">DOKUMEN ASLI &amp; SAH TERDAFTAR</h2>
              <p className="text-xs text-emerald-100/90 mt-1">
                Tercatat resmi pada Sistem Pengelolaan BMN Inspektorat Jenderal Kementerian Dalam Negeri
              </p>
            </div>

            {/* Rincian Dokumen */}
            <div className="p-6 sm:p-8 space-y-5 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="text-[11px] text-slate-500 font-medium">Nomor Dokumen / Surat:</div>
                <div className="font-mono font-bold text-sm text-slate-900 break-all">{result.nomor_dokumen}</div>
                <div className="text-[11px] text-purple-900 font-semibold">{result.jenis_dokumen}</div>
              </div>

              {/* Tabel Verifikasi Legalitas */}
              <div className="space-y-3">
                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Instansi Penerbit:</span>
                  <span className="font-bold text-right text-slate-900">{result.instansi}</span>
                </div>

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Unit Pengelola:</span>
                  <span className="font-semibold text-right text-slate-800">{result.unit_kerja}</span>
                </div>

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Pejabat Penandatangan:</span>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{result.penandatangan_nama}</div>
                    <div className="text-[11px] text-slate-500 font-mono">NIP. {result.penandatangan_nip}</div>
                    <div className="text-[10px] text-slate-400">{result.penandatangan_jabatan}</div>
                  </div>
                </div>

                {result.pihak_kedua_nama && (
                  <div className="flex items-start justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500">Pihak Penerima / Pemohon:</span>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{result.pihak_kedua_nama}</div>
                      {result.pihak_kedua_nip && (
                        <div className="text-[11px] text-slate-500 font-mono">NIP. {result.pihak_kedua_nip}</div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Tanggal Pengesahan:</span>
                  <span className="font-semibold text-slate-800">{result.tanggal_dokumen}</span>
                </div>

                <div className="flex items-start justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Otoritas Sertifikasi:</span>
                  <span className="font-bold text-purple-900 text-right">
                    Balai Sertifikasi Elektronik (BSrE) - BSSN
                  </span>
                </div>
              </div>

              {/* Rincian Barang BMN Terkait (Jika Ada) */}
              {result.rincian_barang && (
                <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-200/80 space-y-2">
                  <h4 className="font-bold text-purple-950 flex items-center gap-1.5 text-xs">
                    <FileText size={14} className="text-purple-700" /> Aset BMN Yang Tercantum:
                  </h4>
                  <div className="text-slate-800 space-y-1">
                    <div className="font-bold text-sm">{result.rincian_barang.nama_barang}</div>
                    <div className="text-[11px] text-slate-600 font-mono">
                      NUP: {result.rincian_barang.nup} | Kode: {result.rincian_barang.kode_bmn}
                      {result.rincian_barang.nomor_polisi && (
                        <span className="ml-1 text-slate-900 font-bold bg-amber-200 px-1 rounded">
                          {result.rincian_barang.nomor_polisi}
                        </span>
                      )}
                    </div>
                    {result.rincian_barang.tujuan_wilayah && (
                      <div className="text-[11px] text-slate-600">
                        Tujuan Wilayah: <span className="font-semibold">{result.rincian_barang.tujuan_wilayah}</span>
                      </div>
                    )}
                    {result.rincian_barang.jadwal && (
                      <div className="text-[11px] text-slate-600">
                        Masa Berlaku Izin: <span className="font-semibold">{result.rincian_barang.jadwal}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Catatan Hukum BSrE */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[10px] text-slate-500 leading-relaxed text-justify">
                <span className="font-bold text-slate-700">Ketentuan Hukum:</span> Dokumen ini telah ditandatangani
                secara elektronik menggunakan sertifikat elektronik yang diterbitkan oleh Balai Sertifikasi Elektronik
                (BSrE), Badan Siber dan Sandi Negara (BSSN) sesuai UU No. 11 Tahun 2008 tentang Informasi dan Transaksi
                Elektronik (ITE).
              </div>
            </div>
          </div>
        )}

        {/* Hasil Error (Dokumen Palsu / Tidak Terdaftar) */}
        {!loading && errorMsg && (
          <div className="bg-white rounded-3xl shadow-lg border border-rose-200 overflow-hidden text-center p-8 space-y-3">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl mx-auto flex items-center justify-center border border-rose-200">
              <AlertTriangle size={30} />
            </div>
            <h3 className="font-bold text-base text-rose-950">DOKUMEN TIDAK TERVERIFIKASI</h3>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{errorMsg}</p>
            <p className="text-[11px] text-slate-400">
              Pastikan Anda memasukkan nomor surat/dokumen yang tepat sesuai yang tertera pada lembaran cetak.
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
