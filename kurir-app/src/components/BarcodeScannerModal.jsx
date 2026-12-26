import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, AlertCircle, Keyboard } from 'lucide-react';
import Modal from './Modal';

export default function BarcodeScannerModal({ isOpen, onClose, onDetected, title = 'Scan Barcode Resi' }) {
  const readerId = 'gercep-barcode-reader';
  const scannerRef = useRef(null);
  const [camError, setCamError] = useState('');
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    setCamError('');

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode(readerId);
        scannerRef.current = html5QrCode;
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 140 } },
          (decodedText) => {
            if (!active) return;
            const clean = String(decodedText || '').trim();
            if (clean) {
              active = false;
              html5QrCode.stop().catch(() => {});
              onDetected(clean);
              onClose();
            }
          },
          () => {}
        );
      } catch (err) {
        if (active) {
          setCamError(
            err?.message?.includes('NotAllowedError')
              ? 'Izin kamera ditolak. Izinkan akses kamera di browser atau ketik nomor resi manual di bawah.'
              : 'Kamera tidak tersedia di perangkat ini. Gunakan input manual resi di bawah.'
          );
        }
      }
    };

    const timer = setTimeout(startScanner, 180);
    return () => {
      active = false;
      clearTimeout(timer);
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [isOpen, onClose, onDetected]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onDetected(manualCode.trim());
    setManualCode('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 min-h-[220px] flex flex-col items-center justify-center relative">
          <div id={readerId} className="w-full" />
          {camError && (
            <div className="p-4 text-center text-xs text-amber-200 space-y-2">
              <AlertCircle className="w-6 h-6 mx-auto text-gold-400" />
              <p>{camError}</p>
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-brand-700" />
          Arahkan kamera ke barcode resi pada paket (Code-128 / QR)
        </p>

        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-100 space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-brand-700" />
            Atau ketik / tempel No. Resi manual:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="RESI-2026... / UMKM-..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-brand-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
            >
              Proses
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
