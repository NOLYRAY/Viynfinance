import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ClipboardPaste,
  Copy,
  Link2,
  Smartphone,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatMoney } from '../lib/analyticsEngine';
import {
  parseDigitalNotification,
  SAMPLE_DIGITAL_NOTIFICATIONS,
} from '../lib/notificationParser';
import { PWAInstallButton } from './PWAInstallButton';

export const AutoSyncView: React.FC = () => {
  const {
    currency,
    exchangeRate,
    formatAmount,
    autoSaveMode,
    setAutoSaveMode,
    autoClipboardOnFocus,
    setAutoClipboardOnFocus,
    capturedNotifications,
    ingestDigitalNotification,
    clearCapturedNotifications,
  } = useFinance();

  const [rawText, setRawText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; msg: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const livePreview = useMemo(
    () => parseDigitalNotification(rawText, exchangeRate.idrPerMyr, currency),
    [rawText, exchangeRate.idrPerMyr, currency],
  );

  const webhookExampleUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://wiyn-finance.app';
    return `${origin}/?auto_notif={notifikasi}&auto_save=1`;
  }, []);

  const handleSaveNotification = async (textToProcess?: string, channel: 'manual-paste' | 'clipboard' = 'manual-paste') => {
    const targetText = (textToProcess ?? rawText).trim();
    if (!targetText) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await ingestDigitalNotification(targetText, channel);
      if (res.ok && res.parsed) {
        const sign = res.parsed.type === 'income' ? '+' : '-';
        setFeedback({
          kind: 'success',
          msg: `Tersimpan otomatis: ${sign}${formatAmount(res.parsed.amountMyr)} (${res.parsed.sourceApp} · ${res.parsed.category})`,
        });
        setRawText('');
      } else {
        setFeedback({
          kind: 'error',
          msg: res.error || 'Format notifikasi belum dikenali.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    setFeedback(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setFeedback({ kind: 'error', msg: 'Clipboard kosong. Salin teks notifikasi terlebih dahulu.' });
        return;
      }
      setRawText(text);
      if (autoSaveMode) {
        await handleSaveNotification(text, 'clipboard');
      }
    } catch {
      setFeedback({
        kind: 'error',
        msg: 'Izin clipboard ditolak browser. Tempel (Ctrl+V) teks notifikasi langsung di kotak di bawah.',
      });
    }
  };

  const handleCopyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookExampleUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Auto-Sync Notifikasi Digital
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Baca otomatis notifikasi transfer masuk (+), pembayaran QRIS, dan e-wallet lalu simpan langsung ke saldo
          </p>
        </div>

        <PWAInstallButton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 columns: Live Parser & Automation Switches */}
        <div className="lg:col-span-2 space-y-6">
          {/* Automation Controls */}
          <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  Pembaca Notifikasi Bank &amp; E-Wallet
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8998A8]">
                  Mendukung BCA, Mandiri, BRI, BNI, SeaBank, GoPay, DANA, OVO, QRIS, Maybank, Touch &apos;n Go
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-[#102331] p-3.5 border border-slate-200/70 dark:border-white/[0.06] cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F7FA]">
                    Auto-Simpan Langsung
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                    Otomatis catat (+ / -) saat notifikasi masuk
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoSaveMode}
                  onChange={(e) => setAutoSaveMode(e.target.checked)}
                  className="w-4 h-4 accent-[#32E6A0] cursor-pointer shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-[#102331] p-3.5 border border-slate-200/70 dark:border-white/[0.06] cursor-pointer">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F7FA]">
                    Auto-Baca Clipboard
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                    Deteksi teks salinan saat buka aplikasi
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoClipboardOnFocus}
                  onChange={(e) => setAutoClipboardOnFocus(e.target.checked)}
                  className="w-4 h-4 accent-[#32E6A0] cursor-pointer shrink-0"
                />
              </label>
            </div>

            {/* Notification Input */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-[#8998A8]">
                  Tempel Notifikasi SMS / WhatsApp / m-Banking / e-Wallet
                </label>
                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#7189FF]/15 text-[#556EE6] dark:text-[#A3B3FF] text-xs font-semibold hover:bg-[#7189FF]/25 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Baca dari Clipboard</span>
                </button>
              </div>

              <textarea
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Contoh: m-BCA: Transfer masuk Rp 1.500.000 dari PT Nusantara  atau  GoPay: Bayar QRIS Rp 45.000 di Kopi Kenangan"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] placeholder:text-slate-400 dark:placeholder:text-[#8998A8] focus:outline-none focus:border-[#32E6A0]"
              />

              {/* Sample Quick-Test Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-500 dark:text-[#8998A8]">Uji cepat:</span>
                {SAMPLE_DIGITAL_NOTIFICATIONS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setRawText(sample.text);
                      setFeedback(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      sample.type === 'income'
                        ? 'bg-[#32E6A0]/10 border-[#32E6A0]/25 text-[#10B981] dark:text-[#32E6A0] hover:bg-[#32E6A0]/20'
                        : 'bg-[#FF647C]/10 border-[#FF647C]/25 text-[#FF647C] hover:bg-[#FF647C]/20'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Detection Preview */}
            {livePreview && (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] border border-[#32E6A0]/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        livePreview.type === 'income'
                          ? 'bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0]'
                          : 'bg-[#FF647C]/15 text-[#FF647C]'
                      }`}
                    >
                      {livePreview.type === 'income' ? (
                        <>
                          <ArrowDownLeft className="w-3.5 h-3.5" /> Menambah Saldo (+)
                        </>
                      ) : (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5" /> Mengurangi Saldo (-)
                        </>
                      )}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-[#F5F7FA]">
                      {livePreview.sourceApp} · {livePreview.category}
                    </span>
                  </div>
                  <span
                    className={`text-base font-bold font-mono-num ${
                      livePreview.type === 'income'
                        ? 'text-[#10B981] dark:text-[#32E6A0]'
                        : 'text-[#FF647C]'
                    }`}
                  >
                    {livePreview.type === 'income' ? '+' : '-'}
                    {formatAmount(livePreview.amountMyr)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#8998A8]">
                  Keterangan: <strong className="text-slate-900 dark:text-[#F5F7FA]">{livePreview.description}</strong>
                  {' · '}Nilai terdeteksi:{' '}
                  <span className="font-mono-num">
                    {formatMoney(livePreview.amountMyr, livePreview.detectedCurrency, exchangeRate.idrPerMyr)}
                  </span>
                </p>
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
                  feedback.kind === 'success'
                    ? 'bg-[#32E6A0]/12 border-[#32E6A0]/30 text-[#10B981] dark:text-[#32E6A0]'
                    : 'bg-[#FF647C]/12 border-[#FF647C]/30 text-[#FF647C]'
                }`}
              >
                {feedback.msg}
              </div>
            )}

            <div className="flex items-center justify-end">
              <button
                type="button"
                disabled={!livePreview || submitting}
                onClick={() => void handleSaveNotification()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{submitting ? 'Menyimpan...' : 'Simpan Otomatis ke Saldo'}</span>
              </button>
            </div>
          </div>

          {/* Captured Notifications History */}
          <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
                Riwayat Notifikasi Digital Terhubung ({capturedNotifications.length})
              </h2>
              {capturedNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={clearCapturedNotifications}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FF647C] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bersihkan Log</span>
                </button>
              )}
            </div>

            {capturedNotifications.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#8998A8] py-4 text-center">
                Belum ada notifikasi yang terbaca. Coba tempel atau pilih contoh notifikasi di atas.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {capturedNotifications.map((item) => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-[#F5F7FA]">
                          {item.sourceApp}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#102331] text-slate-600 dark:text-[#8998A8]">
                          {item.category}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-[#8998A8]">
                          via {item.channel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-[#8998A8] mt-1 truncate">
                        {item.rawText}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold font-mono-num shrink-0 ${
                        item.type === 'income'
                          ? 'text-[#10B981] dark:text-[#32E6A0]'
                          : 'text-[#FF647C]'
                      }`}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatAmount(item.amountMyr)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Android Bridge URL + Guide to Turn Web Into Native App */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#7189FF]/15 text-[#7189FF] flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  Jembatan Notifikasi HP
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                  Hubungkan MacroDroid / Tasker / iOS Shortcuts
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-3 border border-slate-200/70 dark:border-white/[0.06] space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#8998A8]">
                URL Listener Otomatis:
              </p>
              <p className="text-[11px] font-mono-num text-slate-800 dark:text-[#F5F7FA] break-all">
                {webhookExampleUrl}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyWebhookUrl()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] text-[11px] font-semibold cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Tersalin' : 'Salin URL Trigger'}</span>
              </button>
            </div>

            <ol className="text-xs text-slate-600 dark:text-[#8998A8] space-y-2 list-decimal pl-4 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-[#F5F7FA]">Share Target Android:</strong>{' '}
                Setelah aplikasi di-install, pilih <em>Bagikan / Share</em> pada pesan mutasi ke <strong>Wiyn Finance</strong>.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-[#F5F7FA]">MacroDroid / Tasker:</strong>{' '}
                Buat trigger <em>Notification Received</em> (BCA, Mandiri, DANA, GoPay) lalu buka URL di atas dengan teks notifikasi.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-[#F5F7FA]">iPhone Shortcuts:</strong>{' '}
                Buat automasi saat pesan transaksi masuk untuk meneruskan teks ke URL listener Wiyn Finance.
              </li>
            </ol>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  Saran Agar Web Jadi Aplikasi
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                  Roadmap dari Web ke Mobile App
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-[#8998A8] leading-relaxed">
              <div className="rounded-xl bg-slate-50 dark:bg-[#102331] p-3">
                <p className="font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  1. PWA (Sudah Siap Sekarang)
                </p>
                <p className="mt-0.5">
                  Klik <strong>Install App</strong> untuk memasang di layar utama Android, iOS, atau Desktop secara instan dengan dukungan offline &amp; Share Target.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#102331] p-3">
                <p className="font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  2. Android APK + Baca Notif Background (Capacitor)
                </p>
                <p className="mt-0.5">
                  Bungkus kode React/Vite ini memakai <strong>Capacitor Android</strong> dan aktifkan plugin <code>NotificationListenerService</code> agar sistem membaca notifikasi m-Banking di latar belakang 100% otomatis.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#102331] p-3">
                <p className="font-semibold text-slate-900 dark:text-[#F5F7FA]">
                  3. Rilis ke Google Play Store (TWA / Bubblewrap)
                </p>
                <p className="mt-0.5">
                  Gunakan Bubblewrap untuk mengemas PWA ini menjadi file <code>.aab</code> resmi untuk diunggah ke Play Store tanpa menulis ulang UI.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
