export const formatRupiah = (amount) => {
  const value = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr));
};

export const ORDER_STATUS_META = {
  pending: { label: 'Menunggu Pembayaran', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  waiting_verification: { label: 'Menunggu Verifikasi', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  paid: { label: 'Sudah Dibayar', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  processing: { label: 'Sedang Diproses', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  shipped: { label: 'Dalam Pengiriman', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  completed: { label: 'Selesai', color: 'bg-brand-100 text-brand-800 border-brand-200' },
  cancelled: { label: 'Dibatalkan', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const MEMBERSHIP_STATUS_META = {
  pending: { label: 'Menunggu Verifikasi', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  active: { label: 'Member Aktif', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  expired: { label: 'Masa Aktif Habis', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  rejected: { label: 'Ditolak', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const MEMBERSHIP_PAYMENT_META = {
  potongan_atm: 'Potongan Langsung ATM',
  potongan_manual: 'Potongan / Transfer Manual',
};
