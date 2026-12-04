import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { showToast, showConfirm } from '../lib/alerts'
import { useAuth } from '../context/AuthContext'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import {
  ScanLine,
  Plus,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Check,
  X,
  Printer,
  Layers,
  ClipboardCheck,
  Building2,
  Trash2,
} from 'lucide-react'

export default function StockOpname() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isOperator = user?.role === 'operator'

  const [opnameList, setOpnameList] = useState([])
  const [selectedOpname, setSelectedOpname] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')

  // Modals
  const [showModalAdd, setShowModalAdd] = useState(false)
  const [showModalBAST, setShowModalBAST] = useState(false)

  // Input Scan
  const [scanInput, setScanInput] = useState('')
  const [scanKondisi, setScanKondisi] = useState('baik')
  const [scanning, setScanning] = useState(false)

  // Form New Opname
  const [rooms, setRooms] = useState([])
  const [formData, setFormData] = useState({
    judul_kegiatan: 'Sensus Fisik BMN Semester ' + (new Date().getMonth() < 6 ? 'I' : 'II') + ' ' + new Date().getFullYear(),
    tahun_periode: new Date().getFullYear().toString(),
    lokasi_ruangan: 'Semua Ruangan',
    tanggal_mulai: new Date().toISOString().split('T')[0],
    petugas_nama: user?.name || 'Petugas Pengelola BMN',
    petugas_nip: '',
    catatan: '',
  })

  const loadOpnameDetail = useCallback(async (id) => {
    try {
      const res = await api.get(`/stock-opname/${id}`)
      setSelectedOpname(res.data)
    } catch {
      showToast.error('Gagal Memuat Detail', 'Tidak dapat mengambil data rincian opname.')
    }
  }, [])

  const fetchOpnameList = useCallback(async () => {
    try {
      const res = await api.get('/stock-opname')
      setOpnameList(res.data)
      if (res.data.length > 0) {
        setSelectedOpname((current) => {
          if (!current) {
            const active = res.data.find((o) => o.status === 'berlangsung') || res.data[0]
            loadOpnameDetail(active.id)
          }
          return current
        })
      }
    } catch {
      showToast.error('Gagal Memuat Sensus', 'Tidak dapat mengambil daftar kegiatan stock opname.')
    }
  }, [loadOpnameDetail])

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const [opnameRes, itemsRes] = await Promise.all([
          api.get('/stock-opname'),
          api.get('/item'),
        ])
        if (!active) return
        setOpnameList(opnameRes.data)
        const uniqueRooms = Array.from(new Set(itemsRes.data.map((i) => i.lokasi_ruangan).filter(Boolean)))
        setRooms(uniqueRooms)
        if (opnameRes.data.length > 0) {
          const firstActive = opnameRes.data.find((o) => o.status === 'berlangsung') || opnameRes.data[0]
          loadOpnameDetail(firstActive.id)
        }
      } catch {
        if (active) showToast.error('Gagal Memuat Sensus', 'Tidak dapat mengambil daftar kegiatan stock opname.')
      }
    }
    init()
    return () => { active = false }
  }, [loadOpnameDetail])

  async function handleCreateOpname(e) {
    e.preventDefault()
    try {
      const res = await api.post('/stock-opname', formData)
      showToast.success('Sesi Sensus Dibuka', 'Kegiatan Stock Opname berhasil dibuat dengan target barang otomatis.')
      setShowModalAdd(false)
      fetchOpnameList()
      setSelectedOpname(res.data)
    } catch (err) {
      showToast.error('Gagal Membuat Sensus', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleScanSubmit(e) {
    e.preventDefault()
    if (!scanInput.trim() || !selectedOpname) return

    setScanning(true)
    try {
      const res = await api.post(`/stock-opname/${selectedOpname.id}/scan`, {
        kode: scanInput.trim(),
        kondisi_fisik: scanKondisi,
        catatan_fisik: 'Terverifikasi via scan sistem.',
      })

      showToast.success('Fisik Terverifikasi', res.data.message)
      setScanInput('')
      loadOpnameDetail(selectedOpname.id)
      // update opname di list
      setOpnameList((prev) =>
        prev.map((o) => (o.id === selectedOpname.id ? { ...o, ...res.data.summary } : o))
      )
    } catch (err) {
      showToast.error('Gagal Verifikasi', err.response?.data?.message || 'Kode barang tidak ditemukan.')
    } finally {
      setScanning(false)
    }
  }

  async function handleUpdateDetailStatus(detailId, kondisiFisik, statusVerif) {
    try {
      await api.put(`/stock-opname/${selectedOpname.id}/detail/${detailId}`, {
        kondisi_fisik: kondisiFisik,
        status_verifikasi: statusVerif,
        catatan_fisik: 'Diverifikasi manual oleh petugas opname.',
      })
      showToast.success('Status Diperbarui', 'Data fisik barang berhasil diupdate.')
      loadOpnameDetail(selectedOpname.id)
    } catch (err) {
      showToast.error('Gagal Update', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleSelesaiOpname() {
    const confirmed = await showConfirm(
      'Selesaikan Sesi Stock Opname',
      'Apakah seluruh barang di ruangan ini telah diperiksa? Kondisi riil fisik akan disinkronkan ke master inventaris BMN.'
    )
    if (!confirmed) return

    try {
      const res = await api.post(`/stock-opname/${selectedOpname.id}/selesai`, {
        update_kondisi_master: true,
      })
      showToast.success('Sensus Selesai', res.data.message)
      loadOpnameDetail(selectedOpname.id)
      fetchOpnameList()
      setShowModalBAST(true)
    } catch (err) {
      showToast.error('Gagal Menyelesaikan', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleDeleteOpname(id) {
    const confirmed = await showConfirm('Hapus Sesi Sensus', 'Yakin ingin menghapus sesi stock opname ini?')
    if (!confirmed) return

    try {
      await api.delete(`/stock-opname/${id}`)
      showToast.success('Dihapus', 'Sesi stock opname berhasil dihapus.')
      setSelectedOpname(null)
      fetchOpnameList()
    } catch (err) {
      showToast.error('Gagal Menghapus', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  // Filter Details
  const filteredDetails = selectedOpname?.details?.filter((det) => {
    if (filterStatus === 'all') return true
    if (filterStatus === 'belum') return det.status_verifikasi === 'belum_diverifikasi'
    if (filterStatus === 'sesuai') return det.status_verifikasi === 'sesuai' || det.status_verifikasi === 'selisih_kondisi'
    if (filterStatus === 'temuan') return det.status_verifikasi === 'temuan_baru'
    return true
  }) || []

  return (
    <Layout>
      <div className={`space-y-6 ${showModalBAST ? 'print:hidden' : ''}`}>
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-sky-50 text-sky-700 rounded-2xl">
              <ScanLine size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Sensus &amp; Stock Opname Fisik BMN</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Uji petik fisik tahunan, pencocokan barcode KIR ruangan vs fisik riil, dan deteksi barang tak bertuan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(isAdmin || isOperator) && (
              <Button
                onClick={() => setShowModalAdd(true)}
                className="bg-navy hover:bg-navy-light text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Buka Sesi Sensus Baru
              </Button>
            )}
          </div>
        </div>

        {/* Grid Layout: Sidebar List Sesi & Workspace Sensus */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Kolom Kiri: Daftar Sesi Sensus */}
          <div className="lg:col-span-1 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Daftar Sesi Sensus ({opnameList.length})
            </div>

            <div className="space-y-2">
              {opnameList.map((op) => {
                const isSelected = selectedOpname?.id === op.id
                return (
                  <div
                    key={op.id}
                    onClick={() => loadOpnameDetail(op.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/70 border-sky-400 ring-2 ring-sky-400/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded">
                        {op.kode_opname}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          op.status === 'selesai'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {op.status === 'selesai' ? 'Selesai' : 'Berlangsung'}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-xs mt-2 line-clamp-1">{op.judul_kegiatan}</h4>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                      <Building2 size={12} /> {op.lokasi_ruangan || 'Semua Ruangan'}
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 grid grid-cols-3 gap-1 text-center text-[10px]">
                      <div className="bg-slate-50 p-1 rounded">
                        <div className="text-slate-400">Target</div>
                        <div className="font-bold text-slate-700">{op.total_target}</div>
                      </div>
                      <div className="bg-emerald-50 p-1 rounded">
                        <div className="text-emerald-600">Sesuai</div>
                        <div className="font-bold text-emerald-700">{op.total_sesuai}</div>
                      </div>
                      <div className="bg-rose-50 p-1 rounded">
                        <div className="text-rose-600">Belum</div>
                        <div className="font-bold text-rose-700">{op.total_selisih}</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Kolom Kanan: Meja Kerja Sensus / Scanning Workspace */}
          <div className="lg:col-span-3 space-y-4">
            {selectedOpname ? (
              <>
                {/* Detail Header & Summary Metrics */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900">{selectedOpname.judul_kegiatan}</h2>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            selectedOpname.status === 'selesai'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {selectedOpname.status === 'selesai' ? 'Selesai' : 'Sedang Berlangsung'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Ruangan:{' '}
                        <span className="font-bold text-slate-700">{selectedOpname.lokasi_ruangan}</span> | Petugas:{' '}
                        <span className="font-semibold text-slate-700">{selectedOpname.petugas_nama}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowModalBAST(true)}
                        className="text-xs border-slate-300 text-slate-700 h-8"
                      >
                        <Printer size={14} className="mr-1" /> Cetak BAST Sensus
                      </Button>

                      {(isAdmin || isOperator) && selectedOpname.status === 'berlangsung' && (
                        <Button
                          size="sm"
                          onClick={handleSelesaiOpname}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                        >
                          <ClipboardCheck size={14} className="mr-1" /> Tutup &amp; Sinkronkan Fisik
                        </Button>
                      )}

                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteOpname(selectedOpname.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded transition-colors"
                          title="Hapus Sesi"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <div className="text-[11px] text-slate-500 font-semibold">Total Target KIR</div>
                      <div className="text-xl font-extrabold text-slate-800 mt-0.5">
                        {selectedOpname.total_target}
                      </div>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                      <div className="text-[11px] text-emerald-700 font-semibold">Fisik Sesuai</div>
                      <div className="text-xl font-extrabold text-emerald-800 mt-0.5">
                        {selectedOpname.total_sesuai}
                      </div>
                    </div>
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-center">
                      <div className="text-[11px] text-rose-700 font-semibold">Belum Dicek / Hilang</div>
                      <div className="text-xl font-extrabold text-rose-800 mt-0.5">
                        {selectedOpname.total_selisih}
                      </div>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                      <div className="text-[11px] text-amber-700 font-semibold">Temuan Baru / Pindah</div>
                      <div className="text-xl font-extrabold text-amber-800 mt-0.5">
                        {selectedOpname.total_temuan_baru || 0}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Scan Barcode Fisik (Jika Masih Berlangsung) */}
                {selectedOpname.status === 'berlangsung' && (
                  <form
                    onSubmit={handleScanSubmit}
                    className="bg-linear-to-r from-sky-900 to-slate-900 text-white p-4 rounded-2xl shadow-sm flex flex-col md:flex-row items-center gap-3"
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <ScanLine size={20} className="text-sky-300" />
                      <span className="text-xs font-bold tracking-wide uppercase">Scan / Input Fisik:</span>
                    </div>

                    <div className="flex-1 w-full flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Scan Barcode / ketik NUP, Kode BMN, atau No Polisi..."
                        value={scanInput}
                        onChange={(e) => setScanInput(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 bg-white/10 text-white placeholder:text-white/50 border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                        autoFocus
                      />

                      <select
                        value={scanKondisi}
                        onChange={(e) => setScanKondisi(e.target.value)}
                        className="text-xs bg-white text-slate-800 px-3 py-2.5 rounded-xl border-none font-semibold focus:outline-none shrink-0"
                      >
                        <option value="baik">Kondisi: Baik</option>
                        <option value="evaluasi">Kondisi: Rusak Ringan</option>
                        <option value="perhatian">Kondisi: Rusak Berat</option>
                        <option value="hilang">Kondisi: Hilang</option>
                      </select>

                      <Button
                        type="submit"
                        disabled={scanning || !scanInput.trim()}
                        className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs h-9.5 px-4 rounded-xl shrink-0"
                      >
                        {scanning ? 'Mengecek...' : 'Verifikasi'}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Filter Tabs Detail */}
                <div className="flex items-center gap-1.5 border-b border-slate-200 pb-1">
                  <button
                    onClick={() => setFilterStatus('all')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      filterStatus === 'all' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Semua ({selectedOpname.details?.length || 0})
                  </button>
                  <button
                    onClick={() => setFilterStatus('belum')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      filterStatus === 'belum' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Belum Dicek ({selectedOpname.details?.filter((d) => d.status_verifikasi === 'belum_diverifikasi').length || 0})
                  </button>
                  <button
                    onClick={() => setFilterStatus('sesuai')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      filterStatus === 'sesuai' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Fisik Sesuai ({selectedOpname.details?.filter((d) => d.status_verifikasi === 'sesuai' || d.status_verifikasi === 'selisih_kondisi').length || 0})
                  </button>
                  <button
                    onClick={() => setFilterStatus('temuan')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                      filterStatus === 'temuan' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Temuan Baru ({selectedOpname.details?.filter((d) => d.status_verifikasi === 'temuan_baru').length || 0})
                  </button>
                </div>

                {/* Table Hasil Uji Petik Opname */}
                <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="py-2.5 px-4">Barang / NUP</th>
                          <th className="py-2.5 px-4">Kondisi Sistem</th>
                          <th className="py-2.5 px-4">Kondisi Fisik Riil</th>
                          <th className="py-2.5 px-4">Status Hasil Cek</th>
                          <th className="py-2.5 px-4 text-center">Verifikasi Manual</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredDetails.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-400">
                              Tidak ada barang pada kategori ini.
                            </td>
                          </tr>
                        ) : (
                          filteredDetails.map((det) => {
                            return (
                              <tr key={det.id} className="hover:bg-slate-50/80 transition-colors">
                                <td className="py-2.5 px-4">
                                  <div className="font-bold text-slate-900">{det.nama_barang}</div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    NUP: {det.nup} | Kode: {det.kode_bmn}
                                  </div>
                                </td>
                                <td className="py-2.5 px-4">
                                  <span className="capitalize font-semibold text-slate-700">
                                    {det.kondisi_sistem || 'Baik'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4">
                                  {det.kondisi_fisik ? (
                                    <span className="capitalize font-bold text-slate-900">
                                      {det.kondisi_fisik}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic">Belum dicek</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4">
                                  {det.status_verifikasi === 'sesuai' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                      <CheckCircle2 size={12} /> Sesuai
                                    </span>
                                  )}
                                  {det.status_verifikasi === 'selisih_kondisi' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                                      <AlertCircle size={12} /> Selisih Kondisi
                                    </span>
                                  )}
                                  {det.status_verifikasi === 'temuan_baru' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                                      <Layers size={12} /> Temuan Baru
                                    </span>
                                  )}
                                  {det.status_verifikasi === 'belum_diverifikasi' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                      <HelpCircle size={12} /> Belum Terscan
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-center">
                                  {selectedOpname.status === 'berlangsung' && (
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        onClick={() => handleUpdateDetailStatus(det.id, 'baik', 'sesuai')}
                                        className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 p-1.5 rounded-lg text-[10px] font-bold flex items-center gap-0.5"
                                        title="Tandai Fisik Ada & Baik"
                                      >
                                        <Check size={12} /> Ada (Baik)
                                      </button>
                                      <button
                                        onClick={() => handleUpdateDetailStatus(det.id, 'evaluasi', 'selisih_kondisi')}
                                        className="bg-amber-50 text-amber-700 hover:bg-amber-100 p-1.5 rounded-lg text-[10px] font-bold"
                                        title="Tandai Rusak Ringan"
                                      >
                                        Rusak
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white p-10 sm:p-12 text-center rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3 border border-sky-200">
                  <ScanLine size={26} />
                </div>
                <h4 className="text-sm font-bold text-slate-800">Belum Ada Sesi Sensus Dipilih</h4>
                <p className="text-xs text-slate-500 mt-1 mb-4 max-w-md leading-relaxed">
                  Pilih salah satu sesi stock opname dari daftar di sebelah kiri, atau mulai sesi pemeriksaan fisik BMN baru.
                </p>
                {(isAdmin || isOperator) && (
                  <Button
                    onClick={() => setShowModalAdd(true)}
                    className="bg-navy hover:bg-navy-light text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Plus size={15} /> Buka Sesi Sensus Baru
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL BUAT SESI SENSUS BARU */}
      {showModalAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScanLine size={18} className="text-sky-400" />
                <h3 className="font-bold text-sm">Buka Sesi Stock Opname / Sensus Fisik BMN</h3>
              </div>
              <button onClick={() => setShowModalAdd(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateOpname} className="p-6 space-y-4">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Judul Kegiatan Sensus *</Label>
                <input
                  type="text"
                  required
                  value={formData.judul_kegiatan}
                  onChange={(e) => setFormData({ ...formData, judul_kegiatan: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tahun Periode *</Label>
                  <input
                    type="text"
                    required
                    value={formData.tahun_periode}
                    onChange={(e) => setFormData({ ...formData, tahun_periode: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Target Lokasi Ruangan *</Label>
                  <select
                    value={formData.lokasi_ruangan}
                    onChange={(e) => setFormData({ ...formData, lokasi_ruangan: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  >
                    <option value="Semua Ruangan">Semua Ruangan (Sensus Komprehensif)</option>
                    {rooms.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tanggal Mulai Sensus *</Label>
                  <input
                    type="date"
                    required
                    value={formData.tanggal_mulai}
                    onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nama Petugas Pemeriksa *</Label>
                  <input
                    type="text"
                    required
                    value={formData.petugas_nama}
                    onChange={(e) => setFormData({ ...formData, petugas_nama: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Catatan / Rencana Kerja</Label>
                <textarea
                  rows={2}
                  placeholder="Instruksi sensus, dasar surat tugas, atau target penyelesaian..."
                  value={formData.catatan}
                  onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalAdd(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-sky-600 hover:bg-sky-700 text-white">
                  Mulai Sensus &amp; Tarik Data KIR
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CETAK BAST HASIL SENSUS */}
      {showModalBAST && selectedOpname && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 print:static print:inset-auto print:bg-white print:p-0">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden print:max-w-none print:max-h-none print:shadow-none print:rounded-none">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-2">
                <Printer size={18} className="text-amber-400" />
                <h3 className="font-bold text-sm">Berita Acara Hasil Sensus / Stock Opname BMN</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => window.print()}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-8 px-3 rounded-lg cursor-pointer"
                >
                  <Printer size={14} className="mr-1" /> Cetak / Unduh PDF
                </Button>
                <button onClick={() => setShowModalBAST(false)} className="text-slate-400 hover:text-white ml-2 cursor-pointer">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="doc-print-area p-8 overflow-y-auto text-slate-900 font-serif leading-relaxed text-xs print:p-0 print:overflow-visible">
              {/* Kop Resmi Kemendagri Lengkap dengan Logo */}
              <div className="flex items-center gap-4 border-b-[3px] border-double border-slate-900 pb-4 mb-6">
                <img src={logoKemendagri} alt="Logo Kemendagri" className="w-20 h-20 object-contain shrink-0" />
                <div className="text-center flex-1 pr-14">
                  <h2 className="font-bold text-sm tracking-wider uppercase font-sans">
                    KEMENTERIAN DALAM NEGERI REPUBLIK INDONESIA
                  </h2>
                  <h1 className="font-extrabold text-lg tracking-widest uppercase text-navy font-sans">
                    INSPEKTORAT JENDERAL
                  </h1>
                  <p className="text-[11px] text-slate-700 font-sans mt-0.5">
                    Jalan Medan Merdeka Timur No. 8, Jakarta Pusat 10110 | Telp. (021) 3450038
                  </p>
                  <p className="text-[10px] text-slate-600 font-sans font-medium">
                    Laman: itjen.kemendagri.go.id | Pos-el: itjen@kemendagri.go.id
                  </p>
                </div>
              </div>

              <div className="text-center mb-6">
                <h3 className="font-bold text-sm underline tracking-wide uppercase">
                  BERITA ACARA HASIL INVENTARISASI FISIK (STOCK OPNAME) BMN
                </h3>
                <p className="text-xs font-mono mt-1">Nomor: BA-OPNAME/{selectedOpname.kode_opname}</p>
              </div>

              <p className="mb-3 text-justify">
                Berdasarkan Keputusan Penatausahaan Barang Milik Negara pada Inspektorat Jenderal Kementerian Dalam Negeri,
                pada hari ini tanggal{' '}
                <span className="font-bold">
                  {selectedOpname.tanggal_selesai || selectedOpname.tanggal_mulai}
                </span>{' '}
                telah dilaksanakan inventarisasi/pencocokan fisik barang BMN pada lokasi:{' '}
                <span className="font-bold">{selectedOpname.lokasi_ruangan}</span> dengan rincian hasil sensus sebagai berikut:
              </p>

              <div className="my-4 border border-slate-300 rounded-lg overflow-hidden font-sans">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-200">
                    <tr className="bg-slate-50">
                      <td className="py-2 px-3 font-semibold w-1/2">Nama Kegiatan / Periode</td>
                      <td className="py-2 px-3 font-bold">
                        {selectedOpname.judul_kegiatan} ({selectedOpname.tahun_periode})
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-semibold">Total Target Barang di KIR</td>
                      <td className="py-2 px-3 font-bold">{selectedOpname.total_target} Unit</td>
                    </tr>
                    <tr className="bg-emerald-50/50">
                      <td className="py-2 px-3 font-semibold text-emerald-800">Fisik Ditemukan &amp; Sesuai</td>
                      <td className="py-2 px-3 font-bold text-emerald-800">{selectedOpname.total_sesuai} Unit</td>
                    </tr>
                    <tr className="bg-rose-50/50">
                      <td className="py-2 px-3 font-semibold text-rose-800">Tidak Ditemukan / Selisih Kurang</td>
                      <td className="py-2 px-3 font-bold text-rose-800">{selectedOpname.total_selisih} Unit</td>
                    </tr>
                    <tr className="bg-purple-50/50">
                      <td className="py-2 px-3 font-semibold text-purple-800">Temuan Baru / Pindah Ruangan</td>
                      <td className="py-2 px-3 font-bold text-purple-800">{selectedOpname.total_temuan_baru || 0} Unit</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="mb-6 text-justify">
                Hasil sensus ini telah diverifikasi dan dipergunakan untuk pemutakhiran Kartu Inventaris Ruangan (KIR) serta
                menjadi dasar tindak lanjut penatausahaan BMN (mutasi ruangan resmi atau usulan penghapusan aset yang hilang/rusak berat).
              </p>

              <div className="grid grid-cols-2 gap-8 text-center pt-4 font-sans text-xs">
                <div>
                  <p className="font-semibold text-slate-700">Petugas Pemeriksa Fisik,</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">{selectedOpname.petugas_nama}</p>
                  <p className="text-[11px] text-slate-500">Tim Sensus BMN</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Mengetahui / Penanggung Jawab Ruangan,</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">Kepala Bagian Umum &amp; Keuangan</p>
                  <p className="text-[11px] text-slate-500">Inspektorat Jenderal Kemendagri</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
