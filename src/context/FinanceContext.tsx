import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  createUserWithEmailAndPassword,
  googleProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from '../lib/firebase';
import {
  DEFAULT_DEMO_PROFILE,
  formatIsoDate,
} from '../lib/demoData';
import {
  addContributionToGoal,
  clearAllUserHistory,
  createMonthlyPaymentDoc,
  createSavingsGoalDoc,
  createTransactionDoc,
  deleteMonthlyPaymentDoc,
  deleteSavingsGoalDoc,
  deleteTransactionDoc,
  ensureUserProfile,
  loadUserFinanceData,
  seedStarterDataForUser,
  updateMonthlyPaymentDoc,
  updateTransactionDoc,
  updateUserProfile,
} from '../lib/firestoreService';
import { formatMoney } from '../lib/analyticsEngine';
import { fetchLiveMyrToIdrRate, getCachedExchangeRate } from '../lib/fxService';
import {
  parseDigitalNotification,
  type ParsedDigitalNotification,
} from '../lib/notificationParser';
import type {
  CurrencyCode,
  ExchangeRateState,
  MonthlyPayment,
  NotificationCaptureEntry,
  SavingsContribution,
  SavingsGoal,
  ThemeMode,
  Transaction,
  UserProfile,
} from '../types/finance';

interface FinanceContextValue {
  user: User | null;
  authReady: boolean;
  isDemoMode: boolean;
  loadingData: boolean;
  errorBanner: string | null;
  clearErrorBanner: () => void;
  profile: UserProfile;
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  monthlyPayments: MonthlyPayment[];
  theme: ThemeMode;
  currency: CurrencyCode;
  exchangeRate: ExchangeRateState;
  refreshExchangeRate: () => Promise<void>;
  formatAmount: (amountMyr: number, compact?: boolean) => string;
  toggleTheme: () => void;
  setCurrency: (c: CurrencyCode) => void;
  toggleConnectedService: (serviceName: string) => Promise<void>;
  updateProfileSettings: (patch: Partial<Pick<UserProfile, 'displayName' | 'monthlyBudget' | 'baseBalance' | 'cardHolder'>>) => Promise<void>;
  addTransaction: (tx: Omit<Transaction, 'id' | 'userId'>) => Promise<void>;
  editTransaction: (id: string, tx: Omit<Transaction, 'id' | 'userId'>) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'userId' | 'contributions'>) => Promise<void>;
  removeSavingsGoal: (goalId: string) => Promise<void>;
  depositToGoal: (goalId: string, amount: number, note: string, date: string) => Promise<void>;
  addMonthlyPayment: (mp: Omit<MonthlyPayment, 'id' | 'userId'>) => Promise<void>;
  togglePayMonthlyBill: (mp: MonthlyPayment) => Promise<void>;
  removeMonthlyPayment: (id: string) => Promise<void>;
  resetHistoryToZero: (includeSavingsAndBills?: boolean) => Promise<void>;
  seedCloudDemoData: () => Promise<void>;
  capturedNotifications: NotificationCaptureEntry[];
  autoSaveMode: boolean;
  setAutoSaveMode: (enabled: boolean) => void;
  autoClipboardOnFocus: boolean;
  setAutoClipboardOnFocus: (enabled: boolean) => void;
  ingestDigitalNotification: (
    rawText: string,
    channel: NotificationCaptureEntry['channel'],
  ) => Promise<{
    ok: boolean;
    parsed?: ParsedDigitalNotification;
    error?: string;
  }>;
  clearCapturedNotifications: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logoutUser: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

const DEMO_STORAGE_KEY = 'wiyn_finance_demo_v3';
const AUTO_SYNC_STORAGE_KEY = 'wiyn_auto_sync_v1';

interface StoredAutoSyncState {
  autoSaveMode: boolean;
  autoClipboardOnFocus: boolean;
  capturedNotifications: NotificationCaptureEntry[];
}

