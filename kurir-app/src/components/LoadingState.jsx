import { Loader2, Inbox } from 'lucide-react';

export function LoadingSpinner({ text = 'Memuat data...' }) {
  return (
    <div className="py-12 flex flex-col items-center justify-center text-slate-500">
      <Loader2 className="w-7 h-7 animate-spin text-brand-700 mb-2" />
      <p className="text-xs font-semibold">{text}</p>
    </div>
  );
}

export function EmptyState({ title = 'Belum ada data', description = '' }) {
  return (
    <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <p className="text-sm font-bold text-slate-800">{title}</p>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-xs">{description}</p>}
    </div>
  );
}
