import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Flame, ShieldAlert, TrendingUp, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  buildCategoryBreakdown,
  buildStatisticSeries,
  computeSummaryMetrics,
} from '../lib/analyticsEngine';
import { CATEGORY_COLORS, type AnalyticsPeriod } from '../types/finance';

export const AnalyticsView: React.FC = () => {
  const { profile, transactions, currency, exchangeRate, formatAmount } = useFinance();
  const [period, setPeriod] = useState<AnalyticsPeriod>('monthly');

  const summary = useMemo(
    () => computeSummaryMetrics(transactions, profile.baseBalance, profile.monthlyBudget),
    [transactions, profile.baseBalance, profile.monthlyBudget],
  );

  const series = useMemo(
    () =>
      buildStatisticSeries(
        transactions,
        period,
        profile.baseBalance,
        currency,
        exchangeRate.idrPerMyr,
      ),
    [transactions, period, profile.baseBalance, currency, exchangeRate.idrPerMyr],
  );

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(transactions, period, currency, exchangeRate.idrPerMyr),
    [transactions, period, currency, exchangeRate.idrPerMyr],
  );

  const totalPeriodSpendMyr = categoryBreakdown.reduce((s, c) => s + c.rawMyr, 0);

  const formatAxis = (v: number) => {
    if (currency === 'IDR') {
      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
      if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
      return `${v}`;
    }
    if (v >= 1000) return `RM ${(v / 1000).toFixed(1)}k`;
    return `RM ${v.toFixed(0)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Financial Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Real-time breakdown computed directly from your recorded transactions
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-200/80 dark:bg-[#102331]">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all whitespace-nowrap cursor-pointer ${
                period === p
                  ? 'bg-[#32E6A0] text-[#07131C] shadow-sm'
                  : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Automatic Financial Insights Section */}
      <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Automatic Financial Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#8998A8] mt-0.5">
              {summary.summaryText}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              summary.healthStatus === 'Healthy'
                ? 'bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0]'
                : summary.healthStatus === 'Watch'
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-[#FF647C]/15 text-[#FF647C]'
            }`}
          >
            Status: {summary.healthStatus}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 border border-slate-200/60 dark:border-white/[0.05]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8998A8]">
              <span>Top Expense</span>
              <Flame className="w-4 h-4 text-[#FF647C]" />
            </div>
            <p className="mt-2 text-base font-bold text-slate-900 dark:text-[#F5F7FA] truncate">
              {summary.topCategory ? summary.topCategory.name : 'No expenses'}
            </p>
            <p className="mt-1 text-xs font-mono-num text-slate-500 dark:text-[#8998A8]">
              {summary.topCategory
                ? `${formatAmount(summary.topCategory.amount)} (${summary.topCategory.sharePct.toFixed(0)}%)`
                : '—'}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 border border-slate-200/60 dark:border-white/[0.05]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8998A8]">
              <span>Month Spend vs Last Mo</span>
              <TrendingUp className="w-4 h-4 text-[#7189FF]" />
            </div>
            <p className="mt-2 text-base font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
              {formatAmount(summary.currentMonthSpending)}
            </p>
            <p
              className={`mt-1 text-xs font-semibold tabular-nums ${
                summary.spendingChangePct <= 0 ? 'text-[#32E6A0]' : 'text-[#FF647C]'
              }`}
            >
              {summary.spendingChangePct >= 0 ? '+' : ''}
              {summary.spendingChangePct.toFixed(1)}% vs{' '}
              {formatAmount(summary.previousMonthSpending)}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 border border-slate-200/60 dark:border-white/[0.05]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8998A8]">
              <span>Fastest Growing</span>
              <ArrowUpRight className="w-4 h-4 text-amber-400" />
            </div>
            <p className="mt-2 text-base font-bold text-slate-900 dark:text-[#F5F7FA] truncate">
              {summary.fastestGrowingCategory
                ? summary.fastestGrowingCategory.name
                : 'Stable Spending'}
            </p>
            <p className="mt-1 text-xs font-mono-num text-slate-500 dark:text-[#8998A8]">
              {summary.fastestGrowingCategory
                ? `+${formatAmount(summary.fastestGrowingCategory.deltaAmount)} (+${summary.fastestGrowingCategory.deltaPct.toFixed(0)}%)`
                : 'No MoM category spike'}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-4 border border-slate-200/60 dark:border-white/[0.05]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8998A8]">
              <span>Remaining Balance</span>
              <Wallet className="w-4 h-4 text-[#32E6A0]" />
            </div>
            <p className="mt-2 text-base font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
              {formatAmount(summary.remainingBalance)}
            </p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  summary.budgetUsedPct > 90
                    ? 'bg-[#FF647C]'
                    : summary.budgetUsedPct > 70
                      ? 'bg-amber-400'
                      : 'bg-[#32E6A0]'
                }`}
                style={{ width: `${Math.min(100, summary.budgetUsedPct)}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-[#8998A8] tabular-nums">
              {summary.budgetUsedPct.toFixed(0)}% of monthly budget used
            </p>
          </div>
        </div>
      </section>

      {/* Pie Chart + Category Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Expense Distribution
            </h2>
            <span className="text-xs font-mono-num text-slate-500 dark:text-[#8998A8]">
              Total: {formatAmount(totalPeriodSpendMyr)}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-[#8998A8] gap-2">
              <ShieldAlert className="w-8 h-8 opacity-40" />
              <p>No expenses recorded for this {period} window.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-[230px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={CATEGORY_COLORS[entry.name] || '#8998A8'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) =>
                        currency === 'IDR'
                          ? `Rp ${Math.round(Number(val)).toLocaleString('id-ID')}`
                          : `RM ${Number(val).toLocaleString('en-MY', { minimumFractionDigits: 2 })}`
                      }
                      contentStyle={{
                        backgroundColor: '#1B2B3A',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        color: '#F5F7FA',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {categoryBreakdown.map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[cat.name] || '#8998A8' }}
                      />
                      <span className="font-medium text-slate-800 dark:text-[#F5F7FA] truncate">
                        {cat.name}
                      </span>
                    </div>
                    <div className="text-right font-mono-num shrink-0">
                      <span className="font-semibold text-slate-900 dark:text-[#F5F7FA]">
                        {formatAmount(cat.rawMyr)}
                      </span>
                      <span className="ml-1.5 text-slate-400 dark:text-[#8998A8]">
                        ({cat.percentage.toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Balance Progression Line Chart */}
        <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
              Balance Trajectory
            </h2>
            <span className="text-xs text-[#32E6A0] font-medium capitalize">{period}</span>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(137,152,168,0.14)" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8998A8', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={formatAxis} tick={{ fill: '#8998A8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1B2B3A',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F5F7FA',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="balance"
                  name="Balance"
                  stroke="#7189FF"
                  strokeWidth={2.75}
                  dot={{ r: 3, fill: '#7189FF' }}
                  activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#7189FF', strokeWidth: 2.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Income vs Spending Bar Chart */}
      <section className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 sm:p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Income vs Spending Comparison
          </h2>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-[#8998A8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#32E6A0]" /> Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#FF647C]" /> Spending
            </span>
          </div>
        </div>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(137,152,168,0.14)" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8998A8', fontSize: 11 }} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={formatAxis} tick={{ fill: '#8998A8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1B2B3A',
                  borderColor: 'rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  color: '#F5F7FA',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="income" name="Income" fill="#32E6A0" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="spending" name="Spending" fill="#FF647C" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
