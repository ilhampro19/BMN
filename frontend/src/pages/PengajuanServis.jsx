import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck,
  User,
  Building2,
  MapPin,
  Calendar,
  FileText,
  Search,
  Filter,
  Check,
  ArrowRight,
  Info,
  Printer,
  RefreshCw,
  Edit3,
  X,
  Car,
  Laptop
} from 'lucide-react'
import { API_BASE_URL } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { showAlert, showToast } from '../lib/alerts'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'

const SERVIS_API = `${API_BASE_URL}/pengajuan-servis`
const ITEM_API = `${API_BASE_URL}/item`

function getUnitDetails(unitName = '') {
  const u = (unitName || '').toLowerCase()
  if (u.includes('wilayah 1') || u.includes('wilayah i') || u.includes('inspektorat 1') || u.includes('inspektorat i')) {
    return {
      code: 'Insp I',
      jabatan: 'Inspektur Wilayah I',
      nama: 'Dr. Drs. Teguh Narutomo, M.M.',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '196708151993031001',
    }
  }
  if (u.includes('wilayah 2') || u.includes('wilayah ii') || u.includes('inspektorat 2') || u.includes('inspektorat ii')) {
    return {
      code: 'Insp II',
      jabatan: 'Inspektur Wilayah II',
      nama: 'Dedi Winarwan, S.STP, M.Si',
      pangkat: 'Pembina Utama Muda (IV/c)',
      nip: '197711201997111001',
    }
  }
  if (u.includes('wilayah 3') || u.includes('wilayah iii') || u.includes('inspektorat 3') || u.includes('inspektorat iii')) {
    return {
      code: 'Insp III',
      jabatan: 'Inspektur III',
      nama: 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '197306091993111002',
    }
  }
  if (u.includes('wilayah 4') || u.includes('wilayah iv') || u.includes('inspektorat 4') || u.includes('inspektorat iv')) {
    return {
      code: 'Insp IV',
      jabatan: 'Inspektur Wilayah IV',
      nama: 'Dr. Arsan Latif, M.Si',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '196909051992031003',
    }
  }
  if (u.includes('khusus')) {
    return {
      code: 'Insp Khusus',
      jabatan: 'Inspektur Khusus',
      nama: 'Teguh Hariono, S.T., M.Si',
      pangkat: 'Pembina Utama Muda (IV/c)',
      nip: '197204121998031002',
    }
  }
  return {
    code: 'Set.Itjen',
    jabatan: 'Sekretaris Inspektorat Jenderal',
    nama: 'Dr. Ir. Bachril Bakri, M.App.Sc',
    pangkat: 'Pembina Utama Madya (IV/d)',
    nip: '19661122 199303 1 001',
  }
}

