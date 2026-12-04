import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import SearchableSelect from '@/components/ui/SearchableSelect'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import {
  Plus,
  Trash2,
  MapPin,
  ArrowRight,
  Search,
  Building2,
  UserCheck,
  Calendar,
  X,
  AlertCircle,
  Printer,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Download,
  Laptop,
  Car,
  Boxes,
  Camera,
  Image,
  Eye,
  Filter,
  RotateCcw,
} from 'lucide-react'
import { API_BASE_URL } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { showAlert, showToast } from '../lib/alerts'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import { RUANGAN_GEDUNG_ITJEN } from '../lib/constants'

const MUTASI_API = `${API_BASE_URL}/mutasi-lokasi`
const ITEM_API = `${API_BASE_URL}/item`
const USERS_API = `${API_BASE_URL}/users`
const PEGAWAI_API = `${API_BASE_URL}/pegawai`

/** Helper untuk mengekstrak Kode Ruangan (contoh: L01.08.01) dan Nama Ruangan */
export function parseRoomCodeAndName(roomStr) {
  if (!roomStr) return { code: '-', name: 'Belum Ditentukan' }
  const trimmed = String(roomStr).trim()
  if (trimmed.includes(' - ')) {
    const parts = trimmed.split(' - ')
    const code = parts[0].trim()
    const name = parts.slice(1).join(' - ').trim()
    return { code, name }
  }
  const match = trimmed.match(/^([A-Z0-9.]+)\s+(.*)$/)
  if (match && (match[1].startsWith('L01') || match[1].startsWith('01'))) {
    return { code: match[1], name: match[2] }
  }
  return { code: trimmed, name: trimmed }
}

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

/** Helper parsing tag jenis mutasi & kelengkapan dari kolom keterangan DB */
export function parseMutasiKeterangan(rawKeterangan = '') {
  let jenisMutasi = null
  let kelengkapan = null
  let cleanKeterangan = rawKeterangan || ''

  if (cleanKeterangan.includes('[PENGEMBALIAN]')) {
    jenisMutasi = 'pengembalian'
    cleanKeterangan = cleanKeterangan.replace('[PENGEMBALIAN]', '')
  } else if (cleanKeterangan.includes('[PENYERAHAN]')) {
    jenisMutasi = 'penyerahan'
    cleanKeterangan = cleanKeterangan.replace('[PENYERAHAN]', '')
  } else if (cleanKeterangan.includes('[MUTASI_RUANGAN]')) {
    jenisMutasi = 'mutasi_ruangan'
    cleanKeterangan = cleanKeterangan.replace('[MUTASI_RUANGAN]', '')
  }

  const kelengkapanMatch = cleanKeterangan.match(/\[KELENGKAPAN:\s*([^\]]+)\]/)
  if (kelengkapanMatch) {
    kelengkapan = kelengkapanMatch[1].trim()
    cleanKeterangan = cleanKeterangan.replace(kelengkapanMatch[0], '')
  }

  return {
    jenisMutasi,
    kelengkapan,
    cleanKeterangan: cleanKeterangan.trim(),
  }
}

/** Helper menentukan Jenis Mutasi efektif (Penyerahan vs Pengembalian vs Mutasi Ruangan) */
export function getEffectiveJenisMutasi(row) {
  const { jenisMutasi } = parseMutasiKeterangan(row?.keterangan)
  if (jenisMutasi) return jenisMutasi

  const item = row?.item
  const isVehicle =
    item?.kategori_item?.kategoriItemCode === 'KAT-KND' ||
    item?.jenis_kendaraan ||
    item?.nomor_polisi ||
    ['mobil', 'motor', 'kendaraan', 'wheel drive', 'minibus', 'sepeda motor'].some((k) => (item?.itemName || '').toLowerCase().includes(k))

  const isTIKOrMobile =
    item?.sifat_aset === 'bergerak' ||
    item?.kategori_item?.kategoriItemCode === 'KAT-TIK' ||
    ['laptop', 'notebook', 'tablet', 'kamera'].some((k) => (item?.itemName || '').toLowerCase().includes(k))

  const isGudangTujuan =
    (row?.lokasi_tujuan || '').toLowerCase().includes('gudang') ||
    (row?.lokasi_tujuan || '').toLowerCase().includes('subbag umum')

  if (isGudangTujuan) return 'pengembalian'
  if (isVehicle || isTIKOrMobile) return 'penyerahan'
  return 'mutasi_ruangan'
}

/** Helper mengategorikan Jenis Barang: 'kendaraan' | 'laptop_tik' | 'barang_tetap' */
export function getItemTypeCategory(item) {
  if (!item) return 'barang_tetap'

  const isVehicle =
    item.kategori_item?.kategoriItemCode === 'KAT-KND' ||
    item.jenis_kendaraan ||
    item.nomor_polisi ||
    ['mobil', 'motor', 'kendaraan', 'wheel drive', 'minibus', 'sepeda motor', 'fortuner', 'pajero', 'innova', 'pcx', 'nmax'].some((k) =>
      (item.itemName || '').toLowerCase().includes(k)
    )

  if (isVehicle) return 'kendaraan'

  const isNonTetap =
    item.sifat_aset === 'bergerak' ||
    item.kategori_item?.kategoriItemCode === 'KAT-TIK' ||
    ['laptop', 'notebook', 'tablet', 'kamera', 'drone'].some((k) => (item.itemName || '').toLowerCase().includes(k))

  if (isNonTetap) return 'laptop_tik'

  return 'barang_tetap'
}

const emptyForm = {
  item_id: '',
  jenis_mutasi: 'penyerahan', // 'penyerahan' | 'pengembalian' | 'mutasi_ruangan'
  lokasi_tujuan: RUANGAN_GEDUNG_ITJEN[0],
  tanggal_mutasi: new Date().toISOString().split('T')[0],
  penanggung_jawab: '',
  kelengkapan: '1 Unit charger',
  keterangan: '',
}

