import { useState, useEffect, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import { formatRupiah, formatDate, getBuyerShippingLabel } from '@/utils/format';
import Modal from '@/components/Modal';
import OrderBarcode, { buildCode128SvgString } from '@/components/OrderBarcode';

const DEFAULT_STORE = {
  store_name: 'TOKO UMKM',
  phone: '081229001234',
  address:
    'Gang Nyilapda Kriya, RT.30/RW.07, Desa Tugu Lor, Kec. Sliyeg, Kab. Indramayu, Jawa Barat 45281, Indonesia',
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildSingleLabelHtml = (order, store, paperSize, isLast) => {
  const resiCode = order.tracking_number || order.order_code;
  const orderCode = order.order_code;
  const isCod = order.shipping_method === 'cod';
  const codCollectAmount = isCod ? Number(order.total_amount || 0) : 0;
  const shipLabel = order.courier_name || getBuyerShippingLabel(order);

  const topBarcodeSvg = buildCode128SvgString(resiCode, 68);
  const secondBarcodeSvg = buildCode128SvgString(orderCode, 48);

  const itemRowsHtml = (order.items || [])
    .map(
      (it, idx) => `
        <tr>
          <td style="padding:5px 6px;border-bottom:1px solid #e2e8f0;text-align:center;">${idx + 1}</td>
          <td style="padding:5px 6px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(it.product_name)}</td>
          <td style="padding:5px 6px;border-bottom:1px solid #e2e8f0;text-align:center;">${escapeHtml(it.unit || 'Pcs')}</td>
          <td style="padding:5px 6px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:700;">${Number(it.quantity || 1)}</td>
        </tr>
      `
    )
    .join('');

  return `
    <div class="label-page" style="${isLast ? '' : 'page-break-after: always;'}">
      <div class="label-box">
        <div class="header">
          <div class="brand">
            <img src="${window.location.origin}/logo.png" alt="Logo" />
            <div>
              <div class="brand-title">${escapeHtml(store.store_name)}</div>
              <div style="font-size:10px;color:#475569;">Label Pengiriman Resmi</div>
            </div>
          </div>
          <div class="courier-badge">${escapeHtml(shipLabel)}</div>
        </div>

        <div class="top-barcode-wrap">
          <div class="resi-title">No. Resi: ${escapeHtml(resiCode)}</div>
          ${topBarcodeSvg}
        </div>

        <div class="parties">
          <div class="party-col">
            <div class="party-label">Penerima</div>
            <div class="party-name">${escapeHtml(order.recipient_name)}</div>
            <div style="font-weight:700;">${escapeHtml(order.recipient_phone)}</div>
            <div style="margin-top:3px;">${escapeHtml(order.shipping_address)}</div>
          </div>
          <div class="party-col">
            <div class="party-label">Pengirim</div>
            <div class="party-name">${escapeHtml(store.store_name)}</div>
            <div style="font-weight:700;">${escapeHtml(store.phone || '-')}</div>
            <div style="margin-top:3px;">${escapeHtml(store.address || '')}</div>
          </div>
        </div>

        <div class="meta-row">
          <div class="meta-left">
            <div><strong>Tanggal:</strong> ${escapeHtml(formatDate(order.created_at))}</div>
            <div><strong>Ongkir:</strong> ${order.shipping_cost === 0 ? 'Gratis' : escapeHtml(formatRupiah(order.shipping_cost))}</div>
            <div class="cod-box">COD: ${escapeHtml(formatRupiah(codCollectAmount))}</div>
          </div>
          <div class="meta-right">
            ${secondBarcodeSvg}
            <div style="font-size:10.5px;font-weight:800;font-family:monospace;margin-top:2px;">No. Pesanan: ${escapeHtml(orderCode)}</div>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th style="width:28px;text-align:center;">#</th>
              <th>Nama Produk</th>
              <th style="width:72px;text-align:center;">Satuan</th>
              <th style="width:40px;text-align:center;">Qty</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>

        ${
          order.notes
            ? `<div class="notes"><strong>Catatan Pembeli:</strong> ${escapeHtml(order.notes)}</div>`
            : ''
        }
      </div>
    </div>
  `;
};

export default function ShippingLabelModal({ isOpen, onClose, order, orders }) {
  const [store, setStore] = useState(DEFAULT_STORE);
  const [paperSize, setPaperSize] = useState('A6'); // 'A6' (105x148mm) | 'A4'

  const labelOrders = useMemo(() => {
    if (Array.isArray(orders) && orders.length > 0) return orders;
    if (order) return [order];
    return [];
  }, [order, orders]);

  useEffect(() => {
    if (!isOpen) return;
    requestGet(API_ENDPOINTS.SETTINGS.GET)
      .then((res) => {
        if (res?.data) setStore({ ...DEFAULT_STORE, ...res.data });
      })
      .catch(() => {});
  }, [isOpen]);

  if (labelOrders.length === 0) return null;

  const isBatch = labelOrders.length > 1;
  const previewOrder = labelOrders[0];
  const resiCode = previewOrder.tracking_number || previewOrder.order_code;
  const orderCode = previewOrder.order_code;
  const isCod = previewOrder.shipping_method === 'cod';
  const codCollectAmount = isCod ? Number(previewOrder.total_amount || 0) : 0;
  const shipLabel = previewOrder.courier_name || getBuyerShippingLabel(previewOrder);

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) return;

    const pagesHtml = labelOrders
      .map((ord, idx) =>
        buildSingleLabelHtml(ord, store, paperSize, idx === labelOrders.length - 1)
      )
      .join('\n');

    const pageCss =
      paperSize === 'A6'
        ? '@page { size: 105mm 148mm; margin: 5mm; }'
        : '@page { size: A4 portrait; margin: 12mm; }';

    win.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${isBatch ? `Cetak ${labelOrders.length} Resi` : `Resi ${escapeHtml(resiCode)}`} - ${escapeHtml(store.store_name)}</title>
  <style>
    ${pageCss}
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #0f172a; }
    body { margin: 0; padding: ${paperSize === 'A6' ? '0' : '8px'}; background: #fff; }
    .label-page { width: 100%; }
    .label-box {
      border: 2px solid #0f172a;
      width: ${paperSize === 'A6' ? '100%' : '148mm'};
      margin: 0 auto 12px;
      background: #fff;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      border-bottom: 2px dotted #475569;
      gap: 8px;
    }
    .brand { display: flex; align-items: center; gap: 8px; }
    .brand img { width: 32px; height: 32px; object-fit: contain; }
    .brand-title { font-size: 13px; font-weight: 800; line-height: 1.1; }
    .courier-badge {
      border: 1.5px solid #0f172a;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .top-barcode-wrap {
      padding: 8px 12px;
      border-bottom: 2px dotted #475569;
      text-align: center;
    }
    .resi-title {
      font-size: 12px;
      font-weight: 800;
      margin-bottom: 4px;
      letter-spacing: 0.5px;
    }
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      border-bottom: 2px dotted #475569;
    }
    .party-col { padding: 8px 10px; font-size: 11px; line-height: 1.4; }
    .party-col:first-child { border-right: 1px dashed #94a3b8; }
    .party-label { font-size: 10px; text-transform: uppercase; color: #475569; font-weight: 700; }
    .party-name { font-size: 12px; font-weight: 800; margin: 2px 0; }
    .meta-row {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      border-bottom: 2px solid #0f172a;
      align-items: center;
    }
    .meta-left { padding: 8px 10px; font-size: 11px; line-height: 1.5; border-right: 1px dashed #94a3b8; }
    .meta-right { padding: 8px 10px; text-align: center; }
    .cod-box { font-size: 13px; font-weight: 800; margin-top: 2px; }
    .items-table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    .items-table th {
      background: #f1f5f9;
      padding: 5px 6px;
      border-bottom: 1.5px solid #0f172a;
      font-weight: 800;
      text-align: left;
    }
    .notes {
      padding: 6px 10px;
      font-size: 10.5px;
      border-top: 1px dashed #94a3b8;
      background: #f8fafc;
    }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 300);
    };
  </script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isBatch
          ? `Cetak Massal Resi & Barcode (${labelOrders.length} Pesanan)`
          : `Cetak Resi & Barcode • ${orderCode}`
      }
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-700">Ukuran Kertas:</span>
            <button
              type="button"
              onClick={() => setPaperSize('A6')}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors ${
                paperSize === 'A6'
                  ? 'bg-brand-700 text-white border-brand-700'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Thermal / A6
            </button>
            <button
              type="button"
              onClick={() => setPaperSize('A4')}
              className={`px-3 py-1.5 rounded-lg font-bold border transition-colors ${
                paperSize === 'A4'
                  ? 'bg-brand-700 text-white border-brand-700'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              A4 Standar
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shadow-xs"
          >
            <Printer className="w-4 h-4" />
            {isBatch ? `Cetak Semua (${labelOrders.length} Resi)` : 'Cetak / Print Resi'}
          </button>
        </div>

        {isBatch && (
          <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-900">
            Siap mencetak <strong>{labelOrders.length} label resi berbarcode</strong> sekaligus (1 resi
            per halaman). Preview di bawah menampilkan label pertama ({previewOrder.order_code}).
          </div>
        )}

        {/* Live Label Preview */}
        <div className="border-2 border-slate-900 rounded-lg bg-white overflow-hidden text-xs">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b-2 border-dotted border-slate-400">
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt={store.store_name} className="w-8 h-8 object-contain" />
              <div>
                <p className="font-extrabold text-slate-900 leading-tight">{store.store_name}</p>
                <p className="text-[10px] text-slate-500">Label Pengiriman</p>
              </div>
            </div>
            <span className="px-2.5 py-1 border border-slate-900 text-[10px] font-extrabold uppercase text-slate-900">
              {shipLabel}
            </span>
          </div>

          <div className="px-4 py-2.5 border-b-2 border-dotted border-slate-400 text-center">
            <p className="font-extrabold text-slate-900 mb-1">No. Resi: {resiCode}</p>
            <OrderBarcode value={resiCode} hideHeader compact className="border-0 p-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 border-b-2 border-dotted border-slate-400">
            <div className="p-3 sm:border-r border-b sm:border-b-0 border-dashed border-slate-300 space-y-0.5">
              <p className="text-[10px] font-bold uppercase text-slate-500">Penerima</p>
              <p className="font-extrabold text-slate-900">{previewOrder.recipient_name}</p>
              <p className="font-bold text-slate-800">{previewOrder.recipient_phone}</p>
              <p className="text-slate-700 leading-snug">{previewOrder.shipping_address}</p>
            </div>
            <div className="p-3 space-y-0.5">
              <p className="text-[10px] font-bold uppercase text-slate-500">Pengirim</p>
              <p className="font-extrabold text-slate-900">{store.store_name}</p>
              <p className="font-bold text-slate-800">{store.phone || '-'}</p>
              <p className="text-slate-700 leading-snug">{store.address}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 border-b-2 border-slate-900 items-center">
            <div className="p-3 sm:border-r border-b sm:border-b-0 border-dashed border-slate-300 space-y-1">
              <p>
                <strong>Tanggal:</strong> {formatDate(previewOrder.created_at)}
              </p>
              <p>
                <strong>Ongkir:</strong>{' '}
                {previewOrder.shipping_cost === 0
                  ? 'Gratis'
                  : formatRupiah(previewOrder.shipping_cost)}
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                COD: {formatRupiah(codCollectAmount)}
              </p>
            </div>
            <div className="p-2.5 text-center">
              <OrderBarcode value={orderCode} hideHeader compact className="border-0 p-0" />
              <p className="text-[10px] font-bold font-mono text-slate-700 mt-0.5">
                No. Pesanan: {orderCode}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900">
                  <th className="py-1.5 px-2.5 font-extrabold text-center w-8">#</th>
                  <th className="py-1.5 px-2.5 font-extrabold">Nama Produk</th>
                  <th className="py-1.5 px-2.5 font-extrabold text-center">Satuan</th>
                  <th className="py-1.5 px-2.5 font-extrabold text-center w-12">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(previewOrder.items || []).map((it, idx) => (
                  <tr key={it.id || idx}>
                    <td className="py-1.5 px-2.5 text-center">{idx + 1}</td>
                    <td className="py-1.5 px-2.5 font-semibold text-slate-800">{it.product_name}</td>
                    <td className="py-1.5 px-2.5 text-center text-slate-600">{it.unit || 'Pcs'}</td>
                    <td className="py-1.5 px-2.5 text-center font-bold">{it.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {previewOrder.notes && (
            <div className="px-3 py-2 bg-slate-50 border-t border-dashed border-slate-300 text-[11px]">
              <strong>Catatan:</strong> {previewOrder.notes}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
