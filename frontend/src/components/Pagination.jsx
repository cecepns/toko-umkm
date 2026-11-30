import { ChevronLeft, ChevronRight } from 'lucide-react';
import AppSelect from './AppSelect';

const LIMIT_OPTIONS = [
  { value: 10, label: '10 / hal' },
  { value: 25, label: '25 / hal' },
  { value: 50, label: '50 / hal' },
  { value: 100, label: '100 / hal' },
];

export default function Pagination({
  page = 1,
  limit = 10,
  total = 0,
  totalPages = 1,
  onPageChange,
  onLimitChange,
  showLimit = true,
}) {
  const safeTotalPages = Math.max(1, totalPages);

  const getPageNumbers = () => {
    const pages = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(safeTotalPages, page + 2);
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
      <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-600">
        <span>
          Total <strong className="text-slate-900">{total}</strong> data
        </span>
        {showLimit && onLimitChange && (
          <div className="w-32">
            <AppSelect
              options={LIMIT_OPTIONS}
              value={LIMIT_OPTIONS.find((opt) => opt.value === limit) || LIMIT_OPTIONS[0]}
              onChange={(opt) => onLimitChange(opt ? opt.value : 10)}
              isSearchable={false}
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {getPageNumbers().map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[34px] h-[34px] px-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors ${
              num === page
                ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
