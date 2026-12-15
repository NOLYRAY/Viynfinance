import React, { useState } from 'react';
import { Calendar, History, PiggyBank, Plus, Trash2, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { convertFromDisplayAmount } from '../lib/analyticsEngine';
import { formatIsoDate, monthsFromNow } from '../lib/demoData';
import type { SavingsGoal } from '../types/finance';

export const SavingsView: React.FC = () => {
  const { savingsGoals, currency, exchangeRate, formatAmount, addSavingsGoal, depositToGoal, removeSavingsGoal } =
    useFinance();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [initialInput, setInitialInput] = useState('0');
  const [deadline, setDeadline] = useState(monthsFromNow(6));
  const [color, setColor] = useState('#32E6A0');
  const [submitting, setSubmitting] = useState(false);

  // Deposit form state
  const [depositInput, setDepositInput] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [depositDate, setDepositDate] = useState(formatIsoDate(new Date()));

  const totalSavedUsd = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTargetUsd = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmt = Number(targetInput);
    const initialAmt = Math.max(0, Number(initialInput) || 0);
    if (!name.trim() || !Number.isFinite(targetAmt) || targetAmt <= 0) return;

    setSubmitting(true);
    try {
      await addSavingsGoal({
        name: name.trim().slice(0, 80),
        targetAmount: convertFromDisplayAmount(targetAmt, currency, exchangeRate.idrPerMyr),
        currentAmount: convertFromDisplayAmount(initialAmt, currency, exchangeRate.idrPerMyr),
        deadline,
        color,
      });
      setName('');
      setTargetInput('');
      setInitialInput('0');
      setShowCreateModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const amt = Number(depositInput);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setSubmitting(true);
    try {
      await depositToGoal(
        depositGoal.id,
        convertFromDisplayAmount(amt, currency, exchangeRate.idrPerMyr),
        depositNote.trim() || 'Manual deposit',
        depositDate,
      );
      setDepositInput('');
      setDepositNote('');
      setDepositGoal(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F5F7FA]">
            Savings Targets
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#8998A8] mt-0.5">
            Track dedicated savings goals, deadlines, and deposit milestones
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Target</span>
        </button>
      </div>

      {/* Overview Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Total Saved</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-[#10B981] dark:text-[#32E6A0]">
            {formatAmount(totalSavedUsd)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Combined Goal Target</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
            {formatAmount(totalTargetUsd)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-4">
          <p className="text-xs text-slate-500 dark:text-[#8998A8]">Overall Progress</p>
          <p className="mt-1 text-xl font-bold font-mono-num text-[#7189FF]">
            {totalTargetUsd > 0 ? `${Math.min(100, (totalSavedUsd / totalTargetUsd) * 100).toFixed(1)}%` : '0%'}
          </p>
        </div>
      </div>

      {savingsGoals.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-10 text-center space-y-3">
          <PiggyBank className="w-10 h-10 mx-auto text-[#32E6A0] opacity-75" />
          <p className="text-sm text-slate-500 dark:text-[#8998A8]">
            You have no active savings targets yet. Create one to start tracking progress.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create First Target
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {savingsGoals.map((goal) => {
            const pct = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const daysLeft = Math.ceil(
              (new Date(`${goal.deadline}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
            );
            const isExpanded = expandedHistoryId === goal.id;

            return (
              <div
                key={goal.id}
                className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-[#F5F7FA]">
                      {goal.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-[#8998A8]">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        Target {goal.deadline} ·{' '}
                        {daysLeft >= 0 ? `${daysLeft} days left` : 'Deadline passed'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeSavingsGoal(goal.id)}
                    aria-label={`Delete ${goal.name}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#FF647C] hover:bg-[#FF647C]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <span className="text-lg font-bold font-mono-num text-slate-900 dark:text-[#F5F7FA]">
                      {formatAmount(goal.currentAmount)}
                    </span>
                    <span className="text-xs font-mono-num text-slate-500 dark:text-[#8998A8]">
                      of {formatAmount(goal.targetAmount)} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#07131C] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: goal.color || '#32E6A0' }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-[#8998A8]">
                    {remaining === 0
                      ? 'Goal reached!'
                      : `${formatAmount(remaining)} remaining to reach target`}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDepositGoal(goal)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Funds</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedHistoryId(isExpanded ? null : goal.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-xs font-medium text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>History ({goal.contributions?.length || 0})</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2">
                    {!goal.contributions || goal.contributions.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-[#8998A8]">
                        No deposits logged yet.
                      </p>
                    ) : (
                      goal.contributions.map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-xs py-1">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-[#F5F7FA]">
                              {c.note || 'Deposit'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">{c.date}</p>
                          </div>
                          <span className="font-semibold font-mono-num text-[#10B981] dark:text-[#32E6A0]">
                            +{formatAmount(c.amount)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Target Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
                Create Savings Target
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 dark:text-[#8998A8] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                  Target Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Emergency Fund"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                    Target Amount ({currency})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step={currency === 'IDR' ? '1000' : '1'}
                    required
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                    Starting Saved ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={currency === 'IDR' ? '1000' : '1'}
                    value={initialInput}
                    onChange={(e) => setInitialInput(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                    Deadline
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                    Accent Color
                  </label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                  >
                    <option value="#32E6A0">Emerald Mint</option>
                    <option value="#7189FF">Electric Indigo</option>
                    <option value="#38BDF8">Cyan Sky</option>
                    <option value="#F59E0B">Amber Gold</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-[#8998A8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] font-semibold text-sm hover:brightness-105 cursor-pointer"
                >
                  {submitting ? 'Creating...' : 'Create Target'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Funds Modal */}
      {depositGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#102331] border border-slate-200 dark:border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F5F7FA]">
                Add Funds to {depositGoal.name}
              </h2>
              <button
                type="button"
                onClick={() => setDepositGoal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 dark:text-[#8998A8] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                  Deposit Amount ({currency})
                </label>
                <input
                  type="number"
                  min="0.01"
                  step={currency === 'IDR' ? '1000' : '0.01'}
                  required
                  value={depositInput}
                  onChange={(e) => setDepositInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-base font-mono-num text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={depositDate}
                  onChange={(e) => setDepositDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-[#8998A8] mb-1.5">
                  Note
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={depositNote}
                  onChange={(e) => setDepositNote(e.target.value)}
                  placeholder="Monthly savings transfer"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#17232F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:border-[#32E6A0]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-[#8998A8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#32E6A0] text-[#07131C] font-semibold text-sm hover:brightness-105 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Confirm Deposit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
