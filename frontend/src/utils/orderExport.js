import { formatRupiah, formatDate, ORDER_STATUS_META } from '@/utils/format';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const formatOrderCopyText = (order, index = null) => {
  if (!order) return '';
  const prefix = index !== null ? `${index + 1}. ` : '';
  const resi = order.tracking_number || order.order_code;
  const itemsText = (order.items || [])
    .map((it) => `   - ${it.product_name} (${it.quantity} ${it.unit || 'Pcs'})`)
    .join('\n');

  return [
    `${prefix}Order: ${order.order_code} | No. Resi: ${resi}`,
    `   Pembeli: ${order.recipient_name} (${order.recipient_phone || '-'})`,
    `   Alamat : ${order.shipping_address || '-'}`,
    `   Produk :\n${itemsText || '   - (Tidak ada item)'}`,
    `   Total  : ${formatRupiah(order.total_amount)}`,
  ].join('\n');
};

export const formatBulkOrdersCopyText = (orders = []) => {
  if (!Array.isArray(orders) || orders.length === 0) return '';
  const header = `DAFTAR ORDER TOKO UMKM (${orders.length} Pesanan)\n========================================`;
  const body = orders.map((ord, idx) => formatOrderCopyText(ord, idx)).join('\n----------------------------------------\n');
  return `${header}\n${body}`;
};

export const copyTextToClipboard = async (text) => {
  if (!text) return false;
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
};

export const printOrdersListPdf = (orders = [], store = {}) => {
  if (!Array.isArray(orders) || orders.length === 0) return false;
  const win = window.open('', '_blank', 'width=960,height=840');
  if (!win) return false;

  const storeName = store.store_name || 'TOKO UMKM';
  const rowsHtml = orders
    .map((ord, idx) => {
      const resi = ord.tracking_number || ord.order_code;
      const meta = ORDER_STATUS_META[ord.status] || { label: ord.status };
      const itemsHtml = (ord.items || [])
        .map(
          (it) =>
            `<div style="margin-bottom:2px;">• <strong>${escapeHtml(it.product_name)}</strong> (${Number(
              it.quantity || 1
            )} ${escapeHtml(it.unit || 'Pcs')})</div>`
        )
        .join('');

      return `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td>
            <div style="font-weight:700;">${escapeHtml(ord.order_code)}</div>
            <div style="font-family:monospace;font-size:11px;color:#064e29;font-weight:700;">${escapeHtml(
              resi
            )}</div>
            <div style="font-size:10px;color:#64748b;">${escapeHtml(formatDate(ord.created_at))}</div>
          </td>
          <td>
            <div style="font-weight:700;">${escapeHtml(ord.recipient_name)}</div>
            <div style="font-size:11px;">${escapeHtml(ord.recipient_phone || '-')}</div>
            <div style="font-size:10.5px;color:#475569;margin-top:2px;">${escapeHtml(
              ord.shipping_address || '-'
            )}</div>
          </td>
          <td>${itemsHtml || '-'}</td>
          <td style="text-align:right;font-weight:700;">${escapeHtml(formatRupiah(ord.total_amount))}</td>
          <td style="text-align:center;font-size:11px;font-weight:700;">${escapeHtml(meta.label)}</td>
        </tr>
      `;
    })
    .join('');

  win.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Daftar Order - ${escapeHtml(storeName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #0f172a; }
    body { margin: 0; font-size: 11.5px; }
    .top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #00793a; padding-bottom: 8px; margin-bottom: 12px; }
    .top h1 { margin: 0; font-size: 16px; color: #064e29; }
    .meta { font-size: 11px; color: #475569; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #ecfdf3; color: #064e29; text-align: left; padding: 7px 8px; border: 1px solid #cbd5e1; font-size: 11px; }
    td { padding: 7px 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="top">
    <div>
      <h1>Daftar Orderan — ${escapeHtml(storeName)}</h1>
      <div class="meta">Total dipilih: ${orders.length} pesanan • Dicetak pada ${escapeHtml(
        formatDate(new Date().toISOString())
      )}</div>
    </div>
    <div class="meta">Simpan sebagai PDF / Cetak untuk Tim Pengemasan</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:32px;text-align:center;">No</th>
        <th style="width:155px;">Kode &amp; No. Resi</th>
        <th style="width:190px;">Nama Pembeli &amp; Alamat</th>
        <th>Produk Pesanan</th>
        <th style="width:92px;text-align:right;">Total</th>
        <th style="width:95px;text-align:center;">Status</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
  win.document.close();
  return true;
};