function Pelacakan() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isPimpinan = user?.role === 'pimpinan'

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'kendaraan' ? 'kendaraan' : 'barang'

  const [mutasiList, setMutasiList] = useState([])
  const [itemList, setItemList] = useState([])
  const [userList, setUserList] = useState([])
  const [pegawaiList, setPegawaiList] = useState([]) // Full Pegawai objects for NIP & Jabatan
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedJenis, setSelectedJenis] = useState('all') // 'all' | 'penyerahan' | 'pengembalian' | 'mutasi_ruangan'
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10 // 'all' | 'disetujui' | 'menunggu' | 'ditolak'

  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [fotoFisik, setFotoFisik] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [previewFoto, setPreviewFoto] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  // State Khusus Modal Pengembalian BAST (Persis seperti di Wasrik)
  const [returnTarget, setReturnTarget] = useState(null)
  const [kondisiKembali, setKondisiKembali] = useState('baik')
  const [catatanKembali, setCatatanKembali] = useState('')
  const [fotoKembali, setFotoKembali] = useState(null)
  const [fotoKembaliPreview, setFotoKembaliPreview] = useState(null)
  const [returnSubmitting, setReturnSubmitting] = useState(false)

  // State untuk Cetak Dokumen BAST Resmi
  const [printBast, setPrintBast] = useState(null)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      setLoading(true)
      const [mutasiRes, itemRes, userRes, pegawaiRes] = await Promise.all([
        api.get(MUTASI_API),
        api.get(ITEM_API),
        api.get(USERS_API).catch(() => ({ data: [] })),
        api.get(PEGAWAI_API).catch(() => ({ data: [] })),
      ])
      setMutasiList(mutasiRes.data)
      setItemList(itemRes.data)
      setPegawaiList(pegawaiRes.data || [])

      const combinedPeople = []
      const seenNames = new Set()

      // 1. Pegawai Resmi
      ;(pegawaiRes.data || []).forEach((p) => {
        if (p.nama && !seenNames.has(p.nama.toLowerCase())) {
          seenNames.add(p.nama.toLowerCase())
          combinedPeople.push({
            value: p.nama,
            label: `${p.nama} (${p.nip || 'Pegawai'})`,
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
      setError('Gagal memuat data pelacakan & mutasi')
    } finally {
      setLoading(false)
    }
  }

  function openCreateModal(defaultItemId = '') {
    let initialItem = itemList.find((i) => String(i.id || i._id) === String(defaultItemId))
    if (!initialItem) {
      if (activeTab === 'kendaraan') {
        initialItem = itemList.find((i) => getItemTypeCategory(i) === 'kendaraan')
      } else {
        initialItem = itemList.find((i) => getItemTypeCategory(i) !== 'kendaraan')
      }
    }

    const category = getItemTypeCategory(initialItem)
    const initialJenis = category === 'barang_tetap' ? 'mutasi_ruangan' : 'penyerahan'

    let defaultKelengkapan = '1 Unit charger'
    let defaultTujuan = initialItem?.lokasi_ruangan || RUANGAN_GEDUNG_ITJEN[0]

    if (category === 'kendaraan') {
      defaultKelengkapan = '1. STNK Asli\n2. Kunci Kontak Utama\n3. Ban Serep\n4. Tool Kit Set'
      defaultTujuan = 'Pool Kendaraan Dinas Gedung Itjen'
    } else if (category === 'barang_tetap') {
      defaultKelengkapan = 'KIR Ruangan'
    }

    setForm({
      ...emptyForm,
      item_id: initialItem ? String(initialItem.id || initialItem._id) : '',
      jenis_mutasi: initialJenis,
      lokasi_tujuan: defaultTujuan,
      kelengkapan: defaultKelengkapan,
      penanggung_jawab: initialItem?.penanggung_jawab || '',
    })
    setFotoFisik(null)
    setFotoPreview(null)
    setFormError('')
    setShowModal(true)
  }

  function openPengembalianModal(row) {
    setReturnTarget(row)
    setKondisiKembali(row?.item?.kondisi || 'baik')
    setCatatanKembali('')
    setFotoKembali(null)
    setFotoKembaliPreview(null)
  }

  async function handleReturnSubmit(e) {
    e.preventDefault()
    if (!returnTarget) return

    const item = returnTarget.item
    const category = getItemTypeCategory(item)
    const defaultTujuan = category === 'kendaraan' ? 'Pool Kendaraan Dinas Gedung Itjen' : 'Gudang BMN Gedung Itjen'
    const tagJenis = '[PENGEMBALIAN]'
    const parsed = parseMutasiKeterangan(returnTarget.keterangan || '')
    const kelengkapanStr = parsed.kelengkapan || ''
    const kelengkapanTag = kelengkapanStr ? `[KELENGKAPAN: ${kelengkapanStr}]` : ''
    const fullKeterangan = `${tagJenis}${kelengkapanTag} Pengembalian aset dari ${returnTarget.penanggung_jawab || 'pemegang'} ke ${defaultTujuan}. Kondisi: ${kondisiKembali}. ${catatanKembali}`.trim()

    const formData = new FormData()
    formData.append('item_id', Number(returnTarget.item_id || item?.id))
    formData.append('lokasi_tujuan', defaultTujuan)
    formData.append('tanggal_mutasi', new Date().toISOString().split('T')[0])
    if (returnTarget.penanggung_jawab) {
      formData.append('penanggung_jawab', returnTarget.penanggung_jawab)
    }
    formData.append('keterangan', fullKeterangan)
    formData.append('status_approval', 'menunggu')
    if (fotoKembali) {
      formData.append('foto_fisik', fotoKembali)
    }

    try {
      setReturnSubmitting(true)
      await api.post(MUTASI_API, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      await fetchAll()
      setReturnTarget(null)
      setFotoKembali(null)
      setFotoKembaliPreview(null)
      showToast.success('Usulan Pengembalian Dikirim', 'Menunggu persetujuan Pimpinan sebelum BAST Pengembalian diterbitkan.')
    } catch (err) {
      console.error(err)
      showToast.error('Gagal Mengembalikan Aset', err.response?.data?.message || 'Terjadi kesalahan saat memproses pengembalian.')
    } finally {
      setReturnSubmitting(false)
    }
  }

  function closeModal() {
    setShowModal(false)
    setForm(emptyForm)
    setFotoFisik(null)
    setFotoPreview(null)
    setFormError('')
  }

  function handleFotoChange(e) {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast.error('Ukuran foto maksimal 5MB')
        return
      }
      setFotoFisik(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setFotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  function handleOpenBast(row) {
    setPrintBast(row)
  }

  const selectedItem = itemList.find((item) => String(item._id || item.id) === String(form.item_id))

  // Handler saat memilih barang di Modal Form
  function handleItemChange(val) {
    const item = itemList.find((i) => String(i.id || i._id) === String(val))
    const category = getItemTypeCategory(item)
    const newJenis = category === 'barang_tetap' ? 'mutasi_ruangan' : 'penyerahan'

    let defaultKelengkapan = form.kelengkapan
    if (category === 'kendaraan') {
      defaultKelengkapan = '1. Kunci Utama\n2. Helm\n3. STNK'
    } else if (category === 'laptop_tik') {
      defaultKelengkapan = '1 Unit charger'
    } else {
      defaultKelengkapan = 'KIR Ruangan'
    }

    setForm({
      ...form,
      item_id: val,
      jenis_mutasi: newJenis,
      lokasi_tujuan: form.lokasi_tujuan,
      penanggung_jawab: item?.penanggung_jawab || form.penanggung_jawab,
      kelengkapan: defaultKelengkapan,
    })
  }

  // Handler saat mengubah Jenis Mutasi (Penyerahan vs Mutasi Ruangan)
  function handleJenisMutasiChange(jenis) {
    const category = getItemTypeCategory(selectedItem)
    let nextKelengkapan = form.kelengkapan

    if (jenis === 'penyerahan') {
      if (category === 'kendaraan') {
        nextKelengkapan = '1. Kunci Utama\n2. Helm\n3. STNK'
      } else if (category === 'laptop_tik') {
        nextKelengkapan = '1 Unit charger'
      } else {
        nextKelengkapan = 'KIR Ruangan'
      }
    } else {
      nextKelengkapan = 'KIR Ruangan'
    }

    setForm({
      ...form,
      jenis_mutasi: jenis,
      kelengkapan: nextKelengkapan,
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')

    if (!form.item_id) {
      setFormError('Pilih barang yang akan dipindahkan.')
      setSubmitting(false)
      return
    }

    if (!form.lokasi_tujuan.trim()) {
      setFormError('Lokasi tujuan wajib diisi.')
      setSubmitting(false)
      return
    }

    const tagJenis = `[${form.jenis_mutasi.toUpperCase()}]`
    const kelengkapanStr = form.kelengkapan ? `[KELENGKAPAN: ${form.kelengkapan.replace(/\n/g, '; ')}]` : ''
    const fullKeterangan = `${tagJenis}${kelengkapanStr} ${form.keterangan}`.trim()

    const formData = new FormData()
    formData.append('item_id', Number(form.item_id))
    formData.append('lokasi_tujuan', form.lokasi_tujuan.trim())
    formData.append('tanggal_mutasi', form.tanggal_mutasi)
    if (form.penanggung_jawab) {
      formData.append('penanggung_jawab', form.penanggung_jawab.trim())
    }
    const approvalStatus = (isAdmin || user?.role === 'operator') ? 'disetujui' : 'menunggu'
    formData.append('status_approval', approvalStatus)
    if (fotoFisik) {
      formData.append('foto_fisik', fotoFisik)
    }

    try {
      const res = await api.post(MUTASI_API, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      const createdItem = res.data?.data || res.data
      await fetchAll()
      closeModal()
      if (form.jenis_mutasi === 'pengembalian' || approvalStatus === 'disetujui') {
        showToast.success('BAST Berhasil Diterbitkan', 'Dokumen BAST resmi siap dicetak dan ditandatangani.')
        if (createdItem) {
          setPrintBast(createdItem)
        }
      } else {
        showToast.success('Usulan Mutasi Dikirim', 'Perpindahan lokasi aset sedang menunggu persetujuan Admin/Pimpinan.')
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal menyimpan mutasi.'
      setFormError(msg)
      showToast.error('Gagal Mengajukan Mutasi', msg)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id) {
    const confirmed = await showAlert.confirm({
      title: 'Hapus Log Mutasi?',
      text: 'Riwayat perpindahan lokasi aset ini akan dihapus secara permanen.',
      confirmText: 'Ya, Hapus Log',
      cancelText: 'Batal',
      isDestructive: true,
    })
    if (!confirmed) return

    try {
      await api.delete(`${MUTASI_API}/${id}`)
      await fetchAll()
      showToast.success('Log Mutasi Dihapus', 'Riwayat perpindahan lokasi berhasil dihapus.')
    } catch (err) {
      showAlert.error('Gagal Menghapus', err.response?.data?.message || 'Terjadi kesalahan saat menghapus log mutasi.')
    }
  }

  function getPegawaiNip(nama) {
    if (!nama) return 'â€”'
    const clean = String(nama).toLowerCase().trim()
    let found = pegawaiList.find((p) => p.nama && p.nama.toLowerCase().trim() === clean)
    if (!found) {
      found = pegawaiList.find((p) => {
        if (!p.nama) return false
        const pClean = p.nama.toLowerCase().trim()
        return clean.includes(pClean) || pClean.includes(clean)
      })
    }
    if (!found) {
      const uFound = userList.find((u) => u.value && u.value.toLowerCase().trim() === clean)
      if (uFound?.nip) return uFound.nip
    }
    return found?.nip || 'â€”'
  }

  const isVehicleMutasi = (m) => getItemTypeCategory(m.item) === 'kendaraan'
  const barangMutasiList = mutasiList.filter((m) => !isVehicleMutasi(m))
  const kendaraanMutasiList = mutasiList.filter((m) => isVehicleMutasi(m))

  const activeTabMutasiList = activeTab === 'kendaraan' ? kendaraanMutasiList : barangMutasiList

  const countAll = activeTabMutasiList.length
  const countPenyerahan = activeTabMutasiList.filter((m) => getEffectiveJenisMutasi(m) === 'penyerahan').length
  const countPengembalian = activeTabMutasiList.filter((m) => getEffectiveJenisMutasi(m) === 'pengembalian').length
  const countMutasiRuangan = activeTabMutasiList.filter((m) => getEffectiveJenisMutasi(m) === 'mutasi_ruangan').length

  const filteredMutasi = activeTabMutasiList.filter((m) => {
    const effectiveJenis = getEffectiveJenisMutasi(m)
    if (selectedJenis !== 'all' && effectiveJenis !== selectedJenis) {
      return false
    }

    if (selectedStatus !== 'all' && (m.status_approval || 'menunggu') !== selectedStatus) {
      return false
    }

    if (!search) return true

    const term = search.toLowerCase()
    const nip = getPegawaiNip(m.penanggung_jawab)
    return (
      m.item?.itemName?.toLowerCase().includes(term) ||
      m.item?.itemCode?.toLowerCase().includes(term) ||
      m.item?.nup?.toString().includes(term) ||
      m.item?.nomor_polisi?.toLowerCase().includes(term) ||
      m.penanggung_jawab?.toLowerCase().includes(term) ||
      (nip !== 'â€”' && nip.toLowerCase().includes(term)) ||
      m.lokasi_tujuan?.toLowerCase().includes(term) ||
      m.lokasi_asal?.toLowerCase().includes(term) ||
      m.keterangan?.toLowerCase().includes(term)
    )
  })

  function handleExportCSV() {
    const headers = [
      'No',
      'Tanggal Mutasi',
      'Kode Barang',
      'NUP',
      'Nama Barang',
      'Jenis Transaksi',
      'Penanggung Jawab',
      'NIP',
      'Status Approval',
      'Catatan Approval',
      'Disetujui Oleh',
    ]

    const rows = filteredMutasi.map((m, idx) => {
      const jn = getEffectiveJenisMutasi(m)
      const nip = getPegawaiNip(m.penanggung_jawab)
      return [
        idx + 1,
        m.tanggal_mutasi || '',
        `"${m.item?.kode_bmn || m.item?.itemCode || ''}"`,
        `"${m.item?.nup || '0001'}"`,
        `"${(m.item?.itemName || '').replace(/"/g, '""')}"`,
        `"${jn === 'penyerahan' ? 'Penyerahan' : jn === 'pengembalian' ? 'Pengembalian' : 'Mutasi Ruangan'}"`,
        `"${(m.penanggung_jawab || '').replace(/"/g, '""')}"`,
        `"${nip !== 'â€”' ? nip : ''}"`,
        `"${m.status_approval || 'menunggu'}"`,
        `"${(m.catatan_approval || '').replace(/"/g, '""')}"`,
        `"${(m.approved_by || '').replace(/"/g, '""')}"`,
      ]
    })

    const csvContent = '\uFEFFsep=;\r\n' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Riwayat_Mutasi_BMN_Itjen_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Layout>
      <div className={printBast ? 'print:hidden' : ''}>
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-navy/10 text-navy uppercase tracking-wider">
                Operasional BMN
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
                  <span>Berita Acara (BAST) Kendaraan Dinas</span>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                    <Boxes size={22} />
                  </div>
                  <span>Berita Acara (BAST) Barang BMN</span>
                </>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-ink/60 mt-1 max-w-2xl leading-relaxed">
              {activeTab === 'kendaraan'
                ? 'Pencatatan Berita Acara Serah Terima (BAST) Penyerahan & Pengembalian Armada Kendaraan Dinas Operasional'
                : 'Pencatatan Berita Acara Serah Terima (BAST) Penyerahan & Mutasi Antar Ruangan BMN'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all shadow-xs hover:border-slate-300 cursor-pointer"
              title="Unduh riwayat mutasi ke CSV / Excel"
            >
              <Download size={15} className="text-emerald-600" /> Export CSV
            </button>

            {!isPimpinan && (
              <Button onClick={() => openCreateModal()} className="bg-navy hover:bg-navy-light text-white shadow-sm flex items-center gap-2 text-xs py-2.5 px-4 rounded-xl cursor-pointer font-bold">
                <Plus size={16} /> {activeTab === 'kendaraan' ? 'Catat BAST Kendaraan' : 'Catat BAST Barang'}
              </Button>
            )}
          </div>
        </div>

        {/* SEARCH BAR & FILTER DROPDOWNS */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs mb-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          {/* SEARCH INPUT */}
          <div className="relative flex-1 min-w-[240px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari NUP, nomor polisi, nama aset, penanggung jawab..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 transition-all placeholder:text-slate-400"
            />
          </div>

          {/* FILTER CONTROLS */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* FILTER JENIS BAST */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
              <Filter size={13} className="text-slate-400 shrink-0" />
              <span className="text-[11px] text-slate-500 font-semibold uppercase">Jenis:</span>
              <select
                value={selectedJenis}
                onChange={(e) => setSelectedJenis(e.target.value)}
                className="text-xs bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer pr-1"
              >
                <option value="all">Semua ({countAll})</option>
                <option value="penyerahan">Penyerahan ({countPenyerahan})</option>
                <option value="pengembalian">Pengembalian ({countPengembalian})</option>
                <option value="mutasi_ruangan">Mutasi Ruangan ({countMutasiRuangan})</option>
              </select>
            </div>

            {/* FILTER STATUS */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
              <span className="text-[11px] text-slate-500 font-semibold uppercase">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="text-xs bg-transparent text-slate-800 font-bold focus:outline-none cursor-pointer pr-1"
              >
                <option value="all">Semua Status</option>
                <option value="disetujui">Disetujui</option>
                <option value="menunggu">Menunggu</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-mono-ledger bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              Total: <span className="font-bold text-navy">{filteredMutasi.length}</span>
            </div>
          </div>
        </div>

        {/* TABLE DATA */}
        <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden mb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-50/80 border-b border-black/10 text-ink/60 uppercase tracking-wider font-semibold">
                  <th className="px-4 py-3 w-28">Tanggal</th>
                  <th className="px-4 py-3 w-32">Jenis Transaksi</th>
                  <th className="px-4 py-3 min-w-[200px]">Nama Barang</th>
                  <th className="px-4 py-3 w-32">NUP</th>
                  <th className="px-4 py-3 min-w-[180px]">Penanggung Jawab</th>
                  <th className="px-4 py-3 w-32">Status</th>
                  <th className="px-4 py-3 text-right w-36">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center p-8 text-ink/40">
                      Memuat data log mutasi...
                    </td>
                  </tr>
                ) : filteredMutasi.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 sm:p-12 text-center">
                      <div className="max-w-md mx-auto flex flex-col items-center">
                        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                          {activeTab === 'kendaraan' ? <Car size={26} /> : <Boxes size={26} />}
                        </div>
                        <h4 className="text-sm font-bold text-slate-800">Belum Ada Riwayat BAST</h4>
                        <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
                          {search || selectedJenis !== 'all' || selectedStatus !== 'all'
                            ? 'Tidak ada data BAST yang cocok dengan kata kunci atau filter pencarian Anda.'
                            : 'Belum ada transaksi BAST penyerahan atau pengembalian yang tercatat dalam sistem.'}
                        </p>
                        {!isPimpinan && (
                          <Button
                            onClick={() => openCreateModal()}
                            className="bg-navy hover:bg-navy-light text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-xs cursor-pointer"
                          >
                            <Plus size={14} className="mr-1.5" /> {activeTab === 'kendaraan' ? 'Catat BAST Kendaraan' : 'Catat BAST Baru'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginateList(filteredMutasi, currentPage, itemsPerPage).paginatedItems.map((row) => {
                    const jenis = getEffectiveJenisMutasi(row)
                    const itemCat = getItemTypeCategory(row.item)
                    const returnRecord = mutasiList.find((m) => {
                      const isSameItem = String(m.item_id || m.item?.id) === String(row.item_id || row.item?.id)
                      const isPengembalian = getEffectiveJenisMutasi(m) === 'pengembalian'
                      const isNotRejected = m.status_approval !== 'ditolak'
                      const isAfterRow =
                        (Number(m.id || 0) > Number(row.id || 0)) ||
                        (new Date(m.created_at || m.tanggal_mutasi) > new Date(row.created_at || row.tanggal_mutasi))
                      return isSameItem && isPengembalian && isNotRejected && isAfterRow && String(m.id || m._id) !== String(row.id || row._id)
                    })

                    return (
                      <tr key={row._id || row.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-ink/70 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-ink/40" />
                            {new Date(row.tanggal_mutasi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </td>

                        {/* BADGE JENIS TRANSAKSI */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {jenis === 'pengembalian' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              Pengembalian
                            </span>
                          ) : jenis === 'penyerahan' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              Penyerahan
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                              Mutasi Ruangan
                            </span>
                          )}
                        </td>

                        {/* NAMA BARANG */}
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-ink text-sm flex items-center gap-1.5">
                            {itemCat === 'kendaraan' ? (
                              <Car size={15} className="text-amber-600 shrink-0" />
                            ) : itemCat === 'laptop_tik' ? (
                              <Laptop size={15} className="text-navy shrink-0" />
                            ) : (
                              <Building2 size={15} className="text-slate-500 shrink-0" />
                            )}
                            <span>{row.item?.itemName || 'Barang tidak ditemukan'}</span>
                          </div>
                          {(row.foto_fisik_url || row.foto_fisik) && (
                            <button
                              type="button"
                              onClick={() => setPreviewFoto(row.foto_fisik_url || row.foto_fisik)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded cursor-pointer mt-1.5 transition-colors"
                            >
                              <Camera size={11} /> Bukti Foto Fisik
                            </button>
                          )}
                        </td>

                        {/* NUP */}
                        <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap">
                          <span
                            className="font-bold text-navy bg-navy/5 px-2 py-0.5 rounded border border-navy/15 inline-block"
                            title={`Kode BMN: ${row.item?.itemCode || '-'}`}
                          >
                            NUP: {row.item?.nup || '0001'}
                          </span>
                          {row.item?.nomor_polisi && (
                            <div className="text-amber-700 text-[10px] font-sans font-semibold mt-0.5">
                              {row.item.nomor_polisi}
                            </div>
                          )}
                        </td>

                        {/* PENANGGUNG JAWAB */}
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-ink text-xs">{row.penanggung_jawab || '—'}</div>
                          <div className="text-[10px] text-ink/40 mt-0.5">
                            {jenis === 'pengembalian' ? 'Pengembali Barang' : 'Penanggung Jawab / Penerima'}
                          </div>
                        </td>

                        {/* STATUS */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {row.status_approval === 'menunggu' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={12} className="animate-pulse" /> Menunggu
                            </span>
                          )}
                          {row.status_approval === 'disetujui' && (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 size={12} /> Disetujui
                              </span>
                              {jenis === 'penyerahan' && returnRecord?.status_approval === 'disetujui' && (
                                <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                  ✓ Telah Dikembalikan
                                </div>
                              )}
                              {jenis === 'penyerahan' && returnRecord?.status_approval === 'menunggu' && (
                                <div className="text-[10px] text-amber-700 font-semibold mt-0.5">
                                  Menunggu ACC Pengembalian
                                </div>
                              )}
                            </div>
                          )}
                          {row.status_approval === 'ditolak' && (
                            <div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
                                <XCircle size={12} /> Ditolak
                              </span>
                              {row.catatan_approval && (
                                <div className="text-[10px] text-red-600 mt-0.5 max-w-[150px] truncate" title={row.catatan_approval}>
                                  {row.catatan_approval}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                          {/* TOMBOL CETAK BAST UTAMA */}
                          {row.status_approval === 'disetujui' ? (
                            <button
                              onClick={() => handleOpenBast(row)}
                              className="inline-flex items-center gap-1.5 text-xs border border-navy/30 text-navy hover:bg-navy/5 px-2.5 py-1.5 rounded-lg transition-colors font-medium cursor-pointer shadow-xs"
                              title="Cetak Dokumen BAST Resmi Kemendagri"
                            >
                              <Printer size={13} />
                              {jenis === 'pengembalian'
                                ? 'Cetak BAST Pengembalian'
                                : jenis === 'penyerahan'
                                ? (itemCat === 'kendaraan' ? 'BAST Kendaraan' : 'Cetak BAST Penyerahan')
                                : 'Cetak BAST Mutasi Ruangan'}
                            </button>
                          ) : (
                            <span className="inline-block text-[11px] text-ink/40 italic py-1.5">Menunggu Approval Pimpinan</span>
                          )}

                          {/* TOMBOL KEMBALIKAN KHUSUS BARIS PENYERAHAN YANG SUDAH DISETUJUI */}
                          {jenis === 'penyerahan' && row.status_approval === 'disetujui' && (
                            returnRecord?.status_approval === 'disetujui' ? (
                              <button
                                onClick={() => handleOpenBast(returnRecord)}
                                className="inline-flex items-center gap-1.5 text-xs border border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer shadow-xs"
                                title="Aset telah dikembalikan dan disetujui Pimpinan. Klik untuk cetak BAST Pengembalian"
                              >
                                <Printer size={13} />
                                BAST Pengembalian
                              </button>
                            ) : returnRecord?.status_approval === 'menunggu' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg font-medium">
                                <Clock size={12} className="animate-pulse" /> Menunggu ACC Kembali
                              </span>
                            ) : (
                              !isPimpinan && (
                                <button
                                  onClick={() => openPengembalianModal(row)}
                                  className="inline-flex items-center gap-1.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg transition-colors font-medium shadow-xs cursor-pointer"
                                  title="Ajukan pengembalian aset ini ke Gudang/Pool (memerlukan persetujuan Pimpinan)"
                                >
                                  <RotateCcw size={13} />
                                  Kembalikan
                                </button>
                              )
                            )
                          )}

                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(row._id || row.id)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                              title="Hapus riwayat"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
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
            totalItems={filteredMutasi.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            label="riwayat BAST"
          />
        </div>

        {/* MODAL FORM CATAT MUTASI */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[92vh] flex flex-col border border-slate-200 overflow-hidden my-auto">
              {/* MODAL HEADER */}
              <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center font-bold">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 tracking-tight">
                      {activeTab === 'kendaraan' ? 'Pencatatan BAST Kendaraan Dinas' : 'Pencatatan Mutasi Lokasi & BAST Barang'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {activeTab === 'kendaraan'
                        ? 'Penerbitan Berita Acara Serah Terima (BAST) Penyerahan Kendaraan Dinas'
                        : 'Penerbitan BAST Penyerahan Aset & Mutasi Antar Ruangan BMN'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* MODAL BODY */}
              <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 overflow-y-auto space-y-5 text-xs">
                  {formError && (
                    <div className="p-3.5 rounded-xl bg-red-50 text-red-600 text-xs flex items-center gap-2 border border-red-200">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* SEGMENTED CONTROL: JENIS TRANSAKSI MUTASI */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Jenis Transaksi BAST <span className="text-red-500">*</span>
                    </label>
                    <div className={`grid ${activeTab === 'kendaraan' ? 'grid-cols-1' : 'grid-cols-2'} gap-2 p-1 bg-white rounded-xl border border-slate-200`}>
                      <button
                        type="button"
                        onClick={() => handleJenisMutasiChange('penyerahan')}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          form.jenis_mutasi === 'penyerahan' ? 'bg-navy text-white shadow-xs font-bold' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {activeTab === 'kendaraan' ? <Car size={14} /> : <FileText size={14} />}
                        <span>{activeTab === 'kendaraan' ? 'Penyerahan Kendaraan Dinas' : 'Penyerahan Aset'}</span>
                      </button>

                      {activeTab !== 'kendaraan' && (
                        <button
                          type="button"
                          onClick={() => handleJenisMutasiChange('mutasi_ruangan')}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            form.jenis_mutasi === 'mutasi_ruangan' ? 'bg-navy text-white shadow-xs font-bold' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Building2 size={14} />
                          <span>Mutasi Ruangan</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* KARTU 1: PILIH ASET & INFORMASI */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {activeTab === 'kendaraan' ? 'Pilih Armada Kendaraan Dinas' : 'Pilih Barang BMN'} <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        value={form.item_id}
                        onChange={handleItemChange}
                        options={(activeTab === 'kendaraan'
                          ? itemList.filter((i) => getItemTypeCategory(i) === 'kendaraan')
                          : itemList.filter((i) => getItemTypeCategory(i) !== 'kendaraan')
                        ).map((i) => ({
                          value: i.id || i._id,
                          label: `${i.itemName} (${i.itemCode} â€¢ NUP: ${i.nup || '0001'}) - Saat ini: ${i.lokasi_ruangan || '-'}`,
                        }))}
                        placeholder={activeTab === 'kendaraan' ? 'Pilih / cari armada kendaraan dinas...' : 'Pilih / cari barang BMN...'}
                        required
                      />
                    </div>

                    {selectedItem && (
                      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">
                            Lokasi Saat Ini: <strong className="text-navy">{selectedItem.lokasi_ruangan || 'Belum Ditentukan'}</strong>
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                              getItemTypeCategory(selectedItem) === 'kendaraan'
                                ? 'bg-amber-100 text-amber-800'
                                : getItemTypeCategory(selectedItem) === 'laptop_tik'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {getItemTypeCategory(selectedItem) === 'kendaraan'
                              ? 'Kendaraan Dinas'
                              : getItemTypeCategory(selectedItem) === 'laptop_tik'
                              ? 'Laptop / TIK'
                              : 'Barang Tetap Ruangan'}
                          </span>
                        </div>
                        <div className="text-slate-500">
                          PJ Terakhir: <strong className="text-slate-800">{selectedItem.penanggung_jawab || 'Belum Ditentukan'}</strong>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Ruangan / Lokasi Tujuan <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          value={form.lokasi_tujuan}
                          onChange={(val) => setForm({ ...form, lokasi_tujuan: val })}
                          options={RUANGAN_GEDUNG_ITJEN.map((r) => ({
                            value: r,
                            label: r,
                          }))}
                          placeholder="Pilih ruangan tujuan..."
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Tanggal Mutasi / Serah Terima <span className="text-red-500">*</span>
                        </label>
                        <Input
                          type="date"
                          value={form.tanggal_mutasi}
                          onChange={(e) => setForm({ ...form, tanggal_mutasi: e.target.value })}
                          required
                          className="text-xs h-9 border-slate-300 focus:border-navy rounded-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {form.jenis_mutasi === 'pengembalian' ? 'Pegawai Pengembali' : 'Penanggung Jawab / Penerima Aset'}
                      </label>
                      <SearchableSelect
                        value={form.penanggung_jawab}
                        onChange={(val) => setForm({ ...form, penanggung_jawab: val })}
                        options={userList}
                        placeholder="Pilih pegawai terdaftar atau ketik nama langsung..."
                        isCreatable={true}
                        formatCreateLabel={(inputValue) => `Gunakan nama manual: "${inputValue}"`}
                      />
                    </div>
                  </div>

                  {/* KARTU 2: KELENGKAPAN & DOKUMENTASI FISIK */}
                  <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Kelengkapan Barang / Kendaraan
                      </label>
                      <textarea
                        value={form.kelengkapan}
                        onChange={(e) => setForm({ ...form, kelengkapan: e.target.value })}
                        placeholder="Detail kelengkapan (STNK, BPKB, Helm, Charger, Tas, Kunci, dll)..."
                        rows={2}
                        className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {form.jenis_mutasi === 'pengembalian' ? (
                          <span>
                            Foto Fisik Barang Saat Kembali <span className="text-amber-600">*</span>
                          </span>
                        ) : (
                          'Foto Fisik Kondisi Barang'
                        )}
                      </label>
                      <div className="space-y-2">
                        {fotoPreview ? (
                          <div className="relative inline-block border border-slate-300 rounded-xl overflow-hidden group shadow-xs">
                            <img
                              src={fotoPreview}
                              alt="Preview Foto Fisik"
                              className="w-40 h-28 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => setPreviewFoto(fotoPreview)}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setFotoFisik(null)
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
                          <label
                            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all text-center group ${
                              form.jenis_mutasi === 'pengembalian'
                                ? 'border-amber-400 bg-amber-50/60 hover:bg-amber-100/60 hover:border-amber-600'
                                : 'border-slate-300 hover:border-navy hover:bg-white bg-white/60'
                            }`}
                          >
                            <Camera
                              size={24}
                              className={`mb-1 transition-colors ${
                                form.jenis_mutasi === 'pengembalian' ? 'text-amber-600' : 'text-slate-400 group-hover:text-navy'
                              }`}
                            />
                            <span
                              className={`text-xs font-bold ${
                                form.jenis_mutasi === 'pengembalian' ? 'text-amber-900' : 'text-slate-700 group-hover:text-navy'
                              }`}
                            >
                              {form.jenis_mutasi === 'pengembalian'
                                ? 'Ambil / Unggah Foto Fisik Pengembalian'
                                : 'Ambil / Unggah Foto Fisik Kondisi Barang'}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              Format JPG, PNG, atau WEBP (Maks. 5MB)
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
                        {form.jenis_mutasi === 'pengembalian' && (
                          <p className="text-[11px] text-amber-700">
                            Dokumentasi kondisi fisik pengembalian untuk verifikasi BAST ke Gudang BMN dan persetujuan pimpinan.
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Catatan / Alasan Mutasi
                      </label>
                      <textarea
                        value={form.keterangan}
                        onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                        placeholder="Alasan mutasi, keperluan penugasan, atau catatan fisik..."
                        rows={2}
                        className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white outline-none focus:border-navy resize-none shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                {/* MODAL FOOTER */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                  <Button type="button" variant="outline" onClick={closeModal} className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-xl">
                    Batal
                  </Button>
                  <Button type="submit" disabled={submitting} className="bg-navy hover:bg-navy-light text-white text-xs h-9 px-5 rounded-xl shadow-xs font-bold">
                    {submitting ? 'Menyimpan...' : 'Simpan & Update Lokasi'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL KHUSUS PENGEMBALIAN BAST (PERSIS SEPERTI DI WASRIK) */}
        {returnTarget && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    {getItemTypeCategory(returnTarget.item) === 'kendaraan'
                      ? 'Konfirmasi Pengembalian Kendaraan Dinas'
                      : 'Konfirmasi Pengembalian Barang BMN'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Unit: <span className="font-semibold text-navy">{returnTarget.item?.itemName}</span>{' '}
                    {returnTarget.item?.nomor_polisi ? `(${returnTarget.item.nomor_polisi})` : `(NUP: ${returnTarget.item?.nup || '0001'})`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleReturnSubmit} className="flex flex-col">
                <div className="p-6 space-y-4 text-xs">
                  {/* PEMBERITAHUAN ALUR PENGEMBALIAN */}
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] flex items-start gap-2">
                    <Clock size={15} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">Pengajuan BAST Pengembalian (Wajib ACC Pimpinan):</span>
                      <p className="mt-0.5 text-amber-700">
                        Aset akan diajukan kembali dari <strong>{returnTarget.penanggung_jawab || 'Penerima Aset'}</strong> ke{' '}
                        <strong>{getItemTypeCategory(returnTarget.item) === 'kendaraan' ? 'Pool Kendaraan Dinas' : 'Gudang BMN Gedung Itjen'}</strong>. Setelah disetujui oleh Pimpinan di menu Approval, status aset kembali ke Gudang/Pool dan BAST Pengembalian siap dicetak.
                      </p>
                    </div>
                  </div>

                  {/* Kondisi Fisik Saat Kembali */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 items-center">
                    <label className="sm:col-span-5 text-xs font-medium text-slate-700 sm:text-right">
                      Kondisi Fisik Saat Kembali <span className="text-red-500 font-bold">*</span>:
                    </label>
                    <div className="sm:col-span-7">
                      <select
                        value={kondisiKembali}
                        onChange={(e) => setKondisiKembali(e.target.value)}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white outline-none focus:border-navy cursor-pointer"
                        required
                      >
                        <option value="baik">Baik (Lengkap &amp; Berfungsi Normal)</option>
                        <option value="rusak_ringan">Rusak Ringan (Ada Lecet / Baret)</option>
                        <option value="rusak_berat">Rusak Berat (Perlu Perbaikan Bengkel)</option>
                      </select>
                    </div>
                  </div>

                  {/* Foto Bukti Fisik Saat Kembali */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 items-start">
                    <label className="sm:col-span-5 text-xs font-medium text-slate-700 sm:text-right pt-1">
                      Foto Fisik Barang:
                    </label>
                    <div className="sm:col-span-7 space-y-2">
                      {fotoKembaliPreview ? (
                        <div className="relative inline-block border border-slate-300 rounded-lg overflow-hidden group">
                          <img
                            src={fotoKembaliPreview}
                            alt="Preview Foto Pengembalian"
                            className="w-36 h-28 object-cover cursor-pointer"
                            onClick={() => setPreviewFoto(fotoKembaliPreview)}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setFotoKembali(null)
                              setFotoKembaliPreview(null)
                            }}
                            className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition-colors cursor-pointer"
                            title="Hapus / ganti foto"
                          >
                            <X size={12} />
                          </button>
                          <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white text-center py-0.5">
                            Klik untuk perbesar
                          </span>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-navy hover:bg-slate-50/50 rounded-xl p-4 cursor-pointer transition-colors text-center group">
                          <Camera size={24} className="text-slate-400 group-hover:text-navy transition-colors mb-1" />
                          <span className="text-xs font-semibold text-slate-700 group-hover:text-navy">
                            Ambil / Unggah Foto Fisik
                          </span>
                          <span className="text-[10px] text-slate-400 mt-0.5">
                            JPG, PNG, atau WEBP (Maks. 5MB)
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) {
                                if (file.size > 5 * 1024 * 1024) {
                                  showToast.error('Ukuran foto maksimal 5MB')
                                  return
                                }
                                setFotoKembali(file)
                                const reader = new FileReader()
                                reader.onloadend = () => setFotoKembaliPreview(reader.result)
                                reader.readAsDataURL(file)
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Catatan Pengembalian */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 items-start">
                    <label className="sm:col-span-5 text-xs font-medium text-slate-700 sm:text-right pt-2">
                      Catatan Fisik &amp; Kelengkapan:
                    </label>
                    <div className="sm:col-span-7">
                      <textarea
                        value={catatanKembali}
                        onChange={(e) => setCatatanKembali(e.target.value)}
                        placeholder="Kelengkapan diterima lengkap, kondisi bodi mulus, berfungsi normal..."
                        rows={2}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white outline-none focus:border-navy resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReturnTarget(null)}
                    className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs h-9 px-5 rounded-lg shadow-sm cursor-pointer"
                    disabled={returnSubmitting}
                  >
                    {returnSubmitting ? 'Mengirim Pengajuan...' : 'Ajukan Pengembalian ke Pimpinan'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* MODAL CETAK BAST RESMI DOKUMEN CETAK PERSIS GAMBAR 1, 2, 3, 4 & KIR */}
      {printBast && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none">
            {/* TOOLBAR MODAL CETAK */}
            <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex items-center justify-between gap-3 z-20 print:hidden shadow-xs">
              <div>
                <span className="text-xs font-bold text-navy uppercase tracking-wider block">Preview Dokumen BAST Resmi</span>
                <span className="text-[11px] text-gray-500">Terdeteksi Otomatis Format Resmi Kemendagri</span>
              </div>

              {/* INDIKATOR TEMPLATE OTOMATIS TANPA TOGGLE */}
              <div className="flex items-center gap-2">
                {(() => {
                  const jn = getEffectiveJenisMutasi(printBast)
                  const cat = getItemTypeCategory(printBast.item)

                  if (cat === 'kendaraan') {
                    return (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                        <Car size={14} /> BAST {jn === 'pengembalian' ? 'Pengembalian' : 'Penyerahan'} Kendaraan Dinas
                      </span>
                    )
                  }
                  if (cat === 'laptop_tik') {
                    return (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy bg-navy/10 px-3 py-1.5 rounded-lg border border-navy/20">
                        <Laptop size={14} /> BAST {jn === 'pengembalian' ? 'Pengembalian' : 'Penyerahan'} TIK / Laptop
                      </span>
                    )
                  }
                  return (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                      <Building2 size={14} /> BAST Mutasi Ruangan (KIR)
                    </span>
                  )
                })()}

                <button
                  onClick={() => setPrintBast(null)}
                  className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                >
                  Tutup
                </button>
                <Button onClick={() => window.print()} className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer">
                  <Printer size={14} /> Cetak (A4)
                </Button>
              </div>
            </div>

            {/* RENDERING DOKUMEN CETAK SESUAI 5 FORMAT RESMI */}
            {(() => {
              const jenisMutasi = getEffectiveJenisMutasi(printBast)
              const itemCat = getItemTypeCategory(printBast.item)
              const { kelengkapan: customKelengkapan } = parseMutasiKeterangan(printBast.keterangan)

              const asal = parseRoomCodeAndName(printBast.lokasi_asal)
              const tujuan = parseRoomCodeAndName(printBast.lokasi_tujuan)

              // Lookup data pegawai penerima / pengembali dari master data pegawai
              const targetPegawai = pegawaiList.find(
                (p) => p.nama && p.nama.toLowerCase().trim() === (printBast.penanggung_jawab || '').toLowerCase().trim()
              )
              const namaPihakKedua = targetPegawai?.nama || printBast.penanggung_jawab || '.............................................................'
              const nipPihakKedua = targetPegawai?.nip || '.............................................................'
              const jabatanPihakKedua = targetPegawai?.jabatan
                ? `${targetPegawai.jabatan} Pada Inspektorat Jenderal Kementerian Dalam Negeri`
                : targetPegawai?.unit_kerja
                ? `Pegawai pada ${targetPegawai.unit_kerja} Kementerian Dalam Negeri`
                : 'Kementerian Dalam Negeri'

              // Atur No Surat BAST Resmi
              const docIdPad = String(printBast.id || 1).padStart(3, '0')
              let docNo = `000.3.3.2/${docIdPad}/ITJEN`
              if (itemCat === 'kendaraan') {
                docNo = jenisMutasi === 'pengembalian' ? `000.3.3.2/${docIdPad}/ITJEN` : `000.3.3.2/${docIdPad}/ITJEN`
              }

              // --- FORMAT 1 & 2: KENDARAAN DINAS (GAMBAR 3 PENYERAHAN & GAMBAR 4 PENGEMBALIAN) ---
              if (itemCat === 'kendaraan') {
                const item = printBast.item || {}
                const jenisKendaraanDisplay = item.jenis_kendaraan || (item.itemName?.toLowerCase().includes('motor') ? 'Sepeda Motor' : 'Kendaraan Dinas Wheel Drive')
                const merkStr = item.merk_tipe?.split(' ')[0] || item.itemName?.split(' ')[0] || 'Toyota'
                const tipeStr = item.merk_tipe || item.itemName || 'Fortuner 2.8 VRZ'
                const warnaStr = item.warna || 'Hitam Metalik'
                const nopolStr = item.nomor_polisi || 'B 1042 RFN'
                const noRangkaStr = item.no_rangka || 'MHFXW83G47812930'
                const noMesinStr = item.no_mesin || '1GD0982341'
                const thBuatStr = item.tahunPerolehan || '2022'

                return (
                  <div className="doc-print-area font-sans text-black leading-tight">
                    {/* KOP SURAT */}
                    <div className="pb-2 mb-3">
                      <div className="flex items-center gap-3">
                        <img src={logoKemendagri} alt="Logo Kemendagri" className="w-14 h-16 object-contain shrink-0" />
                        <div className="text-center flex-1 pr-6 font-sans">
                          <p className="text-xs font-semibold tracking-wider uppercase text-black">
                            KEMENTERIAN DALAM NEGERI<br />REPUBLIK INDONESIA
                          </p>
                          <p className="text-base font-bold uppercase tracking-tight text-black mt-0.5">INSPEKTORAT JENDERAL</p>
                          <p className="text-[9.5px] text-black leading-tight mt-0.5">
                            Jalan Medan Merdeka Timur nomor 8 Jakarta 10110, Telepon (021) 3846391<br />
                            Fax. (021) 384 9422 Website: www.itjen.kemendagri.go.id
                          </p>
                        </div>
                      </div>
                      <div className="border-b-[3px] border-black mt-2 pb-[2px]">
                        <div className="border-b border-black"></div>
                      </div>
                    </div>

                    {/* JUDUL BAST KENDARAAN */}
                    <div className="text-center mb-3">
                      <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                        {jenisMutasi === 'pengembalian'
                          ? 'BERITA ACARA SERAH TERIMA PENGEMBALIAN'
                          : 'BERITA ACARA SERAH TERIMA'}<br />
                        INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                      </h2>
                      <p className="text-[10px] font-mono mt-0.5">Nomor : {docNo}</p>
                    </div>

                    {/* ISI DOKUMEN */}
                    <div className="text-[10.5px] leading-tight space-y-2 text-justify">
                      <p>{formatTanggalTerbilang(printBast.tanggal_mutasi)}</p>

                      {/* PIHAK PERTAMA & KEDUA */}
                      <div className="space-y-1.5 pl-2 text-[10px]">
                        <div className="grid grid-cols-12 gap-1">
                          <span className="col-span-1">1.</span>
                          <span className="col-span-2">Nama</span>
                          <span className="col-span-9 font-bold">: Andi Agung Febrianto, S.STP, M.Kessos</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">NIP</span>
                          <span className="col-span-9 font-mono">: 19900217 201206 1 002</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">Jabatan</span>
                          <span className="col-span-9">
                            : Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Pertama</em>.
                          </span>
                        </div>

                        <div className="grid grid-cols-12 gap-1">
                          <span className="col-span-1">2.</span>
                          <span className="col-span-2">Nama</span>
                          <span className="col-span-9 font-bold">: {namaPihakKedua}</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">NIP</span>
                          <span className="col-span-9 font-mono">: {nipPihakKedua}</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">Jabatan</span>
                          <span className="col-span-9">: {jabatanPihakKedua}, selanjutnya disebut sebagai <em>Pihak Kedua</em>.</span>
                        </div>
                      </div>

                      <p className="pt-0.5 text-[10px]">
                        Dengan ini kedua belah pihak sepakat melakukan Serah Terima Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut :
                      </p>

                      {/* BUTIR 1: PENYERAHAN / PENGEMBALIAN KENDARAAN */}
                      <div className="space-y-1.5 pl-1 text-[10px] leading-tight">
                        <div className="flex items-start gap-1.5">
                          <span>1.</span>
                          <div className="flex-1">
                            {jenisMutasi === 'pengembalian' ? (
                              <>
                                <em>Pihak Kedua</em> menyerahkan dan mengembalikan Barang Inventaris Inspektorat Jenderal Kemendagri untuk kepentingan dinas dengan spesifikasi dan kelengkapan sebagai berikut :
                              </>
                            ) : (
                              <>
                                <em>Pihak Pertama</em> menyerahkan Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dalam keadaan baik dengan spesifikasi dan kelengkapan sebagai berikut :
                              </>
                            )}

                            {/* TABEL SPESIFIKASI KENDARAAN DINAS (PERSIS GAMBAR 3 & GAMBAR 4) */}
                            <table className="w-full text-[9.5px] border-collapse border border-black my-1.5 font-sans">
                              <thead>
                                <tr className="bg-gray-50 text-center font-bold">
                                  <th className="border border-black px-1.5 py-1 w-8">No.</th>
                                  <th className="border border-black px-1.5 py-1 w-36">Jenis Barang</th>
                                  <th className="border border-black px-1.5 py-1">Spesifikasi / Merk</th>
                                  <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                                  <th className="border border-black px-1.5 py-1 w-32">Kelengkapan</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="align-top">
                                  <td className="border border-black px-1.5 py-1 text-center font-bold">1.</td>
                                  <td className="border border-black px-1.5 py-1 font-semibold">
                                    {jenisKendaraanDisplay}
                                    <span className="block text-[8.5px] font-mono text-black/80 font-normal">
                                      {item.kode_bmn || item.itemCode || '3.02.01.01.002'}
                                    </span>
                                  </td>
                                  <td className="border border-black px-1.5 py-1 space-y-0.5">
                                    <p><strong>Merk :</strong> {merkStr}</p>
                                    <p><strong>Tipe :</strong> {tipeStr}</p>
                                    <p><strong>Warna :</strong> {warnaStr}</p>
                                    <p><strong>No. Rangka :</strong> {noRangkaStr}</p>
                                    <p><strong>No. Mesin :</strong> {noMesinStr}</p>
                                    <p><strong>Th. Buat :</strong> {thBuatStr}</p>
                                    <p><strong>Nopol :</strong> {nopolStr}</p>
                                  </td>
                                  <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                                  <td className="border border-black px-1.5 py-1">
                                    {customKelengkapan ? (
                                      <div>{customKelengkapan.split('; ').map((k, idx) => <p key={idx}>{k}</p>)}</div>
                                    ) : (
                                      <div>
                                        <p>1. Kunci Utama</p>
                                        <p>2. {item.itemName?.toLowerCase().includes('motor') ? 'Helm' : 'STNK'}</p>
                                        <p>3. STNK</p>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* POIN-POIN KETENTUAN */}
                        {jenisMutasi === 'pengembalian' ? (
                          <>
                            <div className="flex items-start gap-1.5">
                              <span>2.</span>
                              <p className="flex-1">
                                <em>Pihak Pertama</em> berhak menyimpan atau mendistribusikan barang inventaris tersebut untuk kepentingan dinas.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>3.</span>
                              <p className="flex-1">
                                <em>Pihak Pertama</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-start gap-1.5">
                              <span>2.</span>
                              <p className="flex-1">
                                <em>Pihak Kedua</em> berhak menggunakan barang inventaris tersebut sepanjang untuk kepentingan dinas.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>3.</span>
                              <p className="flex-1">
                                <em>Pihak Kedua</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>4.</span>
                              <p className="flex-1">
                                <em>Pihak Kedua</em> dilarang merubah bentuk, warna dan ukuran serta dilarang menjual, menggadaikan, pinjam pakai kepada pihak lainnya.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>5.</span>
                              <p className="flex-1">
                                Apabila barang inventaris tersebut hilang ataupun mengalami kerusakan karena kelalaian <em>Pihak Kedua</em>, maka <em>Pihak Kedua</em> memiliki kewajiban untuk mengganti dan memperbaiki barang inventaris tersebut.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>6.</span>
                              <p className="flex-1">
                                <em>Pihak pertama</em> sewaktu-waktu dapat menarik kembali barang inventaris dimaksud guna memenuhi kebutuhan organisasi yang bersifat mendesak.
                              </p>
                            </div>

                            <div className="flex items-start gap-1.5">
                              <span>7.</span>
                              <p className="flex-1">
                                Apabila <em>Pihak Kedua</em> pindah/keluar instansi maka barang inventaris tersebut harus diserahkan kepada Pejabat Pengganti atas sepengetahuan <em>Pihak Pertama</em> dan tidak boleh dibawa.
                              </p>
                            </div>
                          </>
                        )}
                      </div>

                      {/* LAMPIRAN DOKUMENTASI FOTO FISIK (Jika ada foto mutasi / pengembalian) */}
                      {(printBast.foto_fisik_url || printBast.foto_fisik) && (
                        <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                            Lampiran Dokumentasi Fisik Kondisi Kendaraan Dinas
                          </p>
                          <div className="flex justify-center">
                            <img
                              src={printBast.foto_fisik_url || printBast.foto_fisik}
                              alt="Foto Fisik Kendaraan"
                              className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                            />
                          </div>
                        </div>
                      )}

                      <p className="pt-1 text-[10px]">
                        {jenisMutasi === 'pengembalian'
                          ? 'Demikian Berita Acara Serah Terima Barang Inventaris Inspektorat Jenderal Kemendagri ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.'
                          : 'Demikian Berita Acara Serah Terima Barang Inventaris ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.'}
                      </p>

                      {/* TANDA TANGAN */}
                      <div className="pt-3 space-y-3 font-sans break-inside-avoid">
                        <div className="grid grid-cols-2 text-center text-[10.5px]">
                          <div>
                            <p className="font-bold tracking-wide uppercase mb-8">PIHAK PERTAMA</p>
                            <p className="font-bold underline text-black">Andi Agung Febrianto, S.STP, M.Kessos</p>
                            <p className="text-[9.5px] font-mono mt-0.5">NIP. 19900217 201206 1 002</p>
                          </div>

                          <div>
                            <p className="font-bold tracking-wide uppercase mb-8">PIHAK KEDUA</p>
                            <p className="font-bold underline text-black">{namaPihakKedua}</p>
                            <p className="text-[9.5px] font-mono mt-0.5">NIP. {nipPihakKedua}</p>
                          </div>
                        </div>

                        <div className="text-center text-[10.5px] pt-1">
                          <p className="font-bold tracking-wide uppercase">MENGETAHUI</p>
                          <p className="text-[10px] mb-8">Sekretaris,</p>
                          <p className="font-bold underline text-black">Dr. Ir. Bachril Bakri, M.App.Sc</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. 19661122 199303 1 001</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              }

              // --- FORMAT 3 & 4 & 5: TIK / LAPTOP / BARANG TETAP (GAMBAR 1, 2, & KIR) ---
              const item = printBast.item || {}
              const rawMerkTipe = item.merk_tipe || ''
              let merkDisplay = rawMerkTipe.split(' ')[0] || item.itemName || 'Notebook HP'
              let tipeDisplay = rawMerkTipe || (item.nomor_seri ? `SN: ${item.nomor_seri}` : '240 G6 Intel Core i5-7200U')
              if (rawMerkTipe.toLowerCase().startsWith('asus')) {
                merkDisplay = 'Asus'
                tipeDisplay = rawMerkTipe.replace(/^asus\s*/i, '') || 'Zenbook 14 OLED UX3405CA'
              } else if (rawMerkTipe.toLowerCase().startsWith('lenovo')) {
                merkDisplay = 'Lenovo'
                tipeDisplay = rawMerkTipe.replace(/^lenovo\s*/i, '') || 'ThinkPad T14s'
              } else if (rawMerkTipe.toLowerCase().startsWith('hp')) {
                merkDisplay = 'Notebook HP'
                tipeDisplay = rawMerkTipe.replace(/^hp\s*/i, '') || '240 G6 Intel Core i5-7200U'
              }

              return (
                <div className="doc-print-area font-sans text-black leading-tight">
                  {/* KOP SURAT */}
                  <div className="pb-2 mb-3">
                    <div className="flex items-center gap-3">
                      <img src={logoKemendagri} alt="Logo Kemendagri" className="w-14 h-16 object-contain shrink-0" />
                      <div className="text-center flex-1 pr-6 font-sans">
                        <p className="text-xs font-semibold tracking-wider uppercase text-black">
                          KEMENTERIAN DALAM NEGERI<br />REPUBLIK INDONESIA
                        </p>
                        <p className="text-base font-bold uppercase tracking-tight text-black mt-0.5">INSPEKTORAT JENDERAL</p>
                        <p className="text-[9.5px] text-black leading-tight mt-0.5">
                          Jalan Medan Merdeka Timur nomor 8 Jakarta 10110, Telepon (021) 3846391<br />
                          Fax. (021) 384 9422 Website: www.itjen.kemendagri.go.id
                        </p>
                      </div>
                    </div>
                    <div className="border-b-[3px] border-black mt-2 pb-[2px]">
                      <div className="border-b border-black"></div>
                    </div>
                  </div>

                  {/* JUDUL BAST */}
                  <div className="text-center mb-3">
                    <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                      {jenisMutasi === 'pengembalian'
                        ? 'BERITA ACARA SERAH TERIMA PENGEMBALIAN'
                        : jenisMutasi === 'mutasi_ruangan'
                        ? 'BERITA ACARA SERAH TERIMA MUTASI RUANGAN'
                        : 'BERITA ACARA SERAH TERIMA'}<br />
                      INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                    </h2>
                    <p className="text-[10px] font-mono mt-0.5">Nomor : {docNo}</p>
                  </div>

                  {/* ISI DOKUMEN */}
                  <div className="text-[10.5px] leading-tight space-y-2 text-justify">
                    <p>{formatTanggalTerbilang(printBast.tanggal_mutasi)}</p>

                    {/* IDENTITAS PIHAK PERTAMA & KEDUA */}
                    <div className="space-y-1.5 pl-2 text-[10px]">
                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">1.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: Andi Agung Febrianto, S.STP, M.Kessos</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: 19900217 201206 1 002</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          : Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Pertama</em>.
                        </span>
                      </div>

                      <div className="grid grid-cols-12 gap-1">
                        <span className="col-span-1">2.</span>
                        <span className="col-span-2">Nama</span>
                        <span className="col-span-9 font-bold">: {namaPihakKedua}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">NIP</span>
                        <span className="col-span-9 font-mono">: {nipPihakKedua}</span>

                        <span className="col-span-1"></span>
                        <span className="col-span-2">Jabatan</span>
                        <span className="col-span-9">
                          {jenisMutasi === 'mutasi_ruangan' ? (
                            <>
                              : Penanggung Jawab Ruangan <strong>[{tujuan.code}] {tujuan.name}</strong> Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                            </>
                          ) : (
                            <>
                              : {jabatanPihakKedua}, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <p className="pt-0.5 text-[10px]">
                      Dengan ini kedua belah pihak sepakat melakukan Serah Terima Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut :
                    </p>

                    {/* BUTIR 1 */}
                    <div className="space-y-1.5 pl-1 text-[10px] leading-tight">
                      <div className="flex items-start gap-1.5">
                        <span>1.</span>
                        <div className="flex-1">
                          {jenisMutasi === 'pengembalian' ? (
                            <>
                              <em>Pihak Kedua</em> menyerahkan dan mengembalikan Barang Inventaris Inspektorat Jenderal Kemendagri untuk kepentingan dinas dengan spesifikasi dan kelengkapan sebagai berikut :
                            </>
                          ) : jenisMutasi === 'mutasi_ruangan' ? (
                            <>
                              <em>Pihak Pertama</em> menyerahkan Barang Inventaris Tetap Inspektorat Jenderal Kementerian Dalam Negeri untuk ditempatkan pada ruangan <strong>[{tujuan.code}] {tujuan.name}</strong> dalam keadaan baik dengan spesifikasi sebagai berikut :
                            </>
                          ) : (
                            <>
                              <em>Pihak Pertama</em> menyerahkan Barang Inventaris Inspektorat Jenderal Kementerian Dalam Negeri dalam keadaan baik dengan spesifikasi dan kelengkapan sebagai berikut :
                            </>
                          )}

                          {/* TABEL BARANG (GAMBAR 1 & GAMBAR 2 & KIR) */}
                          <table className="w-full text-[9.5px] border-collapse border border-black my-1.5 font-sans">
                            <thead>
                              <tr className="bg-gray-50 text-center font-bold">
                                <th className="border border-black px-1.5 py-1 w-8">
                                  {jenisMutasi === 'pengembalian' ? 'No' : 'No.'}
                                </th>
                                <th className="border border-black px-1.5 py-1 w-44">Jenis Barang</th>
                                <th className="border border-black px-1.5 py-1">
                                  {jenisMutasi === 'pengembalian' ? 'Spesifikasi / Merk' : 'Spesifikasi/Merk'}
                                </th>
                                <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                                <th className="border border-black px-1.5 py-1 w-36">Kelengkapan</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="align-top">
                                <td className="border border-black px-1.5 py-1 text-center font-bold">1.</td>
                                <td className="border border-black px-1.5 py-1 font-semibold">
                                  {item.itemName || 'Notebook'}
                                  <span className="block text-[8.5px] font-mono text-black/80 font-normal">
                                    {item.kode_bmn || item.itemCode || '3.10.01.02.003.224'}
                                  </span>
                                </td>
                                <td className="border border-black px-1.5 py-1">
                                  <p><strong>Merk:</strong> {merkDisplay}</p>
                                  <p><strong>Tipe:</strong> {tipeDisplay}</p>
                                  {item.nomor_seri && <p className="text-[8.5px] text-black/70">SN: {item.nomor_seri}</p>}
                                </td>
                                <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                                <td className="border border-black px-1.5 py-1">
                                  {customKelengkapan ? (
                                    <div>{customKelengkapan.split('; ').map((k, idx) => <p key={idx}>{k}</p>)}</div>
                                  ) : jenisMutasi === 'pengembalian' ? (
                                    <div>
                                      <p>1. Charger</p>
                                      <p>2. Sleeve / Tas</p>
                                    </div>
                                  ) : jenisMutasi === 'mutasi_ruangan' ? (
                                    <div>
                                      <p>KIR Ruangan</p>
                                      <p className="text-[8.5px] text-black/70">
                                        Rute: [{asal.code}] âž” [{tujuan.code}]
                                      </p>
                                    </div>
                                  ) : (
                                    <p>1 Unit charger</p>
                                  )}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* KETENTUAN SPESIFIK */}
                      {jenisMutasi === 'pengembalian' ? (
                        <>
                          {/* GAMBAR 2: PENGEMBALIAN LAPTOP/TIK */}
                          <div className="flex items-start gap-1.5">
                            <span>2.</span>
                            <p className="flex-1">
                              <em>Pihak Pertama</em> berhak menyimpan atau mendistribusikan barang inventaris tersebut untuk kepentingan dinas.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>3.</span>
                            <p className="flex-1">
                              <em>Pihak Pertama</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.
                            </p>
                          </div>
                        </>
                      ) : jenisMutasi === 'mutasi_ruangan' ? (
                        <>
                          {/* BARANG TETAP RUANGAN (KIR) */}
                          <div className="flex items-start gap-1.5">
                            <span>2.</span>
                            <p className="flex-1">
                              Barang inventaris tetap tersebut wajib dicatat dan diinventarisasi pada <strong>Kartu Inventaris Ruangan (KIR)</strong> ruangan tujuan <strong>[{tujuan.code}] {tujuan.name}</strong>.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>3.</span>
                            <p className="flex-1">
                              <em>Pihak Kedua</em> bertanggung jawab penuh atas keutuhan fisik, keamanan, dan pemeliharaan barang inventaris di dalam ruangan tersebut untuk kepentingan dinas.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>4.</span>
                            <p className="flex-1">
                              Barang inventaris tetap <strong>dilarang dipindahkan keluar dari ruangan</strong> tanpa koordinasi dan persetujuan tertulis dari Pengelola BMN (Bagian Umum dan Keuangan).
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>5.</span>
                            <p className="flex-1">
                              Apabila terjadi kerusakan atau kebutuhan pemeliharaan, <em>Pihak Kedua</em> segera mengajukan usulan perbaikan melalui sistem pengajuan servis BMN Itjen Kemendagri.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>6.</span>
                            <p className="flex-1">
                              Apabila terjadi renovasi atau perubahan tata letak ruangan kantor, pemindahan barang wajib dituangkan kembali dalam Berita Acara Serah Terima Mutasi Ruangan yang baru.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* GAMBAR 1: PENYERAHAN LAPTOP/TIK */}
                          <div className="flex items-start gap-1.5">
                            <span>2.</span>
                            <p className="flex-1">
                              <em>Pihak Kedua</em> berhak menggunakan barang inventaris tersebut sepanjang untuk kepentingan dinas.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>3.</span>
                            <p className="flex-1">
                              <em>Pihak Kedua</em> bertanggungjawab atas perawatan, pemeliharaan dan pengamanan.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>4.</span>
                            <p className="flex-1">
                              <em>Pihak Kedua</em> dilarang merubah bentuk, warna dan ukuran serta dilarang menjual, menggadaikan dan pinjam pakai kepada pihak lainnya.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>5.</span>
                            <p className="flex-1">
                              Apabila barang inventaris tersebut hilang ataupun mengalami kerusakan karena kelalaian <em>Pihak Kedua</em>, maka <em>Pihak Kedua</em> memiliki kewajiban untuk mengganti dan memperbaiki barang inventaris tersebut.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>6.</span>
                            <p className="flex-1">
                              <em>Pihak pertama</em> sewaktu-waktu dapat menarik kembali barang inventaris dimaksud guna memenuhi kebutuhan organisasi yang bersifat mendesak.
                            </p>
                          </div>

                          <div className="flex items-start gap-1.5">
                            <span>7.</span>
                            <p className="flex-1">
                              Apabila <em>Pihak Kedua</em> pindah/keluar instansi maka barang inventaris tersebut harus diserahkan kepada Pejabat Pengganti atas sepengetahuan <em>Pihak Pertama</em> dan tidak boleh dibawa.
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* LAMPIRAN DOKUMENTASI FOTO FISIK (Jika ada foto mutasi / pengembalian) */}
                    {(printBast.foto_fisik_url || printBast.foto_fisik) && (
                      <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                          Lampiran Dokumentasi Fisik Kondisi Barang Milik Negara
                        </p>
                        <div className="flex justify-center">
                          <img
                            src={printBast.foto_fisik_url || printBast.foto_fisik}
                            alt="Foto Fisik BMN"
                            className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                          />
                        </div>
                      </div>
                    )}

                    <p className="pt-1 text-[10px]">
                      {jenisMutasi === 'pengembalian'
                        ? 'Demikian Berita Acara Serah Terima Barang Inventaris Inspektorat Jenderal Kemendagri ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.'
                        : 'Demikian Berita Acara Serah Terima Barang Inventaris ini dibuat 2 (dua) rangkap dan ditandatangani oleh kedua belah pihak untuk dapat dipergunakan sebagaimana mestinya.'}
                    </p>

                    {/* TANDA TANGAN */}
                    <div className="pt-3 space-y-3 font-sans break-inside-avoid">
                      <div className="grid grid-cols-2 text-center text-[10.5px]">
                        <div>
                          <p className="font-bold tracking-wide uppercase mb-8">PIHAK PERTAMA</p>
                          <p className="font-bold underline text-black">Andi Agung Febrianto, S.STP, M.Kessos</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. 19900217 201206 1 002</p>
                        </div>

                        <div>
                          <p className="font-bold tracking-wide uppercase mb-8">PIHAK KEDUA</p>
                          <p className="font-bold underline text-black">{namaPihakKedua}</p>
                          <p className="text-[9.5px] font-mono mt-0.5">NIP. {nipPihakKedua}</p>
                        </div>
                      </div>

                      <div className="text-center text-[10.5px] pt-1">
                        <p className="font-bold tracking-wide uppercase">MENGETAHUI</p>
                        <p className="text-[10px] mb-8">Sekretaris,</p>
                        <p className="font-bold underline text-black">Dr. Ir. Bachril Bakri, M.App.Sc</p>
                        <p className="text-[9.5px] font-mono mt-0.5">NIP. 19661122 199303 1 001</p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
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
                <span className="text-xs font-semibold">Bukti Foto Fisik BAST / Mutasi</span>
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
                alt="Foto Fisik"
                className="max-h-[75vh] w-auto max-w-full rounded object-contain shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default Pelacakan

