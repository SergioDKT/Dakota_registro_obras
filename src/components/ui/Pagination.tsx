import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import { Select } from './Select'

interface PaginationProps {
  page: number
  totalItems: number
  pageSize: number
  pageSizeOptions: number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function Pagination({ page, totalItems, pageSize, pageSizeOptions, onPageChange, onPageSizeChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, totalItems)

  if (totalItems === 0) return null

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-5 pb-20 sm:pb-2">
      <div className="flex items-center gap-2 text-[13px] text-[var(--color-muted)]">
        <span>{from}–{to} de {totalItems}</span>
        {pageSizeOptions.length > 1 && <Select
          value={String(pageSize)}
          onChange={e => onPageSizeChange(Number(e.target.value))}
          aria-label="Elementos por página"
          className="!w-auto py-1.5 text-[13px]"
        >
          {pageSizeOptions.map(n => (
            <option key={n} value={n}>{n} por página</option>
          ))}
        </Select>}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1" role="group" aria-label="Paginación">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Página anterior"
            className={cn(
              'inline-flex items-center justify-center h-7 w-7 rounded-[var(--radius-md)]',
              'bg-white shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)] text-[var(--color-text)]',
              'hover:bg-[var(--color-control-hover)] disabled:opacity-40 disabled:pointer-events-none',
              'transition-colors duration-150'
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-[13px] text-[var(--color-text)] px-2 min-w-[64px] text-center">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Página siguiente"
            className={cn(
              'inline-flex items-center justify-center h-7 w-7 rounded-[var(--radius-md)]',
              'bg-white shadow-[var(--shadow-low)] hover:shadow-[var(--shadow-low-hover)] text-[var(--color-text)]',
              'hover:bg-[var(--color-control-hover)] disabled:opacity-40 disabled:pointer-events-none',
              'transition-colors duration-150'
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
