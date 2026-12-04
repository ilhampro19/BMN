import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import {
  Plus,
  Printer,
  CheckCircle2,
  Clock,
  X,
  Search,
  Shield,
  ArrowRight,
  Laptop,
  Car,
  Calendar,
  UserCheck,
  XCircle,
  AlertCircle,
  AlertTriangle,
  Download,
  Key,
  FileCheck2,
  Camera,
  Image,
  Eye,
  UploadCloud,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { API_BASE_URL } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { showAlert, showToast } from '../lib/alerts'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'

const WASRIK_API = `${API_BASE_URL}/peminjaman-wasrik`
const ITEM_API = `${API_BASE_URL}/item`
const PEGAWAI_API = `${API_BASE_URL}/pegawai`

function angkaKeTerbilang(angka) {
  const bilangan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas']
  angka = parseInt(angka, 10) || 0
  if (angka < 12) return bilangan[angka]
  if (angka < 20) return angkaKeTerbilang(angka - 10) + ' Belas'
  if (angka < 100) return angkaKeTerbilang(Math.floor(angka / 10)) + ' Puluh' + (angka % 10 !== 0 ? ' ' + angkaKeTerbilang(angka % 10) : '')
  if (angka < 200) return 'Seratus' + (angka % 100 !== 0 ? ' ' + angkaKeTerbilang(angka % 100) : '')
  if (angka < 1000) return angkaKeTerbilang(Math.floor(angka / 100)) + ' Ratus' + (angka % 100 !== 0 ? ' ' + angkaKeTerbilang(angka % 100) : '')
  if (angka < 2000) return 'Seribu' + (angka % 1000 !== 0 ? ' ' + angkaKeTerbilang(angka % 1000) : '')
  if (angka < 1000000) return angkaKeTerbilang(Math.floor(angka / 1000)) + ' Ribu' + (angka % 1000 !== 0 ? ' ' + angkaKeTerbilang(angka % 1000) : '')
  return String(angka)
}

function formatTanggalTerbilang(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date()
  const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  const bulanNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

  const namaHari = hariNames[d.getDay()]
  const tgl = d.getDate()
  const namaBulan = bulanNames[d.getMonth()]
  const thn = d.getFullYear()

  return `Pada hari ini ${namaHari} Tanggal ${angkaKeTerbilang(tgl)} Bulan ${namaBulan} Tahun ${angkaKeTerbilang(thn)}, yang bertandatangan dibawah ini masing-masing :`
}

function getSisaHariInfo(tanggalKembali, status) {
  if (!tanggalKembali) return null
  if (status === 'kembali' || status === 'selesai') {
    return {
      diffDays: null,
      label: 'Selesai / Kembali',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    }
  }
  if (status === 'ditolak') {
    return null
  }

  const datePart = String(tanggalKembali).split('T')[0]
  const [tYear, tMonth, tDay] = datePart.split('-').map(Number)
  if (!tYear || !tMonth || !tDay) return null

  const target = new Date(tYear, tMonth - 1, tDay)
  const today = new Date()
  const todayZero = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const diffTime = target.getTime() - todayZero.getTime()
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays)
    return {
      diffDays,
      label: `Terlambat ${overdueDays} Hari`,
      badgeClass: 'bg-red-100 text-red-800 border-red-300 font-bold',
    }
  }

  if (diffDays === 0) {
    return {
      diffDays,
      label: 'Batas Hari Ini (0 Hari)',
      badgeClass: 'bg-red-100 text-red-700 border-red-300 font-bold animate-pulse',
    }
  }

  if (diffDays === 1) {
    return {
      diffDays,
      label: 'Sisa 1 Hari',
      badgeClass: 'bg-red-50 text-red-700 border-red-300 font-bold',
    }
  }

  if (diffDays <= 3) {
    return {
      diffDays,
      label: `Sisa ${diffDays} Hari`,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 font-semibold',
    }
  }

  return {
    diffDays,
    label: `Sisa ${diffDays} Hari`,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 font-medium',
  }
}

const emptyWasrikForm = {
  tipe_peminjaman: 'wasrik',
  item_id: '',
  nama_peminjam: '',
  nip_peminjam: '',
  jabatan_tim: 'Anggota Tim Wasrik',
  no_surat_tugas: '',
  tujuan_wilayah: '',
  tanggal_berangkat: new Date().toISOString().split('T')[0],
  tanggal_kembali: '',
  keterangan: '',
}

const emptyKendaraanForm = {
  tipe_peminjaman: 'kendaraan',
  item_id: '',
  jenis_kendaraan: 'Sepeda Motor',
  merk: '',
  tipe: '',
  warna: 'Hitam',
  nomor_polisi: '',
  no_rangka: '',
  no_mesin: '',
  tahun_pembuatan: String(new Date().getFullYear()),
  kelengkapan: ['Kunci Utama', 'Helm', 'STNK'],
  nama_peminjam: '',
  nip_peminjam: '',
  jabatan_tim: 'PPUPD Ahli Pertama Pada Bagian Umum dan Keuangan',
  no_surat_tugas: '',
  tujuan_wilayah: 'Operasional Kedinasan Itjen Kemendagri',
  tanggal_berangkat: new Date().toISOString().split('T')[0],
  tanggal_kembali: '',
  keterangan: '',
  pihak_pertama_nama: 'Andi Agung Febrianto, S.STP, M.Kessos',
  pihak_pertama_nip: '19900217 201206 1 002',
  pihak_pertama_jabatan: 'Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri',
  mengetahui_nama: 'Dr. Ir. Bachril Bakri, M.App.Sc',
  mengetahui_nip: '19661122 199303 1 001',
  mengetahui_jabatan: 'Sekretaris Inspektorat Jenderal',
}

