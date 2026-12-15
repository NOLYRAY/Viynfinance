import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { exportTransactionsToCSV } from '../lib/analyticsEngine';
import { ALL_CATEGORIES, type Transaction, type TransactionType } from '../types/finance';

interface TransactionsViewProps {
  globalSearch: string;
  onAddNew: (type?: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  globalSearch,
  onAddNew,
  onEdit,
}) => {
  const { profile, transactions, currency, exchangeRate, formatAmount, removeTransaction, resetHistoryToZero } =
    useFinance();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const combinedQuery = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (combinedQuery) {
        const match =
          tx.description.toLowerCase().includes(combinedQuery) ||
          tx.category.toLowerCase().includes(combinedQuery) ||
          tx.paymentMethod.toLowerCase().includes(combinedQuery);
        if (!match) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, dateFrom, dateTo, combinedQuery]);

  const totalIncome = filtered
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = filtered
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Transactions
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Record, edit, filter, and export your complete financial ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {(transactions.length > 0 || profile.baseBalance !== 0) &&
            (confirmClear ? (
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FF647C]/10 border border-[#FF647C]/30 text-xs">
                <span className="font-medium text-[#FF647C]">Reset history ke 0?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false);
                    void resetHistoryToZero(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#FF647C] text-white font-semibold cursor-pointer"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 rounded-lg text-slate-600 dark:text-[#8998A8] hover:underline cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FF647C]/12 text-[#FF647C] border border-[#FF647C]/25 text-xs font-semibold hover:bg-[#FF647C]/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus History (0)</span>
              </button>
            ))}
          <button
            type="button"
            onClick={() => exportTransactionsToCSV(filtered, currency, exchangeRate.idrPerMyr)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onAddNew('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] text-xs font-semibold hover:bg-[#32E6A0]/25 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Income</span>
          </button>
          <button
            type="button"
            onClick={() => onAddNew('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Expense</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Matching Entries</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
            {filtered.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Filtered Income</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-[#10B981] dark:text-[#32E6A0]">
            {totalIncome > 0 ? `+${formatAmount(totalIncome)}` : formatAmount(0)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Filtered Spending</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-[#FF647C]">
            {totalExpense > 0 ? `-${formatAmount(totalExpense)}` : formatAmount(0)}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4 shadow-lg space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 dark:text-[#8998A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, category, or card..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
          >
            <option value="ALL">All Categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#102331]">
            {(['all', 'income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  typeFilter === t
                    ? 'bg-[#32E6A0] text-[#07131C]'
                    : 'text-slate-600 dark:text-[#8998A8]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-[#8998A8]">From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F5F7FA]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-[#8998A8]">To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#102331] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-[#F5F7FA]"
            />
          </div>
          {(dateFrom || dateTo || categoryFilter !== 'ALL' || typeFilter !== 'all' || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('ALL');
                setTypeFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-xs font-semibold text-[#7189FF] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Ledger List */}
      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] overflow-hidden shadow-lg">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-[#8998A8]">
              No transactions match your current filters.
            </p>
            <button
              type="button"
              onClick={() => onAddNew('expense')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Log New Transaction
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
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
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F7FA] truncate">
                      {tx.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#8998A8] truncate">
                      {tx.category} · {tx.date} · {tx.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-sm font-bold font-mono-num ${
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
                    onClick={() => onEdit(tx)}
                    aria-label={`Edit ${tx.description}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#7189FF] hover:bg-[#7189FF]/10 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeTransaction(tx.id)}
                    aria-label={`Delete ${tx.description}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#FF647C] hover:bg-[#FF647C]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
