import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
} from '../types/finance';
import { useFinance } from '../context/FinanceContext';
import { convertFromDisplayAmount, convertToDisplayAmount } from '../lib/analyticsEngine';
import { formatIsoDate } from '../lib/demoData';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTx?: Transaction | null;
  defaultType?: TransactionType;
  defaultDate?: string;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  editingTx,
  defaultType = 'expense',
  defaultDate,
}) => {
  const { addTransaction, editTransaction, currency, exchangeRate, formatAmount, profile } =
    useFinance();
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(defaultDate || formatIsoDate(new Date()));
  const [paymentMethod, setPaymentMethod] = useState(`Visa •••• ${profile.cardLast4}`);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setType(editingTx.type);
      setAmountInput(
        String(convertToDisplayAmount(editingTx.amount, currency, exchangeRate.idrPerMyr)),
      );
      setCategory(editingTx.category);
      setDescription(editingTx.description);
      setDate(editingTx.date);
      setPaymentMethod(editingTx.paymentMethod);
    } else {
      setType(defaultType);
      setAmountInput('');
      setCategory(defaultType === 'income' ? 'Salary' : 'Food');
      setDescription('');
      setDate(defaultDate || formatIsoDate(new Date()));
      setPaymentMethod(`Visa •••• ${profile.cardLast4}`);
    }
  }, [open, editingTx, defaultType, defaultDate, currency, exchangeRate.idrPerMyr, profile.cardLast4]);

  if (!open) return null;

  const availableCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (next: TransactionType) => {
    setType(next);
    setCategory(next === 'income' ? 'Salary' : 'Food');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedDisplay = Number(amountInput);
    if (!Number.isFinite(parsedDisplay) || parsedDisplay <= 0) {
      setError('Please enter an amount greater than zero.');
      return;
    }
    if (!description.trim()) {
      setError('Please enter a short description.');
      return;
    }

    const amountMyr = convertFromDisplayAmount(parsedDisplay, currency, exchangeRate.idrPerMyr);
    if (amountMyr <= 0) {
      setError('Amount is too small.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount: amountMyr,
        category,
        description: description.trim().slice(0, 160),
        date,
        paymentMethod: paymentMethod.trim().slice(0, 40) || `Visa •••• ${profile.cardLast4}`,
      };
      if (editingTx) {
        await editTransaction(editingTx.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
            {editingTx ? 'Edit Transaction' : 'New Transaction'}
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

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#07131C] mb-4">
          <button
            type="button"
            onClick={() => handleTypeSwitch('expense')}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              type === 'expense'
                ? 'bg-[#FF647C] text-white'
                : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch('income')}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              type === 'income'
                ? 'bg-[#32E6A0] text-[#07131C]'
                : 'text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Income
          </button>
        </div>

        {error && (
          <p className="mb-3 text-xs text-[#FF647C] bg-[#FF647C]/10 border border-[#FF647C]/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8]">
                Amount ({currency === 'IDR' ? 'Rp / IDR' : 'RM / MYR'})
              </label>
              <span className="text-[11px] font-mono-num text-slate-500 dark:text-[#8998A8]">
                1 RM = Rp {Math.round(exchangeRate.idrPerMyr).toLocaleString('id-ID')}
              </span>
            </div>
            <input
              type="number"
              step={currency === 'IDR' ? '1000' : '0.01'}
              min="0.01"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={currency === 'IDR' ? '50000' : '12.50'}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-base font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
            {Number(amountInput) > 0 && (
              <p className="mt-1.5 text-[11px] font-mono-num text-slate-500 dark:text-[#8998A8]">
                {currency === 'IDR'
                  ? `≈ RM ${(Number(amountInput) / exchangeRate.idrPerMyr).toFixed(2)} MYR`
                  : `≈ ${formatAmount(Number(amountInput) * 1)} · Rp ${Math.round(
                      Number(amountInput) * exchangeRate.idrPerMyr,
                    ).toLocaleString('id-ID')}`}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
              Description
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Artisan coffee & lunch"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
            >
              <option value={`Visa •••• ${profile.cardLast4}`}>{`Visa •••• ${profile.cardLast4}`}</option>
              <option value="Direct Deposit">Direct Deposit</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="GrabPay">GrabPay</option>
              <option value="Tokopedia">Tokopedia</option>
              <option value="Cash">Cash</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              {submitting ? 'Saving...' : editingTx ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
