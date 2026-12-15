import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-1.5 rounded-full bg-[#7189FF]/15 border border-[#7189FF]/30 text-[#556EE6] dark:text-[#A3B3FF] font-semibold hover:bg-[#7189FF]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  // Fallback guide button (always accessible on iOS Safari or desktop/mobile browsers before prompt fires)
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        className={`inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-[#102331] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-[#F5F7FA] font-semibold hover:border-[#32E6A0]/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5 text-[#32E6A0] shrink-0" />
        <span>{isIOS ? 'Install iOS' : 'Jadi Aplikasi'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F5F7FA]">
                Install Wiyn Finance Sebagai Aplikasi
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-[#8998A8] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-xs text-slate-600 dark:text-[#8998A8] leading-relaxed">
                <p>
                  <strong className="text-slate-900 dark:text-[#F5F7FA]">iPhone / iPad (Safari):</strong>
                </p>
                <p>1. Ketuk tombol <strong>Share</strong> (ikon kotak panah ke atas) di bawah Safari.</p>
                <p>2. Pilih <strong>Add to Home Screen</strong> lalu ketuk <strong>Add</strong>.</p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-[#8998A8] leading-relaxed">
                <p>
                  <strong className="text-slate-900 dark:text-[#F5F7FA]">Android (Chrome / Edge):</strong> Buka menu titik tiga (⋮) di browser lalu pilih <strong>Install App / Tambahkan ke Layar Utama</strong>.
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-[#F5F7FA]">Desktop (Chrome / Edge):</strong> Klik ikon layar + panah di sebelah kanan address bar untuk menginstal sebagai aplikasi mandiri.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
