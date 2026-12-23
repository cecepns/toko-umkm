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

export const isGercepFreshItem = (item) =>
  Boolean(item?.category_has_membership) ||
  item?.category_slug === 'buah-sayur' ||
  /buah.*sayur/i.test(item?.category_name || '');

export const ORDER_STATUS_META = {
  pending: { label: 'Menunggu Pembayaran', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  waiting_verification: { label: 'Menunggu Verifikasi', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  paid: { label: 'Pembayaran Dikonfirmasi', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  processing: { label: 'Sedang Diproses', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  ready_to_ship: { label: 'Siap Dikirim (Scan Muat)', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  shipped: { label: 'Sedang Diperjalanan', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  delivered: { label: 'Sampai di Tujuan', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  completed: { label: 'Selesai', color: 'bg-brand-100 text-brand-800 border-brand-200' },
  cancelled: { label: 'Dibatalkan', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const SHIPPING_METHOD_META = {
  cod: 'COD Tim Toko (+Rp 5.000)',
  custom_shipping: 'Ongkir Diatur Toko',
  member_free: 'Gratis Ongkir Member',
};

export const getBuyerShippingLabel = (order) => {
  if (!order) return 'Pengiriman Toko';
  if (order.shipping_method === 'cod') return 'COD Tim Toko (+Rp 5.000)';
  if (order.shipping_method === 'member_free') return 'Gratis Ongkir Member';
  return order.courier_name || 'Pengiriman Reguler';
};

export const RETURN_STATUS_META = {
  pending: { label: 'Menunggu Tinjauan', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  approved: { label: 'Disetujui', color: 'bg-brand-100 text-brand-800 border-brand-200' },
  refunded: { label: 'Dana Dikembalikan', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Ditolak', color: 'bg-rose-100 text-rose-800 border-rose-200' },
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