function loadAutoSyncState(): StoredAutoSyncState {
  try {
    const raw = localStorage.getItem(AUTO_SYNC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAutoSyncState>;
      return {
        autoSaveMode: parsed.autoSaveMode ?? true,
        autoClipboardOnFocus: parsed.autoClipboardOnFocus ?? false,
        capturedNotifications: Array.isArray(parsed.capturedNotifications)
          ? parsed.capturedNotifications.slice(0, 50)
          : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    autoSaveMode: true,
    autoClipboardOnFocus: false,
    capturedNotifications: [],
  };
}

interface StoredDemoState {
  profile: UserProfile;
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  monthlyPayments: MonthlyPayment[];
}

function buildInitialDemoState(): StoredDemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredDemoState;
      if (parsed && parsed.profile && Array.isArray(parsed.transactions)) {
        return {
          ...parsed,
          profile: {
            ...parsed.profile,
            currency: parsed.profile.currency === 'MYR' ? 'MYR' : 'IDR',
          },
          savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
          monthlyPayments: Array.isArray(parsed.monthlyPayments) ? parsed.monthlyPayments : [],
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    profile: { ...DEFAULT_DEMO_PROFILE, baseBalance: 0, seededDemo: false },
    transactions: [],
    savingsGoals: [],
    monthlyPayments: [],
  };
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const initialDemo = useMemo(() => buildInitialDemoState(), []);
  const [profile, setProfile] = useState<UserProfile>(initialDemo.profile);
  const [transactions, setTransactions] = useState<Transaction[]>(initialDemo.transactions);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(initialDemo.savingsGoals);
  const [monthlyPayments, setMonthlyPayments] = useState<MonthlyPayment[]>(initialDemo.monthlyPayments);
  const [exchangeRate, setExchangeRate] = useState<ExchangeRateState>(() => getCachedExchangeRate());
  const initialAutoSync = useMemo(() => loadAutoSyncState(), []);
  const [autoSaveMode, setAutoSaveMode] = useState<boolean>(initialAutoSync.autoSaveMode);
  const [autoClipboardOnFocus, setAutoClipboardOnFocus] = useState<boolean>(
    initialAutoSync.autoClipboardOnFocus,
  );
  const [capturedNotifications, setCapturedNotifications] = useState<NotificationCaptureEntry[]>(
    initialAutoSync.capturedNotifications,
  );

  useEffect(() => {
    try {
      const payload: StoredAutoSyncState = {
        autoSaveMode,
        autoClipboardOnFocus,
        capturedNotifications: capturedNotifications.slice(0, 50),
      };
      localStorage.setItem(AUTO_SYNC_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [autoSaveMode, autoClipboardOnFocus, capturedNotifications]);

  const isDemoMode = !user;

  const refreshExchangeRate = useCallback(async () => {
    setExchangeRate((prev) => ({ ...prev, loading: true }));
    const next = await fetchLiveMyrToIdrRate(exchangeRate.idrPerMyr);
    setExchangeRate(next);
  }, [exchangeRate.idrPerMyr]);

  useEffect(() => {
    void refreshExchangeRate();
    const intervalId = window.setInterval(() => {
      void refreshExchangeRate();
    }, 30_000);
    const handleFocus = () => {
      void refreshExchangeRate();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatAmount = useCallback(
    (amountMyr: number, compact = false) =>
      formatMoney(amountMyr, profile.currency, exchangeRate.idrPerMyr, compact),
    [profile.currency, exchangeRate.idrPerMyr],
  );

  // Apply .dark class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  // Persist demo state to localStorage when in demo mode
  useEffect(() => {
    if (!isDemoMode) return;
    try {
      const stateToSave: StoredDemoState = {
        profile,
        transactions,
        savingsGoals,
        monthlyPayments,
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // ignore quota errors in localStorage
    }
  }, [isDemoMode, profile, transactions, savingsGoals, monthlyPayments]);

  const hydrateCloudUser = useCallback(async (firebaseUser: User) => {
    setLoadingData(true);
    setErrorBanner(null);
    try {
      if (!firebaseUser.emailVerified) {
        setProfile({
          ...DEFAULT_DEMO_PROFILE,
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Wiyn Member',
          email: firebaseUser.email || '',
          seededDemo: false,
        });
        setTransactions([]);
        setSavingsGoals([]);
        setMonthlyPayments([]);
        return;
      }

      const prof = await ensureUserProfile(
        firebaseUser.uid,
        firebaseUser.email || 'user@wiyn.finance',
        firebaseUser.displayName,
      );
      setProfile(prof);

      const data = await loadUserFinanceData(firebaseUser.uid);
      setTransactions(data.transactions);
      setSavingsGoals(data.savingsGoals);
      setMonthlyPayments(data.monthlyPayments);
    } catch (error) {
      console.error('Failed loading cloud finance data:', error);
      setErrorBanner('Could not sync cloud data. Please check your connection or permissions.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void hydrateCloudUser(nextUser);
      } else {
        const restored = buildInitialDemoState();
        setProfile(restored.profile);
        setTransactions(restored.transactions);
        setSavingsGoals(restored.savingsGoals);
        setMonthlyPayments(restored.monthlyPayments);
      }
    });
    return unsub;
  }, [hydrateCloudUser]);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = profile.theme === 'dark' ? 'light' : 'dark';
    setProfile((prev) => ({ ...prev, theme: nextTheme }));
    if (user && user.emailVerified) {
      void updateUserProfile(user.uid, { theme: nextTheme }).catch((e) => console.error(e));
    }
  }, [profile.theme, user]);

  const setCurrency = useCallback(
    (currency: CurrencyCode) => {
      setProfile((prev) => ({ ...prev, currency }));
      if (user && user.emailVerified) {
        void updateUserProfile(user.uid, { currency }).catch((e) => console.error(e));
      }
    },
    [user],
  );

  const toggleConnectedService = useCallback(
    async (serviceName: string) => {
      const exists = profile.connectedServices.includes(serviceName);
      const updated = exists
        ? profile.connectedServices.filter((s) => s !== serviceName)
        : [...profile.connectedServices, serviceName].slice(0, 10);
      setProfile((prev) => ({ ...prev, connectedServices: updated }));
      if (user && user.emailVerified) {
        await updateUserProfile(user.uid, { connectedServices: updated });
      }
    },
    [profile.connectedServices, user],
  );

  const updateProfileSettings = useCallback(
    async (patch: Partial<Pick<UserProfile, 'displayName' | 'monthlyBudget' | 'baseBalance' | 'cardHolder'>>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (user && user.emailVerified) {
        await updateUserProfile(user.uid, patch);
      }
    },
    [user],
  );

  const requireVerifiedCloudIfSignedIn = useCallback((): boolean => {
    if (user && !user.emailVerified) {
      setErrorBanner('Please verify your email address before saving changes to your cloud account.');
      return false;
    }
    return true;
  }, [user]);

  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id' | 'userId'>) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        const id = await createTransactionDoc(user.uid, tx);
        const created: Transaction = { id, userId: user.uid, ...tx };
        setTransactions((prev) => [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      } else {
        const id = `tx-${Date.now()}`;
        const created: Transaction = { id, userId: 'demo-user', ...tx };
        setTransactions((prev) => [created, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
      }
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const editTransaction = useCallback(
    async (id: string, tx: Omit<Transaction, 'id' | 'userId'>) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        await updateTransactionDoc(id, tx);
      }
      setTransactions((prev) =>
        prev
          .map((item) => (item.id === id ? { ...item, ...tx } : item))
          .sort((a, b) => b.date.localeCompare(a.date)),
      );
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        await deleteTransactionDoc(id);
      }
      setTransactions((prev) => prev.filter((item) => item.id !== id));
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const addSavingsGoal = useCallback(
    async (goal: Omit<SavingsGoal, 'id' | 'userId' | 'contributions'>) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        const id = await createSavingsGoalDoc(user.uid, goal);
        setSavingsGoals((prev) => [{ id, userId: user.uid, ...goal, contributions: [] }, ...prev]);
      } else {
        const id = `goal-${Date.now()}`;
        setSavingsGoals((prev) => [{ id, userId: 'demo-user', ...goal, contributions: [] }, ...prev]);
      }
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const removeSavingsGoal = useCallback(
    async (goalId: string) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        await deleteSavingsGoalDoc(goalId);
      }
      setSavingsGoals((prev) => prev.filter((g) => g.id !== goalId));
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const depositToGoal = useCallback(
    async (goalId: string, amount: number, note: string, date: string) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      let contribId = `c-${Date.now()}`;
      const ownerId = user ? user.uid : 'demo-user';
      if (user) {
        contribId = await addContributionToGoal(user.uid, goalId, amount, note, date);
      }
      const newContrib: SavingsContribution = {
        id: contribId,
        userId: ownerId,
        goalId,
        amount,
        note,
        date,
      };
      setSavingsGoals((prev) =>
        prev.map((g) =>
          g.id === goalId
            ? {
                ...g,
                currentAmount: g.currentAmount + amount,
                contributions: [newContrib, ...(g.contributions || [])],
              }
            : g,
        ),
      );
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const addMonthlyPayment = useCallback(
    async (mp: Omit<MonthlyPayment, 'id' | 'userId'>) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        const id = await createMonthlyPaymentDoc(user.uid, mp);
        setMonthlyPayments((prev) =>
          [...prev, { id, userId: user.uid, ...mp }].sort((a, b) => a.dueDay - b.dueDay),
        );
      } else {
        const id = `mp-${Date.now()}`;
        setMonthlyPayments((prev) =>
          [...prev, { id, userId: 'demo-user', ...mp }].sort((a, b) => a.dueDay - b.dueDay),
        );
      }
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const togglePayMonthlyBill = useCallback(
    async (mp: MonthlyPayment) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      const currentMonth = formatIsoDate(new Date()).slice(0, 7);
      const nextPaid = !mp.isPaid;
      const patch = {
        isPaid: nextPaid,
        lastPaidMonth: nextPaid ? currentMonth : '',
      };

      if (user) {
        await updateMonthlyPaymentDoc(mp.id, patch);
      }
      setMonthlyPayments((prev) =>
        prev.map((item) => (item.id === mp.id ? { ...item, ...patch } : item)),
      );

      // When marking a bill as paid, record an expense transaction automatically for accurate ledger math
      if (nextPaid) {
        await addTransaction({
          type: 'expense',
          amount: mp.amount,
          category: mp.category,
          description: `Monthly Bill: ${mp.title}`,
          date: formatIsoDate(new Date()),
          paymentMethod: `Visa •••• ${profile.cardLast4}`,
        });
      }
    },
    [addTransaction, profile.cardLast4, requireVerifiedCloudIfSignedIn, user],
  );

  const removeMonthlyPayment = useCallback(
    async (id: string) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      if (user) {
        await deleteMonthlyPaymentDoc(id);
      }
      setMonthlyPayments((prev) => prev.filter((item) => item.id !== id));
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const resetHistoryToZero = useCallback(
    async (includeSavingsAndBills = false) => {
      if (!requireVerifiedCloudIfSignedIn()) return;
      setLoadingData(true);
      try {
        if (user) {
          await clearAllUserHistory(user.uid, includeSavingsAndBills);
        }
        setTransactions([]);
        if (includeSavingsAndBills) {
          setSavingsGoals([]);
          setMonthlyPayments([]);
          setCapturedNotifications([]);
        }
        setProfile((prev) => ({
          ...prev,
          baseBalance: 0,
          seededDemo: false,
        }));
      } finally {
        setLoadingData(false);
      }
    },
    [requireVerifiedCloudIfSignedIn, user],
  );

  const ingestDigitalNotification = useCallback(
    async (rawText: string, channel: NotificationCaptureEntry['channel']) => {
      const parsed = parseDigitalNotification(rawText, exchangeRate.idrPerMyr, profile.currency);
      if (!parsed) {
        return {
          ok: false,
          error:
            'Nominal atau format notifikasi tidak terbaca. Pastikan ada nominal (mis. Rp 50.000 atau RM 20).',
        };
      }

      if (!requireVerifiedCloudIfSignedIn()) {
        return {
          ok: false,
          error: 'Verifikasi email terlebih dahulu untuk menyimpan transaksi ke cloud.',
        };
      }

      const todayIso = formatIsoDate(new Date());
      await addTransaction({
        type: parsed.type,
        amount: parsed.amountMyr,
        category: parsed.category,
        description: parsed.description,
        date: todayIso,
        paymentMethod: parsed.sourceApp,
      });

      const entry: NotificationCaptureEntry = {
        id: `notif-${Date.now()}`,
        rawText: parsed.rawText,
        sourceApp: parsed.sourceApp,
        type: parsed.type,
        detectedCurrency: parsed.detectedCurrency,
        detectedAmount: parsed.detectedAmount,
        amountMyr: parsed.amountMyr,
        category: parsed.category,
        description: parsed.description,
        capturedAt: new Date().toISOString(),
        channel,
      };

      setCapturedNotifications((prev) => [entry, ...prev].slice(0, 50));

      return { ok: true, parsed };
    },
    [addTransaction, exchangeRate.idrPerMyr, profile.currency, requireVerifiedCloudIfSignedIn],
  );

  const clearCapturedNotifications = useCallback(() => {
    setCapturedNotifications([]);
  }, []);

  const seedCloudDemoData = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setLoadingData(true);
    try {
      await seedStarterDataForUser(user.uid);
      const data = await loadUserFinanceData(user.uid);
      setTransactions(data.transactions);
      setSavingsGoals(data.savingsGoals);
      setMonthlyPayments(data.monthlyPayments);
      setProfile((prev) => ({ ...prev, seededDemo: true }));
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const reloaded = auth.currentUser;
      setUser({ ...reloaded } as User);
      if (reloaded.emailVerified) {
        await hydrateCloudUser(reloaded);
      }
    }
  }, [hydrateCloudUser]);

  const logoutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <FinanceContext.Provider
      value={{
        user,
        authReady,
        isDemoMode,
        loadingData,
        errorBanner,
        clearErrorBanner: () => setErrorBanner(null),
        profile,
        transactions,
        savingsGoals,
        monthlyPayments,
        theme: profile.theme,
        currency: profile.currency,
        exchangeRate,
        refreshExchangeRate,
        formatAmount,
        toggleTheme,
        setCurrency,
        toggleConnectedService,
        updateProfileSettings,
        addTransaction,
        editTransaction,
        removeTransaction,
        addSavingsGoal,
        removeSavingsGoal,
        depositToGoal,
        addMonthlyPayment,
        togglePayMonthlyBill,
        removeMonthlyPayment,
        resetHistoryToZero,
        seedCloudDemoData,
        capturedNotifications,
        autoSaveMode,
        setAutoSaveMode,
        autoClipboardOnFocus,
        setAutoClipboardOnFocus,
        ingestDigitalNotification,
        clearCapturedNotifications,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerification,
        refreshAuthUser,
        logoutUser,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
