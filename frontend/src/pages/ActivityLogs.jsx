import { useState, useEffect, useCallback } from 'react'
import api from '../lib/api'
import Layout from '../components/Layout'
import { Button } from '@/components/ui/button'
import Pagination, { paginateList } from '@/components/ui/Pagination'
import { showToast } from '../lib/alerts'
import {
  History,
  Search,
  Terminal,
  Activity,
  X,
  Code,
} from 'lucide-react'

const actionColors = {
  CREATE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  UPDATE: 'bg-blue-100 text-blue-800 border-blue-300',
  DELETE: 'bg-rose-100 text-rose-800 border-rose-300',
  APPROVE: 'bg-purple-100 text-purple-800 border-purple-300',
  REJECT: 'bg-rose-100 text-rose-800 border-rose-300',
  OPNAME: 'bg-sky-100 text-sky-800 border-sky-300',
  EKSEKUSI: 'bg-amber-100 text-amber-800 border-amber-300',
}

export default function ActivityLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [selectedModule, setSelectedModule] = useState('ALL')
  const [selectedAction, setSelectedAction] = useState('ALL')
  const [selectedLogDetail, setSelectedLogDetail] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true)
      const params = {}
      if (selectedModule !== 'ALL') params.module = selectedModule
      if (selectedAction !== 'ALL') params.action = selectedAction

      const res = await api.get('/activity-logs', { params })
      setLogs(res.data)
      setCurrentPage(1)
    } catch {
      showToast.error('Gagal Memuat Log', 'Tidak dapat mengambil jejak audit aktivitas.')
    } finally {
      setLoading(false)
    }
  }, [selectedModule, selectedAction])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const params = {}
        if (selectedModule !== 'ALL') params.module = selectedModule
        if (selectedAction !== 'ALL') params.action = selectedAction
        const res = await api.get('/activity-logs', { params })
        if (active) {
          setLogs(res.data)
          setCurrentPage(1)
        }
      } catch {
        if (active) showToast.error('Gagal Memuat Log', 'Tidak dapat mengambil jejak audit aktivitas.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [selectedModule, selectedAction])

  const filteredLogs = logs.filter((log) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      log.user_name?.toLowerCase().includes(q) ||
      log.description?.toLowerCase().includes(q) ||
      log.ip_address?.toLowerCase().includes(q) ||
      log.module?.toLowerCase().includes(q)
    )
  })

  const { paginatedItems: paginatedLogs, safeCurrentPage } = paginateList(filteredLogs, currentPage, itemsPerPage)

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-purple-50 text-purple-700 rounded-2xl">
              <History size={24} />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Jejak Audit Aktivitas Sistem (Audit Trail)</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Pencatatan real-time seluruh mutasi data, approval pimpinan, penghapusan, dan integritas tata kelola BMN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={fetchLogs}
              variant="outline"
              className="text-xs border-slate-300 text-slate-700 h-9"
            >
              <Activity size={14} className="mr-1.5 text-purple-600" /> Refresh Log
            </Button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Cari nama user, deskripsi transaksi, atau IP..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full text-xs bg-transparent border-none outline-none text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none"
            >
              <option value="ALL">Semua Modul BMN</option>
              <option value="Barang">Master Barang BMN</option>
              <option value="Peminjaman">Peminjaman Wasrik &amp; Kendaraan</option>
              <option value="Servis">Layanan Pengajuan Servis</option>
              <option value="Mutasi">Mutasi Ruangan</option>
              <option value="Penghapusan">Penghapusan / Disposal Aset</option>
              <option value="StockOpname">Sensus / Stock Opname</option>
              <option value="Pemeliharaan">Pemeliharaan Berkala</option>
              <option value="Users">Manajemen Pengguna</option>
            </select>
          </div>

          <div>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none"
            >
              <option value="ALL">Semua Jenis Aksi</option>
              <option value="CREATE">CREATE (Tambah Data)</option>
              <option value="UPDATE">UPDATE (Perubahan Data)</option>
              <option value="APPROVE">APPROVE (Persetujuan Pimpinan/Operator)</option>
              <option value="REJECT">REJECT (Penolakan)</option>
              <option value="DELETE">DELETE (Penghapusan Data)</option>
              <option value="OPNAME">OPNAME (Pelaksanaan Sensus)</option>
              <option value="EKSEKUSI">EKSEKUSI (Pemusnahan/Lelang)</option>
            </select>
          </div>
        </div>

        {/* Table Activity Logs */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Waktu &amp; Tanggal</th>
                  <th className="py-3 px-4">Pengguna / Role</th>
                  <th className="py-3 px-4">Modul &amp; Aksi</th>
                  <th className="py-3 px-4">Deskripsi Aktivitas</th>
                  <th className="py-3 px-4">Alamat IP</th>
                  <th className="py-3 px-4 text-center">Detail Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Memuat data jejak audit...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Tidak ada riwayat log yang sesuai kriteria filter.
                    </td>
                  </tr>
                ) : (
                  paginatedLogs.map((log) => {
                    const badgeClass = actionColors[log.action] || 'bg-slate-100 text-slate-700'
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{log.user_name || 'Sistem'}</div>
                          <span className="text-[10px] uppercase font-bold text-slate-500">
                            Role: {log.role || 'System'}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-slate-800 mr-2">{log.module}</span>
                          <span
                            className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded border ${badgeClass}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-800 leading-relaxed max-w-md">
                          {log.description}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {log.ip_address || '127.0.0.1'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {log.properties ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedLogDetail(log)}
                              className="text-[10px] h-7 px-2 border-slate-300 text-slate-700"
                            >
                              <Code size={12} className="mr-1" /> Payload
                            </Button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">-</span>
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
            currentPage={safeCurrentPage}
            totalItems={filteredLogs.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            label="jejak aktivitas"
          />
        </div>
      </div>

      {/* MODAL JSON PAYLOAD PROPERTY VIEWER */}
      {selectedLogDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-slate-900 text-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-950 px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal size={18} className="text-purple-400" />
                <h3 className="font-bold text-sm">Payload Transaksi (Audit Properties)</h3>
              </div>
              <button onClick={() => setSelectedLogDetail(null)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-3 font-mono text-xs">
              <div className="text-slate-400">
                Aksi: <span className="text-amber-400 font-bold">{selectedLogDetail.action}</span> | Modul:{' '}
                <span className="text-sky-400 font-bold">{selectedLogDetail.module}</span>
              </div>
              <p className="text-slate-300 font-sans text-xs bg-slate-800/60 p-3 rounded-xl border border-slate-700">
                {selectedLogDetail.description}
              </p>

              <pre className="p-4 bg-black/60 rounded-xl overflow-x-auto text-[11px] text-emerald-400 border border-slate-800 max-h-72">
                {JSON.stringify(selectedLogDetail.properties, null, 2)}
              </pre>

              <div className="pt-2 flex justify-end">
                <Button
                  onClick={() => setSelectedLogDetail(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-white text-xs"
                >
                  Tutup
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
