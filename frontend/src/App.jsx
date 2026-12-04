import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Kategori from './pages/Kategori'
import Barang from './pages/Barang'
import Penyusutan from './pages/Penyusutan'
import Renovasi from './pages/Renovasi'
import Pelacakan from './pages/Pelacakan'
import KIR from './pages/KIR'
import PeminjamanWasrik from './pages/PeminjamanWasrik'
import Approval from './pages/Approval'
import PengajuanServis from './pages/PengajuanServis'
import Users from './pages/Users'
import Pegawai from './pages/Pegawai'
import Penghapusan from './pages/Penghapusan'
import StockOpname from './pages/StockOpname'
import PemeliharaanBerkala from './pages/PemeliharaanBerkala'
import Laporan from './pages/Laporan'
import ActivityLogs from './pages/ActivityLogs'
import PublicValidasiDokumen from './pages/PublicValidasiDokumen'
import PublicCekAset from './pages/PublicCekAset'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <>
      <Toaster richColors position="top-right" closeButton />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        {/* Publik: Validasi Dokumen TTE & Cek Aset QR */}
        <Route path="/validasi-dokumen" element={<PublicValidasiDokumen />} />
        <Route path="/cek-aset/:kode" element={<PublicCekAset />} />
        <Route path="/cek-aset" element={<PublicCekAset />} />

        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/pengajuan-servis" element={<ProtectedRoute><PengajuanServis /></ProtectedRoute>} />
        <Route path="/barang" element={<ProtectedRoute><Barang /></ProtectedRoute>} />
        <Route path="/approval" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><Approval /></ProtectedRoute>} />
        <Route path="/kir" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><KIR /></ProtectedRoute>} />

        <Route path="/peminjaman-wasrik" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><PeminjamanWasrik /></ProtectedRoute>} />
        <Route path="/peminjaman" element={<Navigate to="/peminjaman-wasrik" replace />} />
        <Route path="/wasrik" element={<Navigate to="/peminjaman-wasrik" replace />} />
        <Route path="/kendaraan" element={<Navigate to="/peminjaman-wasrik" replace />} />

        <Route path="/pelacakan" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><Pelacakan /></ProtectedRoute>} />
        <Route path="/pegawai" element={<ProtectedRoute allowedRoles={['admin', 'operator']}><Pegawai /></ProtectedRoute>} />
        <Route path="/kategori" element={<ProtectedRoute allowedRoles={['admin']}><Kategori /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute allowedRoles={['admin']}><Users /></ProtectedRoute>} />
        <Route path="/penyusutan" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><Penyusutan /></ProtectedRoute>} />
        <Route path="/renovasi" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><Renovasi /></ProtectedRoute>} />
        <Route path="/penghapusan" element={<ProtectedRoute><Penghapusan /></ProtectedRoute>} />
        <Route path="/stock-opname" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><StockOpname /></ProtectedRoute>} />
        <Route path="/pemeliharaan-berkala" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><PemeliharaanBerkala /></ProtectedRoute>} />
        <Route path="/laporan" element={<ProtectedRoute allowedRoles={['admin', 'operator', 'pimpinan']}><Laporan /></ProtectedRoute>} />
        <Route path="/activity-logs" element={<ProtectedRoute allowedRoles={['admin', 'pimpinan']}><ActivityLogs /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  )
}

export default App
