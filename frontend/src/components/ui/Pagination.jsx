import { ChevronLeft, ChevronRight } from 'lucide-react'

export function paginateList(list = [], currentPage = 1, itemsPerPage = 10) {
  const safeList = Array.isArray(list) ? list : []
  const totalItems = safeList.length
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)
  const startIndex = (safeCurrentPage - 1) * itemsPerPage
  const paginatedItems = safeList.slice(startIndex, startIndex + itemsPerPage)

  return {
    paginatedItems,
    totalItems,
    totalPages,
    safeCurrentPage,
    startIndex,
  }
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage = 10,
  onPageChange,
  label = 'data',
  className = '',
}) {
  if (!totalItems || totalItems === 0) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)
  const startIndex = (safeCurrentPage - 1) * itemsPerPage
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems)

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (page) => page === 1 || page === totalPages || Math.abs(page - safeCurrentPage) <= 1
  )

  return (
    <div
      className={`px-4 py-3 bg-slate-50/70 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 print:hidden ${className}`}
    >
      <div>
        Menampilkan <strong className="text-slate-800">{startIndex + 1}</strong> -{' '}
        <strong className="text-slate-800">{endIndex}</strong> dari{' '}
        <strong className="text-slate-800">{totalItems}</strong> {label}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(safeCurrentPage - 1, 1))}
            disabled={safeCurrentPage === 1}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-slate-700 font-medium cursor-pointer shadow-2xs transition-colors"
          >
            <ChevronLeft size={14} />
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>

          <div className="flex items-center gap-1 px-1">
            {pages.map((page, idx, arr) => (
              <div key={page} className="flex items-center gap-1">
                {idx > 0 && arr[idx - 1] !== page - 1 && (
                  <span className="px-1 text-slate-400">...</span>
                )}
                <button
                  type="button"
                  onClick={() => onPageChange(page)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold flex items-center justify-center cursor-pointer transition-colors ${
                    safeCurrentPage === page
                      ? 'bg-navy text-white shadow-2xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {page}
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(safeCurrentPage + 1, totalPages))}
            disabled={safeCurrentPage === totalPages}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-slate-700 font-medium cursor-pointer shadow-2xs transition-colors"
          >
            <span className="hidden sm:inline">Selanjutnya</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
