import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import { showToast, showConfirm } from '../lib/alerts'
import { useAuth } from '../context/AuthContext'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import {
  Trash2,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  FileText,
  Printer,
  Calendar,
  AlertTriangle,
  Flame,
  Gavel,
  Gift,
  ArrowRightLeft,
  X,
  FileCheck2,
} from 'lucide-react'

function formatTanggalIndo(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return String(dateStr).split('T')[0]
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const statusBadges = {
  diajukan: { label: 'Diajukan', class: 'bg-amber-100 text-amber-800 border-amber-300' },
  diverifikasi_operator: { label: 'Diverifikasi Operator', class: 'bg-blue-100 text-blue-800 border-blue-300' },
  disetujui_pimpinan: { label: 'Disetujui Pimpinan (SK Terbit)', class: 'bg-purple-100 text-purple-800 border-purple-300' },
  selesai_dihapus: { label: 'Selesai Dihapuskan', class: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  ditolak_operator: { label: 'Ditolak Operator', class: 'bg-rose-100 text-rose-800 border-rose-300' },
  ditolak_pimpinan: { label: 'Ditolak Pimpinan', class: 'bg-rose-100 text-rose-800 border-rose-300' },
}

const metodeBadges = {
  pemusnahan: { label: 'Pemusnahan', icon: Flame, color: 'text-rose-600' },
  lelang: { label: 'Lelang Terbuka', icon: Gavel, color: 'text-amber-600' },
  hibah: { label: 'Hibah Pemerintah', icon: Gift, color: 'text-blue-600' },
  transfer: { label: 'Transfer Antar-K/L', icon: ArrowRightLeft, color: 'text-emerald-600' },
}

export default function Penghapusan() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isOperator = user?.role === 'operator'
  const isPimpinan = user?.role === 'pimpinan'
  const isStaf = user?.role === 'staf'

  const [activeTab, setActiveTab] = useState('usulan') // 'usulan' | 'arsip'
  const [dataList, setDataList] = useState([])
  const [itemList, setItemList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Modal State
  const [showModalAdd, setShowModalAdd] = useState(false)
  const [showModalApprove, setShowModalApprove] = useState(false)
  const [showModalEksekusi, setShowModalEksekusi] = useState(false)
  const [showModalBAST, setShowModalBAST] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)

  // Form State Usulan Baru
  const [formData, setFormData] = useState({
    item_id: '',
    nomor_surat_usulan: '',
    tanggal_usulan: new Date().toISOString().split('T')[0],
    alasan_penghapusan: 'rusak_berat',
    keterangan: '',
    nilai_taksiran_lelang: '',
    foto_kondisi: null,
  })

  // Form State Approval Pimpinan (SK)
  const [skData, setSkData] = useState({
    nomor_sk: '',
    tanggal_sk: new Date().toISOString().split('T')[0],
    pejabat_penetap: 'Inspektur Jenderal Kementerian Dalam Negeri',
    metode_penghapusan: 'pemusnahan',
    catatan_pimpinan: '',
  })

  // Form State Eksekusi
  const [eksekusiData, setEksekusiData] = useState({
    tanggal_eksekusi: new Date().toISOString().split('T')[0],
    catatan_eksekusi: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      const [resHapus, resItems] = await Promise.all([
        api.get('/penghapusan'),
        api.get('/item'),
      ])
      setDataList(resHapus.data)
      // Hanya barang aktif yang belum dihapus permanen
      setItemList(resItems.data.filter((i) => i.status_penggunaan !== 'dihapuskan'))
    } catch (err) {
      showToast.error('Gagal Memuat Data', 'Tidak dapat mengambil daftar penghapusan aset.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateUsulan(e) {
    e.preventDefault()
    if (!formData.item_id) {
      showToast.error('Validasi Gagal', 'Silakan pilih barang yang akan diusulkan untuk dihapus.')
      return
    }

    try {
      const payload = new FormData()
      payload.append('item_id', formData.item_id)
      payload.append('nomor_surat_usulan', formData.nomor_surat_usulan)
      payload.append('tanggal_usulan', formData.tanggal_usulan)
      payload.append('alasan_penghapusan', formData.alasan_penghapusan)
      payload.append('keterangan', formData.keterangan || '')
      if (formData.nilai_taksiran_lelang) {
        payload.append('nilai_taksiran_lelang', formData.nilai_taksiran_lelang)
      }
      if (formData.foto_kondisi) {
        payload.append('foto_kondisi', formData.foto_kondisi)
      }

      await api.post('/penghapusan', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      showToast.success('Usulan Berhasil Diajukan', 'Usulan penghapusan BMN telah dicatat.')
      setShowModalAdd(false)
      setFormData({
        item_id: '',
        nomor_surat_usulan: '',
        tanggal_usulan: new Date().toISOString().split('T')[0],
        alasan_penghapusan: 'rusak_berat',
        keterangan: '',
        nilai_taksiran_lelang: '',
        foto_kondisi: null,
      })
      fetchData()
    } catch (err) {
      showToast.error('Gagal Menyimpan', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleVerifyOperator(id) {
    const confirmed = await showConfirm(
      'Verifikasi Usulan Penghapusan',
      'Apakah fisik barang telah diperiksa dan layak diteruskan ke Pimpinan untuk penerbitan SK?'
    )
    if (!confirmed) return

    try {
      await api.post(`/penghapusan/${id}/verify`, {
        catatan_operator: 'Pemeriksaan fisik selesai. Barang memenuhi kriteria penghapusan BMN.',
      })
      showToast.success('Berhasil Diverifikasi', 'Usulan telah diteruskan ke meja Pimpinan.')
      fetchData()
    } catch (err) {
      showToast.error('Gagal Verifikasi', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleApprovePimpinan(e) {
    e.preventDefault()
    if (!skData.nomor_sk) {
      showToast.error('Validasi Gagal', 'Nomor Surat Keputusan (SK) Penghapusan wajib diisi.')
      return
    }

    try {
      await api.post(`/penghapusan/${selectedItem.id}/approve`, skData)
      showToast.success('SK Penghapusan Disetujui', 'Penerbitan SK BMN telah dicatat.')
      setShowModalApprove(false)
      fetchData()
    } catch (err) {
      showToast.error('Gagal Menyetujui', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleEksekusi(e) {
    e.preventDefault()
    try {
      await api.post(`/penghapusan/${selectedItem.id}/eksekusi`, eksekusiData)
      showToast.success('Eksekusi Selesai', 'Status barang telah dikeluarkan dari buku inventaris aktif.')
      setShowModalEksekusi(false)
      fetchData()
    } catch (err) {
      showToast.error('Gagal Eksekusi', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleDelete(id) {
    const confirmed = await showConfirm('Hapus Usulan', 'Yakin ingin membatalkan/menghapus usulan ini?')
    if (!confirmed) return

    try {
      await api.delete(`/penghapusan/${id}`)
      showToast.success('Dihapus', 'Data usulan penghapusan berhasil dihapus.')
      fetchData()
    } catch (err) {
      showToast.error('Gagal Menghapus', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  // Filter Data
  const filteredData = dataList.filter((item) => {
    const isArsip = item.status === 'selesai_dihapus'
    if (activeTab === 'usulan' && isArsip) return false
    if (activeTab === 'arsip' && !isArsip) return false

    if (!search) return true
    const q = search.toLowerCase()
    return (
      item.item?.itemName?.toLowerCase().includes(q) ||
      item.nomor_surat_usulan?.toLowerCase().includes(q) ||
      item.nomor_sk?.toLowerCase().includes(q) ||
      item.item?.nup?.toString().includes(q) ||
      item.item?.kode_bmn?.toLowerCase().includes(q)
    )
  })

  return (
    <Layout>
      <div className={`space-y-6 ${showModalBAST ? 'print:hidden' : ''}`}>
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-rose-50 text-rose-700 rounded-xl">
                <Trash2 size={24} />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Penghapusan &amp; Pemindahtanganan BMN</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tata kelola de-registrasi aset rusak berat, lelang, dan pemusnahan resmi ber-SK (Standar PMK / SAKTI)
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isPimpinan && (
              <Button
                onClick={() => setShowModalAdd(true)}
                className="bg-navy hover:bg-navy-light text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Usulkan Penghapusan BMN
              </Button>
            )}
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
          <button
            onClick={() => setActiveTab('usulan')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'usulan'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle size={15} /> Usulan Aktif &amp; Approval SK (
            {dataList.filter((d) => d.status !== 'selesai_dihapus').length})
          </button>
          <button
            onClick={() => setActiveTab('arsip')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'arsip'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileCheck2 size={15} /> Buku Arsip Aset Dihapuskan (
            {dataList.filter((d) => d.status === 'selesai_dihapus').length})
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
          <Search size={18} className="text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            placeholder="Cari berdasarkan nama barang, NUP, kode BMN, nomor SK, atau no surat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs bg-transparent border-none outline-none text-slate-800 placeholder:text-slate-400"
          />
        </div>

        {/* Table Content */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Barang BMN / NUP</th>
                  <th className="py-3 px-4">Surat Usulan &amp; Alasan</th>
                  <th className="py-3 px-4">Nilai Buku &amp; Taksiran</th>
                  <th className="py-3 px-4">Legalitas SK &amp; Metode</th>
                  <th className="py-3 px-4">Status Siklus</th>
                  <th className="py-3 px-4 text-center">Aksi / BAST</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Memuat data penghapusan BMN...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Tidak ada data penghapusan aset.
                    </td>
                  </tr>
                ) : (
                  paginateList(filteredData, currentPage, itemsPerPage).paginatedItems.map((row) => {
                    const badge = statusBadges[row.status] || { label: row.status, class: 'bg-slate-100 text-slate-700' }
                    const MetodeIcon = metodeBadges[row.metode_penghapusan]?.icon || Trash2

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{row.item?.itemName || 'Barang Dihapus'}</div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            NUP: {row.item?.nup || '-'} | Kode: {row.item?.kode_bmn || '-'}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Lokasi: {row.item?.lokasi_ruangan || '-'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{row.nomor_surat_usulan || '-'}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Calendar size={12} /> {formatTanggalIndo(row.tanggal_usulan)}
                          </div>
                          <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            {row.alasan_penghapusan?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-700">
                            Nilai Buku:{' '}
                            <span className="font-bold">
                              Rp {Number(row.nilai_buku_saat_hapus || 0).toLocaleString('id-ID')}
                            </span>
                          </div>
                          {row.nilai_taksiran_lelang > 0 && (!row.metode_penghapusan || row.metode_penghapusan === 'lelang') && (
                            <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
                              Taksiran Lelang: Rp {Number(row.nilai_taksiran_lelang).toLocaleString('id-ID')}
                            </div>
                          )}
                          {row.metode_penghapusan === 'pemusnahan' && (
                            <div className="text-[10px] text-slate-400 italic mt-0.5">
                              Dimusnahkan (tanpa nilai lelang)
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {row.nomor_sk ? (
                            <div>
                              <div className="font-bold text-purple-900 flex items-center gap-1">
                                <FileText size={13} className="text-purple-600" />
                                {row.nomor_sk}
                              </div>
                              <div className="text-[11px] text-slate-500">Tgl SK: {formatTanggalIndo(row.tanggal_sk)}</div>
                              {row.metode_penghapusan && (
                                <div className="flex items-center gap-1 text-[11px] font-semibold mt-1 text-slate-700">
                                  <MetodeIcon size={12} className={metodeBadges[row.metode_penghapusan]?.color} />
                                  {metodeBadges[row.metode_penghapusan]?.label}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Belum terbit SK</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.class}`}
                          >
                            {badge.label}
                          </span>
                          {row.tanggal_eksekusi && (
                            <div className="text-[10px] text-slate-500 mt-1">
                              Dieksekusi: {formatTanggalIndo(row.tanggal_eksekusi)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Aksi Operator: Verifikasi Usulan */}
                            {(isOperator || isAdmin) && row.status === 'diajukan' && (
                              <Button
                                size="sm"
                                onClick={() => handleVerifyOperator(row.id)}
                                className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] h-7 px-2.5 rounded-lg flex items-center gap-1"
                              >
                                <CheckCircle size={13} /> Verif Operator
                              </Button>
                            )}

                            {/* Aksi Pimpinan: Approve & Terbitkan SK (hanya setelah lolos verifikasi Operator) */}
                            {isPimpinan && row.status === 'diverifikasi_operator' && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedItem(row)
                                  setSkData({
                                    nomor_sk: `SK-HAPUS/${new Date().getFullYear()}/${row.id.toString().padStart(3, '0')}`,
                                    tanggal_sk: new Date().toISOString().split('T')[0],
                                    pejabat_penetap: 'Inspektur Jenderal Kementerian Dalam Negeri',
                                    metode_penghapusan: Number(row.nilai_taksiran_lelang) > 0 ? 'lelang' : 'pemusnahan',
                                    catatan_pimpinan: '',
                                  })
                                  setShowModalApprove(true)
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white text-[11px] h-7 px-2.5 rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <FileText size={13} /> Terbitkan SK
                              </Button>
                            )}
                            {!isPimpinan && row.status === 'diverifikasi_operator' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                                Menunggu SK Pimpinan
                              </span>
                            )}

                            {/* Aksi Eksekusi Fisik (Pemusnahan/Lelang) */}
                            {(isOperator || isAdmin) && row.status === 'disetujui_pimpinan' && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedItem(row)
                                  setShowModalEksekusi(true)
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-7 px-2.5 rounded-lg flex items-center gap-1"
                              >
                                <Flame size={13} /> Selesai Eksekusi
                              </Button>
                            )}

                            {/* Tombol Cetak BAST Penghapusan */}
                            {(row.status === 'disetujui_pimpinan' || row.status === 'selesai_dihapus') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedItem(row)
                                  setShowModalBAST(true)
                                }}
                                className="border-slate-300 text-slate-700 hover:bg-slate-100 text-[11px] h-7 px-2 rounded-lg flex items-center gap-1"
                                title="Cetak BAST Penghapusan"
                              >
                                <Printer size={13} /> BAST
                              </Button>
                            )}

                            {/* Hapus Usulan Draft */}
                            {isAdmin && (
                              <button
                                onClick={() => handleDelete(row.id)}
                                className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                                title="Hapus Usulan"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            label="usulan penghapusan"
          />
        </div>
      </div>

      {/* MODAL USULAN PENGHAPUSAN BARU */}
      {showModalAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 size={18} className="text-rose-400" />
                <h3 className="font-bold text-sm">Form Usulan Penghapusan BMN</h3>
              </div>
              <button onClick={() => setShowModalAdd(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUsulan} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Pilih Barang Milik Negara *</Label>
                <SearchableSelect
                  options={itemList.map((i) => ({
                    value: i.id,
                    label: `${i.itemName} (NUP: ${i.nup || '-'}) - ${i.lokasi_ruangan || 'Tanpa Ruangan'}`,
                  }))}
                  value={formData.item_id}
                  onChange={(val) => setFormData({ ...formData, item_id: val })}
                  placeholder="Cari nama barang atau NUP..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nomor Nota Usulan</Label>
                  <input
                    type="text"
                    placeholder="Contoh: ND-045/ITJEN/2026"
                    value={formData.nomor_surat_usulan}
                    onChange={(e) => setFormData({ ...formData, nomor_surat_usulan: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy/20"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tanggal Usulan *</Label>
                  <input
                    type="date"
                    required
                    value={formData.tanggal_usulan}
                    onChange={(e) => setFormData({ ...formData, tanggal_usulan: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Alasan Penghapusan *</Label>
                  <select
                    value={formData.alasan_penghapusan}
                    onChange={(e) => setFormData({ ...formData, alasan_penghapusan: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy/20"
                  >
                    <option value="rusak_berat">Rusak Berat (Biaya Perbaikan Tak Wajar)</option>
                    <option value="kedaluwarsa">Habis Masa Manfaat / Kedaluwarsa</option>
                    <option value="tidak_ekonomis">Tidak Ekonomis / Tak Layak Pakai</option>
                    <option value="hilang">Hilang (Disertai Laporan Polisi)</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Taksiran Nilai Lelang (Rp)</Label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0 jika dimusnahkan"
                    value={formData.nilai_taksiran_lelang}
                    onChange={(e) => setFormData({ ...formData, nilai_taksiran_lelang: e.target.value })}
                    className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy/20"
                  />
                  {Number(formData.nilai_taksiran_lelang) > 0 && (
                    <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                      {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(formData.nilai_taksiran_lelang))}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Deskripsi / Dasar Pertimbangan</Label>
                <textarea
                  rows={2}
                  placeholder="Kondisi riil barang, riwayat kerusakan berulang, atau rekomendasi teknisi..."
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy/20"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Foto Kondisi Fisik Rusak</Label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFormData({ ...formData, foto_kondisi: e.target.files[0] })}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalAdd(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-navy text-white hover:bg-navy-light cursor-pointer">
                  Kirim Usulan Penghapusan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL APPROVE PIMPINAN (PENERBITAN SK) */}
      {showModalApprove && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-purple-950 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-purple-400" />
                <h3 className="font-bold text-sm">Penerbitan SK Penetapan Penghapusan BMN</h3>
              </div>
              <button onClick={() => setShowModalApprove(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleApprovePimpinan} className="p-6 space-y-4">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-900">
                <div className="font-bold">{selectedItem.item?.itemName}</div>
                <div>NUP: {selectedItem.item?.nup || '-'} | Alasan: {selectedItem.alasan_penghapusan}</div>
                <div>Nilai Buku: Rp {(selectedItem.nilai_buku_saat_hapus || 0).toLocaleString('id-ID')}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nomor SK Penghapusan *</Label>
                  <input
                    type="text"
                    required
                    value={skData.nomor_sk}
                    onChange={(e) => setSkData({ ...skData, nomor_sk: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tanggal Penetapan SK *</Label>
                  <input
                    type="date"
                    required
                    value={skData.tanggal_sk}
                    onChange={(e) => setSkData({ ...skData, tanggal_sk: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Metode Pemindahtanganan *</Label>
                  <select
                    value={skData.metode_penghapusan}
                    onChange={(e) => setSkData({ ...skData, metode_penghapusan: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  >
                    <option value="pemusnahan">Pemusnahan Fisik (Bakar/Hancur)</option>
                    <option value="lelang">Lelang Terbuka via KPKNL / DJKN</option>
                    <option value="hibah">Hibah ke Instansi / Pemda Lain</option>
                    <option value="transfer">Transfer Status Penggunaan</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Pejabat Yang Menetapkan</Label>
                  <input
                    type="text"
                    value={skData.pejabat_penetap}
                    onChange={(e) => setSkData({ ...skData, pejabat_penetap: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Diktum / Catatan Tambahan Pimpinan</Label>
                <textarea
                  rows={2}
                  placeholder="Disetujui untuk dihapuskan dari daftar buku inventaris sesuai regulasi..."
                  value={skData.catatan_pimpinan}
                  onChange={(e) => setSkData({ ...skData, catatan_pimpinan: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalApprove(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-purple-700 text-white hover:bg-purple-800">
                  Tetapkan SK &amp; Setujui
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EKSEKUSI PENGHAPUSAN */}
      {showModalEksekusi && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-amber-400" />
                <h3 className="font-bold text-sm">Penyelesaian Eksekusi Fisik BMN</h3>
              </div>
              <button onClick={() => setShowModalEksekusi(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEksekusi} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Tindakan ini akan mencatat bahwa barang telah resmi dimusnahkan/dilelang sesuai SK{' '}
                <span className="font-bold text-purple-900">{selectedItem.nomor_sk}</span> dan mengeluarkan barang dari
                daftar inventaris aktif.
              </p>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Tanggal Pelaksanaan Eksekusi *</Label>
                <input
                  type="date"
                  required
                  value={eksekusiData.tanggal_eksekusi}
                  onChange={(e) => setEksekusiData({ ...eksekusiData, tanggal_eksekusi: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Catatan Pelaksanaan / Rekanan</Label>
                <textarea
                  rows={2}
                  placeholder="Pemusnahan disaksikan panitia pemeriksa atau risalah lelang KPKNL..."
                  value={eksekusiData.catatan_eksekusi}
                  onChange={(e) => setEksekusiData({ ...eksekusiData, catatan_eksekusi: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalEksekusi(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 text-white hover:bg-emerald-700">
                  Konfirmasi Selesai Eksekusi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CETAK BAST PENGHAPUSAN RESMI */}
      {showModalBAST && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 print:static print:inset-auto print:bg-white print:p-0">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden print:max-w-none print:max-h-none print:shadow-none print:rounded-none">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-2">
                <Printer size={18} className="text-amber-400" />
                <h3 className="font-bold text-sm">Pratinjau Berita Acara (BAST) Penghapusan BMN</h3>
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

            {/* BAST Format Standar Kemendagri */}
            <div className="doc-print-area p-8 overflow-y-auto text-slate-900 font-serif leading-relaxed text-xs print:p-0 print:overflow-visible">
              {/* Kop Surat Resmi Kemendagri Lengkap dengan Logo */}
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
                  BERITA ACARA PENGHAPUSAN / PEMUSNAHAN BARANG MILIK NEGARA
                </h3>
                <p className="text-xs font-mono mt-1">
                  Nomor: BAST-HAPUS/{new Date().getFullYear()}/{selectedItem.id.toString().padStart(4, '0')}
                </p>
              </div>

              <p className="mb-3 text-justify">
                Pada hari ini, tanggal{' '}
                <span className="font-bold">
                  {formatTanggalIndo(selectedItem.tanggal_eksekusi || selectedItem.tanggal_sk || selectedItem.tanggal_usulan)}
                </span>
                , bertempat di lingkungan Inspektorat Jenderal Kementerian Dalam Negeri, kami yang bertanda tangan di bawah ini
                berdasarkan Keputusan Pimpinan Nomor <span className="font-bold">{selectedItem.nomor_sk || '-'}</span> telah
                melaksanakan penghapusan/pemusnahan Barang Milik Negara (BMN) sebagai berikut:
              </p>

              <div className="my-4 border border-slate-300 rounded-lg overflow-hidden font-sans">
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-slate-200">
                    <tr className="bg-slate-50">
                      <td className="py-2 px-3 font-semibold w-1/3">Nama Barang / Jenis Aset</td>
                      <td className="py-2 px-3 font-bold">{selectedItem.item?.itemName}</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-semibold">Nomor Urut Pendaftaran (NUP)</td>
                      <td className="py-2 px-3 font-mono">{selectedItem.item?.nup || '-'}</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="py-2 px-3 font-semibold">Kodefikasi BMN (SAKTI)</td>
                      <td className="py-2 px-3 font-mono">{selectedItem.item?.kode_bmn || '-'}</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-semibold">Tahun Perolehan / Umur</td>
                      <td className="py-2 px-3">{selectedItem.item?.tahunPerolehan || '-'}</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="py-2 px-3 font-semibold">Nilai Perolehan Awal</td>
                      <td className="py-2 px-3">
                        Rp {(selectedItem.item?.nilaiPerolehan || 0).toLocaleString('id-ID')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-semibold">Sisa Nilai Buku</td>
                      <td className="py-2 px-3 font-bold text-rose-700">
                        Rp {(selectedItem.nilai_buku_saat_hapus || 0).toLocaleString('id-ID')}
                      </td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="py-2 px-3 font-semibold">Alasan Penghapusan</td>
                      <td className="py-2 px-3 uppercase font-semibold text-rose-800">
                        {selectedItem.alasan_penghapusan?.replace('_', ' ')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-semibold">Metode Penghapusan</td>
                      <td className="py-2 px-3 uppercase font-bold text-purple-900">
                        {selectedItem.metode_penghapusan || 'Pemusnahan Fisik'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="mb-6 text-justify">
                Demikian Berita Acara ini dibuat dengan sebenarnya dalam rangkap secukupnya untuk dipergunakan sebagai bukti
                pembukuan penatausahaan BMN dan de-kapitalisasi pada Sistem Informasi Pengelolaan BMN serta Sistem Aplikasi Keuangan
                Tingkat Instansi (SAKTI) Kementerian Keuangan.
              </p>

              <div className="grid grid-cols-2 gap-8 text-center pt-4 font-sans text-xs">
                <div>
                  <p className="font-semibold text-slate-700">Petugas Pengelola BMN / Panitia,</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">{selectedItem.verified_by_operator || 'Pengadministrasi BMN'}</p>
                  <p className="text-[11px] text-slate-500">Subbag BMN &amp; Rumah Tangga</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Mengetahui / Menyetujui,</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">{selectedItem.approved_by_pimpinan || 'Inspektur Jenderal'}</p>
                  <p className="text-[11px] text-slate-500">Kuasa Pengguna Barang</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
