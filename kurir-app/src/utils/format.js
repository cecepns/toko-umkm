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

export const buildWhatsappUrl = (phone, message = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  let normalized = digits;
  if (normalized.startsWith('0')) normalized = `62${normalized.slice(1)}`;
  const textParam = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${textParam}`;
};

export const ORDER_STATUS_META = {
  pending: { label: 'Menunggu Pembayaran', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  waiting_verification: { label: 'Menunggu Verifikasi', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  paid: { label: 'Dikonfirmasi', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  processing: { label: 'Disiapkan / Diproses', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  ready_to_ship: { label: 'Siap Kirim (Muat)', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  shipped: { label: 'Sedang Diantar', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  delivered: { label: 'Terkirim / Sampai', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  completed: { label: 'Selesai', color: 'bg-brand-100 text-brand-800 border-brand-200' },
  cancelled: { label: 'Dibatalkan', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const COURIER_STATE_META = {
  pending: { label: 'Belum Kirim', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  loaded: { label: 'Siap Muat', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  in_transit: { label: 'Sedang Diantar', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  delivered: { label: 'Terkirim', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  delayed: { label: 'Tertunda', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  transferred: { label: 'Transfer Cabang', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};
