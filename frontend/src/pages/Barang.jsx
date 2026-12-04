import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import QRCodeModal from '../components/QRCodeModal'
import QRScannerModal from '../components/QRScannerModal'
import ImportExcelModal from '../components/ImportExcelModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  MapPin,
  QrCode as QrIcon,
  Building2,
  UserCheck,
  Laptop,
  Car,
  Clock,
  Camera,
  FileSpreadsheet,
  Download,
  Wrench,
  X,
  CheckCircle2,
  AlertCircle,
  PackagePlus,
  ShieldCheck,
  Tag,
  History,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ZoomIn,
  User,
  ArrowRight
} from 'lucide-react'
import { API_BASE_URL } from '../lib/api'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { UNIT_KERJA_OPTIONS, RUANGAN_GEDUNG_ITJEN } from '../lib/constants'
import { showAlert, showToast } from '../lib/alerts'

const ITEM_API = `${API_BASE_URL}/item`
const KATEGORI_API = `${API_BASE_URL}/kategori-item`
const USERS_API = `${API_BASE_URL}/users`
const PEGAWAI_API = `${API_BASE_URL}/pegawai`

const statusMeta = {
  baik: { label: 'Baik', badge: 'bg-sage-bg text-sage', bar: 'bg-sage' },
  evaluasi: { label: 'Evaluasi', badge: 'bg-ochre-bg text-ochre', bar: 'bg-ochre' },
  perhatian: { label: 'Perhatian', badge: 'bg-rust-bg text-rust', bar: 'bg-rust' },
}

const emptyForm = {
  kategoriItem: '',
  itemCode: '',
  nup: '0001',
  kode_bmn: '3.05.01.04.001',
  itemName: '',
  sifat_aset: 'terikat_ruangan',
  jenis_kendaraan: '',
  merk_tipe: '',
  nomor_seri: '',
  nomor_polisi: '',
  jatuh_tempo_pajak_tahunan: '',
  jatuh_tempo_stnk: '',
  no_rangka: '',
  no_mesin: '',
  warna: '',
  kelengkapan_standar: [],
  tahunPerolehan: new Date().getFullYear(),
  nilaiPerolehan: '',
  kondisi: 'baik',
  status_penggunaan: 'digunakan',
  unit_kerja: 'Sekretariat Itjen',
  lokasi_ruangan: RUANGAN_GEDUNG_ITJEN[0],
  penanggung_jawab: '',
  foto: null,
}

const emptyKendaraanForm = {
  kategoriItem: '',
  itemCode: '',
  nup: '0001',
  kode_bmn: '3.02.01.01.002',
  itemName: '',
  sifat_aset: 'bergerak',
  jenis_kendaraan: 'Sepeda Motor',
  merk_tipe: '',
  nomor_seri: '',
  nomor_polisi: '',
  jatuh_tempo_pajak_tahunan: '',
  jatuh_tempo_stnk: '',
  no_rangka: '',
  no_mesin: '',
  warna: 'Hitam',
  kelengkapan_standar: ['STNK', 'Kunci Utama', 'Helm'],
  tahunPerolehan: new Date().getFullYear(),
  nilaiPerolehan: '',
  kondisi: 'baik',
  status_penggunaan: 'tersedia',
  unit_kerja: 'Sekretariat Itjen',
  lokasi_ruangan: 'Pool Kendaraan Dinas Gedung B',
  penanggung_jawab: '',
  foto: null,
}

