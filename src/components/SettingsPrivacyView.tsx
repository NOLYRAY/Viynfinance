import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Lock,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  convertFromDisplayAmount,
  convertToDisplayAmount,
  exportTransactionsToCSV,
} from '../lib/analyticsEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPrivacyViewProps {
  mode: 'settings' | 'privacy';
  onOpenAuth: () => void;
}

export const SettingsPrivacyView: React.FC<SettingsPrivacyViewProps> = ({
  mode,
  onOpenAuth,
}) => {
  const {
    user,
    isDemoMode,
    profile,
    transactions,
    theme,
    currency,
    exchangeRate,
    refreshExchangeRate,
    toggleTheme,
    setCurrency,
    updateProfileSettings,
    toggleConnectedService,
    resetHistoryToZero,
    seedCloudDemoData,
    logoutUser,
  } = useFinance();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [cardHolder, setCardHolder] = useState(profile.cardHolder);
  const [budgetInput, setBudgetInput] = useState(
    String(convertToDisplayAmount(profile.monthlyBudget, currency, exchangeRate.idrPerMyr)),
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmResetScope, setConfirmResetScope] = useState<'history' | 'all' | null>(null);

  useEffect(() => {
    setBudgetInput(
      String(convertToDisplayAmount(profile.monthlyBudget, currency, exchangeRate.idrPerMyr)),
    );
  }, [currency, profile.monthlyBudget, exchangeRate.idrPerMyr]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    const budgetNum = Math.max(0, Number(budgetInput) || 0);
    await updateProfileSettings({
      displayName: displayName.trim().slice(0, 80) || profile.displayName,
      cardHolder: cardHolder.trim().toUpperCase().slice(0, 60) || profile.cardHolder,
      monthlyBudget: convertFromDisplayAmount(budgetNum, currency, exchangeRate.idrPerMyr),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  if (mode === 'privacy') {
    return (
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Privacy & Security
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Data isolation, account access controls, and connected services
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-lg space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
                Private User Vault Protection
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8998A8] mt-1 leading-relaxed">
                Every transaction, savings target, and recurring payment is bound to your unique authenticated user ID and protected by strict owner-only database rules so no other user can view or alter your records.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-[#8998A8]">Authentication State</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA] mt-0.5">
                {user ? `Signed in as ${user.email}` : 'Local Demo Preview (Not Synced to Cloud)'}
              </p>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => void logoutUser()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF647C]/15 text-[#FF647C] text-xs font-semibold hover:bg-[#FF647C]/25 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 cursor-pointer"
              >
                <LogIn className="w-4 h-4" /> Sign In / Register
              </button>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#7189FF]" />
              Connected Marketplace Permissions
            </h3>
            {profile.connectedServices.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#8998A8]">
                No external services currently connected.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {profile.connectedServices.map((srv) => (
                  <button
                    key={srv}
                    type="button"
                    onClick={() => void toggleConnectedService(srv)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#102331] text-xs font-medium text-slate-700 dark:text-[#F5F7FA] hover:bg-[#FF647C]/15 hover:text-[#FF647C] transition-colors cursor-pointer"
                  >
                    {srv} · Disconnect
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
          Customize theme, display currency, monthly budget threshold, and exports
        </p>
      </div>

      {/* Appearance & Currency */}
      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-lg space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Appearance Theme
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8998A8]">
              Switch between Dark Fintech Obsidian and Crisp Light mode
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-[#F5F7FA] cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Moon className="w-4 h-4 text-[#32E6A0]" /> Dark Mode
              </>
            ) : (
              <>
                <Sun className="w-4 h-4 text-amber-500" /> Light Mode
              </>
            )}
          </button>
        </div>

        <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Pasang Sebagai Aplikasi (PWA)
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8998A8]">
              Install Wiyn Finance ke Home Screen HP atau Desktop dengan dukungan offline &amp; Share Target
            </p>
          </div>
          <PWAInstallButton />
        </div>

        <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Display Currency (Real-Time MYR ↔ IDR)
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8998A8]">
              Pilih Rupiah (IDR) atau Ringgit Malaysia (MYR) — nilai Rupiah menyesuaikan kurs live secara otomatis
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#102331]">
            {(['IDR', 'MYR'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  currency === cur
                    ? 'bg-[#32E6A0] text-[#07131C]'
                    : 'text-slate-600 dark:text-[#8998A8]'
                }`}
              >
                {cur === 'IDR' ? 'IDR (Rp)' : 'MYR (RM)'}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#8998A8]">
              Kurs Live Ringgit ke Rupiah ({exchangeRate.source})
            </p>
            <p className="mt-1 text-base font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
              1 RM = Rp {Math.round(exchangeRate.idrPerMyr).toLocaleString('id-ID')}
              {exchangeRate.changePct !== 0 && (
                <span
                  className={`ml-2 text-xs font-semibold ${
                    exchangeRate.changePct >= 0 ? 'text-[#32E6A0]' : 'text-[#FF647C]'
                  }`}
                >
                  {exchangeRate.changePct >= 0 ? '↑' : '↓'}{' '}
                  {Math.abs(exchangeRate.changePct).toFixed(3)}%
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshExchangeRate()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] hover:border-[#32E6A0] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${exchangeRate.loading ? 'animate-spin' : ''}`} />
            <span>Perbarui Kurs</span>
          </button>
        </div>
      </div>

      {/* Profile & Budget Form */}
      <form
        onSubmit={handleSavePreferences}
        className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-lg space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
          Account & Budget Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
              Virtual Card Holder Label
            </label>
            <input
              type="text"
              maxLength={60}
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
            Monthly Spending Budget ({currency})
          </label>
          <input
            type="number"
            min="0"
            step={currency === 'IDR' ? '50000' : '50'}
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4" /> Preferences Saved
              </>
            ) : (
              'Save Preferences'
            )}
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isDemoMode && transactions.length === 0 && (
              <button
                type="button"
                onClick={() => void seedCloudDemoData()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7189FF]/15 text-[#7189FF] text-xs font-semibold hover:bg-[#7189FF]/25 cursor-pointer"
              >
                <Database className="w-4 h-4" /> Load Starter Demo Data
              </button>
            )}
            <button
              type="button"
              onClick={() => exportTransactionsToCSV(transactions, currency, exchangeRate.idrPerMyr)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#102331] text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
        </div>
      </form>

      {/* Reset History to Zero */}
      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-lg space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Reset History Penggunaan
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8998A8] mt-0.5">
            Hapus seluruh riwayat transaksi dan kembalikan saldo utama menjadi nol (Rp 0 / RM 0.00).
          </p>
        </div>

        {confirmResetScope ? (
          <div className="rounded-2xl bg-[#FF647C]/10 border border-[#FF647C]/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#FF647C]">
              {confirmResetScope === 'all'
                ? 'Hapus permanen semua transaksi, target tabungan, tagihan bulanan, dan set saldo ke 0?'
                : 'Hapus permanen semua riwayat transaksi dan set saldo ke 0?'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const scope = confirmResetScope;
                  setConfirmResetScope(null);
                  void resetHistoryToZero(scope === 'all');
                }}
                className="px-4 py-2 rounded-xl bg-[#FF647C] text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Reset Nol
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetScope(null)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#102331] text-xs font-medium text-slate-600 dark:text-[#8998A8] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmResetScope('history')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF647C]/15 text-[#FF647C] text-xs font-semibold hover:bg-[#FF647C]/25 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus History Transaksi (Nol)</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetScope('all')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#102331] text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] hover:text-[#FF647C] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Semua Data ke Nol</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
