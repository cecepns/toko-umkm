import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { X, Download, Smartphone, Share, MoreVertical } from 'lucide-react';
import Modal from '@/components/Modal';

const DISMISS_KEY = 'gercep_expres_pwa_dismissed';

export default function InstallPwaButton() {
  const { pathname } = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState(() =>
    typeof window !== 'undefined' ? window.__pwaInstallPrompt || null : null
  );
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  });
  const [installed, setInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const syncPrompt = () => {
      if (window.__pwaInstallPrompt) {
        setDeferredPrompt(window.__pwaInstallPrompt);
      }
    };

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      window.__pwaInstallPrompt = e;
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
      setInstalled(true);
      setGuideOpen(false);
      toast.success('Aplikasi GERCEP EXPRES berhasil diinstal');
    };

    window.addEventListener('pwa-prompt-ready', syncPrompt);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('pwa-prompt-ready', syncPrompt);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!['/', '/login', '/menu'].includes(pathname) || installed || dismissed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        window.__pwaInstallPrompt = null;
        setDeferredPrompt(null);
      }
      return;
    }
    setGuideOpen(true);
  };

  const handleDismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  return (
    <>
      <div className="fixed bottom-5 right-4 z-40 inline-flex items-center rounded-full bg-brand-700 text-white shadow-lg shadow-brand-900/30 border border-gold-400/70 overflow-hidden">
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center gap-2 pl-2 pr-3 py-2 hover:bg-brand-800 active:scale-95 text-xs sm:text-sm font-bold transition-all"
        >
          <img
            src="/logo.png"
            alt="Logo GERCEP EXPRES"
            className="w-7 h-7 object-contain shrink-0 bg-white rounded-full p-0.5 shadow-2xs"
          />
          <span>Install Aplikasi</span>
          <Download className="w-3.5 h-3.5 text-gold-400 shrink-0" />
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup tombol install"
          className="p-2 pr-2.5 border-l border-brand-600/80 hover:bg-brand-800 text-brand-100 hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <Modal
        isOpen={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Install Aplikasi GERCEP EXPRES"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-brand-50 border border-brand-200/80">
            <img
              src="/logo.png"
              alt="Logo GERCEP EXPRES"
              className="w-12 h-12 object-contain bg-white rounded-xl p-1 border border-brand-100 shrink-0"
            />
            <div>
              <p className="font-extrabold text-slate-900">GERCEP EXPRES</p>
              <p className="text-xs text-slate-600">
                Pasang aplikasi kurir &amp; scan resi di layar utama HP agar akses lebih cepat.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-slate-700">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-brand-700" />
                Android / Chrome / Edge
              </p>
              <p className="text-slate-600 leading-relaxed flex items-start gap-1">
                <span>1. Tekan menu browser</span>
                <MoreVertical className="w-3.5 h-3.5 inline shrink-0 mt-0.5 text-slate-500" />
                <span>di pojok kanan atas.</span>
              </p>
              <p className="text-slate-600 leading-relaxed">
                2. Pilih <strong>Install app</strong> atau <strong>Tambahkan ke Layar Utama</strong>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <Share className="w-4 h-4 text-brand-700" />
                iPhone / iPad (Safari)
              </p>
              <p className="text-slate-600 leading-relaxed">
                1. Tekan tombol <strong>Share (Bagikan)</strong> di bagian bawah layar Safari.
              </p>
              <p className="text-slate-600 leading-relaxed">
                2. Pilih <strong>Add to Home Screen (Tambah ke Layar Utama)</strong>.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
            >
              Mengerti
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
