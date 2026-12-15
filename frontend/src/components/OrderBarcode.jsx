import { Copy } from 'lucide-react';
import toast from 'react-hot-toast';

// Standard Code 128B patterns (codes 0..106)
const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

function encodeCode128B(text) {
  const safe = String(text || 'UMKM').replace(/[^\x20-\x7E]/g, '-');
  const codes = [104]; // Start B
  let checksum = 104;
  for (let i = 0; i < safe.length; i += 1) {
    const code = safe.charCodeAt(i) - 32;
    codes.push(code);
    checksum += code * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop
  return codes.map((c) => CODE128_PATTERNS[c] || '').join('');
}

export default function OrderBarcode({ value, label = 'Nomor Resi', compact = false }) {
  if (!value) return null;
  const pattern = encodeCode128B(value);

  const bars = [];
  let x = 10; // quiet zone
  for (let i = 0; i < pattern.length; i += 1) {
    const width = Number(pattern[i]);
    const isBar = i % 2 === 0;
    if (isBar) {
      bars.push({ x, width });
    }
    x += width;
  }
  const totalWidth = x + 10;

  return (
    <div className={`rounded-xl bg-white border border-slate-200 ${compact ? 'p-2.5' : 'p-3.5'} space-y-1.5`}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-500">{label}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value);
            toast.success(`${label} disalin`);
          }}
          className="inline-flex items-center gap-1 text-brand-700 hover:text-brand-800 font-bold"
        >
          <Copy className="w-3 h-3" />
          Salin
        </button>
      </div>
      <div className="flex flex-col items-center">
        <svg
          viewBox={`0 0 ${totalWidth} ${compact ? 40 : 52}`}
          className={`w-full ${compact ? 'max-w-[210px] h-10' : 'max-w-[280px] h-12'}`}
          role="img"
          aria-label={`Barcode ${value}`}
        >
          <rect x="0" y="0" width={totalWidth} height={compact ? 40 : 52} fill="#ffffff" />
          {bars.map((b, idx) => (
            <rect
              key={idx}
              x={b.x}
              y={3}
              width={b.width}
              height={compact ? 34 : 46}
              fill="#0f172a"
            />
          ))}
        </svg>
        <span className="font-mono text-xs font-bold tracking-wider text-slate-800">
          {value}
        </span>
      </div>
    </div>
  );
}
