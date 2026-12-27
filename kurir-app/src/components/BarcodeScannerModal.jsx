import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, AlertCircle, Keyboard } from 'lucide-react';
import Modal from './Modal';

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  onDetected,
  title = 'Scan Barcode Resi',
}) {
  const readerId = 'gercep-barcode-reader';
  const scannerRef = useRef(null);
  const stoppingRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);

  const [camError, setCamError] = useState('');
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    stoppingRef.current = false;
    setCamError('');

    const safeStopScanner = async () => {
      const instance = scannerRef.current;
      if (!instance || stoppingRef.current) return;
      stoppingRef.current = true;
      scannerRef.current = null;
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
      } catch {
        // Ignore stop errors if already stopped or unmounted
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors if DOM node was removed
      }
    };

    const startScanner = async () => {
      const container = document.getElementById(readerId);
      if (!container || !active) return;

      try {
        const html5QrCode = new Html5Qrcode(readerId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => ({
              width: Math.max(140, Math.min(250, Math.floor(viewfinderWidth * 0.8))),
              height: Math.max(90, Math.min(140, Math.floor(viewfinderHeight * 0.55))),
            }),
          },
          async (decodedText) => {
            if (!active) return;
            const clean = String(decodedText || '').trim();
            if (!clean) return;
            active = false;
            await safeStopScanner();
            onDetectedRef.current?.(clean);
            onCloseRef.current?.();
          },
          () => {}
        );
      } catch (err) {
        if (active) {
          const msg = String(err?.message || err || '');
          setCamError(
            msg.includes('NotAllowedError') || msg.includes('Permission')
              ? 'Izin kamera ditolak. Izinkan akses kamera di browser atau ketik nomor resi manual di bawah.'
              : 'Kamera tidak tersedia atau tidak didukung di browser ini. Gunakan input manual resi di bawah.'
          );
        }
      }
    };

    const timer = setTimeout(startScanner, 220);
    return () => {
      active = false;
      clearTimeout(timer);
      safeStopScanner();
    };
  }, [isOpen]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onDetectedRef.current?.(manualCode.trim());
    setManualCode('');
    onCloseRef.current?.();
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
