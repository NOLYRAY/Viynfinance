import React, { useState } from 'react';
import { ChevronRight, Eye, EyeOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatMoney } from '../lib/analyticsEngine';

interface BalanceCardProps {
  totalBalanceMyr: number;
  balanceChangePct: number;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({
  totalBalanceMyr,
  balanceChangePct,
}) => {
  const { profile, currency, exchangeRate, formatAmount, refreshExchangeRate } = useFinance();
  const [showDetails, setShowDetails] = useState(false);
  const [maskNumber, setMaskNumber] = useState(true);

  const positive = balanceChangePct >= 0;
  const altCurrency = currency === 'IDR' ? 'MYR' : 'IDR';
  const altDisplay = formatMoney(totalBalanceMyr, altCurrency, exchangeRate.idrPerMyr);
  const formattedRate = Math.round(exchangeRate.idrPerMyr).toLocaleString('id-ID');

  return (
    <div className="relative overflow-hidden rounded-3xl p-5 sm:p-6 text-white shadow-xl bg-gradient-to-br from-[#3C8E69] via-[#1B5746] to-[#0D2824] border border-emerald-300/15">
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
        viewBox="0 0 400 220"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M-30 160 C 90 120, 180 210, 420 70"
          stroke="url(#cardCurve1)"
          strokeWidth="1.5"
        />
        <path
          d="M-20 40 C 120 140, 260 20, 430 150"
          stroke="url(#cardCurve2)"
          strokeWidth="1.5"
        />
        <circle cx="330" cy="40" r="95" fill="url(#cardGlow)" opacity="0.45" />
        <defs>
          <linearGradient id="cardCurve1" x1="0" y1="0" x2="400" y2="200" gradientUnits="userSpaceOnUse">
            <stop stopColor="#32E6A0" stopOpacity="0" />
            <stop offset="0.5" stopColor="#A7F3D0" stopOpacity="0.65" />
            <stop offset="1" stopColor="#32E6A0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="cardCurve2" x1="0" y1="40" x2="400" y2="160" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="0.5" stopColor="#6EE7B7" stopOpacity="0.45" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="cardGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(330 40) rotate(90) scale(95)">
            <stop stopColor="#32E6A0" />
            <stop offset="1" stopColor="#32E6A0" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>

      {!showDetails ? (
        <div className="relative z-10 flex flex-col justify-between min-h-[154px]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-100/80">Card balance</p>
              <p className="mt-1 text-xl sm:text-2xl font-bold tracking-tight font-mono-num truncate">
                {formatAmount(totalBalanceMyr)}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-emerald-100/85 tabular-nums">
                <span>≈ {altDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {positive ? '+' : ''}
                  {balanceChangePct.toFixed(1)}% vs last mo
                </span>
              </div>
            </div>

            <div className="w-10 h-7 rounded-md bg-gradient-to-br from-slate-200/80 to-slate-400/60 border border-white/30 p-1 grid grid-cols-3 gap-0.5 shadow-inner shrink-0" aria-hidden="true">
              <div className="border-r border-b border-slate-600/30 rounded-tl-xs" />
              <div className="border-r border-b border-slate-600/30" />
              <div className="border-b border-slate-600/30 rounded-tr-xs" />
              <div className="border-r border-slate-600/30" />
              <div className="border-r border-slate-600/30" />
              <div />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs font-medium text-emerald-50/90 font-mono-num min-w-0">
              <span className="font-sans font-semibold tracking-wide">Visa</span>
              <span>•••• {profile.cardLast4}</span>
              <button
                type="button"
                onClick={() => void refreshExchangeRate()}
                title="Refresh live MYR/IDR rate"
                className="hidden sm:inline-flex items-center gap-1 text-[10px] text-emerald-100/80 hover:text-white cursor-pointer"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${exchangeRate.loading ? 'animate-spin' : ''}`} />
                <span>1 RM = Rp {formattedRate}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-mono-num text-emerald-50/90">{profile.cardExpiry}</span>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                aria-label="Show dummy card account details"
                title="View Virtual Account Info"
                className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col justify-between min-h-[154px]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-100">
              <ShieldCheck className="w-4 h-4 text-[#32E6A0]" />
              <span>Demo Virtual Account</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMaskNumber((m) => !m)}
                aria-label={maskNumber ? 'Reveal dummy account number' : 'Hide dummy account number'}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                {maskNumber ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label="Back to balance view"
                className="px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-[11px] font-medium transition-colors cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>

          <div className="my-3 space-y-1.5">
            <p className="text-[11px] text-emerald-100/75">Virtual Card Number (Demo)</p>
            <p className="text-sm font-mono-num tracking-wider font-semibold">
              {maskNumber
                ? `4532 •••• •••• ${profile.cardLast4}`
                : `4532 8910 4421 ${profile.cardLast4}`}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-emerald-50/90">
            <div>
              <span className="block text-[10px] text-emerald-100/70">Holder</span>
              <span className="font-semibold tracking-wide">{profile.cardHolder}</span>
            </div>
            <div>
              <span className="block text-[10px] text-emerald-100/70">Routing / VA</span>
              <span className="font-mono-num font-medium">8801-{profile.cardLast4}</span>
            </div>
            <div>
              <span className="block text-[10px] text-emerald-100/70">Expires</span>
              <span className="font-mono-num font-medium">{profile.cardExpiry}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
