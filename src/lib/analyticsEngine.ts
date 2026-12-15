import {
  EXPENSE_CATEGORIES,
  type AnalyticsPeriod,
  type AutomaticInsight,
  type CurrencyCode,
  type TimeFilter,
  type Transaction,
} from '../types/finance';
import { DEFAULT_IDR_PER_MYR } from './fxService';

export function formatMoney(
  amountMyr: number,
  currency: CurrencyCode = 'IDR',
  idrPerMyr: number = DEFAULT_IDR_PER_MYR,
  compact = false,
): string {
  const val = currency === 'IDR' ? amountMyr * idrPerMyr : amountMyr;

  if (currency === 'IDR') {
    if (compact) {
      if (Math.abs(val) >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(1)}M`;
      if (Math.abs(val) >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)}jt`;
      if (Math.abs(val) >= 1_000) return `Rp ${(val / 1_000).toFixed(0)}rb`;
    }
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  }

  // MYR (Malaysian Ringgit)
  if (compact && Math.abs(val) >= 1000) {
    return `RM ${(val / 1000).toFixed(1)}k`;
  }
  const formatted = new Intl.NumberFormat('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
  return `RM ${formatted}`;
}

export function convertToDisplayAmount(
  amountMyr: number,
  currency: CurrencyCode,
  idrPerMyr: number = DEFAULT_IDR_PER_MYR,
): number {
  return currency === 'IDR'
    ? Math.round(amountMyr * idrPerMyr)
    : Number(amountMyr.toFixed(2));
}

export function convertFromDisplayAmount(
  displayAmount: number,
  currency: CurrencyCode,
  idrPerMyr: number = DEFAULT_IDR_PER_MYR,
): number {
  const safeRate = idrPerMyr > 0 ? idrPerMyr : DEFAULT_IDR_PER_MYR;
  return currency === 'IDR'
    ? Number((displayAmount / safeRate).toFixed(4))
    : Number(displayAmount.toFixed(2));
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function getCurrentAndPrevMonthKeys(): { currentKey: string; prevKey: string } {
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  return { currentKey, prevKey };
}

export function computeSummaryMetrics(
  transactions: Transaction[],
  baseBalance: number,
  monthlyBudget: number,
): AutomaticInsight & {
  totalBalance: number;
  balanceChangePct: number;
} {
  const { currentKey, prevKey } = getCurrentAndPrevMonthKeys();

  let totalIncomeAll = 0;
  let totalExpenseAll = 0;
  let currentMonthIncome = 0;
  let previousMonthIncome = 0;
  let currentMonthSpending = 0;
  let previousMonthSpending = 0;

  const currentCatSpend: Record<string, number> = {};
  const prevCatSpend: Record<string, number> = {};

  for (const tx of transactions) {
    const mk = getMonthKey(tx.date);
    if (tx.type === 'income') {
      totalIncomeAll += tx.amount;
      if (mk === currentKey) currentMonthIncome += tx.amount;
      if (mk === prevKey) previousMonthIncome += tx.amount;
    } else {
      totalExpenseAll += tx.amount;
      if (mk === currentKey) {
        currentMonthSpending += tx.amount;
        currentCatSpend[tx.category] = (currentCatSpend[tx.category] || 0) + tx.amount;
      }
      if (mk === prevKey) {
        previousMonthSpending += tx.amount;
        prevCatSpend[tx.category] = (prevCatSpend[tx.category] || 0) + tx.amount;
      }
    }
  }

  const totalBalance = baseBalance + totalIncomeAll - totalExpenseAll;
  const currentNet = currentMonthIncome - currentMonthSpending;
  const previousBalance = totalBalance - currentNet;
  const balanceChangePct =
    previousBalance !== 0 ? ((totalBalance - previousBalance) / Math.abs(previousBalance)) * 100 : 0;

  const incomeChangePct =
    previousMonthIncome > 0
      ? ((currentMonthIncome - previousMonthIncome) / previousMonthIncome) * 100
      : currentMonthIncome > 0
        ? 100
        : 0;

  const spendingChangePct =
    previousMonthSpending > 0
      ? ((currentMonthSpending - previousMonthSpending) / previousMonthSpending) * 100
      : currentMonthSpending > 0
        ? 100
        : 0;

  const categorySource = Object.keys(currentCatSpend).length > 0 ? currentCatSpend : {};
  if (Object.keys(categorySource).length === 0) {
    for (const tx of transactions) {
      if (tx.type === 'expense') {
        categorySource[tx.category] = (categorySource[tx.category] || 0) + tx.amount;
      }
    }
  }

  const sortedCats = Object.entries(categorySource).sort((a, b) => b[1] - a[1]);
  const totalCatSpend = sortedCats.reduce((acc, [, v]) => acc + v, 0);
  const topCategory =
    sortedCats.length > 0
      ? {
          name: sortedCats[0][0],
          amount: sortedCats[0][1],
          sharePct: totalCatSpend > 0 ? (sortedCats[0][1] / totalCatSpend) * 100 : 0,
        }
      : null;

  let fastestGrowingCategory: AutomaticInsight['fastestGrowingCategory'] = null;
  for (const cat of EXPENSE_CATEGORIES) {
    const curr = currentCatSpend[cat] || 0;
    const prev = prevCatSpend[cat] || 0;
    const delta = curr - prev;
    if (delta > 0 && (!fastestGrowingCategory || delta > fastestGrowingCategory.deltaAmount)) {
      const pct = prev > 0 ? (delta / prev) * 100 : 100;
      fastestGrowingCategory = { name: cat, deltaAmount: delta, deltaPct: pct };
    }
  }

  const savingsRatePct =
    currentMonthIncome > 0
      ? Math.max(-100, ((currentMonthIncome - currentMonthSpending) / currentMonthIncome) * 100)
      : 0;
  const budgetUsedPct = monthlyBudget > 0 ? (currentMonthSpending / monthlyBudget) * 100 : 0;

  let healthStatus: 'Healthy' | 'Watch' | 'Alert' = 'Healthy';
  if (currentMonthSpending > currentMonthIncome && currentMonthIncome > 0) {
    healthStatus = 'Alert';
  } else if (budgetUsedPct >= 85 || spendingChangePct > 20) {
    healthStatus = 'Watch';
  }

  let summaryText = 'Add your income and expense entries to unlock live financial insights.';
  if (transactions.length > 0) {
    const netDiff = currentMonthIncome - currentMonthSpending;
    const spendTrend =
      spendingChangePct >= 0
        ? `up ${Math.abs(spendingChangePct).toFixed(1)}%`
        : `down ${Math.abs(spendingChangePct).toFixed(1)}%`;
    const topLabel = topCategory ? `${topCategory.name} (${topCategory.sharePct.toFixed(0)}% of spend)` : 'varied categories';
    summaryText =
      netDiff >= 0
        ? `You are maintaining a positive monthly surplus with a ${savingsRatePct.toFixed(0)}% savings rate. Spending is ${spendTrend} vs last month, led by ${topLabel}.`
        : `Monthly expenses currently exceed income. Spending is ${spendTrend} compared to last month, with ${topLabel} representing your largest outflow.`;
  }

  return {
    totalBalance,
    balanceChangePct,
    topCategory,
    currentMonthSpending,
    previousMonthSpending,
    spendingChangePct,
    currentMonthIncome,
    previousMonthIncome,
    incomeChangePct,
    fastestGrowingCategory,
    remainingBalance: totalBalance,
    savingsRatePct,
    budgetUsedPct,
    healthStatus,
    summaryText,
  };
}

export interface ChartPoint {
  label: string;
  spending: number;
  income: number;
  balance: number;
}

export function buildStatisticSeries(
  transactions: Transaction[],
  filter: TimeFilter | AnalyticsPeriod,
  baseBalance: number,
  currency: CurrencyCode,
  idrPerMyr: number,
): ChartPoint[] {
  const now = new Date();

  if (filter === 'daily' || filter === 'weekly') {
    const points: ChartPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now);
      dt.setDate(dt.getDate() - i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const label =
        filter === 'daily'
          ? dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
          : `${dt.getDate()} ${dt.toLocaleDateString('en-US', { month: 'short' })}`;
      const dayTx = transactions.filter((t) => t.date === iso);
      const income = dayTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const spending = dayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const balAtDate = computeBalanceUpTo(transactions, baseBalance, iso);
      points.push({
        label,
        income: convertToDisplayAmount(income, currency, idrPerMyr),
        spending: convertToDisplayAmount(spending, currency, idrPerMyr),
        balance: convertToDisplayAmount(balAtDate, currency, idrPerMyr),
      });
    }
    return points;
  }

  const monthsCount = filter === 'monthly' ? 6 : 12;
  const points: ChartPoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const endOfMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0);
    const endIso = `${endOfMonth.getFullYear()}-${String(endOfMonth.getMonth() + 1).padStart(2, '0')}-${String(endOfMonth.getDate()).padStart(2, '0')}`;
    const label = dt.toLocaleDateString('en-US', { month: 'short' });
    const monthTx = transactions.filter((t) => t.date.startsWith(mk));
    const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const spending = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balAtDate = computeBalanceUpTo(transactions, baseBalance, endIso);
    points.push({
      label,
      income: convertToDisplayAmount(income, currency, idrPerMyr),
      spending: convertToDisplayAmount(spending, currency, idrPerMyr),
      balance: convertToDisplayAmount(balAtDate, currency, idrPerMyr),
    });
  }
  return points;
}

