import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CreditCard, Plus } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatIsoDate } from '../lib/demoData';

interface CalendarViewProps {
  onAddTxOnDate: (isoDate: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ onAddTxOnDate }) => {
  const { transactions, monthlyPayments, formatAmount } = useFinance();
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedIso, setSelectedIso] = useState(() => formatIsoDate(new Date()));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();

  const monthLabel = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const daySummaries = useMemo(() => {
    const map: Record<string, { income: number; expense: number }> = {};
    for (const tx of transactions) {
      if (!map[tx.date]) map[tx.date] = { income: 0, expense: 0 };
      if (tx.type === 'income') map[tx.date].income += tx.amount;
      else map[tx.date].expense += tx.amount;
    }
    return map;
  }, [transactions]);

  const selectedDayNum = Number(selectedIso.slice(8, 10));
  const selectedDayTransactions = transactions.filter((t) => t.date === selectedIso);
  const selectedDayBills = monthlyPayments.filter((mp) => mp.dueDay === selectedDayNum);
  const selectedTotals = daySummaries[selectedIso] || { income: 0, expense: 0 };

  const shiftMonth = (delta: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Financial Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Inspect daily income, daily spending, and upcoming bill schedules
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#17232F] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-semibold text-slate-900 dark:text-[#F5F7FA] min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#17232F] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Grid */}
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-5 shadow-lg">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 dark:text-[#8998A8] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[68px] sm:min-h-[82px]" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const stats = daySummaries[iso];
              const dueBills = monthlyPayments.filter((m) => m.dueDay === dayNum);
              const isSelected = selectedIso === iso;
              const isToday = iso === formatIsoDate(new Date());

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedIso(iso)}
                  className={`min-h-[68px] sm:min-h-[82px] rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between text-left transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-[#32E6A0]/15 border-[#32E6A0]'
                      : 'bg-slate-50/70 dark:bg-[#102331]/70 border-transparent hover:border-slate-300 dark:hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded-md bg-[#32E6A0] text-[#07131C]'
                          : 'text-slate-700 dark:text-[#F5F7FA]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {dueBills.length > 0 && (
                      <CreditCard className="w-3 h-3 text-[#7189FF]" />
                    )}
                  </div>

                  <div className="space-y-0.5 w-full overflow-hidden">
                    {stats && stats.income > 0 && (
                      <p className="text-[10px] font-mono-num text-[#10B981] dark:text-[#32E6A0] truncate">
                        +{formatAmount(stats.income, true)}
                      </p>
                    )}
                    {stats && stats.expense > 0 && (
                      <p className="text-[10px] font-mono-num text-[#FF647C] truncate">
                        -{formatAmount(stats.expense, true)}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Activity Inspector */}
        <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-[#8998A8]">Selected Date</p>
              <h2 className="text-base font-bold text-slate-900 dark:text-[#F5F7FA] font-mono-num">
                {selectedIso}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onAddTxOnDate(selectedIso)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-3">
              <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">Daily Income</p>
              <p className="mt-1 text-sm font-bold font-mono-num text-[#10B981] dark:text-[#32E6A0]">
                +{formatAmount(selectedTotals.income)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-[#102331] p-3">
              <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">Daily Expense</p>
              <p className="mt-1 text-sm font-bold font-mono-num text-[#FF647C]">
                -{formatAmount(selectedTotals.expense)}
              </p>
            </div>
          </div>

          {selectedDayBills.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#7189FF]">Scheduled Bills Due</p>
              {selectedDayBills.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl bg-[#7189FF]/10 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-900 dark:text-[#F5F7FA]">{b.title}</span>
                  <span className="font-mono-num font-semibold text-[#7189FF]">
                    {formatAmount(b.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-700 dark:text-[#F5F7FA]">
              Transactions ({selectedDayTransactions.length})
            </p>
            {selectedDayTransactions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#8998A8] py-4 text-center">
                No transactions logged on this date.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {selectedDayTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#102331] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-medium text-slate-900 dark:text-[#F5F7FA] truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                        {tx.category}
                      </p>
                    </div>
                    <span
                      className={`font-mono-num font-semibold shrink-0 ${
                        tx.type === 'income'
                          ? 'text-[#10B981] dark:text-[#32E6A0]'
                          : 'text-[#FF647C]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatAmount(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
