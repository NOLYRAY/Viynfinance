import React, { useState } from 'react';
import { X } from 'lucide-react';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import { convertFromDisplayAmount } from '../lib/analyticsEngine';

interface MonthlyPaymentModalProps {
  open: boolean;
  onClose: () => void;
}

export const MonthlyPaymentModal: React.FC<MonthlyPaymentModalProps> = ({ open, onClose }) => {
  const { addMonthlyPayment, currency, exchangeRate } = useFinance();
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dueDay, setDueDay] = useState('15');
  const [category, setCategory] = useState<ExpenseCategory>('Bills');
  const [iconKey, setIconKey] = useState('zap');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const ordinalSuffix = (day: number): string => {
    if (day > 3 && day < 21) return `${day}th`;
    switch (day % 10) {
      case 1:
        return `${day}st`;
      case 2:
        return `${day}nd`;
      case 3:
        return `${day}rd`;
      default:
        return `${day}th`;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amtDisplay = Number(amountInput);
    const dayNum = Math.min(31, Math.max(1, Number(dueDay) || 15));
    if (!title.trim() || !Number.isFinite(amtDisplay) || amtDisplay <= 0) return;

    setSubmitting(true);
    try {
      await addMonthlyPayment({
        title: title.trim().slice(0, 80),
        amount: convertFromDisplayAmount(amtDisplay, currency, exchangeRate.idrPerMyr),
        dueDay: dayNum,
        dueDateLabel: `Pay before ${ordinalSuffix(dayNum)}`,
        category,
        iconKey,
        isPaid: false,
        lastPaidMonth: '',
      });
      setTitle('');
      setAmountInput('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mp-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 id="mp-modal-title" className="text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Add Monthly Payment
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 dark:text-[#8998A8] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
              Bill / Subscription Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fiber Internet"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Amount ({currency === 'IDR' ? 'Rp / IDR' : 'RM / MYR'})
              </label>
              <input
                type="number"
                step={currency === 'IDR' ? '1000' : '0.01'}
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder={currency === 'IDR' ? '350000' : '29.99'}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              />
              {Number(amountInput) > 0 && (
                <p className="mt-1 text-[11px] font-mono-num text-slate-500 dark:text-[#8998A8]">
                  {currency === 'IDR'
                    ? `≈ RM ${(Number(amountInput) / exchangeRate.idrPerMyr).toFixed(2)}`
                    : `≈ Rp ${Math.round(Number(amountInput) * exchangeRate.idrPerMyr).toLocaleString('id-ID')}`}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Due Day (1–31)
              </label>
              <input
                type="number"
                min={1}
                max={31}
                required
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Icon Style
              </label>
              <select
                value={iconKey}
                onChange={(e) => setIconKey(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              >
                <option value="zap">Electricity / Utility</option>
                <option value="wifi">Internet / Wi-Fi</option>
                <option value="tv">Streaming / Media</option>
                <option value="cloud">Cloud / Software</option>
                <option value="shield">Insurance / Health</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-[#8998A8] hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] font-semibold text-sm hover:brightness-105 transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
