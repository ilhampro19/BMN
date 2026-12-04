import { useState, useEffect } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import { showToast } from '../lib/alerts'
import { useAuth } from '../context/AuthContext'
import logoKemendagri from '../assets/logo-kemendagri.jpeg'
import {
  FileSpreadsheet,
  Printer,
  Calendar,
  Layers,
  Building2,
  TrendingUp,
  Download,
  Filter,
  CheckCircle,
  AlertTriangle,
  Flame,
  Search,
} from 'lucide-react'

export default function Laporan() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('lkb') // 'lkb' | 'bi' | 'mutasi'
  const [loading, setLoading] = useState(true)

  // Data State
  const [lkbData, setLkbData] = useState(null)
  const [biData, setBiData] = useState(null)
  const [mutasiData, setMutasiData] = useState(null)

  // Filters Mutasi
  const [tahunMutasi, setTahunMutasi] = useState(new Date().getFullYear().toString())
  const [semesterMutasi, setSemesterMutasi] = useState('1')
  const [searchBi, setSearchBi] = useState('')

  useEffect(() => {
    fetchLaporan()
  }, [activeTab, tahunMutasi, semesterMutasi])

  async function fetchLaporan() {
    try {
      setLoading(true)
      if (activeTab === 'lkb') {
        const res = await api.get('/laporan/lkb')
        setLkbData(res.data)
      } else if (activeTab === 'bi') {
        const res = await api.get('/laporan/buku-inventaris')
        setBiData(res.data)
      } else if (activeTab === 'mutasi') {
        const res = await api.get('/laporan/mutasi-periode', {
          params: { tahun: tahunMutasi, semester: semesterMutasi },
        })
        setMutasiData(res.data)
      }
    } catch (err) {
      showToast.error('Gagal Memuat Laporan', 'Tidak dapat mengambil data laporan resmi.')
    } finally {
      setLoading(false)
    }
  }

  function handlePrint() {
    window.print()
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200 print:hidden">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-emerald-50 text-emerald-700 rounded-2xl">
              <FileSpreadsheet size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Laporan Resmi Penatausahaan BMN</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Laporan Kondisi Barang (LKB), Buku Inventaris (BI / DBKP), dan Rekapitulasi Mutasi BMN Periode Standar Kemenkeu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handlePrint}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <Printer size={16} className="text-amber-400" /> Cetak Laporan Resmi
            </Button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1 print:hidden">
          <button
            onClick={() => setActiveTab('lkb')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'lkb'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers size={15} /> 1. Laporan Kondisi Barang (LKB)
          </button>
          <button
            onClick={() => setActiveTab('bi')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'bi'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet size={15} /> 2. Buku Inventaris (BI / DBKP)
          </button>
          <button
            onClick={() => setActiveTab('mutasi')}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'mutasi'
                ? 'bg-navy text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <TrendingUp size={15} /> 3. Laporan Mutasi BMN Periode
          </button>
        </div>

        {/* PRINTABLE REPORT CONTAINER */}
        <div className="doc-print-area bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 font-sans print:border-none print:shadow-none print:p-0">
          {/* KOP SURAT RESMI KEMENDAGRI LENGKAP DENGAN LOGO */}
          <div className="flex items-center gap-4 border-b-[3px] border-double border-slate-900 pb-4 mb-6">
            <img src={logoKemendagri} alt="Logo Kemendagri" className="w-20 h-20 object-contain shrink-0" />
            <div className="text-center flex-1 pr-14">
              <h2 className="font-bold text-sm tracking-wider uppercase text-slate-900">
                KEMENTERIAN DALAM NEGERI REPUBLIK INDONESIA
              </h2>
              <h1 className="font-extrabold text-lg tracking-widest uppercase text-navy">
                INSPEKTORAT JENDERAL
              </h1>
              <p className="text-[11px] text-slate-700 mt-0.5">
                Jalan Medan Merdeka Timur No. 8, Jakarta Pusat 10110 | Telp. (021) 3450038
              </p>
              <p className="text-[10px] text-slate-600 font-medium">
                Laman: itjen.kemendagri.go.id | Pos-el: itjen@kemendagri.go.id
              </p>
            </div>
          </div>

          {/* TAB 1: LAPORAN KONDISI BARANG (LKB) */}
          {activeTab === 'lkb' && (
            <div className="space-y-6">
              <div className="text-center mb-4">
                <h3 className="font-bold text-sm uppercase tracking-wide text-slate-900 underline">
                  LAPORAN KONDISI BARANG MILIK NEGARA (LKB)
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Tahun Anggaran {lkbData?.periode || new Date().getFullYear()} | Kode Satker: 010.01.0000
                </p>
              </div>

              {/* Summary Cards */}
              {lkbData?.grand_total && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="text-[11px] text-slate-500 font-semibold">Total Seluruh BMN</div>
                    <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                      {lkbData.grand_total.total_unit} Unit
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <div className="text-[11px] text-emerald-700 font-semibold">Kondisi Baik</div>
                    <div className="text-xl font-extrabold text-emerald-800 mt-0.5">
                      {lkbData.grand_total.unit_baik} Unit
                    </div>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <div className="text-[11px] text-amber-700 font-semibold">Kondisi Rusak Ringan (Evaluasi)</div>
                    <div className="text-xl font-extrabold text-amber-800 mt-0.5">
                      {lkbData.grand_total.unit_evaluasi} Unit
                    </div>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <div className="text-[11px] text-rose-700 font-semibold">Kondisi Rusak Berat (Perhatian)</div>
                    <div className="text-xl font-extrabold text-rose-800 mt-0.5">
                      {lkbData.grand_total.unit_perhatian} Unit
                    </div>
                  </div>
                </div>
              )}

              {/* Table LKB */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-3">Kode Kategori</th>
                      <th className="py-3 px-3">Uraian / Golongan BMN</th>
                      <th className="py-3 px-3 text-center">Jumlah Unit</th>
                      <th className="py-3 px-3 text-center text-emerald-800 bg-emerald-50">Baik</th>
                      <th className="py-3 px-3 text-center text-amber-800 bg-amber-50">Rusak Ringan</th>
                      <th className="py-3 px-3 text-center text-rose-800 bg-rose-50">Rusak Berat</th>
                      <th className="py-3 px-3 text-right">Nilai Perolehan (Rp)</th>
                      <th className="py-3 px-3 text-right">Sisa Nilai Buku (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Memuat data LKB...
                        </td>
                      </tr>
                    ) : lkbData?.data?.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Tidak ada data kategori BMN.
                        </td>
                      </tr>
                    ) : (
                      lkbData?.data?.map((row) => (
                        <tr key={row.kategori_id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{row.kode_kategori}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{row.nama_kategori}</td>
                          <td className="py-2.5 px-3 text-center font-bold">{row.total_unit}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-700 bg-emerald-50/30">
                            {row.unit_baik}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-amber-700 bg-amber-50/30">
                            {row.unit_evaluasi}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-rose-700 bg-rose-50/30">
                            {row.unit_perhatian}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {row.total_nilai_perolehan.toLocaleString('id-ID')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            {row.total_nilai_buku.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {lkbData?.grand_total && (
                    <tfoot className="bg-slate-100 font-extrabold text-slate-900 text-xs border-t-2 border-slate-300">
                      <tr>
                        <td colSpan={2} className="py-3 px-3 uppercase text-right">
                          Grand Total
                        </td>
                        <td className="py-3 px-3 text-center">{lkbData.grand_total.total_unit}</td>
                        <td className="py-3 px-3 text-center text-emerald-800">{lkbData.grand_total.unit_baik}</td>
                        <td className="py-3 px-3 text-center text-amber-800">{lkbData.grand_total.unit_evaluasi}</td>
                        <td className="py-3 px-3 text-center text-rose-800">{lkbData.grand_total.unit_perhatian}</td>
                        <td className="py-3 px-3 text-right font-mono">
                          Rp {lkbData.grand_total.total_nilai_perolehan.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-purple-900">
                          Rp {lkbData.grand_total.total_nilai_buku.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: BUKU INVENTARIS (BI / DBKP) */}
          {activeTab === 'bi' && (
            <div className="space-y-4">
              <div className="text-center mb-4">
                <h3 className="font-bold text-sm uppercase tracking-wide text-slate-900 underline">
                  DAFTAR BARANG KUASA PENGGUNA (BUKU INVENTARIS BMN)
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Posisi Per Tanggal: {biData?.tanggal_cetak || new Date().toLocaleDateString('id-ID')}
                </p>
              </div>

              {/* Search Bar BI */}
              <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <Search size={16} className="text-slate-400 shrink-0 ml-1" />
                <input
                  type="text"
                  placeholder="Filter nama barang, NUP, kode BMN, atau ruangan..."
                  value={searchBi}
                  onChange={(e) => setSearchBi(e.target.value)}
                  className="w-full text-xs bg-transparent border-none outline-none text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Kode BMN</th>
                      <th className="py-2.5 px-3">NUP</th>
                      <th className="py-2.5 px-3">Nama Barang / Merk</th>
                      <th className="py-2.5 px-3">Tahun</th>
                      <th className="py-2.5 px-3">Kondisi</th>
                      <th className="py-2.5 px-3">Lokasi Ruangan</th>
                      <th className="py-2.5 px-3">Penanggung Jawab</th>
                      <th className="py-2.5 px-3 text-right">Nilai Perolehan</th>
                      <th className="py-2.5 px-3 text-right">Nilai Buku</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                    {loading ? (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-400 font-sans">
                          Memuat data Buku Inventaris...
                        </td>
                      </tr>
                    ) : (
                      biData?.items
                        ?.filter((item) => {
                          if (!searchBi) return true
                          const q = searchBi.toLowerCase()
                          return (
                            item.itemName?.toLowerCase().includes(q) ||
                            item.nup?.toString().includes(q) ||
                            item.kode_bmn?.toLowerCase().includes(q) ||
                            item.lokasi_ruangan?.toLowerCase().includes(q)
                          )
                        })
                        .map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50 font-sans">
                            <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="py-2 px-3 font-mono font-semibold">{item.kode_bmn || '-'}</td>
                            <td className="py-2 px-3 font-mono font-bold text-purple-900">{item.nup || '-'}</td>
                            <td className="py-2 px-3 font-bold text-slate-900">
                              {item.itemName}
                              {item.nomor_polisi && (
                                <span className="ml-1 text-[10px] bg-slate-800 text-amber-300 font-mono px-1 py-0.2 rounded">
                                  {item.nomor_polisi}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono">{item.tahunPerolehan}</td>
                            <td className="py-2 px-3 capitalize font-semibold">{item.kondisi}</td>
                            <td className="py-2 px-3 text-slate-700">{item.lokasi_ruangan || '-'}</td>
                            <td className="py-2 px-3 text-slate-600">{item.penanggung_jawab || '-'}</td>
                            <td className="py-2 px-3 text-right font-mono">
                              {item.nilaiPerolehan?.toLocaleString('id-ID')}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                              {item.nilai_buku?.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                  {biData && (
                    <tfoot className="bg-slate-100 font-bold text-slate-900 text-xs border-t-2 border-slate-300">
                      <tr>
                        <td colSpan={8} className="py-2.5 px-3 uppercase text-right">
                          Total Nilai BMN Aktif
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          Rp {biData.total_nilai_perolehan?.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-purple-900">
                          Rp {biData.total_nilai_buku?.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: LAPORAN MUTASI BMN PERIODE */}
          {activeTab === 'mutasi' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-sm uppercase tracking-wide text-slate-900 underline">
                    LAPORAN MUTASI BARANG MILIK NEGARA (SEMESTERAN)
                  </h3>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{mutasiData?.periode}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={tahunMutasi}
                    onChange={(e) => setTahunMutasi(e.target.value)}
                    className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5"
                  >
                    {[2024, 2025, 2026, 2027].map((t) => (
                      <option key={t} value={t}>
                        Tahun {t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={semesterMutasi}
                    onChange={(e) => setSemesterMutasi(e.target.value)}
                    className="text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5"
                  >
                    <option value="1">Semester I (Jan - Jun)</option>
                    <option value="2">Semester II (Jul - Des)</option>
                    <option value="full">Setahun Penuh</option>
                  </select>
                </div>
              </div>

              {/* Grid Metrics Perubahan BMN */}
              {mutasiData?.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                    <div className="text-[11px] text-blue-700 font-semibold">Pengadaan Baru</div>
                    <div className="text-lg font-extrabold text-blue-900 mt-0.5">
                      {mutasiData.summary.barang_baru_unit} Unit
                    </div>
                    <div className="text-[10px] text-blue-600 font-mono mt-0.5">
                      Rp {mutasiData.summary.nilai_pengadaan.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <div className="text-[11px] text-emerald-700 font-semibold">Mutasi Antar-Ruangan</div>
                    <div className="text-lg font-extrabold text-emerald-900 mt-0.5">
                      {mutasiData.summary.mutasi_lokasi_unit} Transaksi
                    </div>
                    <div className="text-[10px] text-emerald-600 mt-0.5">Disetujui Pimpinan</div>
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <div className="text-[11px] text-amber-700 font-semibold">Pemeliharaan / Kapitalisasi</div>
                    <div className="text-lg font-extrabold text-amber-900 mt-0.5">
                      {mutasiData.summary.renovasi_unit} Perbaikan
                    </div>
                    <div className="text-[10px] text-amber-700 font-mono mt-0.5">
                      Rp {mutasiData.summary.nilai_renovasi.toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <div className="text-[11px] text-rose-700 font-semibold">Penghapusan / Pemusnahan</div>
                    <div className="text-lg font-extrabold text-rose-900 mt-0.5">
                      {mutasiData.summary.penghapusan_unit} Unit
                    </div>
                    <div className="text-[10px] text-rose-700 font-mono mt-0.5">
                      Nilai Buku: Rp {mutasiData.summary.nilai_buku_penghapusan.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
              )}

              {/* Rincian Barang Yang Dihapuskan Pada Periode Ini */}
              {mutasiData?.penghapusan_list?.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                    <Flame size={14} className="text-rose-600" /> Rincian Aset Dihapuskan / Dikeluarkan Pada Periode Ini:
                  </h4>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-semibold uppercase text-[10px]">
                        <tr>
                          <th className="py-2 px-3">Nama Barang</th>
                          <th className="py-2 px-3">No SK</th>
                          <th className="py-2 px-3">Metode</th>
                          <th className="py-2 px-3">Tgl Eksekusi</th>
                          <th className="py-2 px-3 text-right">Nilai Buku Dihapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans">
                        {mutasiData.penghapusan_list.map((h) => (
                          <tr key={h.id}>
                            <td className="py-2 px-3 font-semibold text-slate-900">{h.item?.itemName}</td>
                            <td className="py-2 px-3 font-mono">{h.nomor_sk}</td>
                            <td className="py-2 px-3 capitalize">{h.metode_penghapusan}</td>
                            <td className="py-2 px-3 font-mono">{h.tanggal_eksekusi}</td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-rose-700">
                              Rp {(h.nilai_buku_saat_hapus || 0).toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* LEMBAR PENGESAHAN DOKUMEN LAPORAN RESMI BMN */}
          <div className="grid grid-cols-2 gap-8 text-center pt-8 mt-8 border-t border-slate-200 font-sans text-xs">
            <div>
              <p className="font-semibold text-slate-700">Pengelola Barang Milik Negara,</p>
              <div className="h-16"></div>
              <p className="font-bold underline text-slate-900">Andi Agung Febrianto, S.STP, M.Kessos</p>
              <p className="text-[11px] text-slate-500">NIP. 19900217 201206 1 002</p>
              <p className="text-[10px] text-slate-400">Kepala Bagian Umum &amp; Keuangan</p>
            </div>
            <div>
              <p className="font-semibold text-slate-700">Kuasa Pengguna Barang,</p>
              <div className="h-16"></div>
              <p className="font-bold underline text-slate-900">Dr. Ir. Bachril Bakri, M.App.Sc</p>
              <p className="text-[11px] text-slate-500">NIP. 19661122 199303 1 001</p>
              <p className="text-[10px] text-slate-400">Sekretaris Inspektorat Jenderal</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
