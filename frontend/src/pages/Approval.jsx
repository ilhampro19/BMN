import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import {
  CheckCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Laptop,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Search,
  AlertCircle,
  FileText,
  Check,
  X,
  Wrench,
  User,
  DollarSign,
  Info,
  Car,
  Printer,
  Filter,
  Eye,
  QrCode,
  Download,
  Camera,
  Image,
  Building2,
} from 'lucide-react'
import QRCode from 'qrcode'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { API_BASE_URL } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { showAlert, showToast } from '../lib/alerts'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'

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

function getUnitDetails(unitName = '') {
  const u = (unitName || '').toLowerCase()
  if (u.includes('wilayah 1') || u.includes('wilayah i') || u.includes('inspektorat 1') || u.includes('inspektorat i')) {
    return {
      code: 'Insp.I',
      jabatan: 'Inspektur Wilayah I',
      nama: 'Dr. Drs. Teguh Narutomo, M.M.',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '196708151993031001',
    }
  }
  if (u.includes('wilayah 2') || u.includes('wilayah ii') || u.includes('inspektorat 2') || u.includes('inspektorat ii')) {
    return {
      code: 'Insp.II',
      jabatan: 'Inspektur Wilayah II',
      nama: 'Dedi Winarwan, S.STP, M.Si',
      pangkat: 'Pembina Utama Muda (IV/c)',
      nip: '197711201997111001',
    }
  }
  if (u.includes('wilayah 3') || u.includes('wilayah iii') || u.includes('inspektorat 3') || u.includes('inspektorat iii')) {
    return {
      code: 'Insp.III',
      jabatan: 'Inspektur III',
      nama: 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '197306091993111002',
    }
  }
  if (u.includes('wilayah 4') || u.includes('wilayah iv') || u.includes('inspektorat 4') || u.includes('inspektorat iv')) {
    return {
      code: 'Insp.IV',
      jabatan: 'Inspektur Wilayah IV',
      nama: 'Dr. Arsan Latif, M.Si',
      pangkat: 'Pembina Utama Madya (IV/d)',
      nip: '196909051992031003',
    }
  }
  if (u.includes('khusus')) {
    return {
      code: 'Insp.Khusus',
      jabatan: 'Inspektur Khusus',
      nama: 'Teguh Hariono, S.T., M.Si',
      pangkat: 'Pembina Utama Muda (IV/c)',
      nip: '197204121998031002',
    }
  }
  return {
    code: 'Set.Itjen',
    jabatan: 'Sekretaris Inspektorat Jenderal',
    nama: 'Ahmad Husin Tambunan, S.STP, M.Si',
    pangkat: 'Pembina Utama Madya (IV/d)',
    nip: '197605151995111001',
  }
}

const WASRIK_API = `${API_BASE_URL}/peminjaman-wasrik`
const MUTASI_API = `${API_BASE_URL}/mutasi-lokasi`
const SERVIS_API = `${API_BASE_URL}/pengajuan-servis`

function QrSignatureBlock({
  roleLabel,
  jabatan,
  nama,
  pangkat,
  nip,
  docNo = 'DOK-BMN-ITJEN',
  ttdMode = 'langsung',
  align = 'center',
}) {
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    if (ttdMode === 'qr') {
      const verifyUrl = `${window.location.origin}/validasi-dokumen?no=${encodeURIComponent(docNo)}&nip=${encodeURIComponent(nip || '')}&sign=BSRE_VERIFIED`
      QRCode.toDataURL(verifyUrl, {
        width: 140,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then(setQrDataUrl)
        .catch((err) => console.error('QR Error:', err))
    }
  }, [ttdMode, docNo, nip, nama])

  const alignClasses = align === 'left' ? 'items-start text-left' : 'items-center text-center'

  if (ttdMode === 'qr') {
    return (
      <div className={`flex flex-col ${alignClasses} text-black break-inside-avoid`}>
        {roleLabel && <p className="text-gray-600 text-[10px] mb-0.5">{roleLabel}</p>}
        {jabatan && <p className="font-semibold text-[11px] mb-1">{jabatan}</p>}

        {/* KOTAK TANDA TANGAN ELEKTRONIK BSrE */}
        <div className="my-1.5 p-2 bg-white border border-slate-300 rounded-lg shadow-2xs flex items-center gap-2 max-w-[260px] text-left">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR Verifikasi BSrE"
              className="w-15 h-15 object-contain shrink-0 border border-slate-200 rounded p-0.5 bg-white"
            />
          ) : (
            <div className="w-15 h-15 bg-slate-100 rounded flex items-center justify-center text-[10px] text-slate-400 shrink-0">
              QR
            </div>
          )}
          <div className="flex-1 text-[8.5px] leading-tight text-slate-800">
            <span className="font-bold text-navy block text-[9px] uppercase tracking-tight">
              Ditandatangani Elektronik
            </span>
            <span className="font-semibold text-black block truncate mt-0.5" title={nama}>
              {nama || 'Pejabat Penandatangan'}
            </span>
            <span className="text-gray-600 font-mono block text-[8px]">
              NIP. {nip || '-'}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[7.5px] font-semibold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded mt-1 border border-emerald-200">
              ✓ BSrE BSSN Certified
            </span>
          </div>
        </div>

        <p className="font-bold underline text-[10.5px] mt-0.5">{nama || '-'}</p>
        {pangkat && <p className="text-[9.5px] text-gray-700">{pangkat}</p>}
        <p className="text-[9.5px] font-mono text-gray-800">NIP. {nip || '-'}</p>
      </div>
    )
  }

  // TTD Langsung (Basah)
  return (
    <div className={`flex flex-col ${alignClasses} text-black break-inside-avoid`}>
      {roleLabel && <p className="text-gray-600 text-[10px] mb-0.5">{roleLabel}</p>}
      {jabatan && <p className="font-semibold text-[11px]">{jabatan}</p>}

      {/* Ruang kosong untuk tanda tangan basah dan stempel dinas saat dicetak */}
      <div className="h-16 my-1" />

      <p className="font-bold underline text-[10.5px]">{nama || '-'}</p>
      {pangkat && <p className="text-[9.5px] text-gray-700">{pangkat}</p>}
      <p className="text-[9.5px] font-mono text-gray-800">NIP. {nip || '-'}</p>
    </div>
  )
}

