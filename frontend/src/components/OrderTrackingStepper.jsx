import {
  Check,
  Package,
  Truck,
  MapPin,
  Flag,
  Clock,
  XCircle,
} from 'lucide-react';
import { formatDate } from '@/utils/format';

const STEPS = [
  {
    key: 'paid',
    label: 'Dikonfirmasi',
    icon: Check,
    statuses: ['pending', 'waiting_verification', 'paid'],
  },
  {
    key: 'processing',
    label: 'Diproses',
    icon: Package,
    statuses: ['processing'],
  },
  {
    key: 'ready_to_ship',
    label: 'Siap Kirim',
    icon: Flag,
    statuses: ['ready_to_ship'],
  },
  {
    key: 'shipped',
    label: 'Diperjalanan',
    icon: Truck,
    statuses: ['shipped'],
  },
  {
    key: 'delivered',
    label: 'Sampai',
    icon: MapPin,
    statuses: ['delivered', 'completed'],
  },
];

const STATUS_TO_STEP_INDEX = {
  pending: 0,
  waiting_verification: 0,
  paid: 0,
  processing: 1,
  ready_to_ship: 2,
  shipped: 3,
  delivered: 4,
  completed: 4,
};

export default function OrderTrackingStepper({ status, trackingLogs = [], showLogs = true }) {
  if (status === 'cancelled') {
    return (
      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs font-semibold text-rose-700">
        <XCircle className="w-4 h-4 shrink-0" />
        <span>Pesanan ini telah dibatalkan.</span>
      </div>
    );
  }

  const currentIdx = STATUS_TO_STEP_INDEX[status] ?? 0;
  const isPaidOrFurther = !['pending', 'waiting_verification'].includes(status);

  return (
    <div className="space-y-4">
      {/* Visual 5-Step Progress Bar (Coupang-style Track Delivery) */}
      <div className="p-4 rounded-2xl bg-slate-900 text-white">
        <div className="flex items-start justify-between gap-1">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted =
              idx < currentIdx ||
              (idx === 0 && isPaidOrFurther) ||
              (idx === 4 && ['delivered', 'completed'].includes(status));
            const isCurrent = idx === currentIdx && !isCompleted;

            return (
              <div key={step.key} className="flex-1 flex flex-col items-center relative">
                {idx < STEPS.length - 1 && (
                  <div
                    className={`absolute top-4 left-1/2 w-full border-t-2 border-dotted ${
                      idx < currentIdx ? 'border-emerald-400' : 'border-white/30'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-all ${
                    isCompleted
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : isCurrent
                      ? 'bg-gold-400 text-slate-950 ring-2 ring-gold-400/40'
                      : 'bg-white/90 text-slate-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`mt-2 text-[10px] sm:text-[11px] font-semibold text-center leading-tight ${
                    isCompleted || isCurrent ? 'text-white' : 'text-white/60'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scan & Tracking Logs */}
      {showLogs && trackingLogs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-brand-700" />
            Riwayat Pelacakan &amp; Scan Paket
          </p>
          <div className="space-y-2 border-l-2 border-brand-200 pl-3.5 ml-1.5">
            {[...trackingLogs].reverse().map((log) => (
              <div key={log.id} className="relative text-xs space-y-0.5">
                <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-brand-600 ring-2 ring-white" />
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-slate-800">{log.title}</span>
                  <span className="text-[11px] text-slate-400">{formatDate(log.created_at)}</span>
                </div>
                {log.description && <p className="text-slate-600">{log.description}</p>}
                {log.location && (
                  <p className="text-[11px] text-brand-700 font-medium">Lokasi: {log.location}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
