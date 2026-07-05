import clsx from 'clsx';
import type { SortField, SortOrder } from '../../types';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  sortField: SortField;
  sortOrder: SortOrder;
  onSortChange: (field: SortField, order: SortOrder) => void;
}

const SORT_OPTIONS: { field: SortField; label: string }[] = [
  { field: 'updatedAt', label: 'Last edited' },
  { field: 'createdAt', label: 'Date created' },
  { field: 'title', label: 'Title' },
];

export const PaginationBar = ({
  page,
  totalPages,
  total,
  onPageChange,
  sortField,
  sortOrder,
  onSortChange,
}: PaginationBarProps) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-muted-light dark:text-muted-dark">
        <span>Sort by</span>
        <select
          value={sortField}
          onChange={(e) => onSortChange(e.target.value as SortField, sortOrder)}
          className="rounded-md border border-border-light dark:border-border-dark bg-white dark:bg-surface-dark px-2 py-1 text-sm text-ink-light dark:text-ink-dark focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.field} value={opt.field}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          onClick={() => onSortChange(sortField, sortOrder === 'asc' ? 'desc' : 'asc')}
          className="rounded-md border border-border-light dark:border-border-dark p-1.5 hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
          aria-label="Toggle sort order"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            className={clsx('transition-transform', sortOrder === 'asc' && 'rotate-180')}
          >
            <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <span className="ml-2">{total} document{total === 1 ? '' : 's'}</span>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded-md border border-border-light dark:border-border-dark px-2.5 py-1.5 text-sm text-ink-light dark:text-ink-dark disabled:opacity-40 hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
          >
            Prev
          </button>
          <span className="px-2 text-sm text-muted-light dark:text-muted-dark">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded-md border border-border-light dark:border-border-dark px-2.5 py-1.5 text-sm text-ink-light dark:text-ink-dark disabled:opacity-40 hover:bg-surface-hover-light dark:hover:bg-surface-hover-dark"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