function Barang() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isOperator = user?.role === 'operator'
  const isStaf = user?.role === 'staf'
  const isPimpinan = user?.role === 'pimpinan'

  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabQuery = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(tabQuery === 'kendaraan' ? 'kendaraan' : 'umum')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    const currentTab = searchParams.get('tab')
    if (currentTab === 'kendaraan' || currentTab === 'umum') {
      setActiveTab(currentTab)
    } else if (!currentTab) {
      setActiveTab('umum')
    }
  }, [searchParams])

  function handleTabChange(tabKey) {
    setActiveTab(tabKey)
    setSearchParams({ tab: tabKey })
    setSearch('')
    setFilterJenisKendaraan('semua')
    setFilterKondisiKendaraan('semua')
    setFilterStatusKendaraan('semua')
  }
  const [itemList, setItemList] = useState([])
  const [kategoriList, setKategoriList] = useState([])
  const [userList, setUserList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterUnit, setFilterUnit] = useState(isOperator && user?.unit_kerja ? user.unit_kerja : 'Semua Unit Kerja')
  const [filterSifat, setFilterSifat] = useState('Semua Sifat Aset')
  const [filterJenisKendaraan, setFilterJenisKendaraan] = useState('semua')
  const [filterKondisiKendaraan, setFilterKondisiKendaraan] = useState('semua')
  const [filterStatusKendaraan, setFilterStatusKendaraan] = useState('semua')

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [fotoPreview, setFotoPreview] = useState(null)
  const [previewImageModal, setPreviewImageModal] = useState(null)

  // Modal Verifikasi Keamanan Password (Edit / Hapus)
  const [securityModal, setSecurityModal] = useState(null) // { isOpen: true, type: 'edit' | 'delete', item: object }
  const [securityPassword, setSecurityPassword] = useState('')
  const [showSecurityPassword, setShowSecurityPassword] = useState(false)
  const [securityLoading, setSecurityLoading] = useState(false)
  const [securityError, setSecurityError] = useState('')

  // Modal Riwayat / Histori Aset BMN
  const [historyModalItem, setHistoryModalItem] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)

  // Modal QR Code Label & Scanner
  const [selectedQrItem, setSelectedQrItem] = useState(null)
  const [showScanner, setShowScanner] = useState(false)

  // Modal Import Excel SAKTI
  const [showImportModal, setShowImportModal] = useState(false)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      setLoading(true)
      const [itemRes, kategoriRes, userRes, pegawaiRes] = await Promise.all([
        api.get(ITEM_API),
        api.get(KATEGORI_API),
        api.get(USERS_API).catch(() => ({ data: [] })),
        api.get(PEGAWAI_API).catch(() => ({ data: [] })),
      ])
      setItemList(itemRes.data)
      setKategoriList(kategoriRes.data)

      const combinedPeople = []
      const seenNames = new Set()

      // 1. Pegawai Resmi
      ;(pegawaiRes.data || []).forEach((p) => {
        if (p.nama && !seenNames.has(p.nama.toLowerCase())) {
          seenNames.add(p.nama.toLowerCase())
          combinedPeople.push({
            value: p.nama,
            label: p.nama,
          })
        }
      })

      // 2. Users Akun
      ;(userRes.data || []).forEach((u) => {
        if (u.name && !seenNames.has(u.name.toLowerCase())) {
          seenNames.add(u.name.toLowerCase())
          combinedPeople.push({
            value: u.name,
            label: u.name,
          })
        }
      })

      setUserList(combinedPeople)
    } catch (err) {
      setError('Gagal memuat data barang')
    } finally {
      setLoading(false)
    }
  }

  function handleFotoChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Ukuran File Terlalu Besar', 'Maksimal ukuran foto aset adalah 5MB.')
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, foto: reader.result }))
      setFotoPreview(reader.result)
    }
    reader.readAsDataURL(file)
  }

  function handleRemoveFoto() {
    setForm((prev) => ({ ...prev, foto: null }))
    setFotoPreview(null)
  }

  function openCreateModal() {
    setEditingId(null)
    setFotoPreview(null)
    if (activeTab === 'kendaraan') {
      const kndKategori = kategoriList.find(
        (k) =>
          k.kategoriItemCode === 'KAT-KND' ||
          (k.kategoriItemName || '').toLowerCase().includes('kendaraan')
      )
      setForm({
        ...emptyKendaraanForm,
        foto: null,
        sifat_aset: 'bergerak',
        kategoriItem: kndKategori?._id || kndKategori?.id || '',
        unit_kerja: user?.unit_kerja || 'Sekretariat Itjen',
        lokasi_ruangan: 'Pool Kendaraan Dinas Gedung B',
      })
    } else {
      const tikKategori = kategoriList.find(
        (k) =>
          k.kategoriItemCode !== 'KAT-KND' &&
          !(k.kategoriItemName || '').toLowerCase().includes('kendaraan')
      )
      setForm({
        ...emptyForm,
        foto: null,
        sifat_aset: 'terikat_ruangan',
        kategoriItem: tikKategori?._id || tikKategori?.id || '',
        unit_kerja: user?.unit_kerja || 'Sekretariat Itjen',
        lokasi_ruangan: RUANGAN_GEDUNG_ITJEN[0],
      })
    }
    setFormError('')
    setShowModal(true)
  }

  function openEditModal(item) {
    setEditingId(item._id || item.id)
    setFotoPreview(item.foto_url || item.foto || null)
    const isKendaraanItem =
      item.jenis_kendaraan ||
      item.nomor_polisi ||
      item.no_rangka ||
      (item.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan') ||
      item.kategoriItem?.kategoriItemCode === 'KAT-KND'

    setForm({
      kategoriItem: item.kategoriItem?._id || item.kategori_item_id || '',
      itemCode: item.itemCode,
      nup: item.nup || '0001',
      kode_bmn: item.kode_bmn || (isKendaraanItem ? '3.02.01.01.002' : '3.05.01.04.001'),
      itemName: item.itemName,
      sifat_aset: item.sifat_aset || (isKendaraanItem ? 'bergerak' : 'terikat_ruangan'),
      jenis_kendaraan: item.jenis_kendaraan || (isKendaraanItem ? 'Sepeda Motor' : ''),
      merk_tipe: item.merk_tipe || '',
      nomor_seri: item.nomor_seri || '',
      nomor_polisi: item.nomor_polisi || '',
      jatuh_tempo_pajak_tahunan: item.jatuh_tempo_pajak_tahunan || '',
      jatuh_tempo_stnk: item.jatuh_tempo_stnk || '',
      no_rangka: item.no_rangka || '',
      no_mesin: item.no_mesin || '',
      warna: item.warna || (isKendaraanItem ? 'Hitam' : ''),
      kelengkapan_standar: Array.isArray(item.kelengkapan_standar)
        ? item.kelengkapan_standar
        : ['STNK', 'Kunci Utama', 'Helm'],
      tahunPerolehan: item.tahunPerolehan,
      nilaiPerolehan: item.nilaiPerolehan,
      kondisi: item.kondisi || 'baik',
      status_penggunaan: item.status_penggunaan || 'digunakan',
      unit_kerja: item.unit_kerja || 'Sekretariat Itjen',
      lokasi_ruangan: item.lokasi_ruangan || (isKendaraanItem ? 'Pool Kendaraan Dinas Gedung B' : RUANGAN_GEDUNG_ITJEN[0]),
      penanggung_jawab: item.penanggung_jawab || '',
      foto: item.foto || null,
    })
    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
  }

  // Pemicu Edit dengan Verifikasi Password
  function triggerEdit(item) {
    setSecurityModal({ isOpen: true, type: 'edit', item })
    setSecurityPassword('')
    setSecurityError('')
    setShowSecurityPassword(false)
  }

  // Pemicu Hapus dengan Verifikasi Password
  function triggerDelete(item) {
    setSecurityModal({ isOpen: true, type: 'delete', item })
    setSecurityPassword('')
    setSecurityError('')
    setShowSecurityPassword(false)
  }

  // Proses Verifikasi Password Akun
  async function handleVerifyPasswordSubmit(e) {
    e.preventDefault()
    if (!securityPassword.trim()) {
      setSecurityError('Masukkan password akun Anda.')
      return
    }

    setSecurityLoading(true)
    setSecurityError('')

    try {
      const res = await api.post('/users/verify-password', {
        password: securityPassword,
      })

      if (res.data?.valid) {
        const targetItem = securityModal.item
        const actionType = securityModal.type
        setSecurityModal(null)
        setSecurityPassword('')

        if (actionType === 'edit') {
          openEditModal(targetItem)
        } else if (actionType === 'delete') {
          handleDelete(targetItem._id || targetItem.id, targetItem.itemName)
        }
      } else {
        setSecurityError(res.data?.message || 'Password yang Anda masukkan salah.')
      }
    } catch (err) {
      setSecurityError(err.response?.data?.message || 'Password yang Anda masukkan salah. Silakan coba lagi.')
    } finally {
      setSecurityLoading(false)
    }
  }

  // Buka Modal Riwayat / Histori Aset BMN
  async function handleOpenHistory(item) {
    setHistoryModalItem(item)
    setHistoryLoading(true)
    try {
      const res = await api.get(`${ITEM_API}/${item._id || item.id}`)
      setHistoryModalItem(res.data)
    } catch (err) {
      // Jika request detail gagal, tetap gunakan item yang sudah ada di state
    } finally {
      setHistoryLoading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')

    const isKendaraanForm =
      activeTab === 'kendaraan' ||
      Boolean(form.jenis_kendaraan) ||
      Boolean(form.nomor_polisi)

    const sifatAset = isKendaraanForm ? 'bergerak' : (form.sifat_aset || 'terikat_ruangan')
    const lokasiRuangan =
      sifatAset === 'bergerak' && (!form.lokasi_ruangan || form.lokasi_ruangan.trim() === '')
        ? 'Dibawa Pegawai (Mobile)'
        : form.lokasi_ruangan

    const payload = {
      kategoriItem: form.kategoriItem,
      itemCode: form.itemCode,
      nup: form.nup,
      kode_bmn: form.kode_bmn,
      sifat_aset: sifatAset,
      itemName: form.itemName,
      jenis_kendaraan: isKendaraanForm ? form.jenis_kendaraan || 'Sepeda Motor' : null,
      merk_tipe: form.merk_tipe,
      nomor_seri: form.nomor_seri,
      nomor_polisi: isKendaraanForm ? form.nomor_polisi : null,
      jatuh_tempo_pajak_tahunan: isKendaraanForm ? form.jatuh_tempo_pajak_tahunan || null : null,
      jatuh_tempo_stnk: isKendaraanForm ? form.jatuh_tempo_stnk || null : null,
      no_rangka: isKendaraanForm ? form.no_rangka : null,
      no_mesin: isKendaraanForm ? form.no_mesin : null,
      warna: isKendaraanForm ? form.warna : null,
      kelengkapan_standar: isKendaraanForm ? form.kelengkapan_standar : null,
      tahunPerolehan: Number(form.tahunPerolehan),
      nilaiPerolehan: Number(form.nilaiPerolehan),
      kondisi: form.kondisi,
      status_penggunaan: form.status_penggunaan,
      unit_kerja: form.unit_kerja,
      lokasi_ruangan: lokasiRuangan,
      penanggung_jawab: form.penanggung_jawab,
      foto: form.foto,
    }

    try {
      if (editingId) {
        await api.put(`${ITEM_API}/${editingId}`, payload)
        showToast.success('Data BMN Berhasil Diperbarui', `${form.itemName} telah diperbarui di database.`)
      } else {
        await api.post(ITEM_API, payload)
        showToast.success('Aset BMN Berhasil Ditambahkan', `${form.itemName} telah dicatat ke inventaris.`)
      }
      await fetchAll()
      setShowModal(false)
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menyimpan data barang.'
      setFormError(msg)
      showToast.error('Gagal Menyimpan Barang', msg)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id, nama) {
    const confirmed = await showAlert.confirm({
      title: 'Hapus Aset BMN?',
      text: `Apakah Anda yakin ingin menghapus "${nama}"? Data dan riwayat mutasi aset ini tidak dapat dikembalikan.`,
      confirmText: 'Ya, Hapus Aset',
      cancelText: 'Batal',
      isDestructive: true,
    })
    if (!confirmed) return

    try {
      await api.delete(`${ITEM_API}/${id}`)
      await fetchAll()
      showToast.success('Aset BMN Berhasil Dihapus', `Barang "${nama}" telah dihapus.`)
    } catch (err) {
      showAlert.error('Gagal Menghapus Barang', err.response?.data?.message || 'Terjadi kesalahan saat menghapus data barang.')
    }
  }

  function formatRupiah(num) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0)
  }

  function hitungPersenUmur(item) {
    const umurEkonomis = item.kategoriItem?.umurEkonomisTahun
    if (!umurEkonomis) return 0
    const tahunSekarang = new Date().getFullYear()
    const umurAset = Math.max(0, tahunSekarang - item.tahunPerolehan)
    return Math.min(Math.round((umurAset / umurEkonomis) * 100), 100)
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
    if (status === 'ditolak') return null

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

  // Export Data ke Format CSV / Excel (Disesuaikan untuk Umum vs Kendaraan)
  function handleExportExcel() {
    if (activeTab === 'kendaraan') {
      const headers = [
        'No',
        'Nomor Polisi (Plat)',
        'Jenis Kendaraan',
        'Nama Armada BMN',
        'Merk/Tipe',
        'Kode Akun SAKTI',
        'NUP',
        'Kode Barang Internal',
        'No. Rangka (VIN)',
        'No. Mesin',
        'Warna',
        'Kelengkapan Standar',
        'Tahun Perolehan',
        'Nilai Perolehan (Rp)',
        'Kondisi',
        'Status Operasional',
        'Unit Kerja',
        'Lokasi Pool Parkir',
        'Penanggung Jawab / Driver',
      ]

      const rows = filteredItems.map((item, idx) => [
        idx + 1,
        `"${item.nomor_polisi || ''}"`,
        `"${item.jenis_kendaraan || 'Sepeda Motor'}"`,
        `"${(item.itemName || '').replace(/"/g, '""')}"`,
        `"${(item.merk_tipe || '').replace(/"/g, '""')}"`,
        `"${item.kode_bmn || '3.02.01.01.002'}"`,
        `"${item.nup || '0001'}"`,
        `"${item.itemCode || ''}"`,
        `"${item.no_rangka || ''}"`,
        `"${item.no_mesin || ''}"`,
        `"${item.warna || ''}"`,
        `"${Array.isArray(item.kelengkapan_standar) ? item.kelengkapan_standar.join(', ') : item.kelengkapan_standar || ''}"`,
        item.tahunPerolehan || '',
        item.nilaiPerolehan || 0,
        `"${item.kondisi || 'baik'}"`,
        `"${item.status_penggunaan || 'tersedia'}"`,
        `"${item.unit_kerja || 'Sekretariat Itjen'}"`,
        `"${(item.lokasi_ruangan || '').replace(/"/g, '""')}"`,
        `"${(item.penanggung_jawab || '').replace(/"/g, '""')}"`,
      ])

      const csvContent = '\uFEFFsep=;\r\n' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Laporan_Kendaraan_Dinas_Itjen_Kemendagri_${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
      return
    }

    // Default: Export Aset Umum (TIK, Mebel, Peralatan)
    const headers = [
      'No',
      'Kode Barang',
      'NUP',
      'Kode Akun SAKTI',
      'Nama Barang',
      'Sifat Aset',
      'Merk/Tipe',
      'Nomor Seri (SN)',
      'Tahun Perolehan',
      'Nilai Perolehan (Rp)',
      'Kondisi',
      'Status Penggunaan',
      'Unit Kerja',
      'Lokasi Ruangan',
      'Penanggung Jawab',
    ]

    const rows = filteredItems.map((item, idx) => [
      idx + 1,
      `"${item.itemCode || ''}"`,
      `"${item.nup || '0001'}"`,
      `"${item.kode_bmn || '3.05.01.04.001'}"`,
      `"${(item.itemName || '').replace(/"/g, '""')}"`,
      `"${item.sifat_aset === 'bergerak' ? 'Aset Bergerak (Mobile)' : 'Terikat Ruangan'}"`,
      `"${(item.merk_tipe || '').replace(/"/g, '""')}"`,
      `"${(item.nomor_seri || '').replace(/"/g, '""')}"`,
      item.tahunPerolehan || '',
      item.nilaiPerolehan || 0,
      `"${item.kondisi || 'baik'}"`,
      `"${item.status_penggunaan || 'digunakan'}"`,
      `"${item.unit_kerja || 'Sekretariat Itjen'}"`,
      `"${(item.lokasi_ruangan || '').replace(/"/g, '""')}"`,
      `"${(item.penanggung_jawab || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = '\uFEFFsep=;\r\n' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Laporan_Aset_BMN_Itjen_Kemendagri_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleScanFound(detectedCode) {
    setSearch(detectedCode)
    setShowScanner(false)
  }

  const isVehicleItem = (item) =>
    Boolean(item.jenis_kendaraan) ||
    Boolean(item.nomor_polisi) ||
    Boolean(item.no_rangka) ||
    (item.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan') ||
    item.kategoriItem?.kategoriItemCode === 'KAT-KND'

  // Filter Items
  const filteredItems = itemList.filter((item) => {
    // Filter Tab: Umum vs Kendaraan
    const isVeh = isVehicleItem(item)
    if (activeTab === 'kendaraan' && !isVeh) return false
    if (activeTab === 'umum' && isVeh) return false

    // Filter Sifat Aset (Umum)
    if (activeTab === 'umum' && filterSifat !== 'Semua Sifat Aset') {
      const sifat = item.sifat_aset || 'terikat_ruangan'
      if (sifat !== filterSifat) return false
    }

    // Filter Khusus Kendaraan Dinas
    if (activeTab === 'kendaraan') {
      if (filterJenisKendaraan !== 'semua' && item.jenis_kendaraan !== filterJenisKendaraan) {
        return false
      }
      if (filterKondisiKendaraan !== 'semua' && item.kondisi !== filterKondisiKendaraan) {
        return false
      }
      if (filterStatusKendaraan !== 'semua') {
        if (filterStatusKendaraan === 'dipinjam') {
          if (!['dipinjam', 'dipinjam_wasrik', 'dipinjam_kendaraan'].includes(item.status_penggunaan)) return false
        } else if (item.status_penggunaan !== filterStatusKendaraan) {
          return false
        }
      }
    }

    // Filter Unit Kerja
    if (filterUnit !== 'Semua Unit Kerja' && item.unit_kerja !== filterUnit) {
      return false
    }

    // Filter Pencarian
    const term = search.toLowerCase().trim()
    const cleanTerm = term.replace(/\./g, '')
    const rawKode = item.kode_bmn ? item.kode_bmn.replace(/\./g, '').toLowerCase() : ''
    const rawNup = item.nup ? String(item.nup).replace(/^0+/, '') : ''
    const termNup = term.replace(/^0+/, '')

    return (
      item.itemName?.toLowerCase().includes(term) ||
      item.itemCode?.toLowerCase().includes(term) ||
      item.nup?.toLowerCase().includes(term) ||
      (termNup && rawNup === termNup) ||
      item.kode_bmn?.toLowerCase().includes(term) ||
      (cleanTerm && rawKode.includes(cleanTerm)) ||
      item.merk_tipe?.toLowerCase().includes(term) ||
      item.nomor_seri?.toLowerCase().includes(term) ||
      item.nomor_polisi?.toLowerCase().includes(term) ||
      item.no_rangka?.toLowerCase().includes(term) ||
      item.no_mesin?.toLowerCase().includes(term) ||
      item.warna?.toLowerCase().includes(term) ||
      item.jenis_kendaraan?.toLowerCase().includes(term) ||
      item.lokasi_ruangan?.toLowerCase().includes(term) ||
      item.penanggung_jawab?.toLowerCase().includes(term)
    )
  })

  const totalBaik = filteredItems.filter((i) => i.kondisi === 'baik').length
  const totalEvaluasi = filteredItems.filter((i) => i.kondisi === 'evaluasi').length
  const totalPerhatian = filteredItems.filter((i) => i.kondisi === 'perhatian').length

  return (
    <Layout>
      {/* HEADER ROW */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-start sm:items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
              activeTab === 'kendaraan'
                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-600'
                : 'bg-navy/10 border border-navy/20 text-navy'
            }`}>
              {activeTab === 'kendaraan' ? <Car size={22} /> : <Building2 size={22} />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
                  {activeTab === 'kendaraan'
                    ? 'Kendaraan Dinas Operasional'
                    : isStaf ? 'Daftar Aset BMN' : isPimpinan ? 'Daftar Aset BMN' : 'Master Barang Milik Negara'}
                </h1>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono border ${
                  activeTab === 'kendaraan'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-blue-50 text-navy border-blue-200'
                }`}>
                  {filteredItems.length} Aset
                </span>
              </div>
              <p className="text-xs text-ink/60 mt-0.5">
                {activeTab === 'kendaraan'
                  ? 'Inventarisasi motor & mobil dinas: nomor polisi, rangka, mesin, pajak, kelengkapan BAST & pengemudi'
                  : 'Pengelolaan aset BMN Itjen Kemendagri sesuai kodefikasi SAKTI Kemenkeu'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isStaf && (
            <button
              onClick={() => navigate('/pengajuan-servis')}
              className="flex items-center gap-1.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Wrench size={14} /> Ajukan Servis BMN
            </button>
          )}
          <button
            onClick={() => setShowScanner(true)}
            className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl transition-all shadow-2xs hover:shadow-xs cursor-pointer"
            title="Scan QR Code fisik menggunakan kamera"
          >
            <Camera size={14} className="text-navy" /> Scan QR Kamera
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-emerald-700 text-xs font-semibold px-3 py-2 rounded-xl transition-all shadow-2xs hover:shadow-xs cursor-pointer"
            title={activeTab === 'kendaraan' ? 'Unduh Daftar Inventarisasi Kendaraan Dinas (DIKD) ke Excel/CSV' : 'Unduh Laporan Inventaris BMN ke file Excel/CSV'}
          >
            <Download size={14} /> {activeTab === 'kendaraan' ? 'Export Kendaraan' : 'Export Excel'}
          </button>
          {isAdmin && (
            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 border border-navy/20 bg-navy/5 hover:bg-navy/10 text-navy text-xs font-semibold px-3 py-2 rounded-xl transition-colors shadow-2xs cursor-pointer"
              title={activeTab === 'kendaraan' ? 'Unggah massal data SAKTI Alat Angkutan Bermotor' : 'Unggah massal data SAKTI Peralatan & Mebel BMN'}
            >
              <FileSpreadsheet size={14} /> {activeTab === 'kendaraan' ? 'Import SAKTI Kendaraan' : 'Import SAKTI'}
            </button>
          )}
          {!isPimpinan && !isStaf && (
            <Button
              onClick={openCreateModal}
              className="bg-navy hover:bg-navy-light text-white shadow-xs flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all"
            >
              <Plus size={16} /> {activeTab === 'kendaraan' ? 'Tambah Kendaraan Baru' : 'Tambah BMN Baru'}
            </Button>
          )}
        </div>
      </div>



      {/* FILTER & SEARCH TOOLBAR */}
      <div className="bg-white p-4 rounded-xl border border-black/10 shadow-sm mb-6 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'kendaraan'
                ? 'Cari plat nomor, nama armada, merk, nomor rangka/mesin, driver...'
                : 'Cari kode, NUP, nama barang, merk, nomor seri...'
            }
            className="w-full bg-gray-50 border border-black/10 rounded-lg pl-9 pr-8 py-2 text-xs outline-none focus:bg-white focus:border-navy"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              title="Hapus Pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="w-56">
          <SearchableSelect
            value={filterUnit}
            onChange={(val) => setFilterUnit(val)}
            options={UNIT_KERJA_OPTIONS.map((u) => ({
              value: u,
              label: u,
            }))}
            placeholder="Filter Unit Kerja..."
          />
        </div>

        {activeTab === 'kendaraan' && (
          <>
            <div className="w-48">
              <SearchableSelect
                value={filterJenisKendaraan}
                onChange={(val) => setFilterJenisKendaraan(val)}
                options={[
                  { value: 'semua', label: 'Semua Jenis Kendaraan' },
                  { value: 'Sepeda Motor', label: '🛵 Sepeda Motor' },
                  { value: 'Mobil Dinas Operasional', label: '🚗 Mobil Dinas Operasional' },
                  { value: 'Mobil Jabatan', label: '🚙 Mobil Jabatan' },
                  { value: 'Minibus / Bus', label: '🚌 Minibus / Bus' },
                ]}
                placeholder="Jenis Kendaraan..."
              />
            </div>

            <div className="w-40">
              <SearchableSelect
                value={filterKondisiKendaraan}
                onChange={(val) => setFilterKondisiKendaraan(val)}
                options={[
                  { value: 'semua', label: 'Semua Kondisi' },
                  { value: 'baik', label: '🟢 Kondisi Baik' },
                  { value: 'evaluasi', label: '🟡 Perlu Servis' },
                  { value: 'perhatian', label: '🔴 Rusak Berat' },
                ]}
                placeholder="Kondisi Fisik..."
              />
            </div>

            <div className="w-44">
              <SearchableSelect
                value={filterStatusKendaraan}
                onChange={(val) => setFilterStatusKendaraan(val)}
                options={[
                  { value: 'semua', label: 'Semua Status Operasional' },
                  { value: 'tersedia', label: '✓ Siap / Tersedia' },
                  { value: 'digunakan', label: 'Digunakan Operasional' },
                  { value: 'dalam_pemeliharaan', label: 'Sedang Servis' },
                  { value: 'dipinjam', label: 'Dipinjam Wasrik' },
                ]}
                placeholder="Status Operasional..."
              />
            </div>
          </>
        )}

        {activeTab === 'umum' && (
          <div className="w-56">
            <SearchableSelect
              value={filterSifat}
              onChange={(val) => setFilterSifat(val)}
              options={[
                { value: 'Semua Sifat Aset', label: 'Semua Sifat Aset' },
                { value: 'terikat_ruangan', label: '🏢 Terikat Ruangan' },
                { value: 'bergerak', label: '💻 Aset Bergerak (Mobile)' },
              ]}
              placeholder="Filter Sifat Aset..."
            />
          </div>
        )}

        {(search || filterUnit !== 'Semua Unit Kerja' || (activeTab === 'kendaraan' && (filterJenisKendaraan !== 'semua' || filterKondisiKendaraan !== 'semua' || filterStatusKendaraan !== 'semua')) || (activeTab === 'umum' && filterSifat !== 'Semua Sifat Aset')) && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setFilterUnit('Semua Unit Kerja')
              setFilterSifat('Semua Sifat Aset')
              setFilterJenisKendaraan('semua')
              setFilterKondisiKendaraan('semua')
              setFilterStatusKendaraan('semua')
            }}
            className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            title="Reset semua filter"
          >
            Reset Filter
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-ink/50">Memuat data inventaris BMN...</p>}
      {error && <p className="text-sm text-rust">{error}</p>}

      {!loading && !error && (
        <>
          <div className="bg-white border border-black/10 rounded-xl overflow-hidden shadow-sm mb-6">
            <div className="overflow-x-auto">
              {activeTab === 'kendaraan' ? (
                /* TABEL KHUSUS KENDARAAN DINAS */
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-black/10 text-ink/60 uppercase tracking-wider font-semibold">
                      <th className="px-4 py-3 w-10 text-center">No</th>
                      <th className="px-4 py-3">Plat Nomor &amp; Jenis</th>
                      <th className="px-4 py-3">Nama Armada &amp; Merk/Tipe</th>
                      <th className="px-4 py-3">No. Rangka &amp; No. Mesin</th>
                      <th className="px-4 py-3 text-center">Warna &amp; Thn</th>
                      <th className="px-4 py-3">Pool / Penanggung Jawab</th>
                      <th className="px-4 py-3">Kondisi</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="p-0">
                          <div className="py-14 px-6 text-center bg-white">
                            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center mx-auto mb-3.5 shadow-xs">
                              <Car size={26} className="text-amber-600" />
                            </div>
                            <h3 className="text-sm font-bold text-slate-800">
                              {search || filterUnit !== 'Semua Unit Kerja' || filterJenisKendaraan !== 'semua' || filterKondisiKendaraan !== 'semua' || filterStatusKendaraan !== 'semua'
                                ? 'Kendaraan Tidak Ditemukan'
                                : 'Belum Ada Kendaraan Dinas Terdaftar'}
                            </h3>
                            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                              {search || filterUnit !== 'Semua Unit Kerja' || filterJenisKendaraan !== 'semua' || filterKondisiKendaraan !== 'semua' || filterStatusKendaraan !== 'semua'
                                ? 'Tidak ada armada yang sesuai dengan kriteria filter atau pencarian Anda. Silakan atur ulang kata kunci.'
                                : 'Mulai catat motor dan mobil dinas operasional Itjen Kemendagri lengkap dengan plat nomor, nomor rangka, nomor mesin, dan penanggung jawab.'}
                            </p>
                            <div className="flex items-center justify-center gap-2.5 flex-wrap">
                              {search || filterUnit !== 'Semua Unit Kerja' || filterJenisKendaraan !== 'semua' || filterKondisiKendaraan !== 'semua' || filterStatusKendaraan !== 'semua' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearch('')
                                    setFilterUnit('Semua Unit Kerja')
                                    setFilterJenisKendaraan('semua')
                                    setFilterKondisiKendaraan('semua')
                                    setFilterStatusKendaraan('semua')
                                  }}
                                  className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs cursor-pointer transition-colors"
                                >
                                  Reset Semua Filter
                                </button>
                              ) : null}
                              {!isPimpinan && !isStaf && (
                                <Button
                                  onClick={openCreateModal}
                                  className="bg-navy hover:bg-navy-light text-white text-xs px-4 py-2 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer font-semibold"
                                >
                                  <Plus size={15} /> Tambah Kendaraan Baru
                                </Button>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setShowImportModal(true)}
                                  className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer"
                                >
                                  <FileSpreadsheet size={14} className="text-navy" /> Import Data SAKTI
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginateList(filteredItems, currentPage, itemsPerPage).paginatedItems.map((item, index) => {
                        const meta = statusMeta[item.kondisi] || statusMeta.baik
                        const isMotor = (item.jenis_kendaraan || item.itemName || '').toLowerCase().includes('motor')
                        const rowNo = (Math.min(Math.max(currentPage, 1), Math.max(1, Math.ceil(filteredItems.length / itemsPerPage))) - 1) * itemsPerPage + index + 1
                        return (
                          <tr key={item._id || item.id} className="hover:bg-gray-50/60 transition-colors">
                            <td className="px-4 py-3.5 text-center text-ink/40 font-mono">{rowNo}</td>
                            <td className="px-4 py-3.5">
                              <div className="inline-flex items-center gap-1.5 bg-slate-900 border border-slate-700 text-white font-mono font-black text-xs px-2.5 py-1 rounded-md shadow-xs tracking-wider uppercase">
                                <span className="w-1 h-1 rounded-full bg-slate-400"></span>
                                <span>{item.nomor_polisi || item.nomor_seri || 'PLAT DINAS'}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-400"></span>
                              </div>
                              {item.status_pajak && (
                                <div className="mt-1">
                                  <span
                                    className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                      item.pajak_sisa_hari !== null && item.pajak_sisa_hari <= 30
                                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                        : 'bg-emerald-50 text-emerald-700'
                                    }`}
                                  >
                                    Pajak: {item.status_pajak}
                                  </span>
                                </div>
                              )}
                              <div className="text-[10px] text-ink/60 font-medium mt-1 flex items-center gap-1">
                                {isMotor ? '🛵' : '🚗'} {item.jenis_kendaraan || (isMotor ? 'Sepeda Motor' : 'Mobil Dinas')}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                {item.foto_url || item.foto ? (
                                  <img
                                    src={item.foto_url || item.foto}
                                    alt={item.itemName}
                                    className="w-10 h-10 object-cover rounded-lg border border-slate-200 cursor-pointer shrink-0 shadow-xs hover:ring-2 hover:ring-navy/40 transition-all"
                                    onClick={() => setPreviewImageModal(item.foto_url || item.foto)}
                                    title="Klik untuk melihat foto fisik kendaraan"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-400 shrink-0">
                                    <Car size={16} />
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold text-ink text-sm">{item.itemName}</div>
                                  <div className="text-xs text-ink/70 mt-0.5">{item.merk_tipe || '-'}</div>
                                  <div className="text-[10px] text-ink/40 font-mono mt-0.5">
                                    {item.itemCode} • NUP: {item.nup || '0001'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[11px]">
                              <div><span className="text-ink/40">Rangka:</span> <strong className="text-ink/80">{item.no_rangka || '-'}</strong></div>
                              <div className="mt-0.5"><span className="text-ink/40">Mesin:</span> <strong className="text-ink/80">{item.no_mesin || '-'}</strong></div>
                            </td>
                            <td className="px-4 py-3.5 text-center font-mono">
                              <div className="text-xs font-semibold text-ink capitalize">{item.warna || 'Hitam'}</div>
                              <div className="text-[11px] text-ink/50">{item.tahunPerolehan}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1 text-[11px] text-navy font-semibold">
                                <MapPin size={12} className="text-navy shrink-0" />
                                <span>{item.lokasi_ruangan || 'Pool Gedung B'}</span>
                              </div>
                              <div className="text-[11px] text-ink/70 mt-0.5">{item.penanggung_jawab || 'Pengemudi Subbag RT'}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${meta.badge}`}>
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              {item.status_penggunaan === 'dipinjam' || item.status_penggunaan === 'dipinjam_wasrik' || item.status_penggunaan === 'dipinjam_kendaraan' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300">
                                  <Clock size={11} /> Dipinjam Wasrik
                                </span>
                              ) : item.status_penggunaan === 'dalam_pemeliharaan' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                  <Wrench size={11} /> Sedang Servis
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                                  ✓ Siap / Tersedia
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => setSelectedQrItem(item)}
                                className="p-1.5 rounded hover:bg-navy/10 text-navy transition-colors cursor-pointer"
                                title="Cetak Label QR Code Stiker BMN"
                              >
                                <QrIcon size={15} />
                              </button>
                              <button
                                onClick={() => handleOpenHistory(item)}
                                className="p-1.5 rounded hover:bg-slate-100 text-ink/50 hover:text-navy transition-colors cursor-pointer"
                                title="Lihat Riwayat & Histori Kendaraan"
                              >
                                <History size={15} />
                              </button>
                              {!isPimpinan && !isStaf && (
                                <button
                                  onClick={() => triggerEdit(item)}
                                  className="p-1.5 rounded hover:bg-gray-100 text-ink/50 hover:text-ink transition-colors cursor-pointer"
                                  title="Edit Kendaraan (Perlu Password)"
                                >
                                  <Pencil size={15} />
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  onClick={() => triggerDelete(item)}
                                  className="p-1.5 rounded hover:bg-red-50 text-ink/50 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Hapus Kendaraan (Perlu Password)"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              ) : (
                /* TABEL ASET UMUM / IT / MEBEL */
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-black/10 text-ink/60 uppercase tracking-wider font-semibold">
                      <th className="px-4 py-3 w-10 text-center">No</th>
                      <th className="px-4 py-3">Kode BMN &amp; NUP</th>
                      <th className="px-4 py-3">Nama Barang &amp; Merk/Tipe</th>
                      <th className="px-4 py-3">Unit Kerja &amp; Lokasi</th>
                      <th className="px-4 py-3">Penanggung Jawab</th>
                      <th className="px-4 py-3 w-16 text-center">Tahun</th>
                      <th className="px-4 py-3">Kondisi</th>
                      <th className="px-4 py-3">Status Penggunaan</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="text-center p-8 text-ink/40">
                          Tidak ada barang ditemukan sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      paginateList(filteredItems, currentPage, itemsPerPage).paginatedItems.map((item, index) => {
                        const meta = statusMeta[item.kondisi] || statusMeta.baik
                        const rowNo = (Math.min(Math.max(currentPage, 1), Math.max(1, Math.ceil(filteredItems.length / itemsPerPage))) - 1) * itemsPerPage + index + 1
                        return (
                          <tr key={item._id || item.id} className="hover:bg-gray-50/60 transition-colors">
                            <td className="px-4 py-3.5 text-center text-ink/40 font-mono">{rowNo}</td>
                            <td className="px-4 py-3.5">
                              <div className="font-mono font-bold text-navy text-xs">{item.itemCode}</div>
                              <div className="text-[10px] text-ink/50 font-mono">
                                NUP: <span className="font-bold text-ink">{item.nup || '0001'}</span>
                              </div>
                              {item.kode_bmn && (
                                <div className="text-[9px] text-ink/40 font-mono">SAKTI: {item.kode_bmn}</div>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                {item.foto_url || item.foto ? (
                                  <img
                                    src={item.foto_url || item.foto}
                                    alt={item.itemName}
                                    className="w-10 h-10 object-cover rounded-lg border border-slate-200 cursor-pointer shrink-0 shadow-xs hover:ring-2 hover:ring-navy/40 transition-all"
                                    onClick={() => setPreviewImageModal(item.foto_url || item.foto)}
                                    title="Klik untuk melihat foto fisik aset"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-400 shrink-0">
                                    <Camera size={16} />
                                  </div>
                                )}
                                <div>
                                  <div className="font-semibold text-ink text-sm">{item.itemName}</div>
                                  {item.merk_tipe && (
                                    <div className="text-xs text-ink/70 mt-0.5">{item.merk_tipe}</div>
                                  )}
                                  {item.nomor_seri && (
                                    <div className="text-[10px] text-ink/50 font-mono">SN: {item.nomor_seri}</div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-navy text-[11px]">{item.unit_kerja || 'Sekretariat Itjen'}</span>
                                {item.sifat_aset === 'bergerak' ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                    💻 Bergerak
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                    🏢 Terikat Ruang
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 text-[11px] text-ink/60 mt-0.5">
                                <MapPin size={11} className="text-ink/40 shrink-0" />
                                <span className={item.sifat_aset === 'bergerak' && (!item.lokasi_ruangan || item.lokasi_ruangan.includes('Mobile')) ? 'text-amber-800 font-medium' : ''}>
                                  {item.lokasi_ruangan || (item.sifat_aset === 'bergerak' ? 'Dibawa Pegawai (Mobile)' : 'Belum Ditentukan')}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="text-xs text-ink/90 font-semibold">{item.penanggung_jawab || '—'}</div>
                              {item.sifat_aset === 'bergerak' && item.penanggung_jawab && (
                                <div className="text-[10px] text-slate-400">Pegawai Pemegang</div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-center font-mono text-ink/70">{item.tahunPerolehan}</td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${meta.badge}`}>
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              {item.status_penggunaan === 'dipinjam' || item.status_penggunaan === 'dipinjam_wasrik' || item.status_penggunaan === 'dipinjam_kendaraan' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300">
                                  <Clock size={11} /> Dipinjam Wasrik
                                </span>
                              ) : item.status_penggunaan === 'dalam_pemeliharaan' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                  <Wrench size={11} /> Sedang Servis/Renovasi
                                </span>
                              ) : item.status_penggunaan === 'rusak_berat' ? (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                                  Usul Hapus
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Digunakan
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => setSelectedQrItem(item)}
                                className="p-1.5 rounded hover:bg-navy/10 text-navy transition-colors cursor-pointer"
                                title="Cetak Label QR Code Stiker BMN"
                              >
                                <QrIcon size={15} />
                              </button>

                              <button
                                onClick={() => handleOpenHistory(item)}
                                className="p-1.5 rounded hover:bg-slate-100 text-ink/50 hover:text-navy transition-colors cursor-pointer"
                                title="Lihat Riwayat & Histori Barang"
                              >
                                <History size={15} />
                              </button>

                              {isStaf && (
                                <button
                                  onClick={() => navigate('/pengajuan-servis')}
                                  className="p-1.5 rounded hover:bg-amber-50 text-ink/50 hover:text-amber-700 transition-colors cursor-pointer"
                                  title="Ajukan Servis / Perbaikan Barang Ini"
                                >
                                  <Wrench size={15} />
                                </button>
                              )}

                              {!isStaf && (
                                <button
                                  onClick={() => navigate('/pelacakan')}
                                  className="p-1.5 rounded hover:bg-blue-50 text-ink/50 hover:text-navy transition-colors cursor-pointer"
                                  title="Lacak & Mutasi Lokasi"
                                >
                                  <MapPin size={15} />
                                </button>
                              )}

                              {!isPimpinan && !isStaf && (
                                <button
                                  onClick={() => triggerEdit(item)}
                                  className="p-1.5 rounded hover:bg-gray-100 text-ink/50 hover:text-ink transition-colors cursor-pointer"
                                  title="Edit Data BMN (Perlu Password)"
                                >
                                  <Pencil size={15} />
                                </button>
                              )}

                              {isAdmin && (
                                <button
                                  onClick={() => triggerDelete(item)}
                                  className="p-1.5 rounded hover:bg-red-50 text-ink/50 hover:text-red-600 transition-colors cursor-pointer"
                                  title="Hapus Barang (Perlu Password)"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredItems.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              label="aset terdaftar"
            />
          </div>

          {/* STATUS SUMMARY CARDS */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white border border-black/10 rounded-xl p-4 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-sage-bg flex items-center justify-center shrink-0 text-sage font-bold">
                ✓
              </div>
              <div>
                <div className="text-xs text-ink/50">Aset Kondisi Baik</div>
                <div className="text-lg font-bold text-ink">{totalBaik}</div>
              </div>
            </div>
            <div className="bg-white border border-black/10 rounded-xl p-4 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-ochre-bg flex items-center justify-center shrink-0 text-ochre font-bold">
                !
              </div>
              <div>
                <div className="text-xs text-ink/50">Perlu Evaluasi</div>
                <div className="text-lg font-bold text-ink">{totalEvaluasi}</div>
              </div>
            </div>
            <div className="bg-white border border-black/10 rounded-xl p-4 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-rust-bg flex items-center justify-center shrink-0 text-rust font-bold">
                ✕
              </div>
              <div>
                <div className="text-xs text-ink/50">Perlu Perhatian / Rusak</div>
                <div className="text-lg font-bold text-ink">{totalPerhatian}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODAL FORM TAMBAH / EDIT BARANG (MODERN RESPONSIVE CARD STYLE) */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden my-auto transform transition-all">
            {/* MODAL HEADER */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-xs ${
                  activeTab === 'kendaraan' || form.jenis_kendaraan
                    ? 'bg-amber-100 text-amber-700 border border-amber-200'
                    : 'bg-navy/10 text-navy border border-navy/20'
                }`}>
                  {activeTab === 'kendaraan' || form.jenis_kendaraan ? <Car size={22} /> : <PackagePlus size={22} />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
                    <span>
                      {editingId
                        ? activeTab === 'kendaraan' || form.jenis_kendaraan
                          ? 'Edit Data Kendaraan Dinas Operasional'
                          : 'Edit Data Barang Milik Negara'
                        : activeTab === 'kendaraan'
                        ? 'Pendaftaran Kendaraan Dinas Baru'
                        : 'Pendaftaran Aset BMN Baru'}
                    </span>
                    {editingId && form.itemCode && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        {form.itemCode}
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Inspektorat Jenderal Kementerian Dalam Negeri • Sistem BMN
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                title="Tutup Modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* MODAL BODY */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
                {formError && (
                  <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 p-3.5 rounded-xl shadow-xs">
                    <AlertCircle size={16} className="text-red-500 shrink-0" />
                    <span className="font-medium">{formError}</span>
                  </div>
                )}

                {activeTab === 'kendaraan' || form.jenis_kendaraan ? (
                  /* ================= FORM KHUSUS KENDARAAN DINAS ================= */
                  <>
                    {/* BANNER PREVIEW PLAT NOMOR INTERAKTIF */}
                    <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-4 text-white shadow-md border border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="border-2 border-slate-400/60 bg-black/95 px-4 py-2 rounded-xl shadow-inner flex items-center gap-2.5 shrink-0">
                          <div className="w-2 h-2 rounded-full bg-slate-300" />
                          <span className="font-mono text-base sm:text-lg font-black tracking-widest text-white uppercase selection:bg-amber-500">
                            {form.nomor_polisi ? form.nomor_polisi : 'B 1234 DINAS'}
                          </span>
                          <div className="w-2 h-2 rounded-full bg-slate-300" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5 flex-wrap">
                            <span>{form.jenis_kendaraan || 'Kendaraan Dinas'}</span>
                            <span className="text-[10px] text-white/50">• {form.warna || 'Warna'}</span>
                            {form.tahunPerolehan && <span className="text-[10px] text-white/50">• Thn {form.tahunPerolehan}</span>}
                          </div>
                          <p className="text-[11px] text-slate-300 truncate max-w-xs sm:max-w-md">
                            {form.itemName || form.merk_tipe || 'Lengkapi formulir di bawah ini...'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded bg-white/10 text-slate-300 border border-white/10">
                          Itjen Kemendagri
                        </span>
                      </div>
                    </div>

                    {/* CARD 1: IDENTITAS ARMADA & DOKUMEN */}
                    <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-200">
                        <Car size={15} className="text-amber-600" />
                        <span>Identitas Armada &amp; Legalitas Dokumen</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Jenis Kendaraan */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Jenis Kendaraan <span className="text-red-500 font-bold">*</span>
                          </label>
                          <SearchableSelect
                            value={form.jenis_kendaraan || 'Sepeda Motor'}
                            onChange={(val) => {
                              const isMotor = val === 'Sepeda Motor'
                              const isJabatan = val === 'Mobil Jabatan'
                              const isBus = val === 'Minibus / Bus'
                              let defaultKode = '3.01.01.01.002'
                              if (isMotor) defaultKode = '3.02.01.01.002'
                              else if (isJabatan) defaultKode = '3.01.01.01.001'
                              else if (isBus) defaultKode = '3.01.01.02.001'

                              setForm({
                                ...form,
                                jenis_kendaraan: val,
                                kode_bmn: defaultKode,
                                kelengkapan_standar: isMotor
                                  ? ['STNK', 'Kunci Utama', 'Helm']
                                  : ['STNK', 'Kunci Utama', 'Kunci Cadangan', 'Ban Cadangan', 'Dongkrak', 'Tool Kit'],
                              })
                            }}
                            options={[
                              { value: 'Sepeda Motor', label: '🛵 Sepeda Motor' },
                              { value: 'Mobil Dinas Operasional', label: '🚗 Mobil Dinas Operasional' },
                              { value: 'Mobil Jabatan', label: '🚙 Mobil Jabatan' },
                              { value: 'Minibus / Bus', label: '🚌 Minibus / Bus' },
                            ]}
                            required
                          />
                        </div>

                        {/* Nomor Polisi (Plat) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nomor Polisi (Plat Dinas) <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.nomor_polisi}
                            onChange={(e) => setForm({ ...form, nomor_polisi: e.target.value.toUpperCase() })}
                            placeholder="Contoh: B 3240 PJQ"
                            required
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy font-bold uppercase tracking-wider"
                          />
                        </div>

                        {/* Merk & Tipe */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Merk &amp; Tipe Kendaraan <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.merk_tipe}
                            onChange={(e) => {
                              const val = e.target.value
                              setForm({
                                ...form,
                                merk_tipe: val,
                                itemName: form.itemName || `${form.jenis_kendaraan || 'Kendaraan'} ${val}`,
                              })
                            }}
                            placeholder="Contoh: Yamaha All New NMAX 155 B6H / Toyota Innova 2.0 V"
                            required
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy font-medium"
                          />
                        </div>

                        {/* Nama Armada BMN */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nama Armada BMN <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.itemName}
                            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                            placeholder="Contoh: Sepeda Motor Yamaha NMAX 155 (Operasional)"
                            required
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy font-medium"
                          />
                        </div>

                        {/* Jatuh Tempo Pajak Tahunan (PKB) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Jatuh Tempo Pajak Tahunan (PKB)
                          </label>
                          <Input
                            type="date"
                            value={form.jatuh_tempo_pajak_tahunan || ''}
                            onChange={(e) => setForm({ ...form, jatuh_tempo_pajak_tahunan: e.target.value })}
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Jatuh Tempo STNK (5 Tahunan) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Jatuh Tempo STNK (5 Tahunan)
                          </label>
                          <Input
                            type="date"
                            value={form.jatuh_tempo_stnk || ''}
                            onChange={(e) => setForm({ ...form, jatuh_tempo_stnk: e.target.value })}
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>
                      </div>
                    </div>

                    {/* CARD 2: SPESIFIKASI FISIK, MESIN & KELENGKAPAN */}
                    <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-200">
                        <Wrench size={15} className="text-navy" />
                        <span>Spesifikasi Fisik, Mesin &amp; Kelengkapan BAST</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Warna Kendaraan */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Warna Kendaraan <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.warna}
                            onChange={(e) => setForm({ ...form, warna: e.target.value })}
                            placeholder="Contoh: Hitam Metalik, Putih"
                            required
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Tahun Pembuatan / Perolehan */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Tahun Pembuatan / Perolehan <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            type="number"
                            min="1995"
                            max="2099"
                            value={form.tahunPerolehan}
                            onChange={(e) => setForm({ ...form, tahunPerolehan: e.target.value })}
                            required
                            placeholder="Contoh: 2023"
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy font-mono"
                          />
                        </div>

                        {/* Nomor Rangka (VIN) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nomor Rangka (VIN)
                          </label>
                          <Input
                            value={form.no_rangka}
                            onChange={(e) => setForm({ ...form, no_rangka: e.target.value.toUpperCase(), nomor_seri: e.target.value.toUpperCase() })}
                            placeholder="Nomor Rangka Mesin (VIN)"
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy uppercase"
                          />
                        </div>

                        {/* Nomor Mesin */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nomor Mesin
                          </label>
                          <Input
                            value={form.no_mesin}
                            onChange={(e) => setForm({ ...form, no_mesin: e.target.value.toUpperCase() })}
                            placeholder="Nomor Seri Mesin"
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy uppercase"
                          />
                        </div>

                        {/* Kelengkapan Standar Armada (Checklist BAST) */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kelengkapan Standar Armada (Checklist BAST)
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-white border border-slate-200 rounded-xl">
                            {[
                              'STNK',
                              'Kunci Utama',
                              'Kunci Cadangan',
                              'Helm',
                              'Ban Cadangan',
                              'Dongkrak',
                              'Tool Kit',
                              'Kartu BBM / e-Toll',
                            ].map((itemKel) => {
                              const current = Array.isArray(form.kelengkapan_standar) ? form.kelengkapan_standar : []
                              const checked = current.includes(itemKel)
                              return (
                                <button
                                  key={itemKel}
                                  type="button"
                                  onClick={() => {
                                    if (checked) {
                                      setForm({ ...form, kelengkapan_standar: current.filter((x) => x !== itemKel) })
                                    } else {
                                      setForm({ ...form, kelengkapan_standar: [...current, itemKel] })
                                    }
                                  }}
                                  className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                                    checked
                                      ? 'border-navy bg-navy/5 text-navy font-semibold shadow-2xs'
                                      : 'border-slate-200 hover:border-slate-300 text-slate-600 bg-slate-50/50'
                                  }`}
                                >
                                  <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] font-bold ${
                                    checked ? 'bg-navy text-white' : 'border border-slate-300 bg-white'
                                  }`}>
                                    {checked ? '✓' : ''}
                                  </div>
                                  <span className="text-[11px] truncate">{itemKel}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        {/* Foto Fisik Kendaraan */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Foto Fisik Armada Kendaraan
                          </label>
                          {fotoPreview ? (
                            <div className="relative inline-flex items-center gap-4 p-3 bg-white border border-slate-200 rounded-xl shadow-2xs">
                              <img
                                src={fotoPreview}
                                alt="Preview Kendaraan"
                                className="w-40 h-28 object-cover rounded-lg border border-slate-200"
                              />
                              <div className="space-y-2">
                                <p className="text-xs font-semibold text-slate-800">Foto Armada Terpilih</p>
                                <p className="text-[11px] text-slate-500">Tersimpan dalam format terkompresi</p>
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageModal(fotoPreview)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                  >
                                    <ZoomIn size={13} /> Perbesar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleRemoveFoto}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} /> Hapus Foto
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <label className="border-2 border-dashed border-slate-300 hover:border-navy rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors bg-white hover:bg-slate-50/80">
                              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-2">
                                <Camera size={20} />
                              </div>
                              <span className="text-xs font-semibold text-slate-700">Pilih atau Unggah Foto Armada</span>
                              <span className="text-[11px] text-slate-400 mt-0.5">Format JPG, PNG, WEBP (Maksimal 5MB)</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFotoChange}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* CARD 3: KODEFIKASI SAKTI & PENEMPATAN POOL */}
                    <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-200">
                        <Building2 size={15} className="text-navy" />
                        <span>Kodefikasi SAKTI Kemenkeu, Nilai &amp; Penempatan Pool</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Kode SAKTI & NUP */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kode Akun SAKTI &amp; NUP <span className="text-red-500 font-bold">*</span>
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              value={form.kode_bmn}
                              onChange={(e) => setForm({ ...form, kode_bmn: e.target.value })}
                              placeholder="3.02.01.01.002"
                              required
                              className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                              title="Kode Akun Standar SAKTI Kemenkeu"
                            />
                            <Input
                              value={form.nup}
                              onChange={(e) => setForm({ ...form, nup: e.target.value })}
                              placeholder="0001"
                              required
                              className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                              title="Nomor Urut Pendaftaran (NUP)"
                            />
                          </div>
                        </div>

                        {/* Kodefikasi Internal */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kodefikasi Internal BMN <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.itemCode}
                            onChange={(e) => setForm({ ...form, itemCode: e.target.value })}
                            placeholder="BMN-ITJ-2024-MTR01"
                            required
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Nilai Perolehan (Rp) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nilai Perolehan (Rp) <span className="text-red-500 font-bold">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">Rp</span>
                            <Input
                              type="number"
                              placeholder="0"
                              value={form.nilaiPerolehan}
                              onChange={(e) => setForm({ ...form, nilaiPerolehan: e.target.value })}
                              required
                              className="bg-white text-xs h-9.5 pl-9 border-slate-300 focus:border-navy font-mono"
                            />
                          </div>
                          {Number(form.nilaiPerolehan) > 0 && (
                            <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                              {formatRupiah(form.nilaiPerolehan)}
                            </p>
                          )}
                        </div>

                        {/* Unit Kerja Pengampu */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Unit Kerja Pengampu <span className="text-red-500 font-bold">*</span>
                          </label>
                          <SearchableSelect
                            value={form.unit_kerja}
                            onChange={(val) => setForm({ ...form, unit_kerja: val })}
                            options={UNIT_KERJA_OPTIONS.filter((u) => u !== 'Semua Unit Kerja').map((u) => ({
                              value: u,
                              label: u,
                            }))}
                            placeholder="Pilih Unit Kerja Pengampu..."
                            required
                          />
                        </div>

                        {/* Lokasi Pool Parkir */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Lokasi Pool Parkir <span className="text-red-500 font-bold">*</span>
                          </label>
                          <SearchableSelect
                            value={form.lokasi_ruangan}
                            onChange={(val) => setForm({ ...form, lokasi_ruangan: val })}
                            options={[
                              { value: 'Pool Kendaraan Dinas Gedung B', label: '🚗 Pool Kendaraan Dinas Gedung B' },
                              { value: 'Garasi Subbag Rumah Tangga', label: '🏢 Garasi Subbag Rumah Tangga' },
                              { value: 'Parkir Khusus Pimpinan Lt. 1', label: '🅿️ Parkir Khusus Pimpinan Lt. 1' },
                              { value: 'Pool Kendaraan Inspektorat Wilayah', label: '🚗 Pool Kendaraan Inspektorat Wilayah' },
                              { value: 'Area Parkir Luar Barat', label: '🅿️ Area Parkir Luar Barat' },
                            ]}
                            placeholder="Pilih Lokasi Pool..."
                            required
                          />
                        </div>

                        {/* Penanggung Jawab / Driver */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Penanggung Jawab / Pengemudi (Driver)
                          </label>
                          <SearchableSelect
                            value={form.penanggung_jawab}
                            onChange={(val) => setForm({ ...form, penanggung_jawab: val })}
                            options={userList}
                            placeholder="Pilih pegawai atau ketik nama driver..."
                            isCreatable={true}
                            formatCreateLabel={(inputValue) => `Gunakan nama manual: "${inputValue}"`}
                          />
                        </div>

                        {/* Kondisi Kendaraan & Status Operasional */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kondisi Fisik &amp; Status Operasional
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <SearchableSelect
                              value={form.kondisi}
                              onChange={(val) => setForm({ ...form, kondisi: val })}
                              options={[
                                { value: 'baik', label: '🟢 Baik (Siap Operasional)' },
                                { value: 'evaluasi', label: '🟡 Evaluasi (Perlu Servis)' },
                                { value: 'perhatian', label: '🔴 Perhatian (Rusak Berat)' },
                              ]}
                              placeholder="Kondisi Fisik"
                            />
                            <SearchableSelect
                              value={form.status_penggunaan}
                              onChange={(val) => setForm({ ...form, status_penggunaan: val })}
                              options={[
                                { value: 'tersedia', label: '✓ Tersedia di Pool' },
                                { value: 'digunakan', label: 'Digunakan Operasional' },
                                { value: 'dalam_pemeliharaan', label: 'Dalam Pemeliharaan / Servis' },
                                { value: 'dipinjam_wasrik', label: 'Dipinjam Wasrik' },
                              ]}
                              placeholder="Status Operasional"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  /* ================= FORM STANDAR ASET UMUM / IT / MEBEL ================= */
                  <>
                    {/* CARD 1: IDENTITAS & KODEFIKASI */}
                    <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-200">
                        <PackagePlus size={15} className="text-navy" />
                        <span>Identitas &amp; Spesifikasi Barang BMN</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Kodefikasi Internal */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kodefikasi Internal <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.itemCode}
                            onChange={(e) => setForm({ ...form, itemCode: e.target.value })}
                            placeholder="BMN-ITJ-2024-LTP01"
                            required
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* NUP */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            NUP (Nomor Urut Pendaftaran) <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.nup}
                            onChange={(e) => setForm({ ...form, nup: e.target.value })}
                            placeholder="0001"
                            required
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Kode Akun SAKTI */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kode Akun SAKTI Kemenkeu
                          </label>
                          <Input
                            value={form.kode_bmn}
                            onChange={(e) => setForm({ ...form, kode_bmn: e.target.value })}
                            placeholder="3.05.01.04.001"
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Kategori BMN */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kategori BMN <span className="text-red-500 font-bold">*</span>
                          </label>
                          <SearchableSelect
                            value={form.kategoriItem}
                            onChange={(val) => setForm({ ...form, kategoriItem: val })}
                            options={kategoriList.map((k) => ({
                              value: k._id || k.id,
                              label: k.kategoriItemName,
                            }))}
                            placeholder="Pilih kategori BMN..."
                            required
                          />
                        </div>

                        {/* Nama Barang */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nama Barang / Jenis Aset <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            value={form.itemName}
                            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                            placeholder="Contoh: Laptop Auditor Lenovo ThinkPad T14s"
                            required
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy font-medium"
                          />
                        </div>

                        {/* Merk / Tipe */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Merk / Spesifikasi Tipe
                          </label>
                          <Input
                            value={form.merk_tipe}
                            onChange={(e) => setForm({ ...form, merk_tipe: e.target.value })}
                            placeholder="Contoh: ThinkPad T14s Gen 3 Core i7-1260P"
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Nomor Seri */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nomor Seri (Serial Number - SN)
                          </label>
                          <Input
                            value={form.nomor_seri}
                            onChange={(e) => setForm({ ...form, nomor_seri: e.target.value })}
                            placeholder="Contoh: PF48291X"
                            className="bg-white font-mono text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Foto Fisik Aset */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Foto Fisik Aset BMN
                          </label>
                          {fotoPreview ? (
                            <div className="relative inline-flex items-center gap-4 p-3 bg-white border border-slate-200 rounded-xl shadow-2xs">
                              <img
                                src={fotoPreview}
                                alt="Preview Foto Aset"
                                className="w-40 h-28 object-cover rounded-lg border border-slate-200"
                              />
                              <div className="space-y-2">
                                <p className="text-xs font-semibold text-slate-800">Foto Aset Terpilih</p>
                                <p className="text-[11px] text-slate-500">Tersimpan dalam database</p>
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewImageModal(fotoPreview)}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                  >
                                    <ZoomIn size={13} /> Perbesar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleRemoveFoto}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} /> Hapus Foto
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <label className="border-2 border-dashed border-slate-300 hover:border-navy rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors bg-white hover:bg-slate-50/80">
                              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-2">
                                <Camera size={20} />
                              </div>
                              <span className="text-xs font-semibold text-slate-700">Pilih atau Unggah Foto Fisik Aset</span>
                              <span className="text-[11px] text-slate-400 mt-0.5">Format JPG, PNG, WEBP (Maksimal 5MB)</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFotoChange}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* CARD 2: PENEMPATAN, NILAI & KONDISI */}
                    <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4.5 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-200">
                        <Building2 size={15} className="text-navy" />
                        <span>Lokasi Penempatan, Nilai &amp; Kondisi Aset</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Tahun Perolehan */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Tahun Perolehan <span className="text-red-500 font-bold">*</span>
                          </label>
                          <Input
                            type="number"
                            min="1990"
                            max="2099"
                            value={form.tahunPerolehan}
                            onChange={(e) => setForm({ ...form, tahunPerolehan: e.target.value })}
                            required
                            className="bg-white text-xs h-9.5 border-slate-300 focus:border-navy"
                          />
                        </div>

                        {/* Nilai Perolehan (Rp) */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Nilai Perolehan (Rp) <span className="text-red-500 font-bold">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">Rp</span>
                            <Input
                              type="number"
                              placeholder="0"
                              value={form.nilaiPerolehan}
                              onChange={(e) => setForm({ ...form, nilaiPerolehan: e.target.value })}
                              required
                              className="bg-white text-xs h-9.5 pl-9 border-slate-300 focus:border-navy font-mono"
                            />
                          </div>
                          {Number(form.nilaiPerolehan) > 0 && (
                            <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                              {formatRupiah(form.nilaiPerolehan)}
                            </p>
                          )}
                        </div>

                        {/* Unit Kerja */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Unit Kerja Itjen <span className="text-red-500 font-bold">*</span>
                          </label>
                          <SearchableSelect
                            value={form.unit_kerja}
                            onChange={(val) => setForm({ ...form, unit_kerja: val })}
                            options={UNIT_KERJA_OPTIONS.filter((u) => u !== 'Semua Unit Kerja').map((u) => ({
                              value: u,
                              label: u,
                            }))}
                            placeholder="Pilih Unit Kerja..."
                            required
                          />
                        </div>

                        {/* Sifat Karakteristik Aset */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Sifat / Penempatan Aset <span className="text-red-500 font-bold">*</span>
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  sifat_aset: 'terikat_ruangan',
                                  lokasi_ruangan: form.lokasi_ruangan === 'Dibawa Pegawai (Mobile)' ? RUANGAN_GEDUNG_ITJEN[0] : form.lokasi_ruangan,
                                })
                              }}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                form.sifat_aset !== 'bergerak'
                                  ? 'border-navy bg-navy/5 ring-1 ring-navy shadow-xs'
                                  : 'border-slate-200 hover:border-slate-300 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 font-bold text-xs text-navy">
                                <span>🏢</span> Terikat Ruangan (Stasioner)
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                Aset tetap di ruangan (Mebel, AC, Meja, Lemari). Masuk lembar KIR ruangan.
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setForm({
                                  ...form,
                                  sifat_aset: 'bergerak',
                                  lokasi_ruangan: form.lokasi_ruangan && form.lokasi_ruangan !== RUANGAN_GEDUNG_ITJEN[0] ? form.lokasi_ruangan : 'Dibawa Pegawai (Mobile)',
                                })
                              }}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                form.sifat_aset === 'bergerak'
                                  ? 'border-navy bg-navy/5 ring-1 ring-navy shadow-xs'
                                  : 'border-slate-200 hover:border-slate-300 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 font-bold text-xs text-navy">
                                <span>💻</span> Aset Bergerak (Mobile Pegawai)
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                Aset dibawa pegawai (Laptop, Tablet, Kamera). Tidak terikat satu ruangan fisik.
                              </p>
                            </button>
                          </div>
                        </div>

                        {/* Lokasi Ruangan */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {form.sifat_aset === 'bergerak' ? 'Status Lokasi / Basecamp' : 'Pilihan Ruangan Gedung'} <span className="text-red-500 font-bold">*</span>
                          </label>
                          {form.sifat_aset === 'bergerak' ? (
                            <SearchableSelect
                              value={form.lokasi_ruangan}
                              onChange={(val) => setForm({ ...form, lokasi_ruangan: val })}
                              options={[
                                { value: 'Dibawa Pegawai (Mobile)', label: '🏃 Dibawa Pegawai (Mobile / WFH / Dinas Luar)' },
                                ...RUANGAN_GEDUNG_ITJEN.map((r) => ({
                                  value: r,
                                  label: `🏢 ${r} (Disimpan di Kantor)`,
                                })),
                              ]}
                              placeholder="Pilih lokasi atau Dibawa Pegawai..."
                              isCreatable={true}
                              formatCreateLabel={(v) => `Gunakan lokasi: "${v}"`}
                            />
                          ) : (
                            <SearchableSelect
                              value={form.lokasi_ruangan}
                              onChange={(val) => setForm({ ...form, lokasi_ruangan: val })}
                              options={RUANGAN_GEDUNG_ITJEN.map((r) => ({
                                value: r,
                                label: r,
                              }))}
                              placeholder="Pilih Ruangan..."
                              required
                            />
                          )}
                        </div>

                        {/* Kondisi & Status Penggunaan */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Kondisi Fisik &amp; Status Penggunaan
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <SearchableSelect
                              value={form.kondisi}
                              onChange={(val) => setForm({ ...form, kondisi: val })}
                              options={[
                                { value: 'baik', label: '🟢 Baik (Siap Operasional)' },
                                { value: 'evaluasi', label: '🟡 Evaluasi (Perlu Servis)' },
                                { value: 'perhatian', label: '🔴 Perhatian (Kritis)' },
                              ]}
                              placeholder="Pilih Kondisi..."
                            />
                            <SearchableSelect
                              value={form.status_penggunaan}
                              onChange={(val) => setForm({ ...form, status_penggunaan: val })}
                              options={[
                                { value: 'digunakan', label: 'Digunakan' },
                                { value: 'dalam_pemeliharaan', label: 'Dalam Pemeliharaan / Servis' },
                                { value: 'dipinjam_wasrik', label: 'Dipinjam Wasrik' },
                                { value: 'rusak_berat', label: 'Rusak Berat (Usul Hapus)' },
                              ]}
                              placeholder="Pilih Status Penggunaan..."
                            />
                          </div>
                        </div>

                        {/* Penanggung Jawab / Pegawai Pemegang */}
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {form.sifat_aset === 'bergerak' ? (
                              <span>Pegawai Pemegang Aset <span className="text-red-500 font-bold">*</span></span>
                            ) : (
                              <span>Penanggung Jawab (PJ) Ruangan</span>
                            )}
                          </label>
                          <SearchableSelect
                            value={form.penanggung_jawab}
                            onChange={(val) => setForm({ ...form, penanggung_jawab: val })}
                            options={userList}
                            placeholder={
                              form.sifat_aset === 'bergerak'
                                ? 'Pilih pegawai pemegang laptop atau ketik nama...'
                                : 'Pilih PJ ruangan atau ketik nama...'
                            }
                            isCreatable={true}
                            formatCreateLabel={(inputValue) => `Gunakan nama manual: "${inputValue}"`}
                            required={form.sifat_aset === 'bergerak'}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* MODAL FOOTER */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-1">
                  <span className="text-red-500 font-bold">*</span>
                  <span>Kolom bertanda bintang wajib diisi</span>
                </div>
                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                    className="text-xs h-9.5 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-800 rounded-xl cursor-pointer font-medium"
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-navy hover:bg-navy-light text-white text-xs h-9.5 px-6 rounded-xl shadow-xs flex items-center gap-2 font-semibold transition-all cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={15} />
                        <span>{editingId ? 'Simpan Perubahan' : activeTab === 'kendaraan' ? 'Simpan Kendaraan' : 'Simpan Aset'}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL QR CODE LABEL PRINT */}
      {selectedQrItem && (
        <QRCodeModal item={selectedQrItem} onClose={() => setSelectedQrItem(null)} />
      )}

      {/* MODAL SCANNER KAMERA QR CODE */}
      <QRScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={handleScanFound}
      />

      {/* MODAL IMPORT EXCEL / SAKTI */}
      <ImportExcelModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={fetchAll}
        activeTab={activeTab}
        kategoriList={kategoriList}
      />

      {/* MODAL VERIFIKASI KEAMANAN (PASSWORD SEBELUM EDIT / HAPUS) */}
      {securityModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className={`p-5 flex items-start gap-4 ${securityModal.type === 'delete' ? 'bg-red-50/70 border-b border-red-100' : 'bg-navy/5 border-b border-navy/10'}`}>
              <div className={`p-2.5 rounded-xl shrink-0 ${securityModal.type === 'delete' ? 'bg-red-100 text-red-600' : 'bg-navy/10 text-navy'}`}>
                <Lock size={22} />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-ink">
                  {securityModal.type === 'delete' ? 'Verifikasi Hapus Aset BMN' : 'Verifikasi Edit Data BMN'}
                </h3>
                <p className="text-xs text-ink/60 mt-1 leading-relaxed">
                  Untuk menjaga integritas dan keamanan inventaris negara, silakan masukkan password akun Anda untuk melanjutkan:
                </p>
                <div className="mt-2.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-ink">
                  <div className="font-semibold">{securityModal.item?.itemName}</div>
                  <div className="text-[10px] text-ink/50 font-mono mt-0.5">
                    {securityModal.item?.itemCode} • NUP: {securityModal.item?.nup || '0001'}
                    {securityModal.item?.nomor_polisi ? ` • Plat: ${securityModal.item?.nomor_polisi}` : ''}
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleVerifyPasswordSubmit} className="p-5 space-y-4">
              <div>
                <Label className="text-xs font-semibold text-ink mb-1.5 block">
                  Password Akun Anda <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    type={showSecurityPassword ? 'text' : 'password'}
                    autoFocus
                    value={securityPassword}
                    onChange={(e) => {
                      setSecurityPassword(e.target.value)
                      setSecurityError('')
                    }}
                    placeholder="Masukkan password akun Anda..."
                    className="text-xs pr-10 border-slate-300 focus:border-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecurityPassword(!showSecurityPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showSecurityPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {securityError && (
                  <p className="text-[11px] text-red-600 font-medium mt-1.5 flex items-center gap-1">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{securityError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSecurityModal(null)
                    setSecurityPassword('')
                    setSecurityError('')
                  }}
                  className="text-xs h-9 px-4 cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={securityLoading || !securityPassword.trim()}
                  className={`text-xs h-9 px-5 text-white cursor-pointer ${securityModal.type === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-navy hover:bg-navy-light'}`}
                >
                  {securityLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound size={14} />
                      <span>Verifikasi &amp; Lanjutkan</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RIWAYAT / HISTORI ASET BMN */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white/10 text-amber-400">
                  <History size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight">
                    Riwayat &amp; Histori Perjalanan Aset BMN
                  </h2>
                  <p className="text-xs text-slate-300">
                    Pelacakan mutasi ruangan, penanggung jawab/pemegang, peminjaman wasrik, dan pemeliharaan
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHistoryModalItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Konten Scrollable */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-ink">
              {/* Ringkasan Aset & Posisi Terkini */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    {historyModalItem.foto_url || historyModalItem.foto ? (
                      <img
                        src={historyModalItem.foto_url || historyModalItem.foto}
                        alt={historyModalItem.itemName}
                        className="w-14 h-14 object-cover rounded-lg border border-slate-300 cursor-pointer shrink-0 shadow-xs hover:ring-2 hover:ring-navy/40"
                        onClick={() => setPreviewImageModal(historyModalItem.foto_url || historyModalItem.foto)}
                        title="Klik untuk memperbesar foto"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                        {historyModalItem.jenis_kendaraan || historyModalItem.nomor_polisi ? <Car size={22} /> : <Camera size={22} />}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-base text-ink">{historyModalItem.itemName}</h3>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-ink/70 flex-wrap">
                        <span className="font-mono font-bold text-navy">{historyModalItem.itemCode}</span>
                        <span>•</span>
                        <span>NUP: <strong>{historyModalItem.nup || '0001'}</strong></span>
                        {historyModalItem.kode_bmn && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-ink/50">SAKTI: {historyModalItem.kode_bmn}</span>
                          </>
                        )}
                        {historyModalItem.nomor_polisi && (
                          <>
                            <span>•</span>
                            <span className="font-mono font-bold text-navy bg-navy/5 px-1.5 py-0.5 rounded">Plat: {historyModalItem.nomor_polisi}</span>
                          </>
                        )}
                      </div>
                      {historyModalItem.merk_tipe && (
                        <div className="text-xs text-ink/60 mt-0.5">{historyModalItem.merk_tipe}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${statusMeta[historyModalItem.kondisi]?.badge || 'bg-slate-100 text-slate-700'}`}>
                      Kondisi: {historyModalItem.kondisi || 'Baik'}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 capitalize">
                      Status: {historyModalItem.status_penggunaan?.replace(/_/g, ' ') || 'Digunakan'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                    <span className="text-[11px] text-ink/50 flex items-center gap-1 font-medium">
                      <User size={13} className="text-navy" /> Penanggung Jawab Saat Ini:
                    </span>
                    <p className="font-bold text-ink mt-0.5">{historyModalItem.penanggung_jawab || 'Belum Ditentukan'}</p>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                    <span className="text-[11px] text-ink/50 flex items-center gap-1 font-medium">
                      <MapPin size={13} className="text-navy" /> Lokasi / Ruangan Saat Ini:
                    </span>
                    <p className="font-bold text-ink mt-0.5">{historyModalItem.lokasi_ruangan || '—'}</p>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200/80">
                    <span className="text-[11px] text-ink/50 flex items-center gap-1 font-medium">
                      <Building2 size={13} className="text-navy" /> Unit Kerja Pengampu:
                    </span>
                    <p className="font-bold text-ink mt-0.5">{historyModalItem.unit_kerja || 'Sekretariat Itjen'}</p>
                  </div>
                </div>
              </div>

              {historyLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-ink/40 gap-3">
                  <span className="w-6 h-6 border-2 border-navy/30 border-t-navy rounded-full animate-spin" />
                  <span className="text-xs">Memuat seluruh rekaman mutasi dan riwayat barang...</span>
                </div>
              ) : (() => {
                const mutasiHistory = historyModalItem.mutasi_lokasis || historyModalItem.mutasiLokasis || []
                const wasrikHistory = historyModalItem.peminjaman_wasriks || historyModalItem.peminjamanWasriks || []
                const servisHistory = historyModalItem.pengajuan_servises || historyModalItem.pengajuanServises || []

                return (
                <div className="space-y-6">
                  {/* 1. Riwayat Mutasi Ruangan */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <MapPin size={14} className="text-navy" />
                        Riwayat Mutasi &amp; Pemindahan Ruangan ({mutasiHistory.length})
                      </h4>
                    </div>

                    {mutasiHistory.length === 0 ? (
                      <div className="p-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center text-xs text-ink/40">
                        Belum ada catatan mutasi ruangan untuk aset ini.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {mutasiHistory.map((m, idx) => {
                          const isApproved = m.status_approval === 'disetujui' || m.status_approval === 'approved'
                          const isRejected = m.status_approval === 'ditolak' || m.status_approval === 'rejected'
                          return (
                          <div key={m.id || idx} className="p-3.5 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors text-xs space-y-2">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold text-navy bg-navy/5 px-2 py-0.5 rounded">
                                  {m.tanggal_mutasi ? new Date(m.tanggal_mutasi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                </span>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                                  isApproved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                  isRejected ? 'bg-red-50 text-red-700 border border-red-200' :
                                  'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                  {isApproved ? 'Disetujui' : isRejected ? 'Ditolak' : 'Menunggu Approval'}
                                </span>
                              </div>
                              {m.approved_by && (
                                <span className="text-[10px] text-ink/50">Disetujui oleh: {m.approved_by}</span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-ink font-semibold flex-wrap">
                              <span className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[11px]">{m.lokasi_asal || 'Lokasi Awal'}</span>
                              <ArrowRight size={13} className="text-slate-400 shrink-0" />
                              <span className="px-2 py-1 rounded bg-blue-50 text-navy text-[11px]">{m.lokasi_tujuan}</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-ink/70 pt-1 border-t border-slate-100">
                              <div>
                                <span className="text-ink/40">Penanggung Jawab:</span> <strong className="text-ink">{m.penanggung_jawab || '—'}</strong>
                              </div>
                              {m.keterangan && (
                                <div>
                                  <span className="text-ink/40">Alasan/Keterangan:</span> <span>{m.keterangan}</span>
                                </div>
                              )}
                            </div>

                            {m.foto_fisik_url && (
                              <div className="pt-2 flex items-center gap-2">
                                <span className="text-[10px] text-ink/50">Bukti Fisik:</span>
                                <img
                                  src={m.foto_fisik_url}
                                  alt="Bukti Serah Terima"
                                  className="w-12 h-12 object-cover rounded border border-slate-200 cursor-pointer shadow-xs hover:ring-2 hover:ring-navy/30"
                                  onClick={() => setPreviewImageModal(m.foto_fisik_url)}
                                  title="Klik untuk memperbesar"
                                />
                              </div>
                            )}
                          </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* 2. Riwayat Peminjaman Wasrik */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <Clock size={14} className="text-navy" />
                        Riwayat Peminjaman Wasrik / Operasional ({wasrikHistory.length})
                      </h4>
                    </div>

                    {wasrikHistory.length === 0 ? (
                      <div className="p-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center text-xs text-ink/40">
                        Belum ada catatan peminjaman wasrik untuk aset ini.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {wasrikHistory.map((p, idx) => (
                          <div key={p.id || idx} className="p-3.5 bg-white border border-slate-200 rounded-xl text-xs space-y-2">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-ink">{p.nama_peminjam}</span>
                                {p.nip_peminjam && <span className="text-[10px] text-ink/40 font-mono">({p.nip_peminjam})</span>}
                              </div>
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                                p.status === 'kembali' || p.status === 'selesai' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                p.status === 'dipinjam' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                p.status === 'ditolak' ? 'bg-red-50 text-red-700 border border-red-200' :
                                'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {p.status === 'kembali' ? 'Selesai / Kembali' : p.status || 'Aktif'}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-ink/70">
                              <div>
                                <span className="text-ink/40">No Surat Tugas:</span> <strong className="text-ink font-mono">{p.no_surat_tugas || '—'}</strong>
                              </div>
                              <div>
                                <span className="text-ink/40">Tujuan Wilayah:</span> <span className="font-semibold text-navy">{p.tujuan_wilayah || '—'}</span>
                              </div>
                              <div className="sm:col-span-2 text-ink/60 flex items-center justify-between flex-wrap gap-2">
                                <div>
                                  <span className="text-ink/40">Periode:</span>{' '}
                                  <span className="font-semibold text-ink">
                                    {p.tanggal_berangkat ? new Date(p.tanggal_berangkat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '—'} s.d.{' '}
                                    {p.tanggal_kembali ? new Date(p.tanggal_kembali).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                  </span>
                                </div>
                                {(() => {
                                  const sisa = getSisaHariInfo(p.tanggal_kembali, p.status)
                                  if (!sisa) return null
                                  return (
                                    <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border ${sisa.badgeClass}`}>
                                      {sisa.diffDays !== null && sisa.diffDays <= 1 ? (
                                        <AlertCircle size={10} className="shrink-0" />
                                      ) : (
                                        <Clock size={10} className="shrink-0" />
                                      )}
                                      <span>{sisa.label}</span>
                                    </span>
                                  )
                                })()}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3. Riwayat Servis & Perbaikan */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <Wrench size={14} className="text-navy" />
                        Riwayat Perbaikan &amp; Servis ({servisHistory.length})
                      </h4>
                    </div>

                    {servisHistory.length === 0 ? (
                      <div className="p-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center text-xs text-ink/40">
                        Belum ada catatan servis/perbaikan untuk aset ini.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {servisHistory.map((s, idx) => (
                          <div key={s.id || idx} className="p-3.5 bg-white border border-slate-200 rounded-xl text-xs space-y-1.5">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <span className="font-semibold text-ink">{(s.kategori_servis || 'Servis BMN').replace(/_/g, ' ')}</span>
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                                s.status === 'selesai' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                s.status === 'disetujui_pimpinan' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                'bg-slate-100 text-slate-700'
                              }`}>
                                {(s.status || '').replace(/_/g, ' ')}
                              </span>
                            </div>
                            <p className="text-[11px] text-ink/70">{s.deskripsi_kerusakan}</p>
                            <div className="flex items-center justify-between text-[11px] text-ink/50 pt-1 border-t border-slate-100">
                              <span>Pemohon: {s.nama_pemohon}</span>
                              {s.estimasi_biaya > 0 && <span className="font-mono font-semibold text-emerald-700">{formatRupiah(s.estimasi_biaya)}</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                )
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <Button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="bg-navy hover:bg-navy-light text-white text-xs h-9 px-5 rounded-lg cursor-pointer"
              >
                Tutup Riwayat
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX FOTO */}
      {previewImageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in"
          onClick={() => setPreviewImageModal(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] bg-transparent" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewImageModal(null)}
              className="absolute -top-10 right-0 p-1.5 rounded-full bg-white/20 hover:bg-white/40 text-white transition-colors cursor-pointer"
              title="Tutup Preview"
            >
              <X size={20} />
            </button>
            <img
              src={previewImageModal}
              alt="Foto Aset BMN"
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </Layout>
  )
}

export default Barang