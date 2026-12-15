import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarDays,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Moon,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance } from './context/FinanceContext';
import { computeSummaryMetrics } from './lib/analyticsEngine';
import { parseDigitalNotification } from './lib/notificationParser';
import { OverviewView } from './components/OverviewView';
import { RightPanel } from './components/RightPanel';
import { BalanceCard } from './components/BalanceCard';
import { AnalyticsView } from './components/AnalyticsView';
import { TransactionsView } from './components/TransactionsView';
import { SavingsView } from './components/SavingsView';
import { CalendarView } from './components/CalendarView';
import { AutoSyncView } from './components/AutoSyncView';
import { SettingsPrivacyView } from './components/SettingsPrivacyView';
import { TransactionModal } from './components/TransactionModal';
import { MonthlyPaymentModal } from './components/MonthlyPaymentModal';
import { AuthModal } from './components/AuthModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import type { NavSection, Transaction, TransactionType } from './types/finance';

const USER_AVATAR_URL = '/src/assets/images/avatar_user_profile_1797266033149.jpg';

const NAV_ITEMS: { id: NavSection; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', Icon: Home },
  { id: 'transactions', label: 'Transactions', Icon: ArrowLeftRight },
  { id: 'autosync', label: 'Auto-Sync', Icon: Zap },
  { id: 'savings', label: 'Savings', Icon: PiggyBank },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'settings', label: 'Settings', Icon: Settings },
  { id: 'privacy', label: 'Privacy', Icon: Shield },
];

export default function App() {
  const {
    user,
    authReady,
    isDemoMode,
    loadingData,
    errorBanner,
    clearErrorBanner,
    profile,
    transactions,
    monthlyPayments,
    theme,
    currency,
    exchangeRate,
    refreshExchangeRate,
    formatAmount,
    setCurrency,
    toggleTheme,
    autoSaveMode,
    autoClipboardOnFocus,
    ingestDigitalNotification,
    resendVerification,
    refreshAuthUser,
    logoutUser,
  } = useFinance();

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [autoSyncToast, setAutoSyncToast] = useState<string | null>(null);
  const handledUrlNotifRef = useRef<string | null>(null);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultType, setTxDefaultType] = useState<TransactionType>('expense');
  const [txDefaultDate, setTxDefaultDate] = useState<string | undefined>(undefined);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [mpModalOpen, setMpModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Auto-capture incoming digital notifications from URL deep-link / Android PWA Share Target
  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const notifText =
      params.get('auto_notif') ||
      [params.get('notif_title'), params.get('notif_url')].filter(Boolean).join(' ').trim();
    if (!notifText || handledUrlNotifRef.current === notifText) return;

    handledUrlNotifRef.current = notifText;
    const forceSave = params.get('auto_save') === '1' || autoSaveMode;
    const channel = params.get('notif_title') ? 'share-target' : 'webhook-url';

    const cleanUrl = () => {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('auto_notif');
      nextUrl.searchParams.delete('auto_save');
      nextUrl.searchParams.delete('notif_title');
      nextUrl.searchParams.delete('notif_url');
      window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search);
    };

    if (!forceSave) {
      setActiveNav('autosync');
      cleanUrl();
      return;
    }

    void ingestDigitalNotification(notifText, channel).then((res) => {
      cleanUrl();
      if (res.ok && res.parsed) {
        const sign = res.parsed.type === 'income' ? '+' : '-';
        setAutoSyncToast(
          `Notif terbaca otomatis (${res.parsed.sourceApp}): ${sign}${formatAmount(res.parsed.amountMyr)} — ${res.parsed.description}`,
        );
      } else {
        setActiveNav('autosync');
      }
    });
  }, [authReady, autoSaveMode, formatAmount, ingestDigitalNotification]);

  // Optional auto-clipboard notification reader when returning to app
  useEffect(() => {
    if (!autoClipboardOnFocus || !authReady) return;
    const handleFocus = async () => {
      try {
        if (!navigator.clipboard?.readText) return;
        const text = (await navigator.clipboard.readText()).trim();
        if (!text || text.length > 320) return;
        const lastProcessed = localStorage.getItem('wiyn_last_clip_notif');
        if (lastProcessed === text) return;
        const parsed = parseDigitalNotification(text, exchangeRate.idrPerMyr, currency);
        if (!parsed || parsed.confidence !== 'high') return;
        localStorage.setItem('wiyn_last_clip_notif', text);
        const res = await ingestDigitalNotification(text, 'clipboard');
        if (res.ok && res.parsed) {
          const sign = res.parsed.type === 'income' ? '+' : '-';
          setAutoSyncToast(
            `Clipboard terdeteksi (${res.parsed.sourceApp}): ${sign}${formatAmount(res.parsed.amountMyr)} otomatis dicatat`,
          );
        }
      } catch {
        // browser clipboard permission may require direct user gesture
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [
    authReady,
    autoClipboardOnFocus,
    currency,
    exchangeRate.idrPerMyr,
    formatAmount,
    ingestDigitalNotification,
  ]);

  const summary = useMemo(
    () => computeSummaryMetrics(transactions, profile.baseBalance, profile.monthlyBudget),
    [transactions, profile.baseBalance, profile.monthlyBudget],
  );

  const unpaidBills = useMemo(
    () => monthlyPayments.filter((m) => !m.isPaid),
    [monthlyPayments],
  );

  const openNewTransaction = (type: TransactionType = 'expense', date?: string) => {
    setEditingTx(null);
    setTxDefaultType(type);
    setTxDefaultDate(date);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    setShowMobileMenu(false);
    setShowNotifications(false);
  };

  const initials = (profile.displayName || 'W')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F4F7FA] dark:bg-[#07131C] text-slate-900 dark:text-[#F5F7FA] transition-colors duration-200 relative overflow-x-hidden">
      {/* Subtle organic emerald ambient glow matching reference */}
      <div
        className="pointer-events-none fixed -top-32 right-12 w-[520px] h-[520px] rounded-full opacity-20 dark:opacity-25 blur-[120px] bg-[#32E6A0]/30"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop & Tablet Left Sidebar */}
        <aside className="hidden md:flex flex-col justify-between w-[184px] lg:w-[228px] shrink-0 bg-white dark:bg-[#102331] border-r border-slate-200/80 dark:border-white/[0.06] py-6 px-3.5 lg:px-5 sticky top-0 h-screen">
          <div>
            {/* Brand Wordmark */}
            <div className="px-2 mb-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="text-left cursor-pointer"
              >
                <span className="font-brand text-2xl lg:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-[#F5F7FA]">
                  Wiyn.
                </span>
              </button>
            </div>

            {/* Navigation Links */}
            <nav aria-label="Primary navigation" className="space-y-1.5">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeNav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavigate(id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#32E6A0]/20 via-[#32E6A0]/10 to-transparent text-[#0F9D6B] dark:text-[#32E6A0] font-semibold'
                        : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-[#F5F7FA] hover:bg-slate-100/70 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.06] space-y-2">
            {user ? (
              <button
                type="button"
                onClick={() => void logoutUser()}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-[#8998A8] hover:text-[#FF647C] hover:bg-[#FF647C]/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
                <span>Logout</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[#32E6A0]/15 text-[#0F9D6B] dark:text-[#32E6A0] hover:bg-[#32E6A0]/25 transition-colors cursor-pointer"
              >
                <LogIn className="w-[18px] h-[18px] shrink-0" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col pb-24 md:pb-8">
          {/* Top Bar */}
          <header className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 flex items-center justify-between gap-4">
            {/* Mobile Brand */}
            <div className="flex items-center gap-3 md:hidden">
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="font-brand text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F5F7FA] cursor-pointer"
              >
                Wiyn.
              </button>
            </div>

            {/* Desktop/Tablet Search Input */}
            <div className="hidden md:flex items-center flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-[#8998A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search anything..."
                aria-label="Search transactions and payments"
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white dark:bg-[#102331]/90 border border-slate-200 dark:border-white/[0.08] text-xs sm:text-sm text-slate-900 dark:text-[#F5F7FA] placeholder:text-slate-400 dark:placeholder:text-[#8998A8] focus:outline-none focus:border-[#32E6A0]"
              />
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 relative">
              {/* Live MYR -> IDR Rate + Currency Switcher */}
              <div className="flex items-center gap-1.5 rounded-full bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/[0.08] p-1">
                <button
                  type="button"
                  onClick={() => void refreshExchangeRate()}
                  title={`Kurs live ${exchangeRate.source} — klik untuk perbarui`}
                  className="hidden sm:inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 text-[11px] font-mono-num font-semibold text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-[#F5F7FA] whitespace-nowrap cursor-pointer"
                >
                  <span>
                    1 RM = Rp {Math.round(exchangeRate.idrPerMyr).toLocaleString('id-ID')}
                  </span>
                  {exchangeRate.changePct !== 0 && (
                    <span
                      className={
                        exchangeRate.changePct >= 0 ? 'text-[#32E6A0]' : 'text-[#FF647C]'
                      }
                    >
                      {exchangeRate.changePct >= 0 ? '↑' : '↓'}
                    </span>
                  )}
                  <RefreshCw
                    className={`w-3 h-3 ${exchangeRate.loading ? 'animate-spin text-[#32E6A0]' : ''}`}
                  />
                </button>
                <div className="flex items-center rounded-full bg-slate-100 dark:bg-[#07131C] p-0.5">
                  {(['IDR', 'MYR'] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrency(cur)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        currency === cur
                          ? 'bg-[#32E6A0] text-[#07131C]'
                          : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cur === 'IDR' ? 'Rp' : 'RM'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hidden lg:block">
                <PWAInstallButton compact />
              </div>

              <button
                type="button"
                onClick={() => openNewTransaction('expense')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Entry</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="w-10 h-10 rounded-full bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-slate-600 dark:text-[#F5F7FA] hover:border-[#32E6A0]/50 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications((s) => !s)}
                  aria-label="Notifications"
                  className="w-10 h-10 rounded-full bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-slate-600 dark:text-[#F5F7FA] hover:border-[#32E6A0]/50 transition-colors cursor-pointer relative"
                >
                  <Bell className="w-4 h-4" />
                  {unpaidBills.length > 0 && (
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#32E6A0]" />
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-4 shadow-2xl z-40 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F7FA]">
                        Alerts & Bills
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowNotifications(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {unpaidBills.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-[#8998A8]">
                        You are all caught up on monthly bills.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {unpaidBills.map((b) => (
                          <div
                            key={b.id}
                            className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-white/[0.05] last:border-0"
                          >
                            <div>
                              <p className="font-medium text-slate-900 dark:text-[#F5F7FA]">
                                {b.title} due
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                                {b.dueDateLabel}
                              </p>
                            </div>
                            <span className="font-mono-num font-semibold text-[#FF647C]">
                              {formatAmount(b.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="pt-1 border-t border-slate-100 dark:border-white/[0.06] text-[11px] text-slate-500 dark:text-[#8998A8]">
                      {summary.healthStatus} financial status · {summary.savingsRatePct.toFixed(0)}% savings rate
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (user) handleNavigate('settings');
                  else setAuthModalOpen(true);
                }}
                aria-label={user ? 'Open account settings' : 'Sign in or register'}
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#32E6A0]/60 bg-[#17232F] flex items-center justify-center shrink-0 cursor-pointer"
              >
                {!avatarFailed ? (
                  <img
                    src={USER_AVATAR_URL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-[#32E6A0]">{initials}</span>
                )}
              </button>
            </div>
          </header>

          {/* Context Alerts: Demo Notice / Email Verification / Sync Errors */}
          <div className="px-4 sm:px-6 lg:px-8 space-y-2.5">
            {isDemoMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/80 dark:bg-[#102331]/80 border border-slate-200 dark:border-white/[0.07] px-4 py-2.5 text-xs">
                <span className="text-slate-600 dark:text-[#8998A8]">
                  Exploring in <strong className="text-slate-900 dark:text-[#F5F7FA]">Demo Mode</strong> — sign in to sync transactions and savings targets privately to the cloud.
                </span>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="font-semibold text-[#0F9D6B] dark:text-[#32E6A0] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Login / Register →
                </button>
              </div>
            )}

            {user && !user.emailVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
                <span>
                  Please verify your email address ({user.email}) to activate cloud database sync.
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void resendVerification()}
                    className="font-semibold underline cursor-pointer"
                  >
                    Resend link
                  </button>
                  <button
                    type="button"
                    onClick={() => void refreshAuthUser()}
                    className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-semibold cursor-pointer"
                  >
                    I&apos;ve verified
                  </button>
                </div>
              </div>
            )}

            {errorBanner && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FF647C]/10 border border-[#FF647C]/30 px-4 py-2.5 text-xs text-[#FF647C]">
                <span>{errorBanner}</span>
                <button type="button" onClick={clearErrorBanner} className="font-semibold underline cursor-pointer">
                  Dismiss
                </button>
              </div>
            )}

            {autoSyncToast && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#32E6A0]/15 border border-[#32E6A0]/35 px-4 py-2.5 text-xs text-[#10B981] dark:text-[#32E6A0]">
                <span className="font-medium">{autoSyncToast}</span>
                <button
                  type="button"
                  onClick={() => setAutoSyncToast(null)}
                  className="font-semibold underline shrink-0 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>

          {/* Mobile Quick Switch Strip */}
          <div className="md:hidden px-4 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['overview', 'transactions', 'autosync', 'savings'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleNavigate(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                  activeNav === tab
                    ? 'bg-[#32E6A0] text-[#07131C]'
                    : 'bg-white dark:bg-[#17232F] text-slate-600 dark:text-[#8998A8] border border-slate-200 dark:border-white/[0.06]'
                }`}
              >
                {tab === 'autosync' ? 'Auto-Sync' : tab}
              </button>
            ))}
          </div>

          {/* Active Page Content */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4">
            {loadingData ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
                <div className="lg:col-span-2 space-y-5">
                  <div className="h-[270px] rounded-3xl bg-slate-200 dark:bg-[#17232F]" />
                  <div className="grid grid-cols-2 gap-4">
                    <div className="h-32 rounded-3xl bg-slate-200 dark:bg-[#17232F]" />
                    <div className="h-32 rounded-3xl bg-slate-200 dark:bg-[#17232F]" />
                  </div>
                </div>
                <div className="h-[420px] rounded-3xl bg-slate-200 dark:bg-[#17232F]" />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeNav}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  {activeNav === 'overview' && (
                    <div className="flex flex-col lg:flex-row gap-6 items-start">
                      {/* On Mobile, Balance Card appears first above Statistic per reference */}
                      <div className="w-full lg:hidden">
                        <BalanceCard
                          totalBalanceMyr={summary.totalBalance}
                          balanceChangePct={summary.balanceChangePct}
                        />
                      </div>

                      <div className="w-full flex-1 min-w-0">
                        <OverviewView
                          searchQuery={searchQuery}
                          onEditTransaction={openEditTransaction}
                          onOpenNewPayment={() => setMpModalOpen(true)}
                          onNavigate={handleNavigate}
                        />
                      </div>

                      <div className="w-full lg:w-[310px] xl:w-[340px] shrink-0">
                        <div className="hidden lg:block">
                          <RightPanel
                            onOpenNewTx={(t) => openNewTransaction(t)}
                            onNavigate={handleNavigate}
                          />
                        </div>
                        {/* On mobile & small tablets (< lg), show Marketplace/History/Payment & Insight without duplicating BalanceCard */}
                        <div className="lg:hidden">
                          <RightPanelCompact onOpenNewTx={(t) => openNewTransaction(t)} onNavigate={handleNavigate} />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeNav === 'transactions' && (
                    <TransactionsView
                      globalSearch={searchQuery}
                      onAddNew={(t) => openNewTransaction(t)}
                      onEdit={openEditTransaction}
                    />
                  )}

                  {activeNav === 'savings' && <SavingsView />}

                  {activeNav === 'calendar' && (
                    <CalendarView
                      onAddTxOnDate={(iso) => openNewTransaction('expense', iso)}
                    />
                  )}

                  {activeNav === 'analytics' && <AnalyticsView />}

                  {activeNav === 'autosync' && <AutoSyncView />}

                  {(activeNav === 'settings' || activeNav === 'privacy') && (
                    <SettingsPrivacyView
                      mode={activeNav}
                      onOpenAuth={() => setAuthModalOpen(true)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation + Center FAB (<= 15% viewport height) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#102331]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] px-2 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer ${
            activeNav === 'overview'
              ? 'text-[#0F9D6B] dark:text-[#32E6A0]'
              : 'text-slate-500 dark:text-[#8998A8]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavigate('calendar')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer ${
            activeNav === 'calendar'
              ? 'text-[#0F9D6B] dark:text-[#32E6A0]'
              : 'text-slate-500 dark:text-[#8998A8]'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span className="text-[10px] font-medium">Calendar</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => openNewTransaction('expense')}
            aria-label="Add new transaction"
            className="w-12 h-12 -mt-6 rounded-full bg-[#32E6A0] text-[#07131C] flex items-center justify-center shadow-lg shadow-[#32E6A0]/35 active:scale-95 transition-transform cursor-pointer"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate('analytics')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer ${
            activeNav === 'analytics'
              ? 'text-[#0F9D6B] dark:text-[#32E6A0]'
              : 'text-slate-500 dark:text-[#8998A8]'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span className="text-[10px] font-medium">Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => setShowMobileMenu(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer ${
            ['transactions', 'autosync', 'savings', 'settings', 'privacy'].includes(activeNav)
              ? 'text-[#0F9D6B] dark:text-[#32E6A0]'
              : 'text-slate-500 dark:text-[#8998A8]'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </nav>

      {/* Mobile Drawer Sheet for Full Feature Parity */}
      {showMobileMenu && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end"
          onClick={() => setShowMobileMenu(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#102331] border-t border-slate-200 dark:border-white/10 p-5 pb-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto" />
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA]">
                Navigation & Account
              </p>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                className="p-1.5 rounded-full text-slate-500 dark:text-[#8998A8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    activeNav === id
                      ? 'bg-[#32E6A0] text-[#07131C]'
                      : 'bg-slate-100 dark:bg-[#17232F] text-slate-700 dark:text-[#F5F7FA]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    void logoutUser();
                  }}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-semibold bg-[#FF647C]/15 text-[#FF647C] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    setAuthModalOpen(true);
                  }}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-semibold bg-[#7189FF]/20 text-[#7189FF] cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        editingTx={editingTx}
        defaultType={txDefaultType}
        defaultDate={txDefaultDate}
      />

      <MonthlyPaymentModal
        open={mpModalOpen}
        onClose={() => setMpModalOpen(false)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}

const RightPanelCompact: React.FC<{
  onOpenNewTx: (t?: 'income' | 'expense') => void;
  onNavigate: (section: NavSection) => void;
}> = ({ onOpenNewTx, onNavigate }) => {
  const {
    profile,
    transactions,
    monthlyPayments,
    formatAmount,
    toggleConnectedService,
    togglePayMonthlyBill,
  } = useFinance();
  const [tab, setTab] = useState<'marketplace' | 'history' | 'payment'>('marketplace');
  const services = [
    { name: 'Tokopedia', cat: 'E-Commerce', color: '#22C55E', code: 'TK' },
    { name: 'Blibli', cat: 'Marketplace', color: '#38BDF8', code: 'BL' },
    { name: 'Amazon', cat: 'Global Retail', color: '#F59E0B', code: 'AM' },
  ];

  return (
    <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.07] pb-2.5">
        {(['marketplace', 'history', 'payment'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`text-xs font-semibold capitalize pb-1 cursor-pointer ${
              tab === t
                ? 'text-[#0F9D6B] dark:text-[#32E6A0] border-b-2 border-[#32E6A0]'
                : 'text-slate-500 dark:text-[#8998A8]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'marketplace' && (
        <div className="space-y-3">
          {services.map((s) => {
            const connected = profile.connectedServices.includes(s.name);
            return (
              <div key={s.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-xl text-white text-xs font-bold flex items-center justify-center"
                    style={{ backgroundColor: s.color }}
                  >
                    {s.code}
                  </div>
                  <span className="text-sm font-medium text-slate-900 dark:text-[#F5F7FA]">
                    {s.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleConnectedService(s.name)}
                  className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                    connected
                      ? 'bg-[#7189FF]/20 text-[#556EE6] dark:text-[#A3B3FF]'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-[#8998A8]'
                  }`}
                >
                  {connected ? 'Connected' : 'Connect'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-2.5">
          {transactions.slice(0, 3).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between text-xs">
              <span className="truncate text-slate-700 dark:text-[#F5F7FA] pr-2">
                {tx.description}
              </span>
              <span className="font-mono-num font-semibold shrink-0">
                {tx.type === 'income' ? '+' : '-'}
                {formatAmount(tx.amount)}
              </span>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-[#32E6A0] cursor-pointer"
          >
            Open all transactions →
          </button>
        </div>
      )}

      {tab === 'payment' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenNewTx('expense')}
              className="py-2 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold cursor-pointer"
            >
              Send / Pay
            </button>
            <button
              type="button"
              onClick={() => onOpenNewTx('income')}
              className="py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold cursor-pointer"
            >
              Add Deposit
            </button>
          </div>
          {monthlyPayments
            .filter((m) => !m.isPaid)
            .slice(0, 2)
            .map((m) => (
              <div key={m.id} className="flex items-center justify-between text-xs">
                <span>{m.title}</span>
                <button
                  type="button"
                  onClick={() => void togglePayMonthlyBill(m)}
                  className="px-2.5 py-1 rounded-lg bg-[#32E6A0]/15 text-[#32E6A0] font-semibold cursor-pointer"
                >
                  Pay {formatAmount(m.amount)}
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
