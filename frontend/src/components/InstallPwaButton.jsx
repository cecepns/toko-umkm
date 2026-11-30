import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';

const DISMISS_KEY = 'mahatani_pwa_dismissed';

export default function InstallPwaButton() {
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
      toast.success('Aplikasi UD. Maha Tani berhasil diinstal');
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

  if (installed || dismissed || !deferredPrompt) {
    return null;
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 inline-flex items-center rounded-full bg-brand-700 text-white shadow-lg shadow-brand-900/25 border border-brand-600 overflow-hidden">
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-2 pl-2.5 pr-3 py-2 hover:bg-brand-800 active:scale-95 text-xs sm:text-sm font-bold transition-all"
      >
        <img
          src="/logo.png"
          alt="UD. Maha Tani"
          className="w-6 h-6 object-contain shrink-0 bg-white rounded-full p-0.5"
        />
        <span>Install Aplikasi</span>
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
  );
}