function Approval() {
  const { user } = useAuth()
  const isOperator = user?.role === 'operator'
  const isPimpinan = user?.role === 'pimpinan'
  const isAdmin = user?.role === 'admin'

  const [searchParams, setSearchParams] = useSearchParams()
  const tabQuery = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    tabQuery === 'mutasi' || tabQuery === 'wasrik' ? tabQuery : 'servis'
  )

  useEffect(() => {
    const currentTab = searchParams.get('tab')
    if (currentTab === 'servis' || currentTab === 'mutasi' || currentTab === 'wasrik') {
      setActiveTab(currentTab)
    } else if (!currentTab) {
      setActiveTab('servis')
    }
  }, [searchParams])

  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('semua')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  function handleTabChange(tabKey) {
    setActiveTab(tabKey)
    setSearchParams({ tab: tabKey })
    setSearch('')
    setFilterStatus('semua')
    setCurrentPage(1)
  }
  const [servisList, setServisList] = useState([])
  const [mutasiList, setMutasiList] = useState([])
  const [wasrikList, setWasrikList] = useState([])
  const [loading, setLoading] = useState(true)

  // Modal Approval / Rejection
  // selectedAction: { type: 'approve' | 'reject', item: obj, category: 'servis_operator' | 'servis_pimpinan' | 'mutasi' | 'wasrik' }
  const [selectedAction, setSelectedAction] = useState(null)
  const [catatan, setCatatan] = useState('')
  const [estimasiBiaya, setEstimasiBiaya] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Selesai Servis Modal State
  const [selesaiTarget, setSelesaiTarget] = useState(null)
  const [selesaiForm, setSelesaiForm] = useState({ biaya_aktual: '', kapitalisasi: false, tambah_umur_tahun: 0, deskripsi_tambahan: '' })
  const [selesaiSubmitting, setSelesaiSubmitting] = useState(false)

  // State Cetak / Preview Dokumen Resmi
  const [ttdMode, setTtdMode] = useState('langsung') // 'langsung' | 'qr'
  const [printNotaDinas, setPrintNotaDinas] = useState(null)
  const [printMutasiDoc, setPrintMutasiDoc] = useState(null)
  const [printWasrikDoc, setPrintWasrikDoc] = useState(null)
  const [previewFoto, setPreviewFoto] = useState(null)
  const [signatory, setSignatory] = useState({
    jabatan: '',
    nama: '',
    pangkat: '',
    nip: '',
  })

  function openPrintNotaDinas(item, mode = 'langsung') {
    const defaults = getUnitDetails(item.unit_kerja)
    setSignatory({
      jabatan: defaults.jabatan,
      nama: item.nama_pemohon && item.nama_pemohon !== 'Staf Pegawai' ? item.nama_pemohon : defaults.nama,
      pangkat: defaults.pangkat,
      nip: item.nip_pemohon || defaults.nip,
    })
    setTtdMode(mode)
    setPrintNotaDinas(item)
  }

  function openPrintMutasi(item, mode = 'langsung') {
    setTtdMode(mode)
    setPrintMutasiDoc(item)
  }

  function openPrintWasrik(item, mode = 'langsung') {
    setTtdMode(mode)
    setPrintWasrikDoc(item)
  }

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    try {
      setLoading(true)
      const [servisRes, mutasiRes, wasrikRes] = await Promise.all([
        api.get(SERVIS_API),
        api.get(MUTASI_API),
        api.get(WASRIK_API),
      ])
      setServisList(Array.isArray(servisRes.data) ? servisRes.data : (servisRes.data?.data || []))
      setMutasiList(Array.isArray(mutasiRes.data) ? mutasiRes.data : (mutasiRes.data?.data || []))
      setWasrikList(Array.isArray(wasrikRes.data) ? wasrikRes.data : (wasrikRes.data?.data || []))
    } catch (err) {
      console.error('Gagal memuat data approval', err)
    } finally {
      setLoading(false)
    }
  }

  // Pending counts
  const safeServisList = Array.isArray(servisList) ? servisList : []
  const safeMutasiList = Array.isArray(mutasiList) ? mutasiList : []
  const safeWasrikList = Array.isArray(wasrikList) ? wasrikList : []

  const pendingServisOperator = safeServisList.filter((s) => s.status === 'diajukan')
  const pendingServisPimpinan = safeServisList.filter((s) => s.status === 'diverifikasi_operator')
  const pendingServis = isOperator
    ? pendingServisOperator
    : isPimpinan
    ? pendingServisPimpinan
    : safeServisList.filter((s) => s.status === 'diajukan' || s.status === 'diverifikasi_operator')

  const pendingMutasi = safeMutasiList.filter((m) => m.status_approval === 'menunggu')
  const pendingWasrikPinjam = safeWasrikList.filter((w) => w.status === 'diajukan')
  const pendingWasrikKembali = safeWasrikList.filter((w) => w.status === 'menunggu_kembali')
  const pendingWasrik = safeWasrikList.filter((w) => w.status === 'diajukan' || w.status === 'menunggu_kembali')

  // Filtered lists
  const filteredServis = safeServisList.filter((item) => {
    if (filterStatus === 'pending') {
      if (isOperator && item.status !== 'diajukan') return false
      if (isPimpinan && item.status !== 'diverifikasi_operator') return false
      if (!isOperator && !isPimpinan && item.status !== 'diajukan' && item.status !== 'diverifikasi_operator') return false
    } else if (filterStatus === 'diajukan' && item.status !== 'diajukan') {
      return false
    } else if (filterStatus === 'diverifikasi_operator' && item.status !== 'diverifikasi_operator') {
      return false
    } else if (filterStatus === 'disetujui' && item.status !== 'disetujui_pimpinan' && item.status !== 'selesai') {
      return false
    } else if (filterStatus === 'ditolak' && !item.status?.includes('ditolak')) {
      return false
    }

    if (!search.trim()) return true
    const q = search.toLowerCase()
    const namaBarang = item.item?.itemName || item.nama_barang_custom || ''
    const kodeBarang = item.item?.itemCode || ''
    const nup = item.item?.nup || ''
    const namaPemohon = item.nama_pemohon || ''
    const nip = item.nip_pemohon || ''
    const unitKerja = item.unit_kerja || ''
    const noNd = item.nomor_nota_dinas || ''
    const deskripsi = item.deskripsi_kerusakan || ''
    const nopol = item.item?.nomor_polisi || ''

    return (
      namaBarang.toLowerCase().includes(q) ||
      kodeBarang.toLowerCase().includes(q) ||
      String(nup).includes(q) ||
      namaPemohon.toLowerCase().includes(q) ||
      nip.toLowerCase().includes(q) ||
      unitKerja.toLowerCase().includes(q) ||
      noNd.toLowerCase().includes(q) ||
      deskripsi.toLowerCase().includes(q) ||
      nopol.toLowerCase().includes(q)
    )
  })

  const filteredMutasi = safeMutasiList.filter((m) => {
    if (filterStatus === 'menunggu' && m.status_approval !== 'menunggu') return false
    if (filterStatus === 'disetujui' && m.status_approval !== 'disetujui') return false
    if (filterStatus === 'ditolak' && m.status_approval !== 'ditolak') return false

    if (!search.trim()) return true
    const q = search.toLowerCase()
    const itemName = m.item?.itemName || ''
    const itemCode = m.item?.itemCode || ''
    const nup = m.item?.nup || ''
    const asal = m.lokasi_asal || ''
    const tujuan = m.lokasi_tujuan || ''
    const pj = m.penanggung_jawab || ''
    const ket = m.keterangan || ''

    return (
      itemName.toLowerCase().includes(q) ||
      itemCode.toLowerCase().includes(q) ||
      String(nup).includes(q) ||
      asal.toLowerCase().includes(q) ||
      tujuan.toLowerCase().includes(q) ||
      pj.toLowerCase().includes(q) ||
      ket.toLowerCase().includes(q)
    )
  })

  const filteredWasrik = safeWasrikList.filter((w) => {
    if (filterStatus === 'pending') {
      if (w.status !== 'diajukan' && w.status !== 'menunggu_kembali') return false
    } else if (filterStatus === 'diajukan' && w.status !== 'diajukan') {
      return false
    } else if (filterStatus === 'menunggu_kembali' && w.status !== 'menunggu_kembali') {
      return false
    } else if (filterStatus === 'dipinjam' && w.status !== 'dipinjam') {
      return false
    } else if (filterStatus === 'kembali' && w.status !== 'kembali') {
      return false
    } else if (filterStatus === 'ditolak' && w.status !== 'ditolak') {
      return false
    }

    if (!search.trim()) return true
    const q = search.toLowerCase()
    const nama = w.nama_peminjam || ''
    const nip = w.nip_peminjam || ''
    const noSt = w.no_surat_tugas || ''
    const tujuan = w.tujuan_wilayah || ''
    const nopol = w.nomor_polisi || ''
    const jenis = w.jenis_kendaraan || ''
    const itemName = w.item?.itemName || ''
    const itemCode = w.item?.itemCode || ''

    return (
      nama.toLowerCase().includes(q) ||
      nip.toLowerCase().includes(q) ||
      noSt.toLowerCase().includes(q) ||
      tujuan.toLowerCase().includes(q) ||
      nopol.toLowerCase().includes(q) ||
      jenis.toLowerCase().includes(q) ||
      itemName.toLowerCase().includes(q) ||
      itemCode.toLowerCase().includes(q)
    )
  })

  async function handleConfirmAction(e) {
    e.preventDefault()
    if (!selectedAction) return
    setSubmitting(true)

    const { type, item, category } = selectedAction
    let url = ''
    let payload = {}

    if (category === 'servis_operator') {
      url =
        type === 'approve'
          ? `${SERVIS_API}/${item.id || item._id}/verify`
          : `${SERVIS_API}/${item.id || item._id}/reject-operator`
      payload = {
        catatan_operator: catatan || 'Telah diverifikasi fisik dan diteruskan ke Pimpinan.',
        verified_by_operator: user?.name || 'Operator TU Irwil I',
        estimasi_biaya: estimasiBiaya ? Number(estimasiBiaya) : item.estimasi_biaya,
      }
    } else if (category === 'servis_pimpinan') {
      url =
        type === 'approve'
          ? `${SERVIS_API}/${item.id || item._id}/approve`
          : `${SERVIS_API}/${item.id || item._id}/reject`
      payload = {
        catatan_pimpinan: catatan || 'Disetujui untuk pelaksanaan servis BMN.',
        approved_by_pimpinan: user?.name || 'Inspektur Jenderal Kemendagri',
      }
    } else if (category === 'wasrik') {
      url = `${WASRIK_API}/${item.id || item._id}/${type}`
      payload = {
        catatan_approval: catatan || 'Disetujui untuk tugas wasrik.',
        approved_by: user?.name || 'Inspektur Jenderal Kemendagri',
      }
    } else if (category === 'wasrik_kembali') {
      url =
        type === 'approve'
          ? `${WASRIK_API}/${item.id || item._id}/approve-kembali`
          : `${WASRIK_API}/${item.id || item._id}/reject-kembali`
      payload = {
        catatan_approval_kembali:
          catatan ||
          (type === 'approve'
            ? 'Pemeriksaan fisik barang telah selesai dan pengembalian BAST disetujui.'
            : 'Pengembalian belum dapat diterima karena kelengkapan/kondisi belum sesuai.'),
        approved_kembali_by: user?.name || 'Pengelola BMN / Pimpinan',
      }
    } else if (category === 'mutasi') {
      url = `${MUTASI_API}/${item.id || item._id}/${type}`
      payload = {
        catatan_approval: catatan || 'Disetujui.',
        approved_by: user?.name || 'Inspektur Jenderal Kemendagri',
      }
    }

    try {
      await api.post(url, payload)
      await fetchAll()
      setSelectedAction(null)
      setCatatan('')
      setEstimasiBiaya('')
      const actionLabel = type === 'approve' ? 'disetujui' : 'ditolak'
      showToast.success('Tindakan Berhasil', `Pengajuan berhasil ${actionLabel}.`)
    } catch (err) {
      showAlert.error('Gagal Memproses', err.response?.data?.message || 'Terjadi kesalahan saat memproses tindakan approval.')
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

  function formatRupiah(num) {
    if (!num) return '-'
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num)
  }

  return (
    <Layout>
      <div className={printNotaDinas || printMutasiDoc || printWasrikDoc ? "print:hidden" : ""}>
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-navy/10 text-navy uppercase tracking-wider">
                Approval &amp; Verifikasi
              </span>
              <span className="text-xs text-ink/40 font-mono-ledger">
                Itjen Kemendagri
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink flex items-center gap-2.5 mt-1 tracking-tight">
              <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center shrink-0">
                <ShieldCheck size={22} />
              </div>
              <span>{isOperator ? 'Verifikasi Usulan (Tata Usaha)' : 'Persetujuan (Approval) Usulan BMN'}</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink/60 mt-1 max-w-2xl leading-relaxed">
              {activeTab === 'servis'
                ? 'Validasi usulan perbaikan & servis BMN oleh staf unit kerja (Alur: Staf ➔ Operator TU ➔ Pimpinan Itjen)'
                : activeTab === 'mutasi'
                ? 'Validasi pemindahan/mutasi lokasi ruangan barang inventaris & penerbitan BAST resmi'
                : 'Persetujuan izin peminjaman perangkat BMN dan kendaraan dinas operasional untuk tugas wasrik'}
            </p>
          </div>
        </div>



        {/* TAB 1: PENGAJUAN SERVIS BMN (ALUR STAF -> OPERATOR -> PIMPINAN) */}
        {activeTab === 'servis' && (
          <div className="space-y-4">
            {/* FILTER SEARCH */}
            <div className="bg-white p-4 rounded-xl border border-black/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative flex-1 w-full sm:max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  type="text"
                  placeholder="Cari pemohon, barang, nomor ND, atau uraian kerusakan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-black/10 rounded-lg bg-gray-50 focus:bg-white outline-none focus:border-navy"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                <Filter size={13} className="text-ink/40 shrink-0" />
                <button
                  type="button"
                  onClick={() => setFilterStatus('semua')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'semua' ? 'bg-navy text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Semua ({safeServisList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('pending')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'pending' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Menunggu ({pendingServis.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('disetujui')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'disetujui' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Disetujui / Selesai
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('ditolak')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'ditolak' ? 'bg-red-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Ditolak
                </button>
              </div>
            </div>

            {/* TABLE DATA SEPERTI BAST */}
            <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden">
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
                    ) : filteredServis.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-8 sm:p-12 text-center">
                          <div className="max-w-md mx-auto flex flex-col items-center">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                              <Wrench size={26} />
                            </div>
                            <h4 className="text-sm font-bold text-slate-800">Tidak Ada Usulan Servis</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                              {search || filterStatus !== 'semua'
                                ? 'Tidak ada usulan servis yang cocok dengan kata kunci atau filter status saat ini.'
                                : 'Saat ini belum ada pengajuan servis BMN yang memerlukan tindakan verifikasi atau persetujuan.'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginateList(filteredServis, currentPage, itemsPerPage).paginatedItems.map((item) => {
                        const isKendaraan = Boolean(item.item?.nomor_polisi || item.item?.kategori_item?.kodeKategori === 'KAT-KND')
                        const namaBarang = item.item?.itemName || item.nama_barang_custom || 'Barang Inventaris'
                        const isPendingOperator = item.status === 'diajukan'
                        const isPendingPimpinan = item.status === 'diverifikasi_operator'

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
                                  {item.item?.itemCode ? `${item.item.itemCode} • NUP: ${item.item.nup || '0001'}` : 'Non-Katalog BMN'}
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
                                  Kategori: {item.kategori_servis?.replace(/_/g, ' ')}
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
                                {item.status === 'diajukan' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                    <Clock size={12} className="animate-pulse" /> Verifikasi Operator
                                  </span>
                                )}
                                {item.status === 'diverifikasi_operator' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                    <Clock size={12} /> Menunggu Pimpinan
                                  </span>
                                )}
                                {item.status === 'disetujui_pimpinan' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 size={12} /> Disetujui Pimpinan
                                  </span>
                                )}
                                {item.status === 'selesai' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 size={12} /> Selesai Diservis
                                  </span>
                                )}
                                {item.status?.includes('ditolak') && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
                                    <XCircle size={12} /> {item.status === 'ditolak_operator' ? 'Ditolak Operator' : 'Ditolak Pimpinan'}
                                  </span>
                                )}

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
                                {/* TAHAP OPERATOR */}
                                {isPendingOperator && (isOperator || isAdmin) && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedAction({
                                          type: 'approve',
                                          item,
                                          category: 'servis_operator',
                                        })
                                        setCatatan('Telah diverifikasi fisik dan diteruskan ke Pimpinan.')
                                        setEstimasiBiaya(item.estimasi_biaya || '')
                                      }}
                                      className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                      title="Verifikasi fisik & teruskan ke Pimpinan"
                                    >
                                      <Check size={13} /> Verifikasi
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedAction({
                                          type: 'reject',
                                          item,
                                          category: 'servis_operator',
                                        })
                                        setCatatan('')
                                      }}
                                      className="inline-flex items-center gap-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                      title="Tolak usulan servis"
                                    >
                                      <X size={13} /> Tolak
                                    </button>
                                  </>
                                )}

                                {/* TAHAP PIMPINAN */}
                                {isPendingPimpinan && (isPimpinan || isAdmin) && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedAction({
                                          type: 'approve',
                                          item,
                                          category: 'servis_pimpinan',
                                        })
                                        setCatatan('Disetujui untuk perbaikan BMN.')
                                      }}
                                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                      title="Setujui perbaikan BMN"
                                    >
                                      <Check size={13} /> Setujui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedAction({
                                          type: 'reject',
                                          item,
                                          category: 'servis_pimpinan',
                                        })
                                        setCatatan('')
                                      }}
                                      className="inline-flex items-center gap-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                      title="Tolak usulan servis"
                                    >
                                      <X size={13} /> Tolak
                                    </button>
                                  </>
                                )}

                                {/* SELESAIKAN SERVIS */}
                                {(isOperator || isAdmin) && item.status === 'disetujui_pimpinan' && (
                                  <button
                                    type="button"
                                    onClick={() => handleSelesaiServis(item)}
                                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                    title="Selesaikan perbaikan servis"
                                  >
                                    <CheckCircle2 size={13} /> Selesaikan Servis
                                  </button>
                                )}

                                {/* LIHAT & UNDUH DOKUMEN NOTA DINAS */}
                                <button
                                  type="button"
                                  onClick={() => openPrintNotaDinas(item, 'langsung')}
                                  className="inline-flex items-center gap-1.5 text-xs bg-white text-navy hover:bg-navy/5 border border-navy/30 px-2.5 py-1.5 font-medium rounded-lg shadow-2xs cursor-pointer transition-colors"
                                  title="Lihat & Download Dokumen Nota Dinas"
                                >
                                  <Eye size={12} /> Dokumen
                                </button>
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
                totalItems={filteredServis.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                label="pengajuan servis"
              />
            </div>
          </div>
        )}

        {/* TAB 2: MUTASI RUANGAN */}
        {activeTab === 'mutasi' && (
          <div className="space-y-4">
            {!isPimpinan && pendingMutasi.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5 shadow-2xs">
                <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">Otoritas Persetujuan:</span> Anda login sebagai <strong>{user?.name || 'Admin'}</strong>. Sesuai prinsip <em>Segregation of Duties</em> tata kelola BMN Kemendagri, pengesahan dan penandatanganan TTE BAST Mutasi Aset hanya dapat dilakukan oleh akun <strong>Pimpinan / Kuasa Pengguna Barang</strong> (<code>irjen@kemendagri.go.id</code>).
                </div>
              </div>
            )}

            {/* FILTER SEARCH */}
            <div className="bg-white p-4 rounded-xl border border-black/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative flex-1 w-full sm:max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  type="text"
                  placeholder="Cari barang inventaris, asal ruangan, tujuan, atau PJ..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-black/10 rounded-lg bg-gray-50 focus:bg-white outline-none focus:border-navy"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                <Filter size={13} className="text-ink/40 shrink-0" />
                <button
                  type="button"
                  onClick={() => setFilterStatus('semua')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'semua' ? 'bg-navy text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Semua ({safeMutasiList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('menunggu')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'menunggu' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Menunggu ({pendingMutasi.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('disetujui')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'disetujui' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Disetujui
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('ditolak')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'ditolak' ? 'bg-red-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Ditolak
                </button>
              </div>
            </div>

            {/* TABLE DATA SEPERTI BAST */}
            <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50/80 text-ink/60 border-b border-black/10 uppercase tracking-wider font-semibold">
                      <th className="p-4">Barang BMN</th>
                      <th className="p-4">Penanggung Jawab</th>
                      <th className="p-4">Perpindahan Ruangan &amp; Alasan</th>
                      <th className="p-4">Tanggal Mutasi</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {loading ? (
                      <tr>
                        <td colSpan="6" className="text-center p-8 text-ink/40">
                          Memuat data mutasi ruangan...
                        </td>
                      </tr>
                    ) : filteredMutasi.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-8 sm:p-12 text-center">
                          <div className="max-w-md mx-auto flex flex-col items-center">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                              <Building2 size={26} />
                            </div>
                            <h4 className="text-sm font-bold text-slate-800">Tidak Ada Usulan Mutasi Ruangan</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                              {search || filterStatus !== 'semua'
                                ? 'Tidak ada usulan mutasi ruangan yang cocok dengan kata kunci atau filter status saat ini.'
                                : 'Saat ini belum ada pengajuan mutasi ruangan yang memerlukan persetujuan.'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginateList(filteredMutasi, currentPage, itemsPerPage).paginatedItems.map((m) => {
                        const isPending = m.status_approval === 'menunggu'
                        return (
                          <tr key={m.id || m._id} className="hover:bg-gray-50/60 transition-colors">
                            {/* 1. BARANG BMN */}
                            <td className="p-4">
                              <div className="font-semibold text-ink text-sm flex items-center gap-1.5">
                                <Laptop size={14} className="text-navy shrink-0" />
                                <span>{m.item?.itemName || 'Barang Inventaris'}</span>
                              </div>
                              <div className="font-mono text-[11px] text-navy font-medium mt-0.5">
                                {m.item?.itemCode ? `${m.item.itemCode} • NUP: ${m.item?.nup || '0001'}` : 'Kode: -'}
                              </div>
                              {m.item?.nomor_seri && (
                                <div className="text-[10px] text-ink/50 font-mono mt-0.5">
                                  SN: {m.item.nomor_seri}
                                </div>
                              )}
                              {(m.foto_fisik_url || m.foto_fisik) && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewFoto(m.foto_fisik_url || m.foto_fisik)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded cursor-pointer mt-1 transition-colors"
                                >
                                  <Camera size={11} /> Bukti Foto Fisik
                                </button>
                              )}
                            </td>

                            {/* 2. PENANGGUNG JAWAB */}
                            <td className="p-4">
                              <div className="font-semibold text-ink">{m.penanggung_jawab || '—'}</div>
                              {m.nip_penanggung_jawab && (
                                <div className="text-[11px] text-ink/60 font-mono">NIP: {m.nip_penanggung_jawab}</div>
                              )}
                            </td>

                            {/* 3. PERPINDAHAN RUANGAN & ALASAN */}
                            <td className="p-4">
                              {(() => {
                                const ket = String(m.keterangan || '')
                                const isKembali = ket.includes('[PENGEMBALIAN]')
                                const isSerah = ket.includes('[PENYERAHAN]')
                                return (
                                  <div className="mb-1">
                                    {isKembali ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                        BAST Pengembalian Aset
                                      </span>
                                    ) : isSerah ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                        BAST Penyerahan Aset
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                        Mutasi Ruangan
                                      </span>
                                    )}
                                  </div>
                                )
                              })()}
                              <div className="flex items-center gap-1.5 text-xs font-semibold">
                                <span className="text-ink/60">{m.lokasi_asal || 'Lokasi Asal'}</span>
                                <ArrowRight size={13} className="text-navy shrink-0" />
                                <span className="text-navy flex items-center gap-1">
                                  <MapPin size={11} className="text-gold shrink-0" /> {m.lokasi_tujuan}
                                </span>
                              </div>
                              {m.keterangan && (
                                <div className="text-xs text-ink/70 font-medium mt-1 line-clamp-2 max-w-xs" title={m.keterangan}>
                                  Alasan: "{m.keterangan}"
                                </div>
                              )}
                            </td>

                            {/* 4. TANGGAL MUTASI */}
                            <td className="p-4 font-mono-ledger">
                              <div className="text-xs text-ink">
                                {m.tanggal_mutasi
                                  ? new Date(m.tanggal_mutasi).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                                  : '-'}
                              </div>
                            </td>

                            {/* 5. STATUS */}
                            <td className="p-4">
                              <div>
                                {m.status_approval === 'menunggu' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                    <Clock size={12} className="animate-pulse" /> Menunggu Persetujuan
                                  </span>
                                )}
                                {m.status_approval === 'disetujui' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 size={12} /> Disetujui
                                  </span>
                                )}
                                {m.status_approval === 'ditolak' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
                                    <XCircle size={12} /> Ditolak
                                  </span>
                                )}
                                {m.catatan_approval && (
                                  <div className="text-[10px] text-ink/50 mt-1 max-w-[200px] truncate" title={m.catatan_approval}>
                                    Ket: {m.catatan_approval}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* 6. AKSI */}
                            <td className="p-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                {isPending && isPimpinan && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'approve',
                                          item: m,
                                          category: 'mutasi',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                      title="Setujui mutasi ruangan"
                                    >
                                      <Check size={13} /> Setujui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'reject',
                                          item: m,
                                          category: 'mutasi',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                      title="Tolak mutasi ruangan"
                                    >
                                      <X size={13} /> Tolak
                                    </button>
                                  </>
                                )}
                                {isPending && !isPimpinan && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                                    <Clock size={12} className="animate-pulse" /> Menunggu Pimpinan
                                  </span>
                                )}
                                {/* LIHAT & UNDUH BAST MUTASI RUANGAN */}
                                <button
                                  type="button"
                                  onClick={() => openPrintMutasi(m, 'langsung')}
                                  className="inline-flex items-center gap-1.5 text-xs bg-white text-navy hover:bg-navy/5 border border-navy/30 px-2.5 py-1.5 font-medium rounded-lg shadow-2xs cursor-pointer transition-colors"
                                  title="Lihat & Download Dokumen BAST Mutasi"
                                >
                                  <Eye size={12} /> Dokumen
                                </button>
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
                totalItems={filteredMutasi.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                label="usulan mutasi"
              />
            </div>
          </div>
        )}

        {/* TAB 3: PEMINJAMAN WASRIK & KENDARAAN */}
        {activeTab === 'wasrik' && (
          <div className="space-y-4">
            {!isPimpinan && pendingWasrik.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5 shadow-2xs">
                <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold">Otoritas Persetujuan:</span> Anda login sebagai <strong>{user?.name || 'Admin'}</strong>. Sesuai prinsip <em>Segregation of Duties</em>, persetujuan peminjaman dan pengembalian BAST Wasrik hanya dapat disahkan oleh akun <strong>Pimpinan / Kuasa Pengguna Barang</strong> (<code>irjen@kemendagri.go.id</code>).
                </div>
              </div>
            )}

            {/* FILTER SEARCH */}
            <div className="bg-white p-4 rounded-xl border border-black/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative flex-1 w-full sm:max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
                <input
                  type="text"
                  placeholder="Cari peminjam, nomor ST, tujuan wilayah, nomor polisi..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-black/10 rounded-lg bg-gray-50 focus:bg-white outline-none focus:border-navy"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                <Filter size={13} className="text-ink/40 shrink-0" />
                <button
                  type="button"
                  onClick={() => setFilterStatus('semua')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'semua' ? 'bg-navy text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Semua ({safeWasrikList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('diajukan')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'diajukan' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Pinjam Baru ({pendingWasrikPinjam.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('menunggu_kembali')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'menunggu_kembali' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Pengembalian BAST ({pendingWasrikKembali.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('dipinjam')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'dipinjam' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Bertugas
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('kembali')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'kembali' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Selesai
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('ditolak')}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    filterStatus === 'ditolak' ? 'bg-red-600 text-white' : 'bg-gray-100 text-ink/60 hover:bg-gray-200'
                  }`}
                >
                  Ditolak
                </button>
              </div>
            </div>

            {/* TABLE DATA SEPERTI BAST (PERSIS SESUAI TAMPILAN BAST) */}
            <div className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-gray-50/80 text-ink/60 border-b border-black/10 uppercase tracking-wider font-semibold">
                      <th className="p-4">Barang BMN</th>
                      <th className="p-4">Peminjam / Auditor</th>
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
                          Memuat data peminjaman wasrik...
                        </td>
                      </tr>
                    ) : filteredWasrik.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-8 sm:p-12 text-center">
                          <div className="max-w-md mx-auto flex flex-col items-center">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200">
                              <Car size={26} />
                            </div>
                            <h4 className="text-sm font-bold text-slate-800">Tidak Ada Pengajuan Wasrik</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                              {search || filterStatus !== 'semua'
                                ? 'Tidak ada usulan peminjaman wasrik yang cocok dengan filter pencarian.'
                                : 'Saat ini belum ada permohonan peminjaman laptop atau kendaraan dinas wasrik yang perlu diproses.'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginateList(filteredWasrik, currentPage, itemsPerPage).paginatedItems.map((loan) => {
                        const isPending = loan.status === 'diajukan'
                        const isPendingKembali = loan.status === 'menunggu_kembali'
                        const isKendaraan = loan.tipe_peminjaman === 'kendaraan' || (loan.item?.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan')

                        return (
                          <tr key={loan.id || loan._id} className="hover:bg-gray-50/60 transition-colors">
                            {/* 1. BARANG BMN */}
                            <td className="p-4">
                              {isKendaraan ? (
                                <div>
                                  <div className="font-bold text-ink text-sm flex items-center gap-1.5">
                                    <Car size={15} className="text-navy shrink-0" />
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
                                    <Laptop size={14} className="text-navy shrink-0" />
                                    <span>{loan.item?.itemName || 'Barang Terkait'}</span>
                                  </div>
                                  <div className="font-mono text-[11px] text-navy font-medium mt-0.5">
                                    {loan.item?.itemCode} • NUP: {loan.item?.nup || '0001'}
                                  </div>
                                  {loan.item?.nomor_seri && (
                                    <div className="text-[10px] text-ink/50 font-mono mt-0.5">SN: {loan.item.nomor_seri}</div>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* 2. PEMINJAM / AUDITOR */}
                            <td className="p-4">
                              <div className="font-semibold text-ink">{loan.nama_peminjam}</div>
                              <div className="text-[11px] text-ink/60 font-mono">NIP: {loan.nip_peminjam || '-'}</div>
                              <div className="text-[10px] text-ink/40 mt-0.5">{loan.jabatan_tim || loan.unit_kerja}</div>
                            </td>

                            {/* 3. NO. SURAT TUGAS & KEPERLUAN */}
                            <td className="p-4">
                              <div className="font-semibold text-navy font-mono text-[11px]">{loan.no_surat_tugas || '-'}</div>
                              <div className="text-xs text-ink/70 font-medium mt-0.5">{loan.tujuan_wilayah || loan.keterangan || '-'}</div>
                            </td>

                            {/* 4. JADWAL TUGAS */}
                            <td className="p-4 font-mono-ledger">
                              <div className="text-xs text-ink font-semibold">
                                {loan.tanggal_berangkat && loan.tanggal_kembali ? (
                                  <>
                                    {new Date(loan.tanggal_berangkat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} s.d.{' '}
                                    {new Date(loan.tanggal_kembali).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                  </>
                                ) : loan.tanggal_pinjam ? (
                                  new Date(loan.tanggal_pinjam).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                                ) : (
                                  '-'
                                )}
                              </div>
                              {(() => {
                                const sisa = getSisaHariInfo(loan.tanggal_kembali || loan.tanggal_pinjam, loan.status)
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

                            {/* 5. STATUS */}
                            <td className="p-4">
                              <div>
                                {loan.status === 'diajukan' && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                    <Clock size={12} className="animate-pulse" /> Menunggu Persetujuan
                                  </span>
                                )}
                                {loan.status === 'menunggu_kembali' && (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                                      <Clock size={12} className="animate-pulse" /> Menunggu Persetujuan BAST Kembali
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
                              </div>
                            </td>

                            {/* 6. AKSI */}
                            <td className="p-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                {isPending && isPimpinan && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'approve',
                                          item: loan,
                                          category: 'wasrik',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                      title="Setujui permohonan peminjaman"
                                    >
                                      <Check size={13} /> Setujui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'reject',
                                          item: loan,
                                          category: 'wasrik',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                      title="Tolak permohonan peminjaman"
                                    >
                                      <X size={13} /> Tolak
                                    </button>
                                  </>
                                )}
                                {isPending && !isPimpinan && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                                    <Clock size={12} className="animate-pulse" /> Menunggu Pimpinan
                                  </span>
                                )}
                                {isPendingKembali && isPimpinan && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'approve',
                                          item: loan,
                                          category: 'wasrik_kembali',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                                      title="Setujui pengembalian BAST dan verifikasi penerimaan fisik"
                                    >
                                      <Check size={13} /> Setujui Kembali
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedAction({
                                          type: 'reject',
                                          item: loan,
                                          category: 'wasrik_kembali',
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                                      title="Tolak pengembalian (barang belum sesuai atau belum kembali)"
                                    >
                                      <X size={13} /> Tolak
                                    </button>
                                  </>
                                )}
                                {isPendingKembali && !isPimpinan && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                                    <Clock size={12} className="animate-pulse" /> Menunggu ACC Pimpinan
                                  </span>
                                )}
                                {/* LIHAT & UNDUH BAST / SIPB WASRIK */}
                                <button
                                  type="button"
                                  onClick={() => openPrintWasrik(loan, 'langsung')}
                                  className="inline-flex items-center gap-1.5 text-xs bg-white text-navy hover:bg-navy/5 border border-navy/30 px-2.5 py-1.5 font-medium rounded-lg shadow-2xs cursor-pointer transition-colors"
                                  title="Lihat & Download Dokumen BAST / SIPB"
                                >
                                  <Eye size={12} /> Dokumen
                                </button>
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
                totalItems={filteredWasrik.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                label="peminjaman wasrik"
              />
            </div>
          </div>
        )}

      {/* MODAL KONFIRMASI APPROVAL / VERIFIKASI (Google Advanced Search Style) */}
      {selectedAction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 my-8">
            {/* MODAL HEADER */}
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    selectedAction.type === 'approve' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                  }`}
                >
                  {selectedAction.type === 'approve' ? <CheckCircle size={20} /> : <XCircle size={20} />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800 leading-tight">
                    {selectedAction.category === 'servis_operator'
                      ? selectedAction.type === 'approve'
                        ? 'Verifikasi Usulan Servis (Operator TU)'
                        : 'Tolak Usulan Servis (Operator TU)'
                      : selectedAction.category === 'wasrik_kembali'
                      ? selectedAction.type === 'approve'
                        ? 'Persetujuan Pengembalian BAST (Verifikasi Fisik)'
                        : 'Tolak Pengembalian BAST'
                      : selectedAction.type === 'approve'
                      ? 'Persetujuan Resmi (Pimpinan Itjen)'
                      : 'Konfirmasi Penolakan Usulan'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAction.category === 'wasrik_kembali'
                      ? 'Pemeriksaan fisik aset/kendaraan sebelum penerbitan status selesai pengembalian'
                      : 'Konfirmasi tindakan persetujuan atau penolakan permohonan aset BMN'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAction(null)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* SUBHEADER: INFORMASI OBJEK */}
            <div className="px-6 py-3 bg-slate-50/80 border-b border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <span className="font-semibold text-slate-700">Objek Permohonan:</span>
              <span className="text-navy font-medium truncate">
                {selectedAction.category.includes('servis')
                  ? `Servis: ${selectedAction.item.item?.itemName || selectedAction.item.nama_barang_custom} (Pemohon: ${selectedAction.item.nama_pemohon}${selectedAction.item.nomor_nota_dinas ? ` • ND: ${selectedAction.item.nomor_nota_dinas}` : ''})`
                  : selectedAction.category === 'wasrik_kembali'
                  ? `Pengembalian BAST: ${selectedAction.item.item?.itemName || 'Barang'} oleh ${selectedAction.item.nama_peminjam}`
                  : selectedAction.category === 'wasrik'
                  ? `Peminjaman Alat Wasrik oleh ${selectedAction.item.nama_peminjam}`
                  : `Mutasi ke ${selectedAction.item.lokasi_tujuan}`}
              </span>
            </div>

            <form onSubmit={handleConfirmAction}>
              <div className="p-6 space-y-4">
                {/* DETAIL FISIK PENGEMBALIAN & FOTO BUKTI */}
                {selectedAction.category === 'wasrik_kembali' && (
                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">Kondisi Fisik Saat Dikembalikan:</span>
                      <span className="capitalize font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">
                        {selectedAction.item.kondisi_kembali || 'Baik'}
                      </span>
                    </div>

                    {selectedAction.item.catatan_kembali && (
                      <div className="text-xs">
                        <span className="font-semibold text-slate-700 block mb-0.5">Catatan Pemohon Pengembalian:</span>
                        <p className="bg-white p-2 rounded border border-slate-200 text-slate-600 text-[11px]">
                          {selectedAction.item.catatan_kembali}
                        </p>
                      </div>
                    )}

                    <div className="text-xs">
                      <span className="font-semibold text-slate-700 block mb-1">Bukti Foto Fisik Aset / Kendaraan:</span>
                      {selectedAction.item.foto_kembali_url || selectedAction.item.foto_kembali ? (
                        <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-slate-200">
                          <img
                            src={selectedAction.item.foto_kembali_url || selectedAction.item.foto_kembali}
                            alt="Bukti Pengembalian"
                            className="w-16 h-16 object-cover rounded-md border border-slate-300 cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => setPreviewFoto(selectedAction.item.foto_kembali_url || selectedAction.item.foto_kembali)}
                          />
                          <div className="space-y-1">
                            <p className="text-[11px] font-medium text-slate-700">Dokumentasi fisik kondisi barang</p>
                            <button
                              type="button"
                              onClick={() => setPreviewFoto(selectedAction.item.foto_kembali_url || selectedAction.item.foto_kembali)}
                              className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                            >
                              <Eye size={12} /> Klik untuk Perbesar Foto
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic bg-white p-2 rounded border border-slate-200">
                          Tidak ada foto fisik yang dilampirkan oleh peminjam.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* FOTO FISIK MUTASI / PENGEMBALIAN */}
                {selectedAction.category === 'mutasi' && (selectedAction.item.foto_fisik_url || selectedAction.item.foto_fisik) && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3">
                    <span className="font-semibold text-slate-700 block mb-1.5 text-xs">Bukti Foto Fisik Aset Saat Mutasi / Pengembalian:</span>
                    <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-amber-200">
                      <img
                        src={selectedAction.item.foto_fisik_url || selectedAction.item.foto_fisik}
                        alt="Bukti Fisik Mutasi"
                        className="w-16 h-16 object-cover rounded-md border border-slate-300 cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => setPreviewFoto(selectedAction.item.foto_fisik_url || selectedAction.item.foto_fisik)}
                      />
                      <div className="space-y-1">
                        <p className="text-[11px] font-medium text-slate-700">Dokumentasi fisik kondisi barang di lokasi</p>
                        <button
                          type="button"
                          onClick={() => setPreviewFoto(selectedAction.item.foto_fisik_url || selectedAction.item.foto_fisik)}
                          className="inline-flex items-center gap-1 text-[11px] text-amber-700 hover:text-amber-900 font-semibold cursor-pointer"
                        >
                          <Eye size={12} /> Klik untuk Perbesar Foto
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ESTIMASI BIAYA HANYA PADA TAHAP OPERATOR */}
                {selectedAction.category === 'servis_operator' && selectedAction.type === 'approve' && (
                  <div>
                    <Label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Estimasi Biaya Perbaikan (Rp)
                    </Label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        Rp
                      </span>
                      <Input
                        type="number"
                        placeholder="0 (opsional)"
                        value={estimasiBiaya}
                        onChange={(e) => setEstimasiBiaya(e.target.value)}
                        className="pl-10 h-10 text-xs font-mono border-slate-300 focus:border-navy focus:ring-navy/20 rounded-xl"
                      />
                    </div>
                    {Number(estimasiBiaya) > 0 && (
                      <p className="text-[11px] text-emerald-700 font-semibold font-mono mt-1">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(estimasiBiaya))}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">Perkiraan biaya perbaikan dari vendor / bengkel rekanan</p>
                  </div>
                )}

                {/* CATATAN / ALASAN */}
                <div>
                  <Label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {selectedAction.category === 'servis_operator'
                      ? 'Catatan Pemeriksaan Operator TU'
                      : selectedAction.category === 'wasrik_kembali'
                      ? selectedAction.type === 'approve'
                        ? 'Catatan Penerimaan Kembali'
                        : 'Alasan Tolak Pengembalian'
                      : selectedAction.type === 'approve'
                      ? 'Arahan / Catatan Persetujuan'
                      : 'Alasan Penolakan'}
                  </Label>
                  <textarea
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder={
                      selectedAction.type === 'approve'
                        ? 'Tuliskan catatan arahan atau rekomendasi persetujuan...'
                        : 'Tuliskan alasan penolakan secara jelas...'
                    }
                    rows={3}
                    className="w-full text-xs border border-slate-300 rounded-xl p-3 bg-white text-slate-800 placeholder:text-slate-400 focus:border-navy focus:ring-2 focus:ring-navy/20 outline-none transition-all resize-none"
                  />
                </div>
              </div>

              {/* MODAL FOOTER */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedAction(null)}
                  className="text-xs h-9 px-4 border-slate-300 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className={`text-xs h-9 px-5 rounded-lg shadow-sm text-white ${
                    selectedAction.type === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {submitting
                    ? 'Memproses...'
                    : selectedAction.type === 'approve'
                    ? selectedAction.category === 'servis_operator'
                      ? 'Verifikasi & Teruskan ke Pimpinan'
                      : selectedAction.category === 'wasrik_kembali'
                      ? 'Ya, Setujui Pengembalian BAST'
                      : 'Ya, Setujui Usulan'
                    : selectedAction.category === 'wasrik_kembali'
                    ? 'Tolak Pengembalian'
                    : 'Tolak Usulan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Biaya Aktual Perbaikan (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Kosongkan jika tidak ada biaya"
                  value={selesaiForm.biaya_aktual}
                  onChange={e => setSelesaiForm(f => ({ ...f, biaya_aktual: e.target.value }))}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Estimasi sebelumnya: {selesaiTarget.estimasi_biaya
                    ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(selesaiTarget.estimasi_biaya)
                    : '—'}
                </p>
              </div>

              {/* Tambah Umur Ekonomis */}
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Tambah Masa Manfaat (tahun)
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  placeholder="0 = tidak ada penambahan"
                  value={selesaiForm.tambah_umur_tahun}
                  onChange={e => setSelesaiForm(f => ({ ...f, tambah_umur_tahun: e.target.value }))}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Deskripsi Tambahan */}
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">
                  Catatan Penyelesaian (opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Misal: Ganti komponen X, kalibrasi ulang, dll."
                  value={selesaiForm.deskripsi_tambahan}
                  onChange={e => setSelesaiForm(f => ({ ...f, deskripsi_tambahan: e.target.value }))}
                  className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                <button
                  type="button"
                  onClick={() => setSelesaiTarget(null)}
                  className="flex-1 text-sm border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={selesaiSubmitting}
                  className="flex-1 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg px-4 py-2 transition-colors"
                >
                  {selesaiSubmitting ? 'Menyimpan...' : 'Konfirmasi Selesai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>

      {/* ─── MODAL CETAK NOTA DINAS RESMI KEMENDAGRI ─── */}
      {printNotaDinas && (() => {
        const itemObj = printNotaDinas.item || {}
        const isKendaraan = Boolean(itemObj.nomor_polisi || itemObj.kategori_item?.kodeKategori === 'KAT-KND')
        const namaUnit = isKendaraan
          ? `Kendaraan Operasional (${itemObj.itemName || printNotaDinas.nama_barang_custom || 'Kendaraan Dinas'})`
          : (itemObj.itemName || printNotaDinas.nama_barang_custom || 'Alat Kantor')
        const nomorBmn = itemObj.itemCode || (itemObj.nup ? `NUP ${itemObj.nup}` : '-')
        const merk = itemObj.merk_tipe || (itemObj.itemName ? `${itemObj.itemName} ${itemObj.tipe || ''}`.trim() : (isKendaraan ? 'Yamaha NMAX 155' : '-'))
        const seriDeviceId = isKendaraan
          ? (itemObj.nomor_polisi ? `Plat: ${itemObj.nomor_polisi} (No. Rangka: ${itemObj.nomor_rangka || '-'})` : (itemObj.nomor_seri || `NUP: ${itemObj.nup || '0001'}`))
          : (itemObj.nomor_seri || (itemObj.nup ? `NUP: ${itemObj.nup}` : '-'))
        const keteranganRusak = printNotaDinas.deskripsi_kerusakan || 'Kerusakan / perbaikan pada unit BMN'
        const tglSurat = new Date(printNotaDinas.tanggal_pengajuan || new Date()).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
        const noNotaDinas = printNotaDinas.nomor_nota_dinas || `700.1.2/${printNotaDinas.id || 1}/${getUnitDetails(printNotaDinas.unit_kerja).code}`
        const unitNameDisplay = printNotaDinas.unit_kerja || 'Inspektorat Wilayah III'
        const halSurat = isKendaraan
          ? 'Penyampaian Permohonan Pemeliharaan / Perbaikan Kendaraan Dinas Operasional.'
          : 'Penyampaian Permohonan Perbaikan atas Alat Penunjang Operasional Kantor.'

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
            <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none relative z-[101]">
              
              {/* PRINT TOOLBAR */}
              <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 z-20 print:hidden shadow-xs">
                <div>
                  <span className="text-xs font-bold text-navy uppercase tracking-wider block">Preview Nota Dinas Servis BMN</span>
                  <span className="text-[11px] text-gray-500">Format Resmi Surat Nota Dinas Inspektorat Jenderal Kemendagri</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* PILIHAN MODE TTD */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setTtdMode('langsung')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'langsung'
                          ? 'bg-white text-navy shadow-xs border border-slate-200/80 font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan langsung (basah / manual)"
                    >
                      <span>✍️</span> TTD Langsung
                    </button>
                    <button
                      type="button"
                      onClick={() => setTtdMode('qr')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'qr'
                          ? 'bg-navy text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan QR elektronik bersertifikasi BSrE"
                    >
                      <QrCode size={13} /> TTD QR (Elektronik)
                    </button>
                  </div>

                  <button
                    onClick={() => setPrintNotaDinas(null)}
                    className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                  <Button
                    onClick={() => window.print()}
                    className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer"
                    title="Cetak langsung atau Simpan sebagai PDF (Save as PDF)"
                  >
                    <Download size={14} /> Cetak / Download PDF ({ttdMode === 'qr' ? 'TTD QR' : 'TTD Langsung'})
                  </Button>
                </div>
              </div>

              {/* DOKUMEN FISIK CETAK NOTA DINAS */}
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
                      ? `Dalam rangka mendukung mobilitas dan kelancaran tugas pengawasan para pemeriksa lingkup Inspektorat Jenderal, disampaikan kendaraan dinas operasional berupa ${itemObj.itemName || 'Kendaraan'} Barang Milik Negara (BMN) pada ${unitNameDisplay} yang memerlukan pemeliharaan/servis berkala atau perbaikan atas kerusakan sebagai berikut:`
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
                    <div className="w-72">
                      <QrSignatureBlock
                        jabatan={signatory.jabatan || 'Inspektur III,'}
                        nama={signatory.nama}
                        pangkat={signatory.pangkat}
                        nip={signatory.nip}
                        docNo={noNotaDinas}
                        ttdMode={ttdMode}
                        align="left"
                      />
                    </div>
                  </div>

                  {/* FOOTER VERIFIKASI ELEKTRONIK */}
                  {ttdMode === 'qr' && (
                    <div className="mt-8 pt-2.5 border-t border-slate-300 text-[9px] text-gray-500 flex items-center justify-between">
                      <span>Dokumen resmi ini telah divalidasi dan ditandatangani secara elektronik (BSrE BSSN).</span>
                      <span className="font-mono text-[8px]">ID Verifikasi: {noNotaDinas}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* ─── MODAL LIHAT / CETAK DOKUMEN BAST MUTASI RUANGAN ─── */}
      {printMutasiDoc && (() => {
        const itemObj = printMutasiDoc.item || {}
        const docNo = `000.3.3.2/${String(printMutasiDoc.id || 1).padStart(3, '0')}/ITJEN`
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
            <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none relative z-[101]">
              {/* PRINT TOOLBAR */}
              <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 z-20 print:hidden shadow-xs">
                <div>
                  <span className="text-xs font-bold text-navy uppercase tracking-wider block">Preview Dokumen BAST Mutasi Ruangan BMN</span>
                  <span className="text-[11px] text-gray-500">Format Resmi Berita Acara Serah Terima Mutasi Ruangan / KIR Inspektorat Jenderal</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* PILIHAN MODE TTD */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setTtdMode('langsung')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'langsung'
                          ? 'bg-white text-navy shadow-xs border border-slate-200/80 font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan langsung (basah / manual)"
                    >
                      <span>✍️</span> TTD Langsung
                    </button>
                    <button
                      type="button"
                      onClick={() => setTtdMode('qr')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'qr'
                          ? 'bg-navy text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan QR elektronik bersertifikasi BSrE"
                    >
                      <QrCode size={13} /> TTD QR (Elektronik)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPrintMutasiDoc(null)}
                    className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                  <Button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer"
                    title="Cetak langsung atau Simpan sebagai PDF (Save as PDF)"
                  >
                    <Download size={14} /> Cetak / Download PDF ({ttdMode === 'qr' ? 'TTD QR' : 'TTD Langsung'})
                  </Button>
                </div>
              </div>

              {/* DOKUMEN CETAK BAST MUTASI RUANGAN */}
              <div className="doc-print-area font-sans text-black leading-tight">
                {/* KOP SURAT */}
                <div className="flex items-start gap-4 pb-2 border-b-2 border-black mb-3">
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

                {/* JUDUL BAST */}
                <div className="text-center mb-3">
                  <h2 className="text-[13px] font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                    BERITA ACARA SERAH TERIMA MUTASI RUANGAN<br />
                    INVENTARIS INSPEKTORAT JENDERAL KEMENTERIAN DALAM NEGERI
                  </h2>
                  <p className="text-[10.5px] font-mono mt-0.5">Nomor : {docNo}</p>
                </div>

                {/* ISI DOKUMEN */}
                <div className="text-[10.5px] leading-relaxed space-y-2 text-justify">
                  <p>{formatTanggalTerbilang(printMutasiDoc.tanggal_mutasi)}</p>

                  <div className="space-y-1.5 pl-2 text-[10.5px]">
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
                      <span className="col-span-9 font-bold">: {printMutasiDoc.penanggung_jawab || '—'}</span>

                      <span className="col-span-1"></span>
                      <span className="col-span-2">NIP</span>
                      <span className="col-span-9 font-mono">: {printMutasiDoc.nip_penanggung_jawab || '-'}</span>

                      <span className="col-span-1"></span>
                      <span className="col-span-2">Jabatan</span>
                      <span className="col-span-9">
                        : Penanggung Jawab Ruangan pada {printMutasiDoc.lokasi_tujuan} Inspektorat Jenderal Kementerian Dalam Negeri, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                      </span>
                    </div>
                  </div>

                  <p className="pt-0.5">
                    Dengan ini kedua belah pihak sepakat melakukan Serah Terima Perpindahan/Mutasi Fisik Barang Milik Negara (BMN) Inventaris Tetap pada Lingkungan Inspektorat Jenderal Kementerian Dalam Negeri dengan ketentuan sebagai berikut:
                  </p>

                  <div className="space-y-1.5 pl-1">
                    <p>
                      1. <em>Pihak Pertama</em> menyerahkan dan memutasikan Barang Milik Negara (BMN) dari lokasi asal <strong>{printMutasiDoc.lokasi_asal || 'Ruangan Asal'}</strong> untuk ditempatkan pada ruangan tujuan <strong>{printMutasiDoc.lokasi_tujuan}</strong> dalam keadaan baik dan lengkap dengan rincian:
                    </p>

                    <table className="w-full text-[9.5px] border-collapse border border-black my-1.5 font-sans">
                      <thead>
                        <tr className="bg-gray-100 text-center font-bold">
                          <th className="border border-black px-1.5 py-1 w-8">No.</th>
                          <th className="border border-black px-1.5 py-1">Nama Barang / Spesifikasi</th>
                          <th className="border border-black px-1.5 py-1 w-36">Kode BMN &amp; NUP</th>
                          <th className="border border-black px-1.5 py-1 w-24">Nomor Seri (SN)</th>
                          <th className="border border-black px-1.5 py-1 w-20">Kondisi</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="align-top text-center">
                          <td className="border border-black px-1.5 py-1 font-bold">1</td>
                          <td className="border border-black px-1.5 py-1 text-left font-semibold">
                            {itemObj.itemName || 'Barang Inventaris'}
                            {itemObj.merk_tipe && <span className="block text-[9px] text-gray-600 font-normal">{itemObj.merk_tipe}</span>}
                          </td>
                          <td className="border border-black px-1.5 py-1 font-mono text-left">
                            {itemObj.itemCode || '-'}<br />
                            <span className="text-[9px] font-bold">NUP: {itemObj.nup || '0001'}</span>
                          </td>
                          <td className="border border-black px-1.5 py-1 font-mono">{itemObj.nomor_seri || '-'}</td>
                          <td className="border border-black px-1.5 py-1 font-semibold text-emerald-800 capitalize">
                            {itemObj.kondisi || 'Baik'}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <p>
                      2. Alasan/Keterangan Mutasi: <em>"{printMutasiDoc.keterangan || 'Penyesuaian kebutuhan penempatan aset kerja ruangan'}"</em>.
                    </p>
                    <p>
                      3. <em>Pihak Kedua</em> bertanggung jawab penuh atas pencatatan Kartu Inventaris Ruangan (KIR), pemeliharaan, serta keberadaan unit BMN tersebut di ruangan baru.
                    </p>

                    {(printMutasiDoc.foto_fisik_url || printMutasiDoc.foto_fisik) && (
                      <div className="mt-3 p-2 border border-dashed border-gray-400 rounded bg-gray-50/50 break-inside-avoid">
                        <p className="font-bold text-[9.5px] uppercase tracking-wider text-gray-700 mb-1.5">
                          Lampiran Bukti Dokumentasi Fisik Barang:
                        </p>
                        <div className="flex items-center gap-3">
                          <img
                            src={printMutasiDoc.foto_fisik_url || printMutasiDoc.foto_fisik}
                            alt="Dokumentasi Fisik Barang"
                            className="w-24 h-24 object-cover rounded border border-gray-300 bg-white"
                          />
                          <div className="text-[9.5px] text-gray-600 leading-relaxed">
                            <p className="font-semibold text-gray-800">Foto Fisik Kondisi Barang Saat Mutasi / Pengembalian</p>
                            <p>Terekam dalam sistem BMN sebagai bukti sah serah terima dan kesesuaian fisik barang.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="pt-1">
                    Demikian Berita Acara Serah Terima Mutasi Ruangan ini dibuat dalam rangkap secukupnya untuk dipergunakan sebagaimana mestinya.
                  </p>

                  {/* TANDA TANGAN PIHAK 1 & PIHAK 2 */}
                  <div className="pt-4 grid grid-cols-2 gap-4 text-center text-[10.5px] break-inside-avoid">
                    <QrSignatureBlock
                      roleLabel="Yang Menyerahkan (Pihak Pertama),"
                      jabatan="Kepala Bagian Umum dan Keuangan"
                      nama="Andi Agung Febrianto, S.STP, M.Kessos"
                      nip="19900217 201206 1 002"
                      docNo={docNo}
                      ttdMode={ttdMode}
                      align="center"
                    />

                    <QrSignatureBlock
                      roleLabel="Yang Menerima (Pihak Kedua),"
                      jabatan="Penanggung Jawab Ruangan"
                      nama={printMutasiDoc.penanggung_jawab || 'Penanggung Jawab Ruangan'}
                      nip={printMutasiDoc.nip_penanggung_jawab || '-'}
                      docNo={docNo}
                      ttdMode={ttdMode}
                      align="center"
                    />
                  </div>

                  {/* MENGETAHUI SEKRETARIS ITJEN */}
                  <div className="pt-4 flex justify-center text-center text-[10.5px] break-inside-avoid">
                    <div className="w-80">
                      <QrSignatureBlock
                        roleLabel="Mengetahui,"
                        jabatan="Sekretaris Inspektorat Jenderal"
                        nama="Ahmad Husin Tambunan, S.STP, M.Si"
                        nip="197605151995111001"
                        docNo={docNo}
                        ttdMode={ttdMode}
                        align="center"
                      />
                    </div>
                  </div>

                  {/* FOOTER VERIFIKASI ELEKTRONIK */}
                  {ttdMode === 'qr' && (
                    <div className="mt-6 pt-2 border-t border-slate-300 text-[9px] text-gray-500 flex items-center justify-between">
                      <span>Dokumen BAST ini disahkan secara elektronik berlandaskan standar sertifikasi BSrE BSSN.</span>
                      <span className="font-mono text-[8px]">No: {docNo}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* ─── MODAL LIHAT / CETAK DOKUMEN WASRIK & KENDARAAN (SIPB / BAST KENDARAAN / BAST PENGEMBALIAN) ─── */}
      {printWasrikDoc && (() => {
        const isKendaraan = printWasrikDoc.tipe_peminjaman === 'kendaraan' || (printWasrikDoc.item?.kategoriItem?.kategoriItemName || '').toLowerCase().includes('kendaraan')
        const isKembali = printWasrikDoc.status === 'kembali'
        const itemObj = printWasrikDoc.item || {}

        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full print:border-none print:shadow-none">
            <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl p-6 sm:p-10 my-4 sm:my-6 border border-black/10 print:static print:my-0 print:p-0 print:border-0 print:shadow-none print:w-full print:max-w-none print:rounded-none relative z-[101]">
              {/* TOOLBAR */}
              <div className="sticky -top-6 sm:-top-10 -mx-6 sm:-mx-10 px-6 sm:px-10 py-3.5 bg-white/95 backdrop-blur border-b border-black/10 mb-6 rounded-t-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 z-20 print:hidden shadow-xs">
                <div>
                  <span className="text-xs font-bold text-navy uppercase tracking-wider block">
                    {isKembali
                      ? 'Preview Berita Acara Pengembalian Aset / Kendaraan'
                      : isKendaraan
                      ? 'Preview BAST Penyerahan Kendaraan Dinas'
                      : 'Preview Dokumen SIPB Wasrik'}
                  </span>
                  <span className="text-[11px] text-gray-500">Format Resmi Inspektorat Jenderal Kemendagri</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* PILIHAN MODE TTD */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setTtdMode('langsung')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'langsung'
                          ? 'bg-white text-navy shadow-xs border border-slate-200/80 font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan langsung (basah / manual)"
                    >
                      <span>✍️</span> TTD Langsung
                    </button>
                    <button
                      type="button"
                      onClick={() => setTtdMode('qr')}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        ttdMode === 'qr'
                          ? 'bg-navy text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Format tanda tangan QR elektronik bersertifikasi BSrE"
                    >
                      <QrCode size={13} /> TTD QR (Elektronik)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPrintWasrikDoc(null)}
                    className="px-3 py-1.5 text-xs text-ink/70 hover:bg-gray-100 rounded-lg font-medium cursor-pointer transition-colors"
                  >
                    Tutup
                  </button>
                  <Button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-navy hover:bg-navy-light text-white flex items-center gap-1.5 text-xs h-8 px-3.5 shadow-sm cursor-pointer"
                    title="Cetak langsung atau Simpan sebagai PDF (Save as PDF)"
                  >
                    <Download size={14} /> Cetak / Download PDF ({ttdMode === 'qr' ? 'TTD QR' : 'TTD Langsung'})
                  </Button>
                </div>
              </div>

              {/* DOKUMEN CETAK */}
              <div className="doc-print-area font-sans text-black leading-tight">
                {/* KOP SURAT */}
                <div className="flex items-start gap-3 border-b-2 border-black pb-2 mb-3">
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

                {isKendaraan ? (
                  <div>
                    <div className="text-center mb-2.5">
                      <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                        {isKembali
                          ? 'BERITA ACARA SERAH TERIMA PENGEMBALIAN'
                          : 'BERITA ACARA SERAH TERIMA'}<br />
                        KENDARAAN DINAS OPERASIONAL INSPEKTORAT JENDERAL KEMENDAGRI
                      </h2>
                      <p className="text-[10px] font-mono mt-0.5">
                        Nomor : 000.3.3.2/{printWasrikDoc.id ? String(printWasrikDoc.id).padStart(3, '0') : '126'}/ITJEN
                      </p>
                    </div>

                    <div className="text-[10px] leading-relaxed space-y-1 text-justify">
                      <p>{formatTanggalTerbilang(printWasrikDoc.tanggal_berangkat || new Date())}</p>

                      <div className="space-y-1 pl-1">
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
                          <span className="col-span-9 font-bold">: {printWasrikDoc.nama_peminjam}</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">NIP</span>
                          <span className="col-span-9 font-mono">: {printWasrikDoc.nip_peminjam || '-'}</span>

                          <span className="col-span-1"></span>
                          <span className="col-span-2">Jabatan</span>
                          <span className="col-span-9">
                            : {printWasrikDoc.jabatan_tim || 'Pegawai / Tim Wasrik'}, selanjutnya disebut sebagai <em>Pihak Kedua</em>.
                          </span>
                        </div>
                      </div>

                      <p className="pt-0.5">
                        Dengan ini kedua belah pihak sepakat melakukan Serah Terima Kendaraan Dinas Operasional Inspektorat Jenderal Kementerian Dalam Negeri dengan rincian unit sebagai berikut:
                      </p>

                      <table className="w-full text-[9.5px] border-collapse border border-black my-1 font-sans">
                        <thead>
                          <tr className="bg-gray-50 text-center font-bold">
                            <th className="border border-black px-1.5 py-1 w-8">No</th>
                            <th className="border border-black px-1.5 py-1 w-32">Jenis Barang</th>
                            <th className="border border-black px-1.5 py-1">Spesifikasi / Merk</th>
                            <th className="border border-black px-1.5 py-1 w-16">Jumlah</th>
                            <th className="border border-black px-1.5 py-1 w-28">Status / Kondisi</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="align-top">
                            <td className="border border-black px-1.5 py-1 text-center font-bold">1</td>
                            <td className="border border-black px-1.5 py-1 font-semibold">
                              {printWasrikDoc.jenis_kendaraan || 'Sepeda Motor / Mobil Dinas'}
                            </td>
                            <td className="border border-black px-1.5 py-1 space-y-0.5">
                              <p>Unit : {itemObj.itemName || 'Kendaraan Dinas'}</p>
                              <p className="font-bold">Nomor Polisi : {printWasrikDoc.nomor_polisi || itemObj.nomor_seri || '-'}</p>
                              {printWasrikDoc.no_rangka && <p className="font-mono">No. Rangka : {printWasrikDoc.no_rangka}</p>}
                              {printWasrikDoc.no_mesin && <p className="font-mono">No. Mesin : {printWasrikDoc.no_mesin}</p>}
                              <p>Dasar Penugasan : Surat Tugas No. {printWasrikDoc.no_surat_tugas || '-'}</p>
                              <p>Keperluan : {printWasrikDoc.tujuan_wilayah || printWasrikDoc.keterangan || '-'}</p>
                            </td>
                            <td className="border border-black px-1.5 py-1 text-center font-semibold">1 Unit</td>
                            <td className="border border-black px-1.5 py-1 text-center font-semibold text-emerald-800 capitalize">
                              {printWasrikDoc.kondisi_kembali || 'Baik'}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      {/* DOKUMENTASI FOTO FISIK (Jika Pengembalian BAST & ada foto) */}
                      {isKembali && (printWasrikDoc.foto_kembali_url || printWasrikDoc.foto_kembali) && (
                        <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                            Lampiran Dokumentasi Fisik Pengembalian Kendaraan Dinas
                          </p>
                          <div className="flex justify-center">
                            <img
                              src={printWasrikDoc.foto_kembali_url || printWasrikDoc.foto_kembali}
                              alt="Foto Pengembalian Kendaraan"
                              className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                            />
                          </div>
                          {printWasrikDoc.catatan_kembali && (
                            <p className="text-[9px] text-gray-700 italic text-center mt-1">
                              Catatan Pengembalian: "{printWasrikDoc.catatan_kembali}"
                            </p>
                          )}
                        </div>
                      )}

                      {/* TANDA TANGAN KENDARAAN */}
                      <div className="pt-3 grid grid-cols-2 gap-4 text-center text-[10.5px] break-inside-avoid">
                        <QrSignatureBlock
                          roleLabel={isKembali ? 'Yang Menerima Kembali' : 'Yang Menyerahkan'}
                          jabatan="Kepala Bagian Umum dan Keuangan"
                          nama="Andi Agung Febrianto, S.STP, M.Kessos"
                          nip="19900217 201206 1 002"
                          docNo={`BAST-KND/${printWasrikDoc.id || 1}/${new Date().getFullYear()}`}
                          ttdMode={ttdMode}
                          align="center"
                        />
                        <QrSignatureBlock
                          roleLabel={isKembali ? 'Yang Mengembalikan' : 'Yang Menerima'}
                          jabatan={printWasrikDoc.jabatan_tim || 'Penerima Kendaraan'}
                          nama={printWasrikDoc.nama_peminjam}
                          nip={printWasrikDoc.nip_peminjam || '-'}
                          docNo={`BAST-KND/${printWasrikDoc.id || 1}/${new Date().getFullYear()}`}
                          ttdMode={ttdMode}
                          align="center"
                        />
                      </div>

                      {/* FOOTER VERIFIKASI ELEKTRONIK */}
                      {ttdMode === 'qr' && (
                        <div className="mt-5 pt-2 border-t border-slate-300 text-[9px] text-gray-500 flex items-center justify-between">
                          <span>Dokumen BAST Kendaraan ini disahkan secara elektronik dengan sertifikat BSrE BSSN.</span>
                          <span className="font-mono text-[8px]">ID: BAST-KND-{printWasrikDoc.id || 1}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* FORMAT SIPB WASRIK LAPTOP / PERANGKAT TIK */
                  <div>
                    <div className="text-center mb-2">
                      <h2 className="text-xs font-bold uppercase tracking-wide border-b border-black inline-block pb-0.5">
                        {isKembali
                          ? 'BERITA ACARA SERAH TERIMA PENGEMBALIAN BMN'
                          : 'SURAT IZIN PEMEGANG BARANG (SIPB) / BERITA ACARA PINJAM PAKAI'}
                      </h2>
                      <p className="text-[10px] font-mono mt-0.5">Nomor: BAST-WAS/{printWasrikDoc.id || 1}/{new Date().getFullYear()}</p>
                    </div>

                    <div className="text-[10.5px] leading-tight space-y-1.5 text-justify">
                      <p>
                        Pada hari ini, tanggal <strong>{new Date(printWasrikDoc.tanggal_berangkat || new Date()).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong>, bertempat di Kantor Inspektorat Jenderal Kementerian Dalam Negeri, yang bertanda tangan di bawah ini:
                      </p>

                      <div className="pl-3 space-y-0.5 text-[10px]">
                        <p><strong>1. Pengelola BMN (Pihak Pertama):</strong> Subbagian Pengelolaan BMN &amp; Rumah Tangga Itjen Kemendagri</p>
                        <p><strong>2. Penerima / Peminjam (Pihak Kedua):</strong></p>
                        <div className="pl-3 space-y-0.5">
                          <p>• Nama: <strong>{printWasrikDoc.nama_peminjam}</strong></p>
                          <p>• NIP: {printWasrikDoc.nip_peminjam || '-'}</p>
                          <p>• Jabatan dalam Tim: {printWasrikDoc.jabatan_tim || 'Anggota Tim Wasrik'}</p>
                          <p>• Dasar Penugasan: <strong>Surat Tugas No. {printWasrikDoc.no_surat_tugas || '-'}</strong></p>
                          <p>• Wilayah / Lokasi Audit: <strong>{printWasrikDoc.tujuan_wilayah || '-'}</strong></p>
                        </div>
                      </div>

                      <p className="pt-0.5 text-[10px]">
                        {isKembali
                          ? 'Pihak Kedua mengembalikan kepada Pihak Pertama, dan Pihak Pertama menerima kembali Barang Milik Negara (BMN) penugasan pengawasan lapangan sebagai berikut:'
                          : 'Pihak Pertama menyerahkan kepada Pihak Kedua, dan Pihak Kedua menerima Barang Milik Negara (BMN) untuk keperluan penugasan pengawasan lapangan sebagai berikut:'}
                      </p>

                      <table className="w-full text-[9.5px] border-collapse border border-black/30 my-1">
                        <thead>
                          <tr className="bg-gray-100 text-center font-bold">
                            <th className="border border-black/30 px-1.5 py-1">Kode BMN</th>
                            <th className="border border-black/30 px-1.5 py-1">NUP</th>
                            <th className="border border-black/30 px-1.5 py-1">Nama Barang &amp; Merk/Tipe</th>
                            <th className="border border-black/30 px-1.5 py-1">No. Seri (SN)</th>
                            <th className="border border-black/30 px-1.5 py-1">Kondisi</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="text-center">
                            <td className="border border-black/30 px-1.5 py-1 font-mono font-medium">{itemObj.itemCode || '-'}</td>
                            <td className="border border-black/30 px-1.5 py-1 font-mono">{itemObj.nup || '0001'}</td>
                            <td className="border border-black/30 px-1.5 py-1 text-left font-semibold">
                              {itemObj.itemName || 'Perangkat TIK'}
                              {itemObj.merk_tipe && <span className="block text-[9px] text-gray-500 font-normal">{itemObj.merk_tipe}</span>}
                            </td>
                            <td className="border border-black/30 px-1.5 py-1 font-mono">{itemObj.nomor_seri || '-'}</td>
                            <td className="border border-black/30 px-1.5 py-1 capitalize font-semibold text-emerald-800">
                              {printWasrikDoc.kondisi_kembali || itemObj.kondisi || 'Baik'}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      {/* DOKUMENTASI FOTO FISIK (Jika Pengembalian BAST & ada foto) */}
                      {isKembali && (printWasrikDoc.foto_kembali_url || printWasrikDoc.foto_kembali) && (
                        <div className="my-2 p-2 border border-black/20 rounded bg-gray-50/60 break-inside-avoid">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-center text-black">
                            Lampiran Dokumentasi Fisik Pengembalian BMN
                          </p>
                          <div className="flex justify-center">
                            <img
                              src={printWasrikDoc.foto_kembali_url || printWasrikDoc.foto_kembali}
                              alt="Foto Pengembalian BMN"
                              className="max-h-40 rounded border border-black/30 object-contain shadow-xs"
                            />
                          </div>
                          {printWasrikDoc.catatan_kembali && (
                            <p className="text-[9px] text-gray-700 italic text-center mt-1">
                              Catatan Pengembalian: "{printWasrikDoc.catatan_kembali}"
                            </p>
                          )}
                        </div>
                      )}

                      <p className="text-gray-600 text-[10px] italic">
                        {isKembali
                          ? 'Pihak Pertama telah memeriksa fisik perangkat BMN dan menyatakan pengembalian telah selesai dan diterima dengan baik.'
                          : `Pihak Kedua bertanggung jawab penuh atas keamanan, keutuhan, dan pengoperasian BMN tersebut selama pelaksanaan tugas, dan wajib mengembalikan selambat-lambatnya tanggal ${printWasrikDoc.tanggal_kembali ? new Date(printWasrikDoc.tanggal_kembali).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}.`}
                      </p>

                      {/* TANDA TANGAN LAPTOP / SIPB */}
                      <div className="pt-3 grid grid-cols-2 gap-4 text-center text-[10.5px] break-inside-avoid">
                        <QrSignatureBlock
                          roleLabel={isKembali ? 'Yang Menerima (Pihak Pertama)' : 'Yang Menyerahkan (Pihak Pertama)'}
                          jabatan="Pengelola BMN / Rumah Tangga"
                          pangkat="Sekretariat Itjen Kemendagri"
                          nama="Andi Agung Febrianto, S.STP, M.Kessos"
                          nip="19900217 201206 1 002"
                          docNo={`BAST-WAS/${printWasrikDoc.id || 1}/${new Date().getFullYear()}`}
                          ttdMode={ttdMode}
                          align="center"
                        />
                        <QrSignatureBlock
                          roleLabel={isKembali ? 'Yang Menyerahkan (Pihak Kedua)' : 'Yang Menerima (Pihak Kedua)'}
                          jabatan={printWasrikDoc.jabatan_tim || 'Auditor Pengawasan'}
                          nama={printWasrikDoc.nama_peminjam}
                          nip={printWasrikDoc.nip_peminjam || '-'}
                          docNo={`BAST-WAS/${printWasrikDoc.id || 1}/${new Date().getFullYear()}`}
                          ttdMode={ttdMode}
                          align="center"
                        />
                      </div>

                      {/* FOOTER VERIFIKASI ELEKTRONIK */}
                      {ttdMode === 'qr' && (
                        <div className="mt-5 pt-2 border-t border-slate-300 text-[9px] text-gray-500 flex items-center justify-between">
                          <span>Dokumen SIPB ini disahkan secara elektronik dengan sertifikat BSrE BSSN.</span>
                          <span className="font-mono text-[8px]">ID: SIPB-WAS-{printWasrikDoc.id || 1}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })()}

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

export default Approval