function PeminjamanWasrik() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isAuditor = user?.role === 'auditor'
  const isOperator = user?.role === 'operator'

  const [searchParams, setSearchParams] = useSearchParams()
  const tabQuery = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(tabQuery === 'kendaraan' ? 'kendaraan' : 'wasrik')

  useEffect(() => {
    const currentTab = searchParams.get('tab')
    if (currentTab === 'kendaraan' || currentTab === 'wasrik') {
      setActiveTab(currentTab)
    } else if (!currentTab) {
      setActiveTab('wasrik')
    }
  }, [searchParams])

  function handleTabChange(tabKey) {
    setActiveTab(tabKey)
    setSearchParams({ tab: tabKey })
    setSearch('')
  }
  const [loans, setLoans] = useState([])
  const [items, setItems] = useState([])
  const [pegawaiList, setPegawaiList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterOverdueOnly, setFilterOverdueOnly] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Modal Wasrik
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyWasrikForm)

  // Modal Kendaraan
  const [showKendaraanModal, setShowKendaraanModal] = useState(false)
  const [kendaraanForm, setKendaraanForm] = useState(emptyKendaraanForm)

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  // Modal Cetak Dokumen SIPB / BAST Kendaraan
  const [printDoc, setPrintDoc] = useState(null)
  // Modal Cetak BAST Pengembalian Barang
  const [printReturnDoc, setPrintReturnDoc] = useState(null)

  // Modal Pengembalian
  const [returnItem, setReturnItem] = useState(null)
  const [kondisiKembali, setKondisiKembali] = useState('baik')
  const [catatanKembali, setCatatanKembali] = useState('')
  const [fotoKembali, setFotoKembali] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [previewFoto, setPreviewFoto] = useState(null)
  const [returnLoading, setReturnLoading] = useState(false)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      setLoading(true)
      const [wasrikRes, itemRes, pegawaiRes] = await Promise.all([
        api.get(WASRIK_API),
        api.get(ITEM_API),
        api.get(PEGAWAI_API).catch(() => ({ data: [] })),
      ])
      setLoans(wasrikRes.data)
      setItems(itemRes.data)
      setPegawaiList(pegawaiRes.data || [])
    } catch (err) {
      console.error('Gagal memuat data peminjaman', err)
    } finally {
      setLoading(false)
    }
  }

  function openCreateModal() {
    if (activeTab === 'kendaraan') {
      openCreateKendaraanModal()
      return
    }
    setForm({
      ...emptyWasrikForm,
      nama_peminjam: isAuditor ? user.name : '',
      nip_peminjam: isAuditor ? '198204122006042001' : '',
    })
    setFormError('')
    setShowModal(true)
  }

  function openCreateKendaraanModal() {
    setKendaraanForm({
      ...emptyKendaraanForm,
      nama_peminjam: '',
      nip_peminjam: '',
      tujuan_wilayah: 'Operasional Kedinasan',
    })
    setFormError('')
    setShowKendaraanModal(true)
  }

  function handleKendaraanItemSelect(itemId) {
    const selected = items.find((i) => String(i.id) === String(itemId) || String(i._id) === String(itemId))
    if (!selected) {
      setKendaraanForm((prev) => ({ ...prev, item_id: itemId }))
      return
    }

    const nameLower = (selected.itemName || '').toLowerCase()
    const isMotor = nameLower.includes('motor') || nameLower.includes('yamaha') || nameLower.includes('honda') || nameLower.includes('pcx') || nameLower.includes('nmax')
    const jenis = selected.jenis_kendaraan || (isMotor ? 'Sepeda Motor' : 'Mobil Dinas Operasional')
    const defaultKelengkapan = isMotor ? ['Kunci Utama', 'Helm', 'STNK'] : ['Kunci Utama', 'Kunci Cadangan', 'STNK']

    setKendaraanForm((prev) => ({
      ...prev,
      item_id: itemId,
      jenis_kendaraan: jenis,
      merk: selected.itemName?.split(' ')[0] || (isMotor ? 'Yamaha' : 'Toyota'),
      tipe: selected.merk_tipe || (isMotor ? 'B6H AT' : '2.8 VRZ A/T'),
      warna: selected.warna || 'Hitam',
      no_rangka: selected.no_rangka || selected.nomor_seri || '-',
      no_mesin: selected.no_mesin || '-',
      tahun_pembuatan: String(selected.tahunPerolehan || new Date().getFullYear()),
      nomor_polisi: selected.nomor_polisi || (isMotor ? 'B 3240 PJQ' : 'B 1980 ZQN'),
      kelengkapan: Array.isArray(selected.kelengkapan_standar) && selected.kelengkapan_standar.length > 0
        ? selected.kelengkapan_standar
        : defaultKelengkapan,
    }))
  }

  function handleKendaraanPegawaiSelect(nama) {
    const selectedP = pegawaiList.find((p) => p.nama && p.nama.toLowerCase().trim() === (nama || '').toLowerCase().trim())
    if (selectedP) {
      const jabatanLengkap = selectedP.jabatan
        ? (selectedP.unit_kerja ? `${selectedP.jabatan} Pada ${selectedP.unit_kerja}` : selectedP.jabatan)
        : 'Pegawai Inspektorat Jenderal'
      setKendaraanForm((prev) => ({
        ...prev,
        nama_peminjam: selectedP.nama,
        nip_peminjam: selectedP.nip || '-',
        jabatan_tim: jabatanLengkap,
      }))
    } else {
      setKendaraanForm((prev) => ({
        ...prev,
        nama_peminjam: nama,
      }))
    }
  }

  function handleWasrikPegawaiSelect(nama) {
    const selectedP = pegawaiList.find((p) => p.nama && p.nama.toLowerCase().trim() === (nama || '').toLowerCase().trim())
    if (selectedP) {
      const jabatanLengkap = selectedP.jabatan
        ? (selectedP.unit_kerja ? `${selectedP.jabatan} Pada ${selectedP.unit_kerja}` : selectedP.jabatan)
        : 'Anggota Tim Wasrik'
      setForm((prev) => ({
        ...prev,
        nama_peminjam: selectedP.nama,
        nip_peminjam: selectedP.nip || '-',
        jabatan_tim: jabatanLengkap,
      }))
    } else {
      setForm((prev) => ({
        ...prev,
        nama_peminjam: nama,
      }))
    }
  }

  function handleExportCSV() {
    const headers = [
      'No',
      'Kode Barang',
      'Nama Barang',
      'NUP',
      'Nama Peminjam',
      'NIP',
      'Jabatan / Tim',
      'No. Surat Tugas',
      'Tujuan Wilayah',
      'Tanggal Berangkat',
      'Tanggal Kembali',
      'Status Peminjaman',
      'Kondisi Kembali',
      'Catatan',
    ]

    const rows = filteredLoans.map((l, idx) => [
      idx + 1,
      `"${l.item?.kode_bmn || l.item?.itemCode || ''}"`,
      `"${(l.item?.itemName || '').replace(/"/g, '""')}"`,
      `"${l.item?.nup || '0001'}"`,
      `"${(l.nama_peminjam || '').replace(/"/g, '""')}"`,
      `"${l.nip_peminjam || ''}"`,
      `"${(l.jabatan_tim || '').replace(/"/g, '""')}"`,
      `"${(l.no_surat_tugas || '').replace(/"/g, '""')}"`,
      `"${(l.tujuan_wilayah || '').replace(/"/g, '""')}"`,
      l.tanggal_berangkat || '',
      l.tanggal_kembali || '',
      `"${l.status || 'diajukan'}"`,
      `"${l.kondisi_kembali || ''}"`,
      `"${(l.keterangan || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = '\uFEFFsep=;\r\n' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Log_Peminjaman_Wasrik_Itjen_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const availableItems = items.filter(
    (i) =>
      i.kondisi !== 'rusak berat' &&
      i.status_penggunaan !== 'dipinjam' &&
      i.status_penggunaan !== 'dipinjam_wasrik' &&
      i.status_penggunaan !== 'dipinjam_kendaraan' &&
      i.status_penggunaan !== 'dalam_perbaikan' &&
      !(i.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan')
  )

  const vehicleItems = items.filter(
    (i) =>
      i.status_penggunaan !== 'dipinjam' &&
      i.status_penggunaan !== 'dipinjam_wasrik' &&
      i.status_penggunaan !== 'dipinjam_kendaraan' &&
      i.status_penggunaan !== 'dalam_perbaikan' &&
      i.kondisi !== 'rusak berat' &&
      (
        (i.kategoriItem?.kategoriItemCode || '').toUpperCase().includes('KND') ||
        (i.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan') ||
        i.jenis_kendaraan ||
        i.nomor_polisi ||
        (i.itemName || '').toLowerCase().includes('motor') ||
        (i.itemName || '').toLowerCase().includes('mobil') ||
        (i.itemName || '').toLowerCase().includes('kendaraan') ||
        (i.itemName || '').toLowerCase().includes('toyota') ||
        (i.itemName || '').toLowerCase().includes('innova') ||
        (i.itemName || '').toLowerCase().includes('fortuner') ||
        (i.itemName || '').toLowerCase().includes('pajero') ||
        (i.itemName || '').toLowerCase().includes('yamaha') ||
        (i.itemName || '').toLowerCase().includes('honda') ||
        (i.itemName || '').toLowerCase().includes('nmax') ||
        (i.itemName || '').toLowerCase().includes('pcx')
      )
  )

  const filteredLoans = loans.filter((l) => {
    const isKendaraan =
      l.tipe_peminjaman === 'kendaraan' ||
      (l.item?.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan')

    if (activeTab === 'kendaraan' && !isKendaraan) return false
    if (activeTab === 'wasrik' && isKendaraan) return false

    if (filterOverdueOnly) {
      const sisa = getSisaHariInfo(l.tanggal_kembali, l.status)
      if (!sisa || sisa.diffDays === null || sisa.diffDays >= 0) {
        return false
      }
    }

    if (!search) return true
    const q = search.toLowerCase()
    return (
      (l.nama_peminjam || '').toLowerCase().includes(q) ||
      (l.nip_peminjam || '').toLowerCase().includes(q) ||
      (l.no_surat_tugas || '').toLowerCase().includes(q) ||
      (l.tujuan_wilayah || '').toLowerCase().includes(q) ||
      (l.nomor_polisi || '').toLowerCase().includes(q) ||
      (l.jenis_kendaraan || '').toLowerCase().includes(q) ||
      (l.item?.itemName || '').toLowerCase().includes(q) ||
      (l.item?.itemCode || '').toLowerCase().includes(q)
    )
  })

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.item_id) {
      setFormError('Pilih barang BMN yang akan dipinjam.')
      return
    }
    try {
      setSubmitting(true)
      setFormError('')
      await api.post(WASRIK_API, form)
      showToast.success('Permohonan peminjaman berhasil diajukan!')
      setShowModal(false)
      setForm(emptyWasrikForm)
      fetchAll()
    } catch (err) {
      console.error(err)
      setFormError(err.response?.data?.message || 'Gagal mengajukan peminjaman.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleKendaraanSubmit(e) {
    e.preventDefault()
    if (!kendaraanForm.item_id) {
      setFormError('Pilih unit kendaraan dinas yang akan dipinjam.')
      return
    }
    try {
      setSubmitting(true)
      setFormError('')
      await api.post(WASRIK_API, kendaraanForm)
      showToast.success('Pengajuan BAST Kendaraan Dinas berhasil disimpan!')
      setShowKendaraanModal(false)
      setKendaraanForm(emptyKendaraanForm)
      fetchAll()
    } catch (err) {
      console.error(err)
      setFormError(err.response?.data?.message || 'Gagal mengajukan peminjaman kendaraan.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleFotoChange(e) {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast.error('Ukuran foto maksimal 5MB')
        return
      }
      setFotoKembali(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setFotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  async function handleReturnSubmit(e) {
    e.preventDefault()
    if (!returnItem) return
    try {
      setReturnLoading(true)
      const formData = new FormData()
      formData.append('kondisi_kembali', kondisiKembali)
      if (catatanKembali) {
        formData.append('catatan', catatanKembali)
      }
      if (fotoKembali) {
        formData.append('foto_kembali', fotoKembali)
      }
      const res = await api.post(`${WASRIK_API}/${returnItem.id || returnItem._id}/kembali`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      const returnedData = res.data?.data
      if (returnedData?.status === 'menunggu_kembali') {
        showToast.success('Pengembalian Dicatat', 'Kondisi fisik aset berhasil dicatat. Menunggu persetujuan / verifikasi BAST Pengembalian.')
      } else {
        showToast.success('Aset Berhasil Dikembalikan', 'Dokumen BAST Pengembalian telah diterbitkan dan siap dicetak.')
        setPrintReturnDoc(returnedData)
      }
      setReturnItem(null)
      setFotoKembali(null)
      setFotoPreview(null)
      fetchAll()
    } catch (err) {
      console.error(err)
      showToast.error(err.response?.data?.message || 'Gagal memproses pengembalian aset.')
    } finally {
      setReturnLoading(false)
    }
  }

  return (
    <Layout>
      <div className={printDoc || printReturnDoc ? 'print:hidden' : ''}>
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-navy/10 text-navy uppercase tracking-wider">
                Layanan Operasional
              </span>
              <span className="text-xs text-ink/40 font-mono-ledger">
                Itjen Kemendagri
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink flex items-center gap-2.5 mt-1 tracking-tight">
              {activeTab === 'kendaraan' ? (
                <>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                    <Car size={22} />
                  </div>
                  <span>Peminjaman Kendaraan Dinas Wasrik</span>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                    <Laptop size={22} />
                  </div>
                  <span>Peminjaman Perangkat / Laptop Wasrik</span>
                </>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-ink/60 mt-1 max-w-2xl leading-relaxed">
              {activeTab === 'kendaraan'
                ? 'Pencatatan penyerahan mobil/motor dinas operasional terikat Surat Tugas disertai penerbitan BAST resmi'
                : 'Pencatatan tertib peminjaman laptop dan perangkat BMN untuk tim pengawasan ke daerah terikat Surat Tugas (ST)'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all shadow-xs hover:border-slate-300 cursor-pointer"
              title="Unduh log peminjaman ke CSV / Excel"
            >
              <Download size={15} className="text-emerald-600" /> Export CSV
            </button>
            <Button onClick={openCreateModal} className="bg-navy hover:bg-navy-light text-white flex items-center gap-2 shadow-xs py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer">
              <Plus size={16} /> {activeTab === 'kendaraan' ? 'Pinjam Kendaraan' : 'Pinjam Perangkat'}
            </Button>
          </div>
        </div>

        {/* FILTER SEARCH */}
        <div className="bg-white p-4 rounded-xl border border-black/10 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
              <input
                type="text"
                placeholder={
                  activeTab === 'kendaraan'
                    ? 'Cari nama peminjam, nomor polisi, no ST, atau kendaraan...'
                    : 'Cari nama peminjam, nomor ST, atau tujuan wilayah...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-black/10 rounded-lg bg-gray-50 focus:bg-white outline-none focus:border-navy"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilterOverdueOnly(!filterOverdueOnly)}
              className={`px-3 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                filterOverdueOnly
                  ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <AlertTriangle size={14} />
              <span>{filterOverdueOnly ? 'Tampilkan Semua' : 'Filter Terlambat (Overdue)'}</span>
            </button>
          </div>
          <div className="text-xs text-ink/50 font-mono-ledger">
            Total: <span className="font-bold text-navy">{filteredLoans.length}</span> Pengajuan
          </div>
        </div>

        {/* TABLE DATA */}
        <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-50/80 text-ink/60 border-b border-black/10 uppercase tracking-wider font-semibold">
                  <th className="p-4">{activeTab === 'kendaraan' ? 'Kendaraan Dinas & Plat' : 'Barang BMN'}</th>
                  <th className="p-4">{activeTab === 'kendaraan' ? 'Penerima / Pemakai' : 'Peminjam / Auditor'}</th>
                  <th className="p-4">No. Surat Tugas &amp; Keperluan</th>
                  <th className="p-4">Jadwal Tugas &amp; Batas Kembali</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="text-center p-8 text-ink/40">
                      Memuat data peminjaman...
                    </td>
                  </tr>
                ) : filteredLoans.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-8 sm:p-12 text-center">
                      <div className="max-w-md mx-auto flex flex-col items-center">
                        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                          {activeTab === 'kendaraan' ? <Car size={26} /> : <Laptop size={26} />}
                        </div>
                        <h4 className="text-sm font-bold text-slate-800">
                          {activeTab === 'kendaraan' ? 'Belum Ada Peminjaman Kendaraan' : 'Belum Ada Peminjaman Perangkat'}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
                          {search || filterOverdueOnly
                            ? 'Tidak ada peminjaman yang cocok dengan filter atau kata kunci pencarian.'
                            : activeTab === 'kendaraan'
                            ? 'Belum ada catatan peminjaman armada mobil/motor dinas untuk kegiatan wasrik.'
                            : 'Belum ada catatan peminjaman laptop atau perangkat BMN untuk tim audit/wasrik.'}
                        </p>
                        <Button
                          onClick={openCreateModal}
                          className="bg-navy hover:bg-navy-light text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-xs cursor-pointer"
                        >
                          <Plus size={14} className="mr-1.5" /> {activeTab === 'kendaraan' ? 'Pinjam Kendaraan Sekarang' : 'Pinjam Perangkat Sekarang'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginateList(filteredLoans, currentPage, itemsPerPage).paginatedItems.map((loan) => {
                    const isKendaraan = loan.tipe_peminjaman === 'kendaraan' || (loan.item?.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan')
                    return (
                      <tr key={loan.id || loan._id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="p-4">
                          {isKendaraan ? (
                            <div>
                              <div className="font-bold text-ink text-sm flex items-center gap-1.5">
                                <Car size={15} className="text-navy" />
                                <span>{loan.jenis_kendaraan || 'Kendaraan Dinas'}: {loan.item?.itemName}</span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-xs font-bold text-navy bg-navy/10 px-2 py-0.5 rounded">
                                  {loan.nomor_polisi || loan.item?.nomor_seri || 'Plat Dinas'}
                                </span>
                                <span className="text-[11px] text-ink/50 font-mono">
                                  NUP: {loan.item?.nup || '0001'}
                                </span>
                              </div>
                              {loan.no_rangka && (
                                <div className="text-[10px] text-ink/50 font-mono mt-0.5">
                                  Rangka: {loan.no_rangka} • Mesin: {loan.no_mesin || '-'}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-ink text-sm flex items-center gap-1.5">
                                <Laptop size={14} className="text-navy" />
                                <span>{loan.item?.itemName || 'Barang Terkait'}</span>
                              </div>
                              <div className="font-mono text-[11px] text-navy font-medium mt-0.5">
                                {loan.item?.itemCode} • NUP: {loan.item?.nup || '0001'}
                              </div>
                              {loan.item?.nomor_seri && (
                                <div className="text-[10px] text-ink/50 font-mono">SN: {loan.item.nomor_seri}</div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="p-4">
                          <div className="font-semibold text-ink">{loan.nama_peminjam}</div>
                          <div className="text-[11px] text-ink/60 font-mono">NIP: {loan.nip_peminjam || '-'}</div>
                          <div className="text-[10px] text-ink/40">{loan.jabatan_tim}</div>
                        </td>

                        <td className="p-4">
                          <div className="font-semibold text-navy font-mono text-[11px]">{loan.no_surat_tugas}</div>
                          <div className="text-xs text-ink/70 font-medium mt-0.5">{loan.tujuan_wilayah}</div>
                        </td>

                        <td className="p-4 font-mono-ledger">
                          <div className="text-xs text-ink font-semibold">
                            {loan.tanggal_berangkat ? new Date(loan.tanggal_berangkat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '—'}
                            {' s.d. '}
                            {loan.tanggal_kembali ? new Date(loan.tanggal_kembali).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </div>
                          {(() => {
                            const sisa = getSisaHariInfo(loan.tanggal_kembali, loan.status)
                            if (!sisa) return null
                            return (
                              <div className="mt-1.5">
                                <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border ${sisa.badgeClass}`}>
                                  {sisa.diffDays !== null && sisa.diffDays <= 1 ? (
                                    <AlertCircle size={11} className="shrink-0" />
                                  ) : (
                                    <Clock size={11} className="shrink-0" />
                                  )}
                                  <span>{sisa.label}</span>
                                </span>
                              </div>
                            )
                          })()}
                        </td>

                        <td className="p-4">
                          {loan.status === 'diajukan' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              <Clock size={12} className="animate-pulse" /> Menunggu Persetujuan
                            </span>
                          )}
                          {loan.status === 'menunggu_kembali' && (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                                <Clock size={12} className="animate-pulse" /> Menunggu Persetujuan Kembali
                              </span>
                              {loan.kondisi_kembali && (
                                <div className="text-[10px] text-ink/70">
                                  Kondisi: <span className="font-semibold capitalize text-ink">{loan.kondisi_kembali}</span>
                                </div>
                              )}
                              {(loan.foto_kembali_url || loan.foto_kembali) && (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewFoto(loan.foto_kembali_url || loan.foto_kembali)}
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                  >
                                    <Camera size={11} /> Bukti Foto Fisik
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                          {loan.status === 'dipinjam' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={12} /> Disetujui / Bertugas
                            </span>
                          )}
                          {loan.status === 'ditolak' && (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
                                <XCircle size={12} /> Ditolak Pimpinan
                              </span>
                              {loan.catatan_approval && (
                                <div className="text-[10px] text-red-600 mt-1 max-w-[200px] truncate" title={loan.catatan_approval}>
                                  Ket: {loan.catatan_approval}
                                </div>
                              )}
                            </div>
                          )}
                          {loan.status === 'kembali' && (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 size={12} /> Selesai / Kembali
                              </span>
                              {loan.kondisi_kembali && (
                                <div className="text-[10px] text-ink/50 mt-1 capitalize">Kondisi: {loan.kondisi_kembali}</div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {loan.status === 'diajukan' && (
                              <span className="inline-block text-[11px] text-ink/50 italic py-1">
                                Menunggu Approval
                              </span>
                            )}

                            {loan.status === 'menunggu_kembali' && (
                              <span className="inline-block text-[11px] text-amber-700 font-medium italic py-1">
                                Menunggu Verifikasi Pimpinan
                              </span>
                            )}

                            {loan.status === 'dipinjam' && (
                              <>
                                <button
                                  onClick={() => setPrintDoc(loan)}
                                  className="inline-flex items-center gap-1.5 text-xs border border-navy/30 text-navy hover:bg-navy/5 px-2.5 py-1.5 rounded-lg transition-colors font-medium cursor-pointer shadow-xs"
                                  title={isKendaraan ? 'Cetak BAST Serah Terima Kendaraan' : 'Cetak Surat Izin Pemegang Barang (SIPB)'}
                                >
                                  <Printer size={13} /> {isKendaraan ? 'BAST Kendaraan' : 'Dokumen SIPB'}
                                </button>
                                <button
                                  onClick={() => {
                                    setReturnItem(loan)
                                    setKondisiKembali(loan.item?.kondisi || 'baik')
                                    setCatatanKembali('')
                                    setFotoKembali(null)
                                    setFotoPreview(null)
                                  }}
                                  className="inline-flex items-center gap-1.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg transition-colors font-medium shadow-xs cursor-pointer"
                                  title="Proses Pengembalian Aset"
                                >
                                  <CheckCircle2 size={13} /> Kembalikan
                                </button>
                              </>
                            )}

                            {loan.status === 'kembali' && (
                              <button
                                onClick={() => setPrintReturnDoc(loan)}
                                className="inline-flex items-center gap-1.5 text-xs border border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 px-2.5 py-1.5 rounded-lg transition-colors font-medium cursor-pointer shadow-xs"
                                title="Cetak Berita Acara Serah Terima Pengembalian"
                              >
                                <Printer size={13} /> BAST Pengembalian
                              </button>
                            )}

                            {loan.status === 'ditolak' && (
                              <span className="inline-block text-[11px] text-red-500/70 italic py-1">
                                Ditolak
                              </span>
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
            totalItems={filteredLoans.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            label="peminjaman"
          />
        </div>

        {/* MODAL AJUKAN PEMINJAMAN WASRIK (LAPTOP / IT) */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center font-bold">
                    <Laptop size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Form Peminjaman Perangkat Wasrik</h3>
                    <p className="text-xs text-slate-500">Peminjaman laptop dan perangkat kerja penugasan tim audit Itjen</p>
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

              <form onSubmit={handleSubmit} className="flex flex-col">
                <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                  {formError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2 text-xs">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* KARTU 1: PERANGKAT & PEMINJAM */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Pilih Perangkat / Barang BMN <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        value={form.item_id}
                        onChange={(val) => setForm({ ...form, item_id: val })}
                        options={availableItems.map((i) => ({
                          value: i.id || i._id,
                          label: i.itemName,
                        }))}
                        placeholder="Pilih laptop / perangkat BMN..."
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Nama Peminjam <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          value={form.nama_peminjam}
                          onChange={handleWasrikPegawaiSelect}
                          options={pegawaiList.map((p) => ({
                            value: p.nama,
                            label: p.nama,
                          }))}
                          placeholder="Pilih nama pegawai..."
                          isCreatable={true}
                          formatCreateLabel={(input) => `Gunakan nama manual: "${input}"`}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          NIP Peminjam
                        </label>
                        <Input
                          value={form.nip_peminjam}
                          readOnly
                          placeholder="Otomatis dari master pegawai"
                          className="text-xs h-9 bg-slate-100 text-slate-700 border-slate-300 font-mono rounded-xl cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Jabatan dalam Tim Audit
                      </label>
                      <Input
                        value={form.jabatan_tim}
                        readOnly
                        placeholder="Otomatis dari data pegawai"
                        className="text-xs h-9 bg-slate-100 text-slate-700 border-slate-300 rounded-xl cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* KARTU 2: SURAT TUGAS & JADWAL */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          No. Surat Tugas (ST) <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={form.no_surat_tugas}
                          onChange={(e) => setForm({ ...form, no_surat_tugas: e.target.value })}
                          required
                          placeholder="Contoh: ST.090/1422/IJ/2026"
                          className="text-xs h-9 border-slate-300 focus:border-navy font-mono rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Tujuan Wilayah Wasrik <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={form.tujuan_wilayah}
                          onChange={(e) => setForm({ ...form, tujuan_wilayah: e.target.value })}
                          required
                          placeholder="Contoh: Pemkab Banyuwangi / Pemprov Jatim"
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Tanggal Berangkat <span className="text-red-500">*</span>
                        </label>
                        <Input
                          type="date"
                          value={form.tanggal_berangkat}
                          onChange={(e) => setForm({ ...form, tanggal_berangkat: e.target.value })}
                          required
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Rencana Tanggal Kembali <span className="text-red-500">*</span>
                        </label>
                        <Input
                          type="date"
                          value={form.tanggal_kembali}
                          onChange={(e) => setForm({ ...form, tanggal_kembali: e.target.value })}
                          required
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Keperluan Khusus / Catatan
                      </label>
                      <textarea
                        value={form.keterangan}
                        onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                        placeholder="Kebutuhan pemeriksaan audit operasional lapangan..."
                        rows={2}
                        className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowModal(false)}
                    className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Batal
                  </Button>
                  <Button type="submit" className="bg-navy hover:bg-navy-light text-white text-xs h-9 px-5 rounded-xl shadow-xs font-bold cursor-pointer" disabled={submitting}>
                    {submitting ? 'Menyimpan...' : 'Ajukan Peminjaman'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL AJUKAN PEMINJAMAN KENDARAAN DINAS */}
        {showKendaraanModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                    <Car size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Peminjaman &amp; Serah Terima Kendaraan Dinas</h3>
                    <p className="text-xs text-slate-500">Form penerbitan Berita Acara Serah Terima (BAST) Kendaraan Dinas Set. Itjen Kemendagri</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKendaraanModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleKendaraanSubmit} className="flex flex-col">
                <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                  {formError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2 text-xs">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* KARTU 1: KENDARAAN & PEMAKAI */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Pilih Unit Kendaraan Dinas <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        value={kendaraanForm.item_id}
                        onChange={handleKendaraanItemSelect}
                        options={vehicleItems.map((i) => ({
                          value: i.id || i._id,
                          label: i.itemName,
                        }))}
                        placeholder="Pilih armada mobil / motor dinas..."
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Nama Penerima / Driver <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          value={kendaraanForm.nama_peminjam}
                          onChange={handleKendaraanPegawaiSelect}
                          options={pegawaiList.map((p) => ({
                            value: p.nama,
                            label: p.nama,
                          }))}
                          placeholder="Pilih nama pegawai..."
                          isCreatable={true}
                          formatCreateLabel={(input) => `Gunakan nama manual: "${input}"`}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          NIP Penerima
                        </label>
                        <Input
                          value={kendaraanForm.nip_peminjam}
                          readOnly
                          placeholder="Otomatis dari master pegawai"
                          className="text-xs h-9 bg-slate-100 text-slate-700 border-slate-300 font-mono rounded-xl cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Jabatan
                        </label>
                        <Input
                          value={kendaraanForm.jabatan_tim}
                          readOnly
                          placeholder="Otomatis dari master pegawai"
                          className="text-xs h-9 bg-slate-100 text-slate-700 border-slate-300 rounded-xl cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Unit Kerja
                        </label>
                        <Input
                          value={kendaraanForm.unit_kerja}
                          readOnly
                          placeholder="Otomatis dari master pegawai"
                          className="text-xs h-9 bg-slate-100 text-slate-700 border-slate-300 rounded-xl cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>

                  {/* KARTU 2: SURAT TUGAS & KELENGKAPAN */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          No. Surat Tugas (ST) <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={kendaraanForm.no_surat_tugas}
                          onChange={(e) => setKendaraanForm({ ...kendaraanForm, no_surat_tugas: e.target.value })}
                          required
                          placeholder="Contoh: ST.090/1422/IJ/2026"
                          className="text-xs h-9 border-slate-300 focus:border-navy font-mono rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Tujuan Operasional / Lokasi <span className="text-red-500">*</span>
                        </label>
                        <Input
                          value={kendaraanForm.tujuan_wilayah}
                          onChange={(e) => setKendaraanForm({ ...kendaraanForm, tujuan_wilayah: e.target.value })}
                          required
                          placeholder="Contoh: Kantor Ditjen Bina Adwil / Lapangan"
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Tanggal Berangkat <span className="text-red-500">*</span>
                        </label>
                        <Input
                          type="date"
                          value={kendaraanForm.tanggal_berangkat}
                          onChange={(e) => setKendaraanForm({ ...kendaraanForm, tanggal_berangkat: e.target.value })}
                          required
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Rencana Tanggal Kembali <span className="text-red-500">*</span>
                        </label>
                        <Input
                          type="date"
                          value={kendaraanForm.tanggal_kembali}
                          onChange={(e) => setKendaraanForm({ ...kendaraanForm, tanggal_kembali: e.target.value })}
                          required
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Kelengkapan Kendaraan yang Diserahkan
                      </label>
                      <textarea
                        value={kendaraanForm.kelengkapan_item}
                        onChange={(e) => setKendaraanForm({ ...kendaraanForm, kelengkapan_item: e.target.value })}
                        placeholder="Contoh: Kunci Kontak, STNK Asli, Kartu Tol Operasional, Ban Cadangan, Dongkrak..."
                        rows={2}
                        className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowKendaraanModal(false)}
                    className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Batal
                  </Button>
                  <Button type="submit" className="bg-navy hover:bg-navy-light text-white text-xs h-9 px-5 rounded-xl shadow-xs font-bold cursor-pointer" disabled={submitting}>
                    {submitting ? 'Menyimpan...' : 'Terbitkan BAST Pinjam Kendaraan'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL PENGEMBALIAN BARANG / KENDARAAN */}
        {returnItem && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {returnItem.tipe_peminjaman === 'kendaraan' ? 'Konfirmasi Pengembalian Kendaraan Dinas' : 'Konfirmasi Pengembalian BMN'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Unit: <span className="font-semibold text-navy">{returnItem.item?.itemName}</span>{' '}
                    {returnItem.nomor_polisi ? `(${returnItem.nomor_polisi})` : `(${returnItem.item?.itemCode})`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReturnItem(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleReturnSubmit} className="flex flex-col">
                <div className="p-6 space-y-4 text-xs">
                  {/* PEMBERITAHUAN ALUR PERSETUJUAN */}
                  <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-start gap-2.5">
                    <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Alur Persetujuan Pengembalian BAST:</span>
                      <p className="mt-1 text-amber-700 leading-relaxed text-[11px]">
                        Pengembalian aset/kendaraan memerlukan verifikasi fisik dan persetujuan Pimpinan/Pengelola BMN. Lampirkan foto kondisi fisik terbaru.
                      </p>
                    </div>
                  </div>

                  {/* Kondisi Fisik Saat Kembali */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Kondisi Fisik Saat Kembali <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      value={kondisiKembali}
                      onChange={(val) => setKondisiKembali(val)}
                      options={[
                        { value: 'baik', label: '🟢 Baik (Lengkap & Berfungsi Normal)' },
                        { value: 'evaluasi', label: '🟡 Evaluasi (Ada Baret/Kerusakan Ringan)' },
                        { value: 'perhatian', label: '🔴 Perhatian (Perlu Servis Berat / Mogok)' },
                      ]}
                      placeholder="Pilih kondisi kembali..."
                      required
                    />
                  </div>

                  {/* Foto Bukti Fisik Saat Kembali */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Foto Fisik Barang Saat Kembali
                    </label>
                    <div className="space-y-2">
                      {fotoPreview ? (
                        <div className="relative inline-block border border-slate-300 rounded-xl overflow-hidden group shadow-xs">
                          <img
                            src={fotoPreview}
                            alt="Preview Foto Pengembalian"
                            className="w-36 h-28 object-cover cursor-pointer"
                            onClick={() => setPreviewFoto(fotoPreview)}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setFotoKembali(null)
                              setFotoPreview(null)
                            }}
                            className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition-colors cursor-pointer"
                            title="Hapus / ganti foto"
                          >
                            <X size={12} />
                          </button>
                          <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white text-center py-0.5">
                            Klik untuk perbesar
                          </span>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-navy hover:bg-slate-50/50 rounded-xl p-4 cursor-pointer transition-all text-center group">
                          <Camera size={24} className="text-slate-400 group-hover:text-navy transition-colors mb-1" />
                          <span className="text-xs font-bold text-slate-700 group-hover:text-navy">
                            Ambil / Unggah Foto Fisik
                          </span>
                          <span className="text-[10px] text-slate-400 mt-0.5">
                            JPG, PNG, atau WEBP (Maks. 5MB)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handleFotoChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Catatan Pengembalian */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Catatan Fisik &amp; Surat
                    </label>
                    <textarea
                      value={catatanKembali}
                      onChange={(e) => setCatatanKembali(e.target.value)}
                      placeholder="STNK lengkap, kunci utama/cadangan diterima, kondisi bodi mulus, BBM 3/4..."
                      rows={2}
                      className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReturnItem(null)}
                    className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Batal
                  </Button>
                  <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs h-9 px-5 rounded-xl shadow-xs font-bold cursor-pointer" disabled={returnLoading}>
                    {returnLoading ? 'Mengirim Pengajuan...' : 'Ajukan Pengembalian BAST'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* MODAL PRINT DOKUMEN 1: BAST KENDARAAN (GAMBAR 1) / SIPB WASRIK */}
      {printDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none">
            {/* PRINT TOOLBAR */}
            <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex items-center justify-between z-20 print:hidden shadow-xs">
              <div>
                <span className="text-xs font-bold text-navy uppercase tracking-wider block">
                  {printDoc.tipe_peminjaman === 'kendaraan' ? 'Preview Berita Acara Serah Terima (BAST) Kendaraan' : 'Preview Surat Izin Pemegang Barang (SIPB)'}
                </span>
                <span className="text-[11px] text-gray-500">Format Resmi Inspektorat Jenderal Kementerian Dalam Negeri</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintDoc(null)}
                  className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                >
                  Tutup
                </button>
                <Button onClick={() => window.print()} className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer">
                  <Printer size={14} /> Cetak Dokumen (A4)
                </Button>
              </div>
            </div>

            {/* DOKUMEN CETAK SESUAI FORMAT RESMI KEMENDAGRI */}
            <div className="doc-print-area font-sans text-black leading-tight">
              {/* KOP SURAT */}
              <div className="flex items-start gap-3 border-b-2 border-black pb-1.5 mb-2">
                <img src={logoKemendagri} alt="Logo Kemendagri" className="w-14 h-16 object-contain shrink-0" />
                <div className="text-center flex-1 pr-4 font-sans">
                  <p className="text-xs font-semibold tracking-wider uppercase text-black">
                    KEMENTERIAN DALAM NEGERI<br />REPUBLIK INDONESIA
                  </p>
                  <p className="text-base font-bold uppercase tracking-tight text-black mt-0.5">
                    INSPEKTORAT JENDERAL
                  </p>
                  <p className="text-[9.5px] text-black leading-tight mt-0.5">
                    Jalan Medan Merdeka Timur Nomor 8 Jakarta 10110, Telepon (021) 3846391<br />
                    Fax. (021) 384 9422 Website: www.itjen.kemendagri.go.id
                  </p>
                </div>
              </div>

              {printDoc.tipe_peminjaman === 'kendaraan' ? (
                /* FORMAT 1: BAST KENDARAAN (PERSIS GAMBAR 1) */
                <div>
                  <div className="text-center mb-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                      BERITA ACARA SERAH TERIMA<br />INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                    </h2>
                    <p className="text-[10px] font-mono mt-0.5">
                      Nomor : 000.3.3.2/{printDoc.id ? String(printDoc.id).padStart(3, '0') : '126'}/ITJEN
                    </p>
                  </div>

                  <div className="text-[10px] leading-relaxed space-y-1 text-justify">
                    <p>{formatTanggalTerbilang(printDoc.tanggal_berangkat)}</p>

                    {/* PIHAK 1 & 2 */}
                    <div className="space-y-1 pl-1">
                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">1.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {printDoc.pihak_pertama_nama || 'Andi Agung Febrianto, S.STP, M.Kessos'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {printDoc.pihak_pertama_nip || '19900217 201206 1 002'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          : {printDoc.pihak_pertama_jabatan || 'Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri'}, selanjutnya disebut sebagai <em>Pihak Pertama</em>.
                        </span>
                      </div>

                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">2.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {printDoc.nama_peminjam}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {printDoc.nip_peminjam || '-'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          : {printDoc.jabatan_tim || 'PPUPD Ahli Pertama Pada Subbagian Organisasi Dan Sumber Daya Manusia Pada Bagian Umum Dan Keuangan Sekretariat Inspektorat Jenderal pada Inspektorat Jenderal Kementerian Dalam Negeri'}, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                        </span>
                      </div>
                    </div>

                    <p className="pt-0.5">
                      Dengan ini kedua belah pihak sepakat melakukan Serah Terima Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut :
                    </p>

                    {/* 6 BUTIR RESMI */}
                    <div className="space-y-1 pl-1">
                      <div className="flex items-start gap-1.5">
                        <span>1.</span>
                        <div className="flex-1">
                          <em>Pihak Pertama</em> menyerahkan Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dalam keadaan baik dengan spesifikasi dan kelengkapan sebagai berikut :

                          <table className="w-full text-[9.5px] border-collapse border border-black my-1 font-sans">
                            <thead>
                              <tr className="bg-gray-50 text-center font-bold">
                                <th className="border border-black px-1.5 py-1 w-8">No</th>
                                <th className="border border-black px-1.5 py-1 w-28">Jenis Barang</th>
                                <th className="border border-black px-1.5 py-1">Spesifikasi / Merk</th>
                                <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                                <th className="border border-black px-1.5 py-1 w-32">Kelengkapan</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="align-top">
                                <td className="border border-black px-1.5 py-1 text-center font-bold">1</td>
                                <td className="border border-black px-1.5 py-1 font-semibold">
                                  {printDoc.jenis_kendaraan || 'Sepeda Motor'}
                                </td>
                                <td className="border border-black px-1.5 py-1 space-y-0.5">
                                  <p>Merk : {printDoc.item?.itemName?.split(' ')[0] || 'Yamaha'}</p>
                                  <p>Tipe : {printDoc.item?.merk_tipe || 'B6H AT'}</p>
                                  <p>Warna : {printDoc.warna || 'Hitam'}</p>
                                  <p className="font-mono">No. Rangka : {printDoc.no_rangka || printDoc.item?.nomor_seri || 'MH3SG5620MJ401393'}</p>
                                  <p className="font-mono">No. Mesin : {printDoc.no_mesin || 'G3L8E0770049'}</p>
                                  <p>Th. Pembuatan : {printDoc.tahun_pembuatan || printDoc.item?.tahunPerolehan || '2021'}</p>
                                  <p className="font-bold">Nomor Polisi : {printDoc.nomor_polisi || 'B 3240 PJQ'}</p>
                                </td>
                                <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                                <td className="border border-black px-1.5 py-1">
                                  {Array.isArray(printDoc.kelengkapan) && printDoc.kelengkapan.length > 0 ? (
                                    printDoc.kelengkapan.map((k, idx) => (
                                      <p key={idx}>{idx + 1}. {k}</p>
                                    ))
                                  ) : (
                                    <>
                                      <p>1. Kunci Utama</p>
                                      <p>2. Helm</p>
                                      <p>3. STNK</p>
                                    </>
                                  )}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>2.</span>
                        <p className="flex-1">
                          <em>Pihak Kedua</em> berhak menggunakan barang inventaris tersebut sepanjang untuk kepentingan dinas dalam rangka <strong>{printDoc.keterangan || 'Operasional Kedinasan'}</strong> dengan tujuan wilayah <strong>{printDoc.tujuan_wilayah || 'Operasional Kedinasan'}</strong> berdasarkan <strong>Surat Tugas No. {printDoc.no_surat_tugas || '-'}</strong>.
                        </p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>3.</span>
                        <p className="flex-1"><em>Pihak Kedua</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.</p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>4.</span>
                        <p className="flex-1"><em>Pihak Kedua</em> dilarang merubah bentuk, warna dan ukuran serta dilarang menjual, menggadaikan, pinjam pakai kepada pihak lainnya.</p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>5.</span>
                        <p className="flex-1"><em>Pihak pertama</em> sewaktu-waktu dapat menarik kembali Barang Inventaris dimaksud guna memenuhi kebutuhan organisasi yang bersifat mendesak.</p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>6.</span>
                        <p className="flex-1">Apabila <em>Pihak Kedua</em> pindah/keluar instansi maka barang inventaris tersebut harus diserahkan kepada Pejabat Pengganti atas sepengetahuan <em>Pihak Pertama</em> dan tidak boleh dibawa.</p>
                      </div>
                    </div>

                    <p className="pt-1">
                      Demikian Berita Acara Serah Terima Barang Inventaris ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.
                    </p>

                    {/* TANDA TANGAN 3 PIHAK (PERSIS GAMBAR 1) */}
                    <div className="pt-3 space-y-2 font-sans break-inside-avoid">
                      <div className="grid grid-cols-2 text-center text-[10.5px]">
                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK PERTAMA</p>
                          <p className="font-bold underline text-black">{printDoc.pihak_pertama_nama || 'Andi Agung Febrianto, S.STP, M.Kessos'}</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. {printDoc.pihak_pertama_nip || '19900217 201206 1 002'}</p>
                        </div>

                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK KEDUA</p>
                          <p className="font-bold underline text-black">{printDoc.nama_peminjam}</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. {printDoc.nip_peminjam || '.............................................'}</p>
                        </div>
                      </div>

                      {/* MENGETAHUI SEKRETARIS */}
                      <div className="text-center text-[10.5px] pt-1">
                        <p className="font-bold tracking-wide uppercase">MENGETAHUI</p>
                        <p className="text-[10px] mb-7">Sekretaris,</p>
                        <p className="font-bold underline text-black">{printDoc.mengetahui_nama || 'Dr. Ir. Bachril Bakri, M.App.Sc'}</p>
                        <p className="text-[9.5px] font-mono mt-0.5">NIP. {printDoc.mengetahui_nip || '19661122 199303 1 001'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* FORMAT SIPB WASRIK LAPTOP */
                <div>
                  <div className="text-center mb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                      SURAT IZIN PEMEGANG BARANG (SIPB) / BERITA ACARA PINJAM PAKAI
                    </h2>
                    <p className="text-[10px] font-mono mt-0.5">Nomor: BAST-WAS/{printDoc.id || 1}/{new Date().getFullYear()}</p>
                  </div>

                  <div className="text-[10.5px] leading-tight space-y-1.5 text-ink">
                    <p>
                      Pada hari ini, tanggal <strong>{new Date(printDoc.tanggal_berangkat).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong>, bertempat di Kantor Inspektorat Jenderal Kementerian Dalam Negeri, yang bertanda tangan di bawah ini:
                    </p>

                    <div className="pl-3 space-y-0.5 text-[10px]">
                      <p><strong>1. Pengelola BMN (Pihak Pertama):</strong> Subbagian Pengelolaan BMN &amp; Rumah Tangga Itjen Kemendagri</p>
                      <p><strong>2. Penerima / Peminjam (Pihak Kedua):</strong></p>
                      <div className="pl-3 space-y-0.5">
                        <p>• Nama: <strong>{printDoc.nama_peminjam}</strong></p>
                        <p>• NIP: {printDoc.nip_peminjam || '-'}</p>
                        <p>• Jabatan dalam Tim: {printDoc.jabatan_tim}</p>
                        <p>• Dasar Penugasan: <strong>Surat Tugas No. {printDoc.no_surat_tugas}</strong></p>
                        <p>• Wilayah / Lokasi Audit: <strong>{printDoc.tujuan_wilayah}</strong></p>
                      </div>
                    </div>

                    <p className="pt-0.5 text-[10px]">
                      Pihak Pertama menyerahkan kepada Pihak Kedua, dan Pihak Kedua menerima Barang Milik Negara (BMN) untuk keperluan penugasan pengawasan lapangan sebagai berikut:
                    </p>

                    <table className="w-full text-[9.5px] border-collapse border border-black/30 my-1">
                      <thead>
                        <tr className="bg-gray-100 text-center font-bold">
                          <th className="border border-black/30 px-1.5 py-1">Kode BMN</th>
                          <th className="border border-black/30 px-1.5 py-1">NUP</th>
                          <th className="border border-black/30 px-1.5 py-1">Nama Barang &amp; Merk/Tipe</th>
                          <th className="border border-black/30 px-1.5 py-1">No. Seri (SN)</th>
                          <th className="border border-black/30 px-1.5 py-1">Kondisi Awal</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="text-center">
                          <td className="border border-black/30 px-1.5 py-1 font-mono font-medium">{printDoc.item?.itemCode}</td>
                          <td className="border border-black/30 px-1.5 py-1 font-mono">{printDoc.item?.nup || '0001'}</td>
                          <td className="border border-black/30 px-1.5 py-1 text-left font-semibold">
                            {printDoc.item?.itemName}
                            {printDoc.item?.merk_tipe && <span className="block text-[9px] text-ink/60">{printDoc.item.merk_tipe}</span>}
                          </td>
                          <td className="border border-black/30 px-1.5 py-1 font-mono">{printDoc.item?.nomor_seri || '-'}</td>
                          <td className="border border-black/30 px-1.5 py-1 capitalize font-semibold text-emerald-700">
                            {printDoc.kondisi_pinjam || printDoc.item?.kondisi || 'Baik'}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <p className="text-ink/80 text-[10px] italic">
                      Pihak Kedua bertanggung jawab penuh atas keamanan, keutuhan, dan pengoperasian BMN tersebut selama pelaksanaan tugas, dan wajib mengembalikan kepada Pihak Pertama selambat-lambatnya tanggal <strong>{new Date(printDoc.tanggal_kembali).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
                    </p>

                    <div className="pt-3 grid grid-cols-2 text-center text-[10.5px] break-inside-avoid">
                      <div>
                        <p className="text-ink/60 mb-0.5">Yang Menyerahkan (Pihak Pertama),</p>
                        <p className="font-semibold text-ink">Pengelola BMN / Rumah Tangga</p>
                        <p className="text-ink/50 text-[10px] mb-8">Sekretariat Itjen Kemendagri</p>
                        <p className="font-bold underline text-ink">( .................................................... )</p>
                        <p className="text-[9.5px] text-ink/60 font-mono">NIP. .............................................</p>
                      </div>
                      <div>
                        <p className="text-ink/60 mb-0.5">Yang Menerima (Pihak Kedua),</p>
                        <p className="font-semibold text-ink">Penerima / Tim Wasrik</p>
                        <p className="text-ink/50 text-[10px] mb-8">{printDoc.jabatan_tim}</p>
                        <p className="font-bold underline text-ink">( {printDoc.nama_peminjam} )</p>
                        <p className="text-[9.5px] text-ink/60 font-mono">NIP. {printDoc.nip_peminjam || '.............................................'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRINT DOKUMEN 2: BAST PENGEMBALIAN KENDARAAN (GAMBAR 2) / BAST PENGEMBALIAN WASRIK */}
      {printReturnDoc && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none">
            {/* PRINT TOOLBAR */}
            <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex items-center justify-between z-20 print:hidden shadow-xs">
              <div>
                <span className="text-xs font-bold text-navy uppercase tracking-wider block">
                  {printReturnDoc.tipe_peminjaman === 'kendaraan'
                    ? 'Preview Berita Acara Serah Terima Pengembalian Kendaraan'
                    : 'Preview Berita Acara Serah Terima Pengembalian'}
                </span>
                <span className="text-[11px] text-gray-500">Format Resmi Pengembalian BMN Set. Itjen Kemendagri</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintReturnDoc(null)}
                  className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                >
                  Tutup
                </button>
                <Button onClick={() => window.print()} className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer">
                  <Printer size={14} /> Cetak BAST Pengembalian (A4)
                </Button>
              </div>
            </div>

            {/* DOKUMEN CETAK BAST PENGEMBALIAN SESUAI DOKUMEN FISIK */}
            <div className="doc-print-area font-sans text-black leading-tight">
              {/* KOP SURAT */}
              <div className="flex items-start gap-3 border-b-2 border-black pb-1.5 mb-2">
                <img src={logoKemendagri} alt="Logo Kemendagri" className="w-14 h-16 object-contain shrink-0" />
                <div className="text-center flex-1 pr-4 font-sans">
                  <p className="text-xs font-semibold tracking-wider uppercase text-black">
                    KEMENTERIAN DALAM NEGERI<br />REPUBLIK INDONESIA
                  </p>
                  <p className="text-base font-bold uppercase tracking-tight text-black mt-0.5">
                    INSPEKTORAT JENDERAL
                  </p>
                  <p className="text-[9.5px] text-black leading-tight mt-0.5">
                    Jalan Medan Merdeka Timur Nomor 8 Jakarta 10110, Telepon (021) 3846391<br />
                    Fax. (021) 384 9422 Website: www.itjen.kemendagri.go.id
                  </p>
                </div>
              </div>

              {printReturnDoc.tipe_peminjaman === 'kendaraan' ? (
                /* FORMAT BAST PENGEMBALIAN KENDARAAN (PERSIS GAMBAR 2) */
                <div>
                  <div className="text-center mb-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                      BERITA ACARA SERAH TERIMA PENGEMBALIAN<br />INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                    </h2>
                    <p className="text-[10px] font-mono mt-0.5">
                      Nomor : 000.3.3.2/{printReturnDoc.id ? String(printReturnDoc.id).padStart(3, '0') : '120'}/ITJEN
                    </p>
                  </div>

                  <div className="text-[10px] leading-relaxed space-y-1 text-justify">
                    <p>{formatTanggalTerbilang(new Date())}</p>

                    {/* IDENTITAS PIHAK 1 & 2 */}
                    <div className="space-y-1 pl-1">
                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">1.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {printReturnDoc.pihak_pertama_nama || 'Andi Agung Febrianto, S.STP, M.Kessos'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {printReturnDoc.pihak_pertama_nip || '19900217 201206 1 002'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          : {printReturnDoc.pihak_pertama_jabatan || 'Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri'}, selanjutnya disebut sebagai <em>Pihak Pertama</em>.
                        </span>
                      </div>

                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">2.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {printReturnDoc.nama_peminjam || 'Kukuh Setya Nugraha, S.STP'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {printReturnDoc.nip_peminjam || '19950512 201708 1 003'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          : {printReturnDoc.jabatan_tim || 'Kepala Subbagian Tata Usaha Inspektorat IV pada Inspektorat Jenderal Kementerian Dalam Negeri'}, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                        </span>
                      </div>
                    </div>

                    <p className="pt-0.5">
                      Dengan ini kedua belah pihak sepakat melakukan Serah Terima Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut :
                    </p>

                    {/* BUTIR KETENTUAN PENGEMBALIAN KENDARAAN (GAMBAR 2) */}
                    <div className="space-y-1 pl-1">
                      <div className="flex items-start gap-1.5">
                        <span>1.</span>
                        <div className="flex-1">
                          <em>Pihak Kedua</em> menyerahkan dan mengembalikan Barang Inventaris Inspektorat Jenderal Kemendagri untuk kepentingan dinas dengan spesifikasi dan kelengkapan sebagai berikut :

                          <table className="w-full text-[9.5px] border-collapse border border-black my-1 font-sans">
                            <thead>
                              <tr className="bg-gray-50 text-center font-bold">
                                <th className="border border-black px-1.5 py-1 w-8">No</th>
                                <th className="border border-black px-1.5 py-1 w-28">Jenis Barang</th>
                                <th className="border border-black px-1.5 py-1">Spesifikasi / Merk</th>
                                <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                                <th className="border border-black px-1.5 py-1 w-32">Kelengkapan</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="align-top">
                                <td className="border border-black px-1.5 py-1 text-center font-bold">1</td>
                                <td className="border border-black px-1.5 py-1 font-semibold">
                                  {printReturnDoc.jenis_kendaraan || 'Sepeda Motor'}
                                </td>
                                <td className="border border-black px-1.5 py-1 space-y-0.5">
                                  <p>Merk : {printReturnDoc.item?.itemName?.split(' ')[0] || 'Yamaha'}</p>
                                  <p>Tipe : {printReturnDoc.item?.merk_tipe || 'B6H AT'}</p>
                                  <p>Warna : {printReturnDoc.warna || 'Hitam'}</p>
                                  <p className="font-mono">No. Rangka : {printReturnDoc.no_rangka || printReturnDoc.item?.nomor_seri || 'MH3SG5620MJ401393'}</p>
                                  <p className="font-mono">No. Mesin : {printReturnDoc.no_mesin || 'G3L8E0770049'}</p>
                                  <p>Th. Pembuatan : {printReturnDoc.tahun_pembuatan || printReturnDoc.item?.tahunPerolehan || '2021'}</p>
                                  <p className="font-bold">Nomor Polisi : {printReturnDoc.nomor_polisi || 'B 3240 PJQ'}</p>
                                </td>
                                <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                                <td className="border border-black px-1.5 py-1">
                                  {Array.isArray(printReturnDoc.kelengkapan) && printReturnDoc.kelengkapan.length > 0 ? (
                                    printReturnDoc.kelengkapan.map((k, idx) => (
                                      <p key={idx}>{idx + 1}. {k}</p>
                                    ))
                                  ) : (
                                    <>
                                      <p>1. Kunci Utama</p>
                                      <p>2. Helm</p>
                                      <p>3. STNK</p>
                                    </>
                                  )}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>2.</span>
                        <p className="flex-1"><em>Pihak Pertama</em> berhak menyimpan atau mendistribusikan barang inventaris tersebut untuk kepentingan dinas.</p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>3.</span>
                        <p className="flex-1"><em>Pihak Pertama</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.</p>
                      </div>

                      {/* DOKUMENTASI FOTO FISIK (Jika ada foto pengembalian) */}
                      {(printReturnDoc.foto_kembali_url || printReturnDoc.foto_kembali) && (
                        <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                            Lampiran Dokumentasi Fisik Pengembalian Kendaraan Dinas
                          </p>
                          <div className="flex justify-center">
                            <img
                              src={printReturnDoc.foto_kembali_url || printReturnDoc.foto_kembali}
                              alt="Foto Pengembalian Kendaraan"
                              className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                            />
                          </div>
                          {printReturnDoc.catatan_kembali && (
                            <p className="text-[9px] text-gray-700 italic text-center mt-1">
                              Catatan Pengembalian: "{printReturnDoc.catatan_kembali}"
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="pt-1">
                      Demikian Berita Acara Serah Terima Barang Inventaris ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.
                    </p>

                    {/* TANDA TANGAN 3 PIHAK: PIHAK PERTAMA, PIHAK KEDUA, MENGETAHUI SEKRETARIS */}
                    <div className="pt-3 space-y-2 font-sans break-inside-avoid">
                      <div className="grid grid-cols-2 text-center text-[10.5px]">
                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK PERTAMA</p>
                          <p className="font-bold underline text-black">{printReturnDoc.pihak_pertama_nama || 'Andi Agung Febrianto, S.STP, M.Kessos'}</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. {printReturnDoc.pihak_pertama_nip || '19900217 201206 1 002'}</p>
                        </div>

                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK KEDUA</p>
                          <p className="font-bold underline text-black">{printReturnDoc.nama_peminjam || 'Kukuh Setya Nugraha, S.STP'}</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. {printReturnDoc.nip_peminjam || '19950512 201708 1 003'}</p>
                        </div>
                      </div>

                      {/* MENGETAHUI SEKRETARIS */}
                      <div className="text-center text-[10.5px] pt-1">
                        <p className="font-bold tracking-wide uppercase">MENGETAHUI</p>
                        <p className="text-[10px] mb-7">Sekretaris,</p>
                        <p className="font-bold underline text-black">{printReturnDoc.mengetahui_nama || 'Dr. Ir. Bachril Bakri, M.App.Sc'}</p>
                        <p className="text-[9.5px] font-mono mt-0.5">NIP. {printReturnDoc.mengetahui_nip || '19661122 199303 1 001'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* FORMAT BAST PENGEMBALIAN WASRIK */
                <div>
                  <div className="text-center mb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                      BERITA ACARA SERAH TERIMA PENGEMBALIAN<br />INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                    </h2>
                    <p className="text-[10px] font-mono mt-0.5">Nomor : 000.3.3.2/{printReturnDoc.id ? String(printReturnDoc.id).padStart(3, '0') : '107'}/ITJEN</p>
                  </div>

                  <div className="text-[10.5px] leading-tight space-y-1.5 text-justify">
                    <p>
                      Pada hari ini, tanggal <strong>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong>, yang bertandatangan dibawah ini masing-masing :
                    </p>

                    <div className="space-y-1 pl-2 text-[10px]">
                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">1.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: Andi Agung Febrianto, S.STP, M.Kessos</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: 19900217 201206 1 002</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">: Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Pertama</em>.</span>
                      </div>

                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">2.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {printReturnDoc.nama_peminjam || 'Ir. Rolekson Simatupang, MM'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {printReturnDoc.nip_peminjam || '19610706 199403 1 001'}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">: {printReturnDoc.jabatan_tim || 'PPUPD Ahli Utama Pada Inspektorat II'} Pada Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Kedua</em>.</span>
                      </div>
                    </div>

                    <p className="pt-0.5 text-[10px]">
                      Dengan ini kedua belah pihak sepakat melakukan Serah Terima Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut :
                    </p>

                    <div className="space-y-1 pl-1 text-[10px] leading-tight">
                      <div className="flex items-start gap-1.5">
                        <span>1.</span>
                        <div className="flex-1">
                          <em>Pihak Kedua</em> menyerahkan dan mengembalikan Barang Inventaris Inspektorat Jenderal Kemendagri untuk kepentingan dinas dengan spesifikasi dan kelengkapan sebagai berikut :

                          <table className="w-full text-[9.5px] border-collapse border border-black my-1 font-sans">
                            <thead>
                              <tr className="bg-gray-50 text-center font-bold">
                                <th className="border border-black px-1.5 py-1 w-8">No</th>
                                <th className="border border-black px-1.5 py-1 w-44">Jenis Barang</th>
                                <th className="border border-black px-1.5 py-1">Spesifikasi / Merk</th>
                                <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                                <th className="border border-black px-1.5 py-1 w-28">Kelengkapan</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="align-top">
                                <td className="border border-black px-1.5 py-1 text-center font-bold">1</td>
                                <td className="border border-black px-1.5 py-1 font-semibold">
                                  {printReturnDoc.item?.itemName || 'Laptop'}
                                  <span className="block text-[9px] font-mono text-black/70 font-normal">
                                    {printReturnDoc.item?.itemCode || '3.10.01.02.002.95'}
                                  </span>
                                </td>
                                <td className="border border-black px-1.5 py-1">
                                  <p><strong>Merk:</strong> {printReturnDoc.item?.merk_tipe || printReturnDoc.item?.itemName || 'Asus'}</p>
                                  <p><strong>Tipe:</strong> {printReturnDoc.item?.nomor_seri ? `SN: ${printReturnDoc.item.nomor_seri}` : 'Zenbook 14 OLED UX3405CA'}</p>
                                  <p className="text-[9px] text-black/70">Kondisi: {printReturnDoc.kondisi_kembali || 'Baik'}</p>
                                </td>
                                <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                                <td className="border border-black px-1.5 py-1">
                                  <p>1. Charger</p>
                                  <p>2. Sleeve / Tas</p>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>2.</span>
                        <p className="flex-1"><em>Pihak Pertama</em> berhak menyimpan atau mendistribusikan barang inventaris tersebut untuk kepentingan dinas.</p>
                      </div>

                      <div className="flex items-start gap-1.5">
                        <span>3.</span>
                        <p className="flex-1"><em>Pihak Pertama</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.</p>
                      </div>

                      {/* DOKUMENTASI FOTO FISIK (Jika ada foto pengembalian) */}
                      {(printReturnDoc.foto_kembali_url || printReturnDoc.foto_kembali) && (
                        <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                            Lampiran Dokumentasi Fisik Pengembalian BMN
                          </p>
                          <div className="flex justify-center">
                            <img
                              src={printReturnDoc.foto_kembali_url || printReturnDoc.foto_kembali}
                              alt="Foto Pengembalian BMN"
                              className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                            />
                          </div>
                          {printReturnDoc.catatan_kembali && (
                            <p className="text-[9px] text-gray-700 italic text-center mt-1">
                              Catatan Pengembalian: "{printReturnDoc.catatan_kembali}"
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="pt-1 text-[10px]">
                      Demikian Berita Acara Serah Terima Barang Inventaris Inspektorat Jenderal Kemendagri ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.
                    </p>

                    <div className="pt-2 space-y-2 font-sans break-inside-avoid">
                      <div className="grid grid-cols-2 text-center text-[10.5px]">
                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK PERTAMA</p>
                          <p className="font-bold underline text-black">Andi Agung Febrianto, S.STP, M.Kessos</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. 19900217 201206 1 002</p>
                        </div>

                        <div>
                          <p className="font-bold tracking-wide uppercase mb-7">PIHAK KEDUA</p>
                          <p className="font-bold underline text-black">
                            {printReturnDoc.nama_peminjam || 'Ir. Rolekson Simatupang, MM'}
                          </p>
                          <p className="text-[9.5px] font-mono mt-0.5">
                            NIP. {printReturnDoc.nip_peminjam || '19610706 199403 1 001'}
                          </p>
                        </div>
                      </div>

                      <div className="text-center text-[10.5px] pt-1">
                        <p className="font-bold tracking-wide uppercase">MENGETAHUI</p>
                        <p className="text-[10px] mb-7">Sekretaris,</p>
                        <p className="font-bold underline text-black">Dr. Ir. Bachril Bakri, M.App.Sc</p>
                        <p className="text-[9.5px] font-mono mt-0.5">NIP. 19661122 199303 1 001</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW FOTO FISIK (LIGHTBOX) */}
      {previewFoto && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setPreviewFoto(null)}
        >
          <div
            className="relative max-w-3xl w-full max-h-[90vh] bg-slate-900 rounded-xl overflow-hidden shadow-2xl flex flex-col border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-800 text-white border-b border-slate-700">
              <div className="flex items-center gap-2">
                <Camera size={16} className="text-emerald-400" />
                <span className="text-xs font-semibold">Bukti Foto Fisik Pengembalian BAST</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFoto(null)}
                className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-black/60 overflow-auto">
              <img
                src={previewFoto}
                alt="Foto Fisik Pengembalian"
                className="max-h-[75vh] w-auto max-w-full rounded object-contain shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default PeminjamanWasrik
