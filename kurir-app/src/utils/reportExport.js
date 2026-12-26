import { formatRupiah, formatDate } from './format';

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const printBranchDailyPdf = ({ dateLabel, branchName, orders = [] }) => {
  const win = window.open('', '_blank', 'width=980,height=840');
  if (!win) return false;

  const codCount = orders.filter((o) => o.shipping_method === 'cod').length;
  const transferCount = orders.length - codCount;
  const totalNominal = orders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);

  const rowsHtml = orders
    .map((ord, idx) => {
      const resi = ord.tracking_number || ord.order_code;
      const payLabel = ord.shipping_method === 'cod' ? 'COD' : 'Transfer / Lunas';
      const itemsHtml = (ord.items || [])
        .map(
          (it) =>
            `<div>• <strong>${escapeHtml(it.product_name)}</strong> (${Number(it.quantity || 1)} ${escapeHtml(
              it.unit || 'Pcs'
            )})</div>`
        )
        .join('');

      return `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td style="font-family:monospace;font-weight:700;color:#064e29;">
            ${escapeHtml(resi)}
            <div style="font-size:10px;color:#64748b;font-family:Arial;">${escapeHtml(ord.order_code)}</div>
          </td>
          <td>
            <div style="font-weight:700;">${escapeHtml(ord.recipient_name)}</div>
            <div style="font-size:11px;">WA/HP: ${escapeHtml(ord.recipient_phone || '-')}</div>
            <div style="font-size:10.5px;color:#475569;margin-top:2px;">${escapeHtml(ord.shipping_address || '-')}</div>
          </td>
          <td>${itemsHtml || '-'}</td>
          <td style="text-align:center;font-weight:700;">${payLabel}</td>
          <td style="text-align:right;font-weight:700;">${escapeHtml(formatRupiah(ord.total_amount))}</td>
          <td style="text-align:center;">☐</td>
        </tr>
      `;
    })
    .join('');

  win.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Order Harian ${escapeHtml(dateLabel)} - GERCEP EXPRES</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #0f172a; }
    body { margin: 0; font-size: 11px; }
    .head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #00793a; padding-bottom: 8px; margin-bottom: 10px; }
    .head h1 { margin: 0; font-size: 16px; color: #064e29; }
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
    .card-label { font-size: 10px; color: #64748b; }
    .card-val { font-size: 13px; font-weight: 800; color: #064e29; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #ecfdf3; color: #064e29; padding: 6px 7px; border: 1px solid #cbd5e1; text-align: left; font-size: 10.5px; }
    td { padding: 6px 7px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr { page-break-inside: avoid; }
    .footer-sign { margin-top: 22px; display: flex; justify-content: space-between; font-size: 11px; }
    .sign-box { width: 180px; text-align: center; }
    .sign-line { margin-top: 44px; border-top: 1px solid #0f172a; padding-top: 4px; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <h1>GERCEP EXPRES ⚡ — Daftar Resi &amp; Order Harian</h1>
      <div style="font-size:11px;color:#475569;margin-top:2px;">
        Tanggal: <strong>${escapeHtml(dateLabel)}</strong>${branchName ? ` • Cabang: <strong>${escapeHtml(branchName)}</strong>` : ''}
      </div>
    </div>
    <div style="font-size:10.5px;color:#64748b;">Dicetak: ${escapeHtml(formatDate(new Date().toISOString()))}</div>
  </div>

  <div class="summary">
    <div class="card"><div class="card-label">Jumlah Order / Paket</div><div class="card-val">${orders.length} Orang</div></div>
    <div class="card"><div class="card-label">Order COD</div><div class="card-val">${codCount} Paket</div></div>
    <div class="card"><div class="card-label">Transfer / Lunas</div><div class="card-val">${transferCount} Paket</div></div>
    <div class="card"><div class="card-label">Total Nominal</div><div class="card-val">${escapeHtml(formatRupiah(totalNominal))}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">No</th>
        <th style="width:130px;">No. Resi</th>
        <th style="width:185px;">Pelanggan &amp; Alamat</th>
        <th>Barang Dibeli</th>
        <th style="width:82px;text-align:center;">Bayar</th>
        <th style="width:85px;text-align:right;">Total</th>
        <th style="width:42px;text-align:center;">Cek</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7" style="text-align:center;padding:12px;">Belum ada order pada tanggal ini</td></tr>'}
    </tbody>
  </table>

  <div class="footer-sign">
    <div class="sign-box">Admin Toko / Gudang<div class="sign-line">Tanda Tangan</div></div>
    <div class="sign-box">Kepala Cabang (Cek Fisik)<div class="sign-line">Tanda Tangan</div></div>
    <div class="sign-box">Kurir Pengantar<div class="sign-line">Tanda Tangan</div></div>
  </div>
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