function formatTanggalIndonesia(dateStr) {
  if (!dateStr) return '-'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export const KATEGORI_SERVIS_BARANG = [
  { value: 'pemeliharaan_berkala', label: 'Pemeliharaan / Pembersihan Rutin Berkala' },
  { value: 'perbaikan_ringan', label: 'Perbaikan Ringan (Kabel, Tombol, Port, Engsel, Konektor)' },
  { value: 'ganti_sparepart', label: 'Penggantian Suku Cadang / Sparepart (RAM, SSD, Layar, PSU)' },
  { value: 'servis_printer_scanner', label: 'Servis Printer & Scanner (Head Cleaner, Roller, Cartridge)' },
  { value: 'install_software_os', label: 'Instal Ulang OS & Pemulihan Sistem Operasi' },
  { value: 'jaringan_server', label: 'Perbaikan Jaringan, Router, Switch & Server Data Center' },
  { value: 'perbaikan_mebel', label: 'Reparasi Mebel & Alat Kantor (Kursi, Meja, Lemari Arsip)' },
  { value: 'perbaikan_ac_gedung', label: 'Servis & Cuci AC Ruangan / Kelistrikan Kantor' },
  { value: 'kerusakan_berat', label: 'Kerusakan Berat / Penggantian Total Modul' },
  { value: 'lainnya', label: 'Lainnya (Perbaikan Barang Inventaris)' },
]

export const KATEGORI_SERVIS_KENDARAAN = [
  { value: 'servis_berkala_oli', label: 'Servis Berkala & Ganti Oli Mesin / Filter' },
  { value: 'tuneup_mesin', label: 'Tune-up Mesin & Pembersihan Sistem Injeksi' },
  { value: 'rem_kopling', label: 'Perbaikan Sistem Rem & Kopling' },
  { value: 'aki_kelistrikan_knd', label: 'Penggantian Aki & Kelistrikan Mobil/Motor' },
  { value: 'ban_spooring', label: 'Penggantian Ban, Spooring & Balancing' },
  { value: 'kaki_kaki_suspensi', label: 'Perbaikan Suspensi, Kaki-kaki & Shockbreaker' },
  { value: 'ac_mobil', label: 'Perbaikan AC Mobil, Freon & Kompresor' },
  { value: 'body_repair', label: 'Perbaikan Body & Pengecatan (Body Repair)' },
  { value: 'turun_mesin', label: 'Overhaul / Turun Mesin (Kerusakan Berat Mesin)' },
  { value: 'pajak_stnk', label: 'Pengurusan / Perpanjangan Pajak & STNK Plat Dinas' },
  { value: 'lainnya_knd', label: 'Lainnya (Pemeliharaan Kendaraan Dinas)' },
]

const emptyForm = {
  item_id: '',
  nama_barang_custom: '',
  is_custom_item: false,
  kategori_servis: 'perbaikan_ringan',
  nomor_nota_dinas: '',
  deskripsi_kerusakan: '',
  lokasi_barang: '',
  estimasi_biaya: '',
  tanggal_pengajuan: new Date().toISOString().split('T')[0],
}

function PengajuanServis() {
  const { user } = useAuth()
  const isStaf = user?.role === 'staf'
  const isOperator = user?.role === 'operator'
  const isPimpinan = user?.role === 'pimpinan'
  const isAdmin = user?.role === 'admin'

  const [servisList, setServisList] = useState([])
  const [itemList, setItemList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('semua')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Modal State
  const [showModal, setShowModal] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [tipeAsetServis, setTipeAsetServis] = useState('barang') // 'barang' | 'kendaraan'
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // Selesai Servis Modal State
  const [selesaiTarget, setSelesaiTarget] = useState(null) // item pengajuan yang akan diselesaikan
  const [selesaiForm, setSelesaiForm] = useState({ biaya_aktual: '', kapitalisasi: false, tambah_umur_tahun: 0, deskripsi_tambahan: '' })
  const [selesaiSubmitting, setSelesaiSubmitting] = useState(false)

  // State Cetak Surat Nota Dinas Resmi
  const [printNotaDinas, setPrintNotaDinas] = useState(null)
  const [signatory, setSignatory] = useState({
    jabatan: '',
    nama: '',
    pangkat: '',
    nip: '',
  })
  const [showEditSignatory, setShowEditSignatory] = useState(false)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      setLoading(true)
      const [servisRes, itemRes] = await Promise.all([
        api.get(SERVIS_API),
        api.get(ITEM_API),
      ])
      setServisList(servisRes.data)
      setItemList(itemRes.data)
    } catch (err) {
      console.error('Gagal memuat data pengajuan servis', err)
    } finally {
      setLoading(false)
    }
  }

  function handleGenerateND(unitKerja = user?.unit_kerja) {
    const nextNum = servisList.length + 1
    const unitDetails = getUnitDetails(unitKerja)
    return `700.1.2/${nextNum}/${unitDetails.code}`
  }

  function openModal() {
    const autoND = handleGenerateND(user?.unit_kerja)
    setTipeAsetServis('barang')
    setForm({
      ...emptyForm,
      nomor_nota_dinas: autoND,
      lokasi_barang: user?.unit_kerja ? `Ruang ${user.unit_kerja}` : 'Ruang Kerja Lt. 2',
    })
    setErrorMsg('')
    setShowModal(true)
  }

  function openPrintNotaDinas(item) {
    const defaults = getUnitDetails(item.unit_kerja)
    setSignatory({
      jabatan: defaults.jabatan,
      nama: item.nama_pemohon && item.nama_pemohon !== 'Staf Pegawai' ? item.nama_pemohon : defaults.nama,
      pangkat: defaults.pangkat,
      nip: item.nip_pemohon || defaults.nip,
    })
    setShowEditSignatory(false)
    setPrintNotaDinas(item)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setErrorMsg('')

    if (!form.is_custom_item && !form.item_id) {
      setErrorMsg('Pilih aset BMN yang ingin diservis atau centang opsi barang custom.')
      setSubmitting(false)
      return
    }

    if (form.is_custom_item && !form.nama_barang_custom.trim()) {
      setErrorMsg('Masukkan nama/keterangan barang yang diajukan.')
      setSubmitting(false)
      return
    }

    const payload = {
      item_id: form.is_custom_item ? null : Number(form.item_id),
      nama_barang_custom: form.is_custom_item ? form.nama_barang_custom : null,
      nama_pemohon: user?.name || 'Staf Pegawai',
      nip_pemohon: user?.nip || '199003152014031002',
      unit_kerja: user?.unit_kerja || 'Sekretariat Itjen',
      lokasi_barang: form.lokasi_barang,
      kategori_servis: form.kategori_servis,
      nomor_nota_dinas: form.nomor_nota_dinas || null,
      deskripsi_kerusakan: form.deskripsi_kerusakan,
      tanggal_pengajuan: form.tanggal_pengajuan,
      estimasi_biaya: form.estimasi_biaya ? Number(form.estimasi_biaya) : null,
    }

    try {
      await api.post(SERVIS_API, payload)
      await fetchAll()
      setShowModal(false)
      showToast.success('Usulan Servis Dikirim', 'Pengajuan perbaikan BMN sedang menunggu verifikasi Operator.')
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal mengirim usulan servis.'
      setErrorMsg(msg)
      showToast.error('Gagal Mengirim', msg)
    } finally {
      setSubmitting(false)
    }
  }

  function handleSelesaiServis(item) {
    setSelesaiForm({
      biaya_aktual: item.estimasi_biaya || '',
      kapitalisasi: false,
      tambah_umur_tahun: 0,
      deskripsi_tambahan: '',
    })
    setSelesaiTarget(item)
  }

  async function handleSelesaiSubmit(e) {
    e.preventDefault()
    if (!selesaiTarget) return
    setSelesaiSubmitting(true)

    const id = selesaiTarget.id || selesaiTarget._id
    const catataRenovasi = Number(selesaiForm.biaya_aktual) > 0

    try {
      await api.post(`${SERVIS_API}/${id}/selesai`, {
        catat_ke_renovasi: catataRenovasi,
        biaya_aktual: selesaiForm.biaya_aktual ? Number(selesaiForm.biaya_aktual) : null,
        kapitalisasi: selesaiForm.kapitalisasi,
        tambah_umur_tahun: Number(selesaiForm.tambah_umur_tahun) || 0,
        deskripsi_tambahan: selesaiForm.deskripsi_tambahan,
      })
      await fetchAll()
      if (selectedDetail && (selectedDetail.id === id || selectedDetail._id === id)) {
        setSelectedDetail(null)
      }
      setSelesaiTarget(null)
      showToast.success(
        'Servis Selesai',
        catataRenovasi
          ? (selesaiForm.kapitalisasi
              ? 'Servis selesai. Renovasi dicatat dan dikapitalisasi ke nilai buku aset.'
              : 'Servis selesai. Riwayat renovasi telah dicatat.')
          : 'Servis selesai. Barang siap digunakan kembali.'
      )
    } catch (err) {
      showAlert.error('Gagal Memperbarui', err.response?.data?.message || 'Gagal memperbarui status servis.')
    } finally {
      setSelesaiSubmitting(false)
    }
  }

  // Filter List
  const filteredList = servisList.filter((item) => {
    // Staf hanya melihat usulan miliknya jika login staf (atau melihat semua dengan filter)
    const matchSearch =
      (item.item?.itemName || item.nama_barang_custom || '')
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      item.nama_pemohon.toLowerCase().includes(search.toLowerCase()) ||
      (item.nomor_nota_dinas || '').toLowerCase().includes(search.toLowerCase()) ||
      item.deskripsi_kerusakan.toLowerCase().includes(search.toLowerCase())

    if (filterStatus === 'semua') return matchSearch
    return matchSearch && item.status === filterStatus
  })

  // Counters
  const countDiajukan = servisList.filter((s) => s.status === 'diajukan').length
  const countVerifOperator = servisList.filter((s) => s.status === 'diverifikasi_operator').length
  const countDisetujui = servisList.filter((s) => s.status === 'disetujui_pimpinan' || s.status === 'selesai').length
  const countDitolak = servisList.filter((s) => s.status.includes('ditolak')).length

  function formatRupiah(num) {
    if (!num) return '-'
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num)
  }

  function getStatusBadge(status) {
    switch (status) {
      case 'diajukan':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <Clock size={12} /> Menunggu Verifikasi Operator
          </span>
        )
      case 'diverifikasi_operator':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            <ShieldCheck size={12} /> Menunggu Persetujuan Pimpinan
          </span>
        )
      case 'disetujui_pimpinan':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={12} /> Disetujui Pimpinan (Dalam Perbaikan)
          </span>
        )
      case 'ditolak_operator':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
            <XCircle size={12} /> Ditolak Operator TU
          </span>
        )
      case 'ditolak_pimpinan':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
            <XCircle size={12} /> Ditolak Pimpinan
          </span>
        )
      case 'selesai':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            <CheckCircle2 size={12} /> Servis Selesai (Siap Digunakan)
          </span>
        )
      default:
        return <span className="text-xs text-ink/60">{status}</span>
    }
  }

  function getCategoryLabel(cat) {
    const foundKnd = KATEGORI_SERVIS_KENDARAAN.find((k) => k.value === cat)
    if (foundKnd) return foundKnd.label
    const foundBrg = KATEGORI_SERVIS_BARANG.find((k) => k.value === cat)
    if (foundBrg) return foundBrg.label
    const map = {
      perbaikan_ringan: 'Perbaikan Ringan',
      servis_rutin: 'Servis / Maintenance Berkala',
      servis_kendaraan: 'Servis Kendaraan (Oli/Tune-up/Rem)',
      pajak_stnk: 'Pajak & STNK Kendaraan',
      ganti_sparepart: 'Penggantian Suku Cadang',
      kerusakan_berat: 'Kerusakan Berat / Total',
      lainnya: 'Lainnya',
    }
    return map[cat] || cat
  }

  return (
    <Layout>
      <div className={printNotaDinas ? "print:hidden" : ""}>
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-navy/10 text-navy uppercase tracking-wider">
                Layanan Pemeliharaan
              </span>
              <span className="text-xs text-ink/40 font-mono-ledger">
                Itjen Kemendagri
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink flex items-center gap-2.5 mt-1 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <Wrench size={22} />
              </div>
              <span>Pengajuan Servis &amp; Pemeliharaan Aset</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink/60 mt-1 max-w-2xl leading-relaxed">
              Layanan pengusulan perbaikan barang inventaris kantor &amp; armada kendaraan dinas operasional dengan verifikasi Operator TU dan persetujuan Pimpinan.
            </p>
          </div>

          {isStaf ? (
            <Button
              onClick={openModal}
              className="bg-navy hover:bg-navy-light text-white flex items-center gap-2 shadow-xs py-2.5 px-4 rounded-xl cursor-pointer font-bold text-xs shrink-0 self-start lg:self-auto"
            >
              <Plus size={16} /> Ajukan Servis Baru
            </Button>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs text-slate-600 bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl shrink-0 self-start lg:self-auto">
              <Info size={14} className="text-navy shrink-0" />
              <span>Pengajuan servis (rutin &amp; perbaikan) diajukan oleh <strong>Staf</strong></span>
            </div>
          )}
        </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-black/5 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink/50">Total Pengajuan</span>
            <span className="w-7 h-7 rounded-lg bg-navy/5 text-navy flex items-center justify-center font-bold text-xs">
              <FileText size={15} />
            </span>
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{servisList.length}</p>
          <p className="text-[11px] text-ink/40 mt-0.5">Semua usulan servis tercatat</p>
        </div>

        <div className="bg-white border border-black/5 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Verifikasi Operator</span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs">
              <Clock size={15} />
            </span>
          </div>
          <p className="text-2xl font-bold text-amber-800 mt-2">{countDiajukan}</p>
          <p className="text-[11px] text-amber-600/70 mt-0.5">Tahap 1: Menunggu Operator TU</p>
        </div>

        <div className="bg-white border border-black/5 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-700">Approval Pimpinan</span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
              <ShieldCheck size={15} />
            </span>
          </div>
          <p className="text-2xl font-bold text-blue-800 mt-2">{countVerifOperator}</p>
          <p className="text-[11px] text-blue-600/70 mt-0.5">Tahap 2: Menunggu Inspektur Jenderal</p>
        </div>

        <div className="bg-white border border-black/5 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Disetujui / Selesai</span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-800 mt-2">{countDisetujui}</p>
          <p className="text-[11px] text-emerald-600/70 mt-0.5">Usulan disetujui / tuntas diservis</p>
        </div>
      </div>

      {/* WORKFLOW BANNER */}
      <div className="bg-white rounded-xl border border-gold/30 p-4 shadow-sm mb-6 bg-gradient-to-r from-amber-50/40 via-white to-blue-50/30">
        <h2 className="text-xs font-bold uppercase tracking-wider text-navy mb-3 flex items-center gap-1.5">
          <Info size={14} className="text-gold" /> Alur Persetujuan Servis BMN (Multi-Tier Workflow)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-white/80 border border-black/5 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </div>
            <div>
              <p className="text-xs font-bold text-ink">Pengajuan oleh Staf</p>
              <p className="text-[11px] text-ink/60 mt-0.5">
                Staf pegawai mengisi keluhan kerusakan aset BMN atau perangkat kerja.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/80 border border-black/5 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900">Verifikasi Operator TU</p>
              <p className="text-[11px] text-ink/60 mt-0.5">
                Operator memeriksa kondisi fisik, menaksir estimasi biaya, dan meneruskan ke pimpinan.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-white/80 border border-black/5 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-900">Persetujuan Pimpinan</p>
              <p className="text-[11px] text-ink/60 mt-0.5">
                Pimpinan Itjen memberikan otorisasi perbaikan agar barang segera diproses servis.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-black/5 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50">
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <Input
              type="text"
              placeholder="Cari pemohon, barang, keluhan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs bg-white"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <Filter size={14} className="text-ink/40 shrink-0" />
            <button
              onClick={() => setFilterStatus('semua')}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterStatus === 'semua' ? 'bg-navy text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
              }`}
            >
              Semua ({servisList.length})
            </button>
            <button
              onClick={() => setFilterStatus('diajukan')}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterStatus === 'diajukan' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
              }`}
            >
              Verif Operator ({countDiajukan})
            </button>
            <button
              onClick={() => setFilterStatus('diverifikasi_operator')}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterStatus === 'diverifikasi_operator' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
              }`}
            >
              Approval Pimpinan ({countVerifOperator})
            </button>
            <button
              onClick={() => setFilterStatus('disetujui_pimpinan')}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterStatus === 'disetujui_pimpinan' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
              }`}
            >
              Disetujui ({servisList.filter(s => s.status === 'disetujui_pimpinan').length})
            </button>
          </div>
        </div>

        {/* TABLE PENGAJUAN SERVIS SEPERTI BAST */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50/80 text-ink/60 border-b border-black/10 uppercase tracking-wider font-semibold">
                <th className="p-4">Barang BMN</th>
                <th className="p-4">Pemohon / Unit Kerja</th>
                <th className="p-4">No. Nota Dinas &amp; Kerusakan</th>
                <th className="p-4">Tanggal &amp; Biaya</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center p-8 text-ink/40">
                    Memuat data pengajuan servis...
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 sm:p-12 text-center">
                    <div className="max-w-md mx-auto flex flex-col items-center">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                        <Wrench size={26} />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">Tidak Ada Pengajuan Servis</h4>
                      <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
                        {search || filterStatus !== 'semua'
                          ? 'Tidak ada pengajuan servis yang cocok dengan kata kunci atau filter saat ini.'
                          : 'Belum ada usulan perbaikan atau servis aset yang diajukan oleh staf.'}
                      </p>
                      {isStaf && (
                        <Button
                          onClick={openModal}
                          className="bg-navy hover:bg-navy-light text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-xs cursor-pointer"
                        >
                          <Plus size={14} className="mr-1.5" /> Ajukan Servis Sekarang
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginateList(filteredList, currentPage, itemsPerPage).paginatedItems.map((item) => {
                  const isKendaraan = Boolean(item.item?.nomor_polisi || item.item?.kategori_item?.kodeKategori === 'KAT-KND')
                  const namaBarang = item.item?.itemName || item.nama_barang_custom || 'Barang Inventaris'
                  const kodeBarang = item.item?.itemCode ? `${item.item.itemCode} • NUP: ${item.item.nup || '0001'}` : 'Non-Katalog BMN'

                  return (
                    <tr key={item.id || item._id} className="hover:bg-gray-50/60 transition-colors">
                      {/* 1. BARANG BMN */}
                      <td className="p-4">
                        <div>
                          <div className="font-semibold text-ink text-sm flex items-center gap-1.5">
                            {isKendaraan ? <Car size={15} className="text-navy shrink-0" /> : <Laptop size={14} className="text-navy shrink-0" />}
                            <span>{namaBarang}</span>
                          </div>
                          <div className="font-mono text-[11px] text-navy font-medium mt-0.5">
                            {kodeBarang}
                          </div>
                          {isKendaraan && item.item?.nomor_polisi ? (
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-xs font-bold text-navy bg-navy/10 px-2 py-0.5 rounded">
                                {item.item.nomor_polisi}
                              </span>
                              {item.item.nomor_rangka && (
                                <span className="text-[10px] text-ink/50 font-mono">
                                  Rangka: {item.item.nomor_rangka}
                                </span>
                              )}
                            </div>
                          ) : item.item?.nomor_seri ? (
                            <div className="text-[10px] text-ink/50 font-mono mt-0.5">
                              SN: {item.item.nomor_seri}
                            </div>
                          ) : null}
                          <div className="text-[10px] text-ink/40 mt-0.5">
                            Kategori: {getCategoryLabel(item.kategori_servis)}
                          </div>
                        </div>
                      </td>

                      {/* 2. PEMOHON / UNIT KERJA */}
                      <td className="p-4">
                        <div className="font-semibold text-ink">{item.nama_pemohon}</div>
                        <div className="text-[11px] text-ink/60 font-mono">NIP: {item.nip_pemohon || '-'}</div>
                        <div className="text-[10px] text-ink/50 mt-0.5">{item.unit_kerja || '-'}</div>
                        {item.lokasi_barang && (
                          <div className="text-[10px] text-ink/40 flex items-center gap-1 mt-0.5">
                            <MapPin size={10} className="shrink-0" /> {item.lokasi_barang}
                          </div>
                        )}
                      </td>

                      {/* 3. NO. NOTA DINAS & KERUSAKAN */}
                      <td className="p-4">
                        <div className="font-semibold text-navy font-mono text-[11px] flex items-center gap-1">
                          {item.nomor_nota_dinas ? (
                            <>
                              <FileText size={12} className="text-amber-600 shrink-0" />
                              <span>{item.nomor_nota_dinas}</span>
                            </>
                          ) : (
                            <span className="text-ink/40 italic font-sans font-normal text-[11px]">Tanpa No. ND</span>
                          )}
                        </div>
                        <div className="text-xs text-ink/70 font-medium mt-1 line-clamp-2 max-w-xs" title={item.deskripsi_kerusakan}>
                          {item.deskripsi_kerusakan}
                        </div>
                      </td>

                      {/* 4. TANGGAL & BIAYA */}
                      <td className="p-4 font-mono-ledger">
                        <div className="text-xs text-ink">
                          {item.tanggal_pengajuan
                            ? new Date(item.tanggal_pengajuan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                            : '-'}
                        </div>
                        {item.estimasi_biaya ? (
                          <div className="text-xs font-semibold text-emerald-700 mt-0.5">
                            Est: {formatRupiah(item.estimasi_biaya)}
                          </div>
                        ) : (
                          <div className="text-[11px] text-ink/40 mt-0.5">Est: -</div>
                        )}
                      </td>

                      {/* 5. STATUS */}
                      <td className="p-4">
                        <div>
                          {getStatusBadge(item.status)}
                          {item.catatan_operator && (
                            <div className="text-[10px] text-ink/50 mt-1 max-w-[200px] truncate" title={item.catatan_operator}>
                              OP: {item.catatan_operator}
                            </div>
                          )}
                          {item.catatan_pimpinan && (
                            <div className="text-[10px] text-ink/50 mt-0.5 max-w-[200px] truncate" title={item.catatan_pimpinan}>
                              Pimp: {item.catatan_pimpinan}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 6. AKSI */}
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {(isOperator || isAdmin) && item.status === 'disetujui_pimpinan' && (
                            <Button
                              size="sm"
                              onClick={() => handleSelesaiServis(item)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center gap-1.5 shadow-xs font-medium cursor-pointer"
                              title="Tandai perbaikan selesai dan barang siap digunakan kembali"
                            >
                              <CheckCircle2 size={13} /> Selesai
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedDetail(item)}
                            className="text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Info size={13} /> Detail
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPrintNotaDinas(item)}
                            className="text-xs flex items-center gap-1.5 border-navy/30 text-navy hover:bg-navy/5 font-medium cursor-pointer shadow-xs"
                            title="Cetak Dokumen Fisik Nota Dinas Resmi"
                          >
                            <Printer size={13} /> Nota Dinas
                          </Button>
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
          totalItems={filteredList.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          label="pengajuan servis"
        />
      </div>

      {/* MODAL FORM PENGAJUAN SERVIS BARU */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden my-auto">
            {/* MODAL HEADER */}
            <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center font-bold">
                  <Wrench size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Formulir Usulan Servis Aset BMN</h3>
                  <p className="text-xs text-slate-500">Pencatatan kerusakan inventaris &amp; kendaraan dinas untuk verifikasi Operator TU &amp; Pimpinan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* MODAL BODY */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" /> <span>{errorMsg}</span>
                  </div>
                )}

                {/* Pemohon & Unit Kerja Bar */}
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 text-xs">Pemohon:</span>
                    <span className="font-bold text-slate-800">{user?.name || 'Staf Itjen Kemendagri'}</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-navy/10 text-navy">
                    {user?.unit_kerja || 'Sekretariat Itjen'}
                  </span>
                </div>

                {/* Tipe Aset Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tipe Objek Perbaikan <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setTipeAsetServis('barang')
                        if (!KATEGORI_SERVIS_BARANG.some((k) => k.value === form.kategori_servis)) {
                          setForm((prev) => ({ ...prev, kategori_servis: 'perbaikan_ringan' }))
                        }
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        tipeAsetServis === 'barang'
                          ? 'bg-navy text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-200/60'
                      }`}
                    >
                      <Laptop size={14} /> <span>Barang Kantor &amp; TIK</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTipeAsetServis('kendaraan')
                        if (!KATEGORI_SERVIS_KENDARAAN.some((k) => k.value === form.kategori_servis)) {
                          setForm((prev) => ({ ...prev, kategori_servis: 'servis_berkala_oli' }))
                        }
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        tipeAsetServis === 'kendaraan'
                          ? 'bg-navy text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-200/60'
                      }`}
                    >
                      <Car size={14} /> <span>Kendaraan Dinas</span>
                    </button>
                  </div>
                </div>

                {/* KARTU 1: OBJEK & KATEGORI PERBAIKAN */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Aset BMN yang Rusak <span className="text-red-500">*</span>
                      </label>
                      <label className="text-[11px] text-navy cursor-pointer inline-flex items-center gap-1.5 font-semibold">
                        <input
                          type="checkbox"
                          checked={form.is_custom_item}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              is_custom_item: e.target.checked,
                              item_id: '',
                            })
                          }
                          className="rounded text-navy focus:ring-navy"
                        />
                        Item Non-Katalog
                      </label>
                    </div>

                    {!form.is_custom_item ? (
                      <SearchableSelect
                        value={form.item_id}
                        onChange={(val) => {
                          const selected = itemList.find((i) => String(i.id || i._id) === String(val))
                          const isKnd = Boolean(
                            selected?.nomor_polisi ||
                            selected?.jenis_kendaraan ||
                            selected?.kategori_item?.kategoriItemCode === 'KAT-KND'
                          )
                          if (isKnd) {
                            setTipeAsetServis('kendaraan')
                            setForm({
                              ...form,
                              item_id: val,
                              kategori_servis: 'servis_berkala_oli',
                              lokasi_barang: selected?.lokasi_ruangan || 'Pool Kendaraan Dinas',
                            })
                          } else {
                            setTipeAsetServis('barang')
                            setForm({
                              ...form,
                              item_id: val,
                              kategori_servis: 'perbaikan_ringan',
                              lokasi_barang: selected?.lokasi_ruangan || form.lokasi_barang,
                            })
                          }
                        }}
                        options={itemList
                          .filter((i) => {
                            const isKnd = Boolean(
                              i.nomor_polisi || i.jenis_kendaraan || i.kategori_item?.kategoriItemCode === 'KAT-KND'
                            )
                            const dipinjamStatuses = ['dipinjam', 'dipinjam_wasrik', 'dipinjam_kendaraan']
                            if (dipinjamStatuses.includes(i.status_penggunaan)) return false
                            if (i.status_penggunaan === 'dalam_perbaikan') return false
                            return tipeAsetServis === 'kendaraan' ? isKnd : !isKnd
                          })
                          .map((i) => ({
                            value: i.id || i._id,
                            label: i.nomor_polisi
                              ? `🚗 ${i.itemName} [${i.nomor_polisi}] (${i.itemCode}) - ${i.lokasi_ruangan || i.unit_kerja || 'Kendaraan Dinas'}`
                              : `${i.itemName} (${i.itemCode}) - ${i.lokasi_ruangan || i.unit_kerja || 'Tanpa Lokasi'}`,
                          }))}
                        placeholder={
                          tipeAsetServis === 'kendaraan'
                            ? 'Pilih kendaraan dinas (Mobil / Motor)...'
                            : 'Pilih barang inventaris / TIK / mebel...'
                        }
                        required
                      />
                    ) : (
                      <Input
                        type="text"
                        placeholder={
                          tipeAsetServis === 'kendaraan'
                            ? 'Ketik jenis kendaraan / plat nomor / spesifikasi...'
                            : 'Ketik nama / merk / spesifikasi barang...'
                        }
                        value={form.nama_barang_custom}
                        onChange={(e) => setForm({ ...form, nama_barang_custom: e.target.value })}
                        required
                        className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Kategori Perbaikan <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        value={form.kategori_servis}
                        onChange={(val) => setForm({ ...form, kategori_servis: val })}
                        options={tipeAsetServis === 'kendaraan' ? KATEGORI_SERVIS_KENDARAAN : KATEGORI_SERVIS_BARANG}
                        placeholder={`Pilih kategori ${tipeAsetServis === 'kendaraan' ? 'kendaraan' : 'barang'}...`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Lokasi Fisik Barang <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="Contoh: Ruang Subbag Umum Lt. 2 / Pool Kendaraan"
                        value={form.lokasi_barang}
                        onChange={(e) => setForm({ ...form, lokasi_barang: e.target.value })}
                        required
                        className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* KARTU 2: ADMINISTRASI & DESKRIPSI KERUSAKAN */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nomor Nota Dinas
                      </label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="text"
                          placeholder="Contoh: 700.1.2/3/Insp.III"
                          value={form.nomor_nota_dinas}
                          onChange={(e) => setForm({ ...form, nomor_nota_dinas: e.target.value })}
                          className="text-xs h-9 border-slate-300 focus:border-navy font-mono flex-1 rounded-xl"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setForm({ ...form, nomor_nota_dinas: handleGenerateND(user?.unit_kerja) })}
                          className="text-[11px] h-9 px-3 shrink-0 border-slate-300 text-navy hover:bg-navy/5 flex items-center gap-1 font-bold rounded-xl cursor-pointer"
                          title="Generate ulang nomor Nota Dinas otomatis"
                        >
                          <RefreshCw size={12} /> Auto
                        </Button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Estimasi Biaya Awal (Rp)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">Rp</span>
                        <Input
                          type="number"
                          placeholder="0 (opsional)"
                          value={form.estimasi_biaya}
                          onChange={(e) => setForm({ ...form, estimasi_biaya: e.target.value })}
                          className="text-xs h-9 pl-10 border-slate-300 focus:border-navy font-mono rounded-xl"
                        />
                      </div>
                      {Number(form.estimasi_biaya) > 0 && (
                        <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                          {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(form.estimasi_biaya))}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Deskripsi Kerusakan <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Jelaskan secara rinci gejala kerusakan atau kendala barang..."
                      value={form.deskripsi_kerusakan}
                      onChange={(e) => setForm({ ...form, deskripsi_kerusakan: e.target.value })}
                      required
                      className="w-full text-xs border border-slate-300 rounded-xl p-3 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* MODAL FOOTER */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-navy hover:bg-navy-light text-white text-xs h-9 px-5 rounded-xl shadow-xs flex items-center gap-1.5 font-bold cursor-pointer"
                >
                  {submitting ? 'Mengirimkan...' : 'Kirim Usulan Servis'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL USULAN */}
      {selectedDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-black/10">
            <div className="flex items-center justify-between pb-3 border-b border-black/10 mb-4">
              <h3 className="font-bold text-ink text-sm flex items-center gap-2">
                <FileText size={16} className="text-navy" /> Rincian Usulan Servis #{selectedDetail.id || selectedDetail._id}
              </h3>
              <button onClick={() => setSelectedDetail(null)} className="text-ink/40 hover:text-ink text-sm">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-ink/40 text-[10px] block">Aset / Barang:</span>
                <strong className="text-sm text-navy">
                  {selectedDetail.item?.itemName || selectedDetail.nama_barang_custom || 'Barang Inventaris'}
                </strong>
                {selectedDetail.item?.itemCode && (
                  <p className="text-[11px] font-mono text-ink/60">
                    Kode: {selectedDetail.item.itemCode} (NUP: {selectedDetail.item.nup || '0001'})
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 bg-paper p-3 rounded-lg border border-black/5">
                <div>
                  <span className="text-ink/40 text-[10px] block">Pemohon:</span>
                  <span className="font-semibold text-ink">{selectedDetail.nama_pemohon}</span>
                  <p className="text-[10px] text-ink/50">{selectedDetail.unit_kerja}</p>
                </div>
                <div>
                  <span className="text-ink/40 text-[10px] block">Tanggal Diajukan:</span>
                  <span className="font-mono text-ink">{selectedDetail.tanggal_pengajuan}</span>
                </div>
              </div>

              {selectedDetail.nomor_nota_dinas && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-xs">
                  <span className="text-[10px] text-amber-700 font-bold block">Nomor Nota Dinas:</span>
                  <span className="font-mono font-semibold text-amber-900">{selectedDetail.nomor_nota_dinas}</span>
                </div>
              )}

              <div>
                <span className="text-ink/40 text-[10px] block">Kategori & Lokasi:</span>
                <span className="font-medium text-ink">
                  {getCategoryLabel(selectedDetail.kategori_servis)} • {selectedDetail.lokasi_barang}
                </span>
              </div>

              <div>
                <span className="text-ink/40 text-[10px] block">Keluhan Kerusakan:</span>
                <p className="p-2.5 bg-gray-50 rounded border text-ink/70">{selectedDetail.deskripsi_kerusakan}</p>
              </div>

              {selectedDetail.catatan_operator && (
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-blue-900">
                  <span className="font-bold block text-[11px]">Catatan Verifikasi Operator TU:</span>
                  <p className="text-xs mt-0.5">{selectedDetail.catatan_operator}</p>
                  <span className="text-[10px] text-blue-700/60 block mt-1">
                    Oleh: {selectedDetail.verified_by_operator || 'Operator TU'}
                  </span>
                </div>
              )}

              {selectedDetail.catatan_pimpinan && (
                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg text-emerald-900">
                  <span className="font-bold block text-[11px]">Arahan / Keputusan Pimpinan:</span>
                  <p className="text-xs mt-0.5">{selectedDetail.catatan_pimpinan}</p>
                  <span className="text-[10px] text-emerald-700/60 block mt-1">
                    Oleh: {selectedDetail.approved_by_pimpinan || 'Inspektur Jenderal'}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-black/10 flex items-center justify-between">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const toPrint = selectedDetail
                  setSelectedDetail(null)
                  openPrintNotaDinas(toPrint)
                }}
                className="text-xs flex items-center gap-1.5 border-navy/30 text-navy hover:bg-navy/5 font-medium"
              >
                <Printer size={13} /> Cetak Nota Dinas
              </Button>
              <Button size="sm" onClick={() => setSelectedDetail(null)} className="bg-navy hover:bg-navy-light text-xs">
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* MODAL CETAK NOTA DINAS RESMI KEMENDAGRI (FORMAT FISIK INSPEKTORAT JENDERAL) */}
      {printNotaDinas && (() => {
        const itemObj = printNotaDinas.item || {}
        const isKendaraan = Boolean(itemObj.nomor_polisi || itemObj.kategori_item?.kodeKategori === 'KAT-KND')
        const namaUnit = isKendaraan
          ? `Kendaraan Operasional (${itemObj.itemName || printNotaDinas.nama_barang_custom || 'Kendaraan Dinas'})`
          : (itemObj.itemName || printNotaDinas.nama_barang_custom || 'Laptop')
        const nomorBmn = itemObj.itemCode || '010020199027203000KP.2018'
        const merk = itemObj.merk_tipe || (itemObj.itemName ? `${itemObj.itemName} ${itemObj.tipe || ''}`.trim() : (isKendaraan ? 'Yamaha NMAX 155' : 'HP 240 G6 Intel Core i5 7200U'))
        const seriDeviceId = isKendaraan
          ? (itemObj.nomor_polisi ? `Plat: ${itemObj.nomor_polisi} (No. Rangka: ${itemObj.nomor_rangka || '-'})` : (itemObj.nomor_seri || `NUP: ${itemObj.nup || '0001'}`))
          : (itemObj.nomor_seri || (itemObj.nup ? `NUP: ${itemObj.nup}` : '3100102003'))
        const keteranganRusak = printNotaDinas.deskripsi_kerusakan || 'Kerusakan / servis berkala pada unit BMN'
        const tglSurat = formatTanggalIndonesia(printNotaDinas.tanggal_pengajuan || new Date())
        const noNotaDinas = printNotaDinas.nomor_nota_dinas || `700.1.2/${printNotaDinas.id || 1}/${getUnitDetails(printNotaDinas.unit_kerja).code}`
        const unitNameDisplay = printNotaDinas.unit_kerja || 'Inspektorat Wilayah III'
        const halSurat = isKendaraan
          ? 'Penyampaian Permohonan Pemeliharaan / Perbaikan Kendaraan Dinas Operasional.'
          : 'Penyampaian Permohonan Perbaikan atas Alat Penunjang Operasional Kantor.'

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
            <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none relative z-[101]">
              
              {/* PRINT TOOLBAR */}
              <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 z-20 print:hidden shadow-xs">
                <div>
                  <span className="text-xs font-bold text-navy uppercase tracking-wider block">Preview Nota Dinas Servis BMN</span>
                  <span className="text-[11px] text-gray-500">Format Resmi Surat Nota Dinas Inspektorat Jenderal Kemendagri</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowEditSignatory(!showEditSignatory)}
                    className="text-xs h-8 px-3 border-gray-300 text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                  >
                    <Edit3 size={13} /> {showEditSignatory ? 'Tutup Edit' : 'Edit Pejabat'}
                  </Button>
                  <button
                    onClick={() => setPrintNotaDinas(null)}
                    className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                  <Button
                    onClick={() => window.print()}
                    className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer"
                  >
                    <Printer size={14} /> Cetak Nota Dinas (A4)
                  </Button>
                </div>
              </div>

              {/* OPTIONAL SIGNATORY EDITOR IN TOOLBAR */}
              {showEditSignatory && (
                <div className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs print:hidden space-y-3">
                  <div className="font-semibold text-slate-800 flex items-center justify-between">
                    <span>Sesuaikan Data Penandatangan Surat:</span>
                    <button
                      onClick={() => setShowEditSignatory(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-600 font-medium block mb-1">Jabatan Penandatangan:</label>
                      <Input
                        type="text"
                        value={signatory.jabatan}
                        onChange={(e) => setSignatory({ ...signatory, jabatan: e.target.value })}
                        placeholder="Contoh: Inspektur III,"
                        className="text-xs h-8 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-600 font-medium block mb-1">Nama Pejabat:</label>
                      <Input
                        type="text"
                        value={signatory.nama}
                        onChange={(e) => setSignatory({ ...signatory, nama: e.target.value })}
                        placeholder="Dr. Drs. Andi Muhammad Yusuf, M.Si"
                        className="text-xs h-8 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-600 font-medium block mb-1">Pangkat / Golongan:</label>
                      <Input
                        type="text"
                        value={signatory.pangkat}
                        onChange={(e) => setSignatory({ ...signatory, pangkat: e.target.value })}
                        placeholder="Pembina Utama Madya (IV/d)"
                        className="text-xs h-8 bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-600 font-medium block mb-1">NIP Pejabat:</label>
                      <Input
                        type="text"
                        value={signatory.nip}
                        onChange={(e) => setSignatory({ ...signatory, nip: e.target.value })}
                        placeholder="197306091993111002"
                        className="text-xs h-8 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* DOKUMEN FISIK CETAK NOTA DINAS (PERSIS FOTO RESMI INSPEKTORAT JENDERAL) */}
              <div className="doc-print-area font-sans text-black leading-relaxed">
                {/* KOP SURAT */}
                <div className="flex items-start gap-4 pb-2">
                  <img src={logoKemendagri} alt="Logo Kemendagri" className="w-16 h-18 object-contain shrink-0" />
                  <div className="text-center flex-1 pr-6 font-sans">
                    <p className="text-[13px] font-semibold tracking-wider uppercase text-black leading-snug">
                      KEMENTERIAN DALAM NEGERI<br />REPUBLIK INDONESIA
                    </p>
                    <p className="text-[16px] font-bold uppercase tracking-wide text-black mt-0.5">
                      INSPEKTORAT JENDERAL
                    </p>
                    <p className="text-[10px] text-black leading-tight mt-1">
                      Jalan Medan Merdeka Timur nomor 8 Jakarta 10110, Telepon (021) 3846391<br />
                      Fax. (021) 384 9422 Website: www.itjen.kemendagri.go.id
                    </p>
                  </div>
                </div>

                {/* GARIS GANDA KOP SURAT */}
                <div className="border-b-[2.5px] border-black pb-[1px] mb-3">
                  <div className="border-b border-black"></div>
                </div>

                {/* JUDUL NOTA DINAS */}
                <div className="text-center mb-3">
                  <h2 className="text-[14px] font-bold uppercase tracking-wider text-black">
                    NOTA DINAS
                  </h2>
                </div>

                {/* HEADER METADATA NOTA DINAS */}
                <div className="text-[11.5px] leading-relaxed space-y-0.5 font-sans">
                  <div className="flex">
                    <span className="w-24 shrink-0">Yth</span>
                    <span className="w-3 shrink-0">:</span>
                    <div className="flex-1">
                      <p>Sekretaris Inspektorat Jenderal</p>
                      <p className="text-black">c.q. Kepala Bagian Umum dan Keuangan</p>
                    </div>
                  </div>

                  <div className="flex">
                    <span className="w-24 shrink-0">Dari</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1 font-medium">{signatory.jabatan || 'Inspektur III'}</span>
                  </div>

                  <div className="flex">
                    <span className="w-24 shrink-0">Tanggal</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1">{tglSurat}</span>
                  </div>

                  <div className="flex">
                    <span className="w-24 shrink-0">Nomor</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1 font-mono">{noNotaDinas}</span>
                  </div>

                  <div className="flex">
                    <span className="w-24 shrink-0">Sifat</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1">Segera</span>
                  </div>

                  <div className="flex">
                    <span className="w-24 shrink-0">Lampiran</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1">-</span>
                  </div>

                  <div className="flex items-start">
                    <span className="w-24 shrink-0">Hal</span>
                    <span className="w-3 shrink-0">:</span>
                    <span className="flex-1 font-medium">
                      {halSurat}
                    </span>
                  </div>
                </div>

                {/* GARIS PEMBATAS HEADER */}
                <div className="border-b border-black my-2.5"></div>

                {/* ISI PARAGRAF PEMBUKA */}
                <div className="text-[11.5px] leading-relaxed text-justify space-y-2.5 mt-2">
                  <p className="indent-8">
                    {isKendaraan
                      ? `Dalam rangka mendukung mobilitas dan kelancaran tugas pengawasan para pemeriksa lingkup Inspektorat Jenderal, disampaikan kendaraan dinas operasional berupa ${itemObj.itemName || 'Kendaraan'} Barang Milik Negara (BMN) pada ${unitNameDisplay} yang memerlukan servis berkala / perbaikan atas kerusakan sebagai berikut:`
                      : `Dalam rangka mendukung kinerja para pegawai lingkup Inspektorat Jenderal disampaikan alat operasional penunjang pengolah data berupa ${namaUnit} Barang Milik Negara (BMN) pada ${unitNameDisplay} yang rusak/mengalami trouble untuk mohon dilakukan perbaikan/peningkatan performa atas kerusakan pada unit sebagai berikut:`}
                  </p>

                  {/* DATA RINCIAN UNIT */}
                  <div className="space-y-1 pl-2 text-[11px]">
                    <div className="flex">
                      <span className="w-32 shrink-0">Nama Unit</span>
                      <span className="w-3 shrink-0">:</span>
                      <span className="flex-1 font-semibold">{namaUnit}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">Nomor BMN</span>
                      <span className="w-3 shrink-0">:</span>
                      <span className="flex-1 font-mono">{nomorBmn}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">Merk / Tipe</span>
                      <span className="w-3 shrink-0">:</span>
                      <span className="flex-1">{merk}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">{isKendaraan ? 'Plat / No. Rangka' : 'Seri/Device ID'}</span>
                      <span className="w-3 shrink-0">:</span>
                      <span className="flex-1 font-mono">{seriDeviceId}</span>
                    </div>
                    <div className="flex">
                      <span className="w-32 shrink-0">Keterangan Servis</span>
                      <span className="w-3 shrink-0">:</span>
                      <span className="flex-1 font-medium text-black">{keteranganRusak}</span>
                    </div>
                  </div>

                  {/* PARAGRAF PENUTUP */}
                  <p className="indent-8 pt-1">
                    Demikian disampaikan dan atas kerja sama yang baik diucapkan terima kasih.
                  </p>

                  {/* TANDA TANGAN PEJABAT */}
                  <div className="pt-6 flex justify-end break-inside-avoid">
                    <div className="w-72 text-left">
                      <p className="font-semibold">{signatory.jabatan || 'Inspektur III,'}</p>
                      
                      {/* RUANG TANDA TANGAN DENGAN SIMULASI PARAF */}
                      <div className="h-20 flex items-center justify-start pl-4">
                        <svg className="w-32 h-14 text-blue-900/80 stroke-current opacity-80" viewBox="0 0 160 70" fill="none">
                          <path d="M10,45 Q35,10 50,42 T90,20 Q120,60 145,25" strokeWidth="2" strokeLinecap="round" />
                          <path d="M40,35 Q70,5 110,48" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </div>

                      <p className="font-bold underline text-black">{signatory.nama}</p>
                      <p className="text-[10.5px] text-black">{signatory.pangkat}</p>
                      <p className="text-[10.5px] font-mono text-black">NIP. {signatory.nip}</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )
      })()}
      {/* ─── MODAL SELESAIKAN SERVIS ─── */}
      {selesaiTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-700">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Selesaikan Servis</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selesaiTarget.item?.itemName || selesaiTarget.nama_barang_custom || 'Aset BMN'}
                </p>
              </div>
              <button onClick={() => setSelesaiTarget(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSelesaiSubmit} className="px-6 py-5 space-y-4">
              {/* Biaya Aktual */}
              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Biaya Aktual Perbaikan (Rp)
                </Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Kosongkan jika tidak ada biaya"
                  value={selesaiForm.biaya_aktual}
                  onChange={e => setSelesaiForm(f => ({ ...f, biaya_aktual: e.target.value }))}
                  className="text-sm font-mono"
                />
                {Number(selesaiForm.biaya_aktual) > 0 && (
                  <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(selesaiForm.biaya_aktual))}
                  </p>
                )}
                <p className="text-[11px] text-slate-400 mt-1">
                  Estimasi sebelumnya: {selesaiTarget.estimasi_biaya
                    ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(selesaiTarget.estimasi_biaya)
                    : '—'}
                </p>
              </div>

              {/* Tambah Umur Ekonomis */}
              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Tambah Masa Manfaat (tahun)
                </Label>
                <Input
                  type="number"
                  min="0"
                  max="20"
                  placeholder="0 = tidak ada penambahan"
                  value={selesaiForm.tambah_umur_tahun}
                  onChange={e => setSelesaiForm(f => ({ ...f, tambah_umur_tahun: e.target.value }))}
                  className="text-sm"
                />
              </div>

              {/* Deskripsi Tambahan */}
              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Catatan Penyelesaian (opsional)
                </Label>
                <textarea
                  rows={2}
                  placeholder="Misal: Ganti komponen X, kalibrasi ulang, dll."
                  value={selesaiForm.deskripsi_tambahan}
                  onChange={e => setSelesaiForm(f => ({ ...f, deskripsi_tambahan: e.target.value }))}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-navy-500"
                />
              </div>

              {/* Kapitalisasi toggle */}
              {Number(selesaiForm.biaya_aktual) > 0 && (
                <label className="flex items-start gap-3 p-3 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selesaiForm.kapitalisasi}
                    onChange={e => setSelesaiForm(f => ({ ...f, kapitalisasi: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded accent-amber-600"
                  />
                  <div>
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Kapitalisasi ke Nilai Buku</p>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                      Centang jika biaya perbaikan ini meningkatkan nilai/kapasitas aset dan harus ditambahkan ke harga perolehan (PSAP 07).
                    </p>
                  </div>
                </label>
              )}

              {/* Info jika biaya kosong */}
              {!(Number(selesaiForm.biaya_aktual) > 0) && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <Info size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-slate-500">Tanpa biaya aktual, servis akan diselesaikan tanpa mencatat renovasi.</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <Button type="button" variant="outline" className="flex-1 text-sm" onClick={() => setSelesaiTarget(null)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={selesaiSubmitting}
                  className="flex-1 text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  {selesaiSubmitting ? 'Menyimpan...' : 'Konfirmasi Selesai'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </Layout>
  )
}

export default PengajuanServis
