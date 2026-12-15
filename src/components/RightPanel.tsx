import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, CreditCard, Plus, Send } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { MARKETPLACE_SERVICES } from '../lib/demoData';
import { computeSummaryMetrics } from '../lib/analyticsEngine';
import { BalanceCard } from './BalanceCard';
import type { NavSection } from '../types/finance';

interface RightPanelProps {
  onOpenNewTx: (defaultType?: 'income' | 'expense') => void;
  onNavigate: (section: NavSection) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({ onOpenNewTx, onNavigate }) => {
  const {
    profile,
    transactions,
    monthlyPayments,
    formatAmount,
    toggleConnectedService,
    togglePayMonthlyBill,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'marketplace' | 'history' | 'payment'>('marketplace');

  const summary = computeSummaryMetrics(
    transactions,
    profile.baseBalance,
    profile.monthlyBudget,
  );

  const recentTx = transactions.slice(0, 4);
  const unpaidBills = monthlyPayments.filter((m) => !m.isPaid).slice(0, 3);

  return (
    <aside className="w-full xl:w-[340px] shrink-0 space-y-5">
      <BalanceCard
        totalBalanceMyr={summary.totalBalance}
        balanceChangePct={summary.balanceChangePct}
      />

      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.07] pb-3 mb-4">
          {(['marketplace', 'history', 'payment'] as const).map((tab) => {
            const label =
              tab === 'marketplace' ? 'Marketplace' : tab === 'history' ? 'History' : 'Payment';
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`relative pb-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-slate-900 dark:text-[#F5F7FA]'
                    : 'text-slate-500 dark:text-[#8998A8] hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[13px] h-[2px] rounded-full bg-[#32E6A0]" />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'marketplace' && (
          <div className="space-y-3">
            {MARKETPLACE_SERVICES.slice(0, 4).map((service) => {
              const isConnected = profile.connectedServices.includes(service.name);
              return (
                <div
                  key={service.id}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: service.accentColor }}
                    >
                      {service.shortCode}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-[#F5F7FA] truncate">
                        {service.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#8998A8] truncate">
                        {service.category}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleConnectedService(service.name)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isConnected
                        ? 'bg-[#7189FF]/20 text-[#556EE6] dark:text-[#A3B3FF] hover:bg-[#7189FF]/30'
                        : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-[#8998A8] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isConnected ? 'Connected' : 'Connect'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-3">
            {recentTx.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#8998A8] py-4 text-center">
                No recent transactions yet.
              </p>
            ) : (
              recentTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 py-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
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
                      <p className="text-xs font-medium text-slate-900 dark:text-[#F5F7FA] truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#8998A8]">
                        {tx.category} · {tx.date}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold font-mono-num shrink-0 ${
                      tx.type === 'income'
                        ? 'text-[#10B981] dark:text-[#32E6A0]'
                        : 'text-slate-900 dark:text-[#F5F7FA]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatAmount(tx.amount)}
                  </span>
                </div>
              ))
            )}
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="w-full pt-2 text-xs font-medium text-[#10B981] dark:text-[#32E6A0] hover:underline text-center cursor-pointer"
            >
              View full ledger
            </button>
          </div>
        )}

        {activeTab === 'payment' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenNewTx('expense')}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#32E6A0] text-[#07131C] text-xs font-semibold hover:brightness-105 transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send / Pay</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenNewTx('income')}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-[#F5F7FA] text-xs font-semibold hover:bg-slate-200 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Deposit</span>
              </button>
            </div>

            <div className="pt-1 space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-[#8998A8]">
                Pending Monthly Bills
              </p>
              {unpaidBills.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-[#10B981] dark:text-[#32E6A0] py-2">
                  <Check className="w-4 h-4" />
                  <span>All scheduled bills are paid this month.</span>
                </div>
              ) : (
                unpaidBills.map((bill) => (
                  <div key={bill.id} className="flex items-center justify-between gap-2 py-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CreditCard className="w-4 h-4 text-[#7189FF] shrink-0" />
                      <span className="text-xs font-medium text-slate-800 dark:text-[#F5F7FA] truncate">
                        {bill.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void togglePayMonthlyBill(bill)}
                      className="px-2.5 py-1 rounded-lg bg-[#32E6A0]/15 text-[#10B981] dark:text-[#32E6A0] text-[11px] font-semibold hover:bg-[#32E6A0]/25 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Pay {formatAmount(bill.amount)}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#17232F] border border-slate-200/80 dark:border-white/[0.06] p-5 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F7FA]">
            Financial Insight
          </p>
          <span
            className={`text-[11px] font-semibold ${
              summary.healthStatus === 'Healthy'
                ? 'text-[#10B981] dark:text-[#32E6A0]'
                : summary.healthStatus === 'Watch'
                  ? 'text-amber-500'
                  : 'text-[#FF647C]'
            }`}
          >
            {summary.healthStatus} · {summary.savingsRatePct.toFixed(0)}% saved
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-[#8998A8] leading-relaxed">
          {summary.summaryText}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="text-xs font-semibold text-[#7189FF] hover:underline cursor-pointer"
        >
          Open full analytics →
        </button>
      </div>
    </aside>
  );
};