function computeBalanceUpTo(transactions: Transaction[], baseBalance: number, endIso: string): number {
  let bal = baseBalance;
  for (const tx of transactions) {
    if (tx.date <= endIso) {
      bal += tx.type === 'income' ? tx.amount : -tx.amount;
    }
  }
  return bal;
}

export function buildCategoryBreakdown(
  transactions: Transaction[],
  period: AnalyticsPeriod,
  currency: CurrencyCode,
  idrPerMyr: number,
): { name: string; value: number; rawMyr: number; percentage: number }[] {
  const now = new Date();
  const filtered = transactions.filter((tx) => {
    if (tx.type !== 'expense') return false;
    const txDate = new Date(`${tx.date}T00:00:00`);
    const diffDays = (now.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24);
    if (period === 'daily') return diffDays <= 1.5;
    if (period === 'weekly') return diffDays <= 7.5;
    if (period === 'monthly') {
      const mk = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      return tx.date.startsWith(mk);
    }
    return diffDays <= 366;
  });

  const map: Record<string, number> = {};
  for (const cat of EXPENSE_CATEGORIES) map[cat] = 0;

  for (const tx of filtered) {
    const key = EXPENSE_CATEGORIES.includes(tx.category as (typeof EXPENSE_CATEGORIES)[number])
      ? tx.category
      : 'Others';
    map[key] = (map[key] || 0) + tx.amount;
  }

  const totalMyr = Object.values(map).reduce((s, v) => s + v, 0);
  return Object.entries(map)
    .filter(([, rawMyr]) => rawMyr > 0)
    .map(([name, rawMyr]) => ({
      name,
      rawMyr,
      value: convertToDisplayAmount(rawMyr, currency, idrPerMyr),
      percentage: totalMyr > 0 ? (rawMyr / totalMyr) * 100 : 0,
    }))
    .sort((a, b) => b.rawMyr - a.rawMyr);
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  currency: CurrencyCode,
  idrPerMyr: number,
): void {
  const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'Payment Method', `Amount (${currency})`];
  const rows = transactions.map((tx) => [
    tx.id,
    tx.date,
    tx.type,
    tx.category,
    `"${tx.description.replace(/"/g, '""')}"`,
    `"${tx.paymentMethod.replace(/"/g, '""')}"`,
    String(convertToDisplayAmount(tx.amount, currency, idrPerMyr)),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `wiyn-finance-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
