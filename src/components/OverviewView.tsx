import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart2,
  Check,
  Cloud,
  Pencil,
  Plus,
  Shield,
  Trash2,
  TrendingDown,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  buildStatisticSeries,
  computeSummaryMetrics,
} from '../lib/analyticsEngine';
import type { MonthlyPayment, NavSection, TimeFilter, Transaction } from '../types/finance';

interface OverviewViewProps {
  searchQuery: string;
  onEditTransaction: (tx: Transaction) => void;
  onOpenNewPayment: () => void;
  onNavigate: (section: NavSection) => void;
}

function getPaymentIcon(iconKey: string) {
  switch (iconKey) {
    case 'zap':
      return { Icon: Zap, bg: 'bg-[#2563EB]' };
    case 'wifi':
      return { Icon: Wifi, bg: 'bg-[#9333EA]' };
    case 'tv':
      return { Icon: Tv, bg: 'bg-[#DC2626]' };
    case 'cloud':
      return { Icon: Cloud, bg: 'bg-[#0284C7]' };
    default:
      return { Icon: Shield, bg: 'bg-[#059669]' };
  }
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  searchQuery,
  onEditTransaction,
  onOpenNewPayment,
  onNavigate,
}) => {
  const {
    profile,
    transactions,
    monthlyPayments,
    currency,
    exchangeRate,
    formatAmount,
    togglePayMonthlyBill,
    removeMonthlyPayment,
    removeTransaction,
    resetHistoryToZero,
  } = useFinance();

  const [timeFilter, setTimeFilter] = useState<TimeFilter>('weekly');
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(
    () =>
      computeSummaryMetrics(
        transactions,
        profile.baseBalance,
        profile.monthlyBudget,
      ),
    [transactions, profile.baseBalance, profile.monthlyBudget],
  );

  const chartSeries = useMemo(
    () =>
      buildStatisticSeries(
        transactions,
        timeFilter,
        profile.baseBalance,
        currency,
        exchangeRate.idrPerMyr,
      ),
    [transactions, timeFilter, profile.baseBalance, currency, exchangeRate.idrPerMyr],
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transactions.slice(0, 6);
    return transactions
      .filter(
        (tx) =>
          tx.description.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.paymentMethod.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [transactions, searchQuery]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return monthlyPayments;
    return monthlyPayments.filter((mp) => mp.title.toLowerCase().includes(q));
  }, [monthlyPayments, searchQuery]);

  const formatAxisCurrency = (value: number) => {
    if (currency === 'IDR') {
      if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
      if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
      return `${value}`;
    }
    if (value >= 1000) return `RM ${(value / 1000).toFixed(1)}k`;
    return `RM ${value.toFixed(0)}`;
  };

  const renderTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: ReadonlyArray<{ value?: unknown; dataKey?: unknown }>;
    label?: unknown;
  }) => {
    if (!active || !payload || payload.length === 0) return null;
    const spendingPoint = payload.find((p) => p.dataKey === 'spending') || payload[0];
    const displayVal = Number(spendingPoint.value || 0);
    const formatted =
      currency === 'IDR'
        ? `Rp ${Math.round(displayVal).toLocaleString('id-ID')}`
        : `RM ${displayVal.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return (
      <div className="rounded-xl bg-[#1B2B3A] border border-white/15 px-3.5 py-2 shadow-2xl text-white">
        <p className="text-[11px] text-[#8998A8] mb-0.5">{String(label ?? '')}</p>
        <p className="text-sm font-bold font-mono-num text-[#F5F7FA]">{formatted}</p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Statistic & Interactive Chart */}
      <section aria-label="Spending statistics">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Statistic
          </h2>
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-200/80 dark:bg-[#102331]">
            {(
              [
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Last year' },
              ] as const
            ).map((tab) => {
              const active = timeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimeFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#32E6A0] text-[#07131C] shadow-sm shadow-[#32E6A0]/30'
                      : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#17232F]/80 border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-5 shadow-lg">
          <div className="h-[230px] sm:h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 14, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldWaveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#32E6A0" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#32E6A0" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(137, 152, 168, 0.14)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8998A8', fontSize: 11 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatAxisCurrency}
                  tick={{ fill: '#8998A8', fontSize: 11 }}
                />
                <Tooltip
                  content={renderTooltip}
                  cursor={{ stroke: 'rgba(255,255,255,0.28)', strokeDasharray: '4 4' }}
                />
                <Area
                  type="monotone"
                  dataKey="spending"
                  stroke="#32E6A0"
                  strokeWidth={2.75}
                  fill="url(#emeraldWaveFill)"
                  activeDot={{
                    r: 6,
                    fill: '#FFFFFF',
                    stroke: '#32E6A0',
                    strokeWidth: 3,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Earning & Spending Side-by-Side Cards */}
      <section className="grid grid-cols-2 gap-3.5 sm:gap-5" aria-label="Income and spending summary">
        <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-5 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-[#8998A8]">
              Earning
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] flex items-center justify-center shrink-0">
              <BarChart2 className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F7FA] font-mono-num truncate">
            {formatAmount(summary.currentMonthIncome)}
          </p>
          <p
            className={`mt-1.5 text-xs font-semibold tabular-nums ${
              summary.incomeChangePct >= 0
                ? 'text-[#10B981] dark:text-[#32E6A0]'
                : 'text-[#FF647C]'
            }`}
          >
            {summary.incomeChangePct >= 0 ? '↑' : '↓'}{' '}
            {Math.abs(summary.incomeChangePct).toFixed(0)}%{' '}
            <span className="font-normal text-slate-400 dark:text-[#8998A8]">vs last mo</span>
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-5 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-[#8998A8]">
              Spending
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#FF647C]/15 text-[#FF647C] flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F7FA] font-mono-num truncate">
            {formatAmount(summary.currentMonthSpending)}
          </p>
          <p
            className={`mt-1.5 text-xs font-semibold tabular-nums ${
              summary.spendingChangePct <= 0
                ? 'text-[#10B981] dark:text-[#32E6A0]'
                : 'text-[#FF647C]'
            }`}
          >
            {summary.spendingChangePct >= 0 ? '↑' : '↓'}{' '}
            {Math.abs(summary.spendingChangePct).toFixed(0)}%{' '}
            <span className="font-normal text-slate-400 dark:text-[#8998A8]">vs last mo</span>
          </p>
        </div>
      </section>

      {/* Monthly Payment Section */}
      <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Monthly payment
          </h3>
          <button
            type="button"
            onClick={onOpenNewPayment}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <span>Add</span>
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {filteredPayments.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#8998A8] py-4 text-center">
            No scheduled monthly payments found.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredPayments.map((mp: MonthlyPayment) => {
              const { Icon, bg } = getPaymentIcon(mp.iconKey);
              return (
                <div
                  key={mp.id}
                  className="flex items-center justify-between gap-3 py-1.5 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl ${bg} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA] truncate">
                        {mp.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-[#8998A8] truncate">
                        {mp.dueDateLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-semibold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
                      {formatAmount(mp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void togglePayMonthlyBill(mp)}
                      aria-label={mp.isPaid ? `Mark ${mp.title} unpaid` : `Pay ${mp.title}`}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        mp.isPaid
                          ? 'bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0]'
                          : 'bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-[#8998A8] hover:bg-[#32E6A0] hover:text-[#07131C]'
                      }`}
                    >
                      {mp.isPaid ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Paid
                        </span>
                      ) : (
                        'Pay'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeMonthlyPayment(mp.id)}
                      aria-label={`Delete ${mp.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#FF647C] hover:bg-[#FF647C]/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Transaction History Preview */}
      <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Transaction History
          </h3>
          <div className="flex items-center gap-2.5">
            {(transactions.length > 0 || profile.baseBalance !== 0) &&
              (confirmReset ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF647C]/10 border border-[#FF647C]/30 px-2.5 py-1 text-[11px]">
                  <span className="text-[#FF647C] font-medium">Hapus ke 0?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      void resetHistoryToZero(false);
                    }}
                    className="font-bold text-[#FF647C] hover:underline cursor-pointer"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-slate-500 dark:text-[#8998A8] hover:underline cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#FF647C] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Nol</span>
                </button>
              ))}
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#10B981] dark:text-[#32E6A0] hover:underline whitespace-nowrap cursor-pointer"
            >
              See all
            </button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#8998A8] py-4 text-center">
            No matching transactions yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0]'
                        : 'bg-[#FF647C]/15 text-[#FF647C]'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-[#F5F7FA] truncate">
                      {tx.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#8998A8] truncate">
                      {tx.category} · {tx.date} · {tx.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-semibold font-mono-num ${
                      tx.type === 'income'
                        ? 'text-[#10B981] dark:text-[#32E6A0]'
                        : 'text-slate-900 dark:text-[#F5F7FA]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatAmount(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    aria-label={`Edit ${tx.description}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#7189FF] hover:bg-[#7189FF]/10 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeTransaction(tx.id)}
                    aria-label={`Delete ${tx.description}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#FF647C] hover:bg-[#FF647C]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
