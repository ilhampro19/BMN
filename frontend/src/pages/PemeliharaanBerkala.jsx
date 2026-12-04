import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import { showToast, showConfirm } from '../lib/alerts'
import { useAuth } from '../context/AuthContext'
import {
  CalendarClock,
  Car,
  CheckCircle,
  Plus,
  AlertTriangle,
  Wrench,
  ShieldAlert,
  Search,
  Check,
  Calendar,
  X,
  Trash2,
} from 'lucide-react'

export default function PemeliharaanBerkala() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isOperator = user?.role === 'operator'

  const [activeTab, setActiveTab] = useState('jadwal') // 'jadwal' | 'pajak'
  const [jadwalList, setJadwalList] = useState([])
  const [kendaraanList, setKendaraanList] = useState([])
  const [itemList, setItemList] = useState([])
  const [alertsSummary, setAlertsSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Modals
  const [showModalAdd, setShowModalAdd] = useState(false)
  const [showModalSelesai, setShowModalSelesai] = useState(false)
  const [selectedJadwal, setSelectedJadwal] = useState(null)

  const JENIS_PEMELIHARAAN_KENDARAAN = [
    { value: 'Servis Berkala & Ganti Oli Mesin', label: 'Servis Berkala & Ganti Oli Mesin' },
    { value: 'Tune-Up & Pengecekan Sistem Rem / Kaki-Kaki', label: 'Tune-Up & Pengecekan Sistem Rem / Kaki-Kaki' },
    { value: 'Ganti Filter Udara, Oli & Perawatan AC Mobil', label: 'Ganti Filter Udara, Oli & Perawatan AC Mobil' },
    { value: 'Spooring, Balancing & Rotasi Ban', label: 'Spooring, Balancing & Rotasi Ban' },
    { value: 'Uji Emisi & Inspeksi Kelayakan Berkala', label: 'Uji Emisi & Inspeksi Kelayakan Berkala' },
  ]

  const JENIS_PEMELIHARAAN_UMUM = [
    { value: 'Pemeliharaan Preventif & Cleaning Hardware (Laptop/PC)', label: 'Pemeliharaan Preventif & Cleaning Hardware (Laptop/PC)' },
    { value: 'Pembersihan & Cuci AC Ruangan Berkala', label: 'Pembersihan & Cuci AC Ruangan Berkala' },
    { value: 'Perawatan Berkala Printer & Scanner', label: 'Perawatan Berkala Printer & Scanner' },
    { value: 'Pemeliharaan Rutin Server & Perangkat Jaringan', label: 'Pemeliharaan Rutin Server & Perangkat Jaringan' },
    { value: 'Servis Berkala Genset & Instalasi Kelistrikan', label: 'Servis Berkala Genset & Instalasi Kelistrikan' },
    { value: 'Inspeksi & Perawatan Rutin Peralatan Kantor', label: 'Inspeksi & Perawatan Rutin Peralatan Kantor' },
  ]

  function formatTanggalIndo(dateStr) {
    if (!dateStr) return '-'
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return String(dateStr).split('T')[0]
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  function calcNextDate(startDate, intervalMonths) {
    if (!startDate || !intervalMonths) return ''
    const d = new Date(startDate)
    if (Number.isNaN(d.getTime())) return ''
    d.setMonth(d.getMonth() + Number(intervalMonths))
    return d.toISOString().split('T')[0]
  }

  // Form State
  const todayStr = new Date().toISOString().split('T')[0]
  const [formData, setFormData] = useState({
    item_id: '',
    jenis_pemeliharaan: '',
    interval_bulan: 6,
    tanggal_terakhir: todayStr,
    tanggal_berikutnya: calcNextDate(todayStr, 6),
    penanggung_jawab: '',
    keterangan: '',
  })

  const selectedAddItem = itemList.find((i) => String(i.id) === String(formData.item_id))
  const isSelectedVehicle = Boolean(
    selectedAddItem &&
      (selectedAddItem.nomor_polisi ||
        selectedAddItem.jenis_kendaraan ||
        (selectedAddItem.kategori_item?.kategoriItemCode || selectedAddItem.kategoriItem?.kategoriItemCode || '')
          .toUpperCase()
          .includes('KND'))
  )
  const jenisPemeliharaanOptions = !selectedAddItem
    ? [...JENIS_PEMELIHARAAN_UMUM, ...JENIS_PEMELIHARAAN_KENDARAAN]
    : isSelectedVehicle
    ? JENIS_PEMELIHARAAN_KENDARAAN
    : JENIS_PEMELIHARAAN_UMUM

  const [selesaiDate, setSelesaiDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      const [resJadwal, resItems, resAlerts] = await Promise.all([
        api.get('/jadwal-pemeliharaan'),
        api.get('/item'),
        api.get('/jadwal-pemeliharaan/alerts'),
      ])
      setJadwalList(resJadwal.data)
      setItemList(resItems.data.filter((i) => i.status_penggunaan !== 'dihapuskan'))
      setKendaraanList(
        resItems.data.filter((i) => i.nomor_polisi && i.status_penggunaan !== 'dihapuskan')
      )
      setAlertsSummary(resAlerts.data)
    } catch {
      showToast.error('Gagal Memuat Data', 'Tidak dapat mengambil jadwal pemeliharaan.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateJadwal(e) {
    e.preventDefault()
    if (!formData.item_id) {
      showToast.error('Validasi Gagal', 'Silakan pilih barang yang akan dijadwalkan.')
      return
    }
    if (!formData.jenis_pemeliharaan) {
      showToast.error('Validasi Gagal', 'Silakan pilih jenis pemeliharaan rutin.')
      return
    }

    try {
      await api.post('/jadwal-pemeliharaan', formData)
      showToast.success('Pengingat Tersimpan', 'Jadwal pengingat pemeliharaan berkala berhasil ditambahkan.')
      setShowModalAdd(false)
      fetchData()
    } catch (err) {
      showToast.error('Gagal Menyimpan', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleKonfirmasiSelesai(e) {
    e.preventDefault()
    try {
      const res = await api.post(`/jadwal-pemeliharaan/${selectedJadwal.id}/selesai`, {
        tanggal_pelaksanaan: selesaiDate,
      })
      showToast.success('Servis Selesai', res.data.message)
      setShowModalSelesai(false)
      fetchData()
    } catch (err) {
      showToast.error('Gagal', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  async function handleDeleteJadwal(id) {
    const confirmed = await showConfirm('Hapus Jadwal', 'Yakin ingin menghapus jadwal pemeliharaan ini?')
    if (!confirmed) return

    try {
      await api.delete(`/jadwal-pemeliharaan/${id}`)
      showToast.success('Dihapus', 'Jadwal pemeliharaan berhasil dihapus.')
      fetchData()
    } catch (err) {
      showToast.error('Gagal Menghapus', err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  const filteredJadwal = jadwalList.filter((j) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      j.item?.itemName?.toLowerCase().includes(q) ||
      j.jenis_pemeliharaan?.toLowerCase().includes(q) ||
      j.item?.nomor_polisi?.toLowerCase().includes(q) ||
      j.rekanan_bengkel?.toLowerCase().includes(q)
    )
  })

  const filteredKendaraan = kendaraanList.filter((k) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      k.itemName?.toLowerCase().includes(q) ||
      k.nomor_polisi?.toLowerCase().includes(q) ||
      k.merk_tipe?.toLowerCase().includes(q) ||
      k.penanggung_jawab?.toLowerCase().includes(q)
    )
  })

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-amber-50 text-amber-700 rounded-2xl">
              <CalendarClock size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Pengingat Servis Rutin &amp; Legalitas Pajak</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Kalender pengingat (reminder) jadwal pemeliharaan berkala &amp; monitoring jatuh tempo PKB / STNK kendaraan dinas. Usulan servis diajukan oleh Staf melalui menu Pengajuan Servis.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(isAdmin || isOperator) && (
              <Button
                onClick={() => setShowModalAdd(true)}
                className="bg-navy hover:bg-navy-light text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2"
              >
                <Plus size={16} /> Tambah Pengingat Jadwal
              </Button>
            )}
          </div>
        </div>

        {/* ALERT BANNER: PENGINGAT SERVIS RUTIN MENDEKATI JATUH TEMPO */}
        {alertsSummary?.total_pemeliharaan_kritis > 0 && (
          <div className="p-4 bg-rose-500/10 border border-rose-300 rounded-2xl flex items-start gap-3 text-rose-900">
            <AlertTriangle size={20} className="text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs flex-1">
              <span className="font-bold">
                Pengingat Servis Rutin Aktif: Terdapat {alertsSummary.total_pemeliharaan_kritis} aset yang jadwal
                pemeliharaan berkalanya jatuh tempo dalam 14 hari ke depan atau terlambat!
              </span>
              <p className="text-rose-800 mt-0.5">
                Pengingat otomatis juga telah muncul pada Lonceng Notifikasi Staf agar segera mengajukan servis rutin
                melalui menu Pengajuan Servis.
              </p>
            </div>
          </div>
        )}

        {/* ALERT BANNER: KENDARAAN MENDEKATI JATUH TEMPO PAJAK */}
        {alertsSummary?.total_pajak_kritis > 0 && (
          <div className="p-4 bg-amber-500/10 border border-amber-300 rounded-2xl flex items-start gap-3 text-amber-900">
            <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs flex-1">
              <span className="font-bold">
                Peringatan Legalitas Kendaraan: Terdapat {alertsSummary.total_pajak_kritis} unit kendaraan dinas yang
                pajak tahunannya telah kedaluwarsa atau jatuh tempo dalam 30 hari ke depan!
              </span>
              <p className="text-amber-800 mt-0.5">
                Segera koordinasikan dengan Subbag Rumah Tangga untuk proses perpanjangan PKB / STNK guna menghindari
                denda dan kendala operasional.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('pajak')}
              className="text-xs font-bold text-amber-900 underline hover:text-amber-950 shrink-0"
            >
              Lihat Daftar Pajak &rarr;
            </button>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
          <button
            onClick={() => setActiveTab('jadwal')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'jadwal'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Wrench size={15} /> Jadwal Pemeliharaan Rutin ({jadwalList.length})
          </button>
          <button
            onClick={() => setActiveTab('pajak')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'pajak'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Car size={15} /> Monitoring Pajak &amp; STNK Kendaraan ({kendaraanList.length})
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
          <Search size={18} className="text-slate-400 shrink-0 ml-1" />
          <input
            type="text"
            placeholder={
              activeTab === 'jadwal'
                ? 'Cari nama barang, jenis servis, no polisi, rekanan bengkel...'
                : 'Cari nama kendaraan dinas, nomor polisi, penanggung jawab...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs bg-transparent border-none outline-none text-slate-800 placeholder:text-slate-400"
          />
        </div>

        {/* TAB 1: JADWAL PEMELIHARAAN BERKALA */}
        {activeTab === 'jadwal' && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Barang BMN / Aset</th>
                    <th className="py-3 px-4">Jenis Servis &amp; Interval</th>
                    <th className="py-3 px-4">Riwayat Terakhir</th>
                    <th className="py-3 px-4">Jadwal Servis Berikutnya</th>
                    <th className="py-3 px-4">Keterangan / SOP</th>
                    <th className="py-3 px-4 text-center">Status / Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Memuat jadwal pemeliharaan...
                      </td>
                    </tr>
                  ) : filteredJadwal.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 sm:p-12 text-center">
                        <div className="max-w-md mx-auto flex flex-col items-center">
                          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                            <CalendarClock size={26} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800">Belum Ada Jadwal Pemeliharaan</h4>
                          <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
                            {search
                              ? 'Tidak ada jadwal pemeliharaan yang cocok dengan kata kunci pencarian.'
                              : 'Belum ada agenda servis preventif atau pemeliharaan berkala yang dijadwalkan.'}
                          </p>
                          {(isAdmin || isOperator) && (
                            <Button
                              onClick={() => setShowModalAdd(true)}
                              className="bg-navy hover:bg-navy-light text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-xs cursor-pointer"
                            >
                              <Plus size={14} className="mr-1.5" /> Jadwalkan Pemeliharaan Sekarang
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginateList(filteredJadwal, currentPage, itemsPerPage).paginatedItems.map((row) => {
                      const sisa = row.sisa_hari
                      let statusBadge = { label: 'Terjadwal', class: 'bg-slate-100 text-slate-700 border-slate-200' }
                      if (sisa !== null && sisa < 0) {
                        statusBadge = {
                          label: `Terlambat (${Math.abs(sisa)} hari)`,
                          class: 'bg-rose-100 text-rose-800 border-rose-300',
                        }
                      } else if (sisa !== null && sisa <= 14) {
                        statusBadge = {
                          label: `Mendekati (${sisa} hari)`,
                          class: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
                        }
                      }

                      return (
                        <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{row.item?.itemName}</div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              {row.item?.nomor_polisi ? (
                                <span className="bg-slate-800 text-amber-300 font-bold px-1.5 py-0.5 rounded text-[10px]">
                                  {row.item.nomor_polisi}
                                </span>
                              ) : (
                                `NUP: ${row.item?.nup || '-'} | Lokasi: ${row.item?.lokasi_ruangan || '-'}`
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{row.jenis_pemeliharaan}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Interval Rutin: <span className="font-bold">{row.interval_bulan} Bulan Sekali</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-slate-700">
                              {row.tanggal_terakhir ? (
                                <span className="font-mono">{formatTanggalIndo(row.tanggal_terakhir)}</span>
                              ) : (
                                <span className="text-slate-400 italic">Belum pernah</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold font-mono text-slate-900 flex items-center gap-1">
                              <Calendar size={13} className="text-sky-600" />
                              {formatTanggalIndo(row.tanggal_berikutnya)}
                            </div>
                            <span
                              className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full border ${statusBadge.class}`}
                            >
                              {statusBadge.label}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-slate-700 max-w-xs line-clamp-2" title={row.keterangan || ''}>
                              {row.keterangan || <span className="text-slate-400 italic">Tanpa catatan SOP</span>}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {(isOperator || isAdmin) && (
                                sisa !== null && sisa <= 14 ? (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setSelectedJadwal(row)
                                      setSelesaiDate(new Date().toISOString().split('T')[0])
                                      setShowModalSelesai(true)
                                    }}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-7 px-2.5 rounded-lg flex items-center gap-1 cursor-pointer"
                                    title="Konfirmasi servis rutin telah selesai dilaksanakan"
                                  >
                                    <Check size={13} /> Selesai Servis
                                  </Button>
                                ) : (
                                  <span
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    title="Tombol Selesai Servis akan otomatis aktif kembali 14 hari sebelum jadwal berikutnya"
                                  >
                                    <Check size={12} /> Menunggu Jadwal ({sisa} hr)
                                  </span>
                                )
                              )}

                              {isAdmin && (
                                <button
                                  onClick={() => handleDeleteJadwal(row.id)}
                                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                                  title="Hapus Jadwal"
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
              totalItems={filteredJadwal.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              label="jadwal pemeliharaan"
            />
          </div>
        )}

        {/* TAB 2: MONITORING LEGALITAS PAJAK & STNK KENDARAAN DINAS */}
        {activeTab === 'pajak' && (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Nomor Polisi &amp; Kendaraan</th>
                    <th className="py-3 px-4">Penanggung Jawab / Unit</th>
                    <th className="py-3 px-4">Jatuh Tempo Pajak Tahunan (PKB)</th>
                    <th className="py-3 px-4">Jatuh Tempo STNK (5 Tahunan)</th>
                    <th className="py-3 px-4 text-center">Status Legalitas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredKendaraan.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 sm:p-12 text-center">
                        <div className="max-w-md mx-auto flex flex-col items-center">
                          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                            <Car size={26} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800">Tidak Ada Kendaraan Dinas</h4>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {search
                              ? 'Tidak ada armada kendaraan dinas yang cocok dengan filter pencarian.'
                              : 'Belum ada kendaraan dinas operasional yang terdaftar dalam monitoring legalitas pajak.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginateList(filteredKendaraan, currentPage, itemsPerPage).paginatedItems.map((k) => {
                      const sisaPajak = k.pajak_sisa_hari
                      let pajakBadge = { label: 'Aktif', class: 'bg-emerald-100 text-emerald-800' }
                      if (sisaPajak !== null && sisaPajak < 0) {
                        pajakBadge = {
                          label: `Kedaluwarsa (${Math.abs(sisaPajak)} hari lalu)`,
                          class: 'bg-rose-100 text-rose-800 border border-rose-300 font-bold',
                        }
                      } else if (sisaPajak !== null && sisaPajak <= 30) {
                        pajakBadge = {
                          label: `Jatuh Tempo (${sisaPajak} hari lagi)`,
                          class: 'bg-amber-100 text-amber-800 border border-amber-300 font-bold',
                        }
                      } else if (!k.jatuh_tempo_pajak_tahunan) {
                        pajakBadge = { label: 'Belum Diinput', class: 'bg-slate-100 text-slate-500' }
                      }

                      return (
                        <tr key={k.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold bg-slate-900 text-amber-300 px-2 py-0.5 rounded text-xs">
                              {k.nomor_polisi}
                            </span>
                            <div className="font-bold text-slate-900 mt-1">{k.itemName}</div>
                            <div className="text-[11px] text-slate-500">
                              {k.merk_tipe || '-'} | Tahun: {k.tahunPerolehan || '-'}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{k.penanggung_jawab || 'Pool Kendaraan'}</div>
                            <div className="text-[11px] text-slate-500">{k.unit_kerja || 'Sekretariat Itjen'}</div>
                          </td>
                          <td className="py-3 px-4">
                            {k.jatuh_tempo_pajak_tahunan ? (
                              <div className="font-mono font-bold text-slate-900">
                                {formatTanggalIndo(k.jatuh_tempo_pajak_tahunan)}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Tanggal belum diisi</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {k.jatuh_tempo_stnk ? (
                              <div className="font-mono text-slate-800">{formatTanggalIndo(k.jatuh_tempo_stnk)}</div>
                            ) : (
                              <span className="text-slate-400 italic">Tanggal belum diisi</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${pajakBadge.class}`}
                            >
                              {pajakBadge.label}
                            </span>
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
              totalItems={filteredKendaraan.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              label="kendaraan dinas"
            />
          </div>
        )}
      </div>

      {/* MODAL TAMBAH JADWAL PEMELIHARAAN */}
      {showModalAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench size={18} className="text-amber-400" />
                <h3 className="font-bold text-sm">Tambah Pengingat Pemeliharaan Berkala</h3>
              </div>
              <button onClick={() => setShowModalAdd(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateJadwal} className="p-6 space-y-4">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Pilih Aset BMN *</Label>
                <SearchableSelect
                  options={itemList.map((i) => ({
                    value: i.id,
                    label: `${i.itemName} ${i.nomor_polisi ? `[${i.nomor_polisi}]` : `(NUP: ${i.nup || '-'})`}`,
                  }))}
                  value={formData.item_id}
                  onChange={(val) => {
                    const picked = itemList.find((i) => String(i.id) === String(val))
                    const isVeh = Boolean(
                      picked &&
                        (picked.nomor_polisi ||
                          picked.jenis_kendaraan ||
                          (picked.kategori_item?.kategoriItemCode || picked.kategoriItem?.kategoriItemCode || '')
                            .toUpperCase()
                            .includes('KND'))
                    )
                    const defaultJenis = isVeh
                      ? JENIS_PEMELIHARAAN_KENDARAAN[0].value
                      : JENIS_PEMELIHARAAN_UMUM[0].value
                    const nextInterval = isVeh ? 3 : 6
                    setFormData({
                      ...formData,
                      item_id: val,
                      jenis_pemeliharaan: defaultJenis,
                      interval_bulan: nextInterval,
                      tanggal_berikutnya: calcNextDate(formData.tanggal_terakhir, nextInterval),
                    })
                  }}
                  placeholder="Pilih kendaraan, AC, genset, atau perangkat TIK..."
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Jenis Pemeliharaan Rutin *</Label>
                <SearchableSelect
                  options={jenisPemeliharaanOptions}
                  value={formData.jenis_pemeliharaan}
                  onChange={(val) => setFormData({ ...formData, jenis_pemeliharaan: val })}
                  placeholder="Pilih jenis pemeliharaan berkala..."
                  isCreatable={true}
                  formatCreateLabel={(input) => `Gunakan jenis khusus: "${input}"`}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Interval (Bulan) *</Label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    required
                    value={formData.interval_bulan}
                    onChange={(e) => {
                      const nextInterval = e.target.value
                      setFormData({
                        ...formData,
                        interval_bulan: nextInterval,
                        tanggal_berikutnya: calcNextDate(formData.tanggal_terakhir, nextInterval) || formData.tanggal_berikutnya,
                      })
                    }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Servis Terakhir</Label>
                  <input
                    type="date"
                    value={formData.tanggal_terakhir}
                    onChange={(e) => {
                      const nextStart = e.target.value
                      setFormData({
                        ...formData,
                        tanggal_terakhir: nextStart,
                        tanggal_berikutnya: calcNextDate(nextStart, formData.interval_bulan) || formData.tanggal_berikutnya,
                      })
                    }}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Jadwal Berikutnya *</Label>
                  <input
                    type="date"
                    required
                    value={formData.tanggal_berikutnya}
                    onChange={(e) => setFormData({ ...formData, tanggal_berikutnya: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Keterangan / Catatan Pengingat</Label>
                <textarea
                  rows={2}
                  placeholder="Catatan SOP pemeliharaan atau pengingat untuk penanggung jawab aset..."
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalAdd(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white font-bold">
                  Simpan Pengingat
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI SELESAI SERVIS */}
      {showModalSelesai && selectedJadwal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-400" />
                <h3 className="font-bold text-sm">Konfirmasi Pelaksanaan Servis Rutin</h3>
              </div>
              <button onClick={() => setShowModalSelesai(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleKonfirmasiSelesai} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                <div className="font-bold text-slate-900">{selectedJadwal.item?.itemName}</div>
                <div>{selectedJadwal.jenis_pemeliharaan}</div>
                <div>Interval Rutin: Setiap {selectedJadwal.interval_bulan} Bulan</div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Tanggal Pelaksanaan Servis *</Label>
                <input
                  type="date"
                  required
                  value={selesaiDate}
                  onChange={(e) => setSelesaiDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none"
                />
              </div>

              <p className="text-[11px] text-slate-500">
                Setelah konfirmasi, tanggal servis berikutnya akan otomatis diperbarui menjadi{' '}
                <span className="font-bold text-slate-800">
                  {selectedJadwal.interval_bulan} bulan ke depan
                </span>{' '}
                dari tanggal pelaksanaan.
              </p>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModalSelesai(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  Konfirmasi Selesai
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  )
}
