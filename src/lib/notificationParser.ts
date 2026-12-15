import type {
  CurrencyCode,
  TransactionCategory,
  TransactionType,
} from '../types/finance';
import { DEFAULT_IDR_PER_MYR } from './fxService';

export interface ParsedDigitalNotification {
  rawText: string;
  sourceApp: string;
  type: TransactionType;
  detectedCurrency: CurrencyCode;
  detectedAmount: number;
  amountMyr: number;
  category: TransactionCategory;
  description: string;
  confidence: 'high' | 'medium';
}

const SOURCE_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'BCA', regex: /\b(m-?bca|mybca|bca)\b/i },
  { name: 'Mandiri Livin', regex: /\b(livin|mandiri)\b/i },
  { name: 'BRImo', regex: /\b(brimo|bri)\b/i },
  { name: 'BNI Mobile', regex: /\b(wondr|bni)\b/i },
  { name: 'SeaBank', regex: /\bseabank\b/i },
  { name: 'Bank Jago', regex: /\b(bank\s*jago|jago)\b/i },
  { name: 'GoPay', regex: /\b(gopay|gojek)\b/i },
  { name: 'OVO', regex: /\bovo\b/i },
  { name: 'DANA', regex: /\bdana\b/i },
  { name: 'ShopeePay', regex: /\bshopeepay\b/i },
  { name: 'QRIS', regex: /\bqris\b/i },
  { name: 'Maybank MAE', regex: /\b(maybank|mae)\b/i },
  { name: 'CIMB Octo', regex: /\bcimb\b/i },
  { name: "Touch 'n Go", regex: /\b(touch\s*'?\s*n\s*go|tng)\b/i },
];

const INCOME_KEYWORDS = [
  'transfer masuk',
  'uang masuk',
  'dana masuk',
  'saldo masuk',
  'berhasil masuk',
  'diterima',
  'terima transfer',
  'terima dana',
  'menerima',
  'received',
  'credited',
  'credit',
  'cashback',
  'refund',
  'gaji',
  'payroll',
  'dividen',
  'pemasukan',
  'top up berhasil',
  'topup berhasil',
  'top-up berhasil',
  'setoran',
  'deposit',
];

const EXPENSE_KEYWORDS = [
  'pembayaran',
  'bayar',
  'transfer ke',
  'berhasil ke',
  'berhasil dikirim',
  'kirim ke',
  'keluar',
  'uang keluar',
  'debit',
  'debited',
  'spent',
  'paid',
  'payment',
  'purchase',
  'qris',
  'belanja',
  'beli',
  'tarik tunai',
  'tagihan',
  'transaksi berhasil di',
  'sent to',
];

function parseNumericAmount(numStr: string, currency: CurrencyCode, multiplier = 1): number {
  const cleaned = numStr.trim().replace(/\s+/g, '');
  if (!cleaned) return 0;

  if (multiplier > 1) {
    // e.g. "1,5 jt" or "1.5 jt" or "50rb"
    const normalized = cleaned.replace(',', '.');
    const val = Number(normalized);
    return Number.isFinite(val) ? val * multiplier : 0;
  }

  if (currency === 'IDR') {
    // Handle Indonesian formatting: "150.000", "150.000,00", "1,500,000"
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(cleaned)) {
      return Number(cleaned.replace(/\./g, '').replace(',', '.'));
    }
    if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
      return Number(cleaned.replace(/,/g, ''));
    }
    if (/^\d+,\d{1,2}$/.test(cleaned)) {
      return Number(cleaned.replace(',', '.'));
    }
    return Number(cleaned.replace(/\./g, ''));
  }

  // MYR formatting: "45.50", "1,250.50"
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
    return Number(cleaned.replace(/,/g, ''));
  }
  if (/^\d+,\d{1,2}$/.test(cleaned)) {
    return Number(cleaned.replace(',', '.'));
  }
  return Number(cleaned.replace(/,/g, ''));
}

function detectAmountAndCurrency(
  text: string,
  fallbackCurrency: CurrencyCode,
): { amount: number; currency: CurrencyCode } | null {
  // 1. Explicit MYR / RM
  const myrMatch = text.match(/(?:MYR|RM)\s*([0-9][0-9.,]*)/i);
  if (myrMatch) {
    const amount = parseNumericAmount(myrMatch[1], 'MYR');
    if (amount > 0) return { amount, currency: 'MYR' };
  }

  // 2. IDR with shorthand (jt, juta, rb, ribu, k)
  const shorthandMatch = text.match(/(?:Rp\.?|IDR)?\s*([0-9]+(?:[.,][0-9]+)?)\s*(juta|jt|ribu|rb|k)\b/i);
  if (shorthandMatch) {
    const unit = shorthandMatch[2].toLowerCase();
    const mult = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
    const amount = parseNumericAmount(shorthandMatch[1], 'IDR', mult);
    if (amount > 0) return { amount, currency: 'IDR' };
  }

  // 3. Explicit Rp / IDR
  const idrMatch = text.match(/(?:Rp\.?|IDR)\s*([0-9][0-9.,]*)/i);
  if (idrMatch) {
    const amount = parseNumericAmount(idrMatch[1], 'IDR');
    if (amount > 0) return { amount, currency: 'IDR' };
  }

  // 4. Fallback plain number
  const plainMatch = text.match(/\b([0-9][0-9.,]{1,})\b/);
  if (plainMatch) {
    const amount = parseNumericAmount(plainMatch[1], fallbackCurrency);
    if (amount > 0) return { amount, currency: fallbackCurrency };
  }

  return null;
}

function detectType(text: string): { type: TransactionType; confidence: 'high' | 'medium' } {
  const lower = text.toLowerCase();

  // Explicit +/- prefix right before currency or number
  if (/(?:^|\s)\+\s*(?:rp|idr|rm|myr|\d)/i.test(text)) {
    return { type: 'income', confidence: 'high' };
  }
  if (/(?:^|\s)-\s*(?:rp|idr|rm|myr|\d)/i.test(text)) {
    return { type: 'expense', confidence: 'high' };
  }

  let incomeScore = 0;
  let expenseScore = 0;

  for (const kw of INCOME_KEYWORDS) {
    if (lower.includes(kw)) incomeScore += kw.includes(' ') ? 2 : 1;
  }
  for (const kw of EXPENSE_KEYWORDS) {
    if (lower.includes(kw)) expenseScore += kw.includes(' ') ? 2 : 1;
  }

  if (incomeScore > expenseScore) return { type: 'income', confidence: 'high' };
  if (expenseScore > incomeScore) return { type: 'expense', confidence: 'high' };
  return { type: 'expense', confidence: 'medium' };
}

function detectCategory(text: string, type: TransactionType): TransactionCategory {
  const lower = text.toLowerCase();

  if (type === 'income') {
    if (/\b(gaji|salary|payroll)\b/.test(lower)) return 'Salary';
    if (/\b(freelance|project|invoice|honor)\b/.test(lower)) return 'Freelance';
    if (/\b(dividen|bunga|interest|invest|saham|reksadana)\b/.test(lower)) return 'Investment';
    if (/\b(tabungan|saving|celengan)\b/.test(lower)) return 'Savings';
    return 'Others';
  }

  if (/\b(kopi|coffee|starbucks|kenangan|janji\s*jiwa|gofood|grabfood|shopeefood|resto|warung|makan|cafe|kfc|mcd|alfamart|indomaret|supermarket)\b/.test(lower)) {
    return 'Food';
  }
  if (/\b(grab|gojek|goride|gocar|mrt|krl|lrt|transjakarta|tol|parkir|pertamina|shell|bensin|bbm|tiket)\b/.test(lower)) {
    return 'Transportation';
  }
  if (/\b(tokopedia|shopee|blibli|lazada|amazon|mall|uniqlo|belanja|store)\b/.test(lower)) {
    return 'Shopping';
  }
  if (/\b(pln|listrik|pdam|air|indihome|biznet|wifi|internet|pulsa|paket\s*data|bpjs|tagihan|telkom|cicilan)\b/.test(lower)) {
    return 'Bills';
  }
  if (/\b(netflix|spotify|youtube|cgv|xxi|bioskop|steam|game|roblox|mlbb|konser)\b/.test(lower)) {
    return 'Entertainment';
  }
  if (/\b(udemy|coursera|buku|gramedia|kuliah|sekolah|kursus|spp)\b/.test(lower)) {
    return 'Education';
  }
  return 'Others';
}

function detectSourceApp(text: string): string {
  for (const s of SOURCE_PATTERNS) {
    if (s.regex.test(text)) return s.name;
  }
  return 'Digital Notif';
}

function extractDescription(text: string, sourceApp: string, type: TransactionType): string {
  // Try extracting target merchant or sender
  const merchantMatch = text.match(
    /(?:\bdi\b|\bke\b|\bdari\b|\bto\b|\bfrom\b|\bat\b)\s+([A-Za-z0-9][A-Za-z0-9\s.&'-]{2,36}?)(?=\s+(?:sebesar|senilai|rp|idr|rm|myr|berhasil|sukses|pada|tgl|saldo|\d)|[.,!?\n]|$)/i,
  );
  if (merchantMatch && merchantMatch[1]) {
    const label = merchantMatch[1].trim();
    const prefix = type === 'income' ? `${sourceApp} · Dari` : `${sourceApp} ·`;
    return `${prefix} ${label}`.slice(0, 120);
  }

  const singleLine = text.replace(/\s+/g, ' ').trim();
  return singleLine.slice(0, 120);
}

export function parseDigitalNotification(
  rawText: string,
  idrPerMyr: number = DEFAULT_IDR_PER_MYR,
  fallbackCurrency: CurrencyCode = 'IDR',
): ParsedDigitalNotification | null {
  const cleaned = rawText.trim();
  if (!cleaned) return null;

  const detected = detectAmountAndCurrency(cleaned, fallbackCurrency);
  if (!detected || detected.amount <= 0) return null;

  const safeRate = idrPerMyr > 0 ? idrPerMyr : DEFAULT_IDR_PER_MYR;
  const amountMyr =
    detected.currency === 'IDR'
      ? Number((detected.amount / safeRate).toFixed(4))
      : Number(detected.amount.toFixed(2));

  if (amountMyr <= 0) return null;

  const { type, confidence } = detectType(cleaned);
  const sourceApp = detectSourceApp(cleaned);
  const category = detectCategory(cleaned, type);
  const description = extractDescription(cleaned, sourceApp, type);

  return {
    rawText: cleaned,
    sourceApp,
    type,
    detectedCurrency: detected.currency,
    detectedAmount: detected.amount,
    amountMyr,
    category,
    description,
    confidence,
  };
}

export const SAMPLE_DIGITAL_NOTIFICATIONS: {
  label: string;
  type: TransactionType;
  text: string;
}[] = [
  {
    label: 'BCA Transfer Masuk (+)',
    type: 'income',
    text: 'm-BCA: Transfer masuk Rp 1.500.000 dari PT Nusantara Digital berhasil diterima.',
  },
  {
    label: 'QRIS GoPay Bayar (-)',
    type: 'expense',
    text: 'GoPay: Pembayaran QRIS Rp 45.000 di Kopi Kenangan berhasil.',
  },
  {
    label: 'DANA Terima Saldo (+)',
    type: 'income',
    text: 'DANA: Kamu menerima transfer masuk Rp 250.000 dari Budi Santoso.',
  },
  {
    label: 'Mandiri Tagihan Listrik (-)',
    type: 'expense',
    text: "Livin' by Mandiri: Pembayaran tagihan PLN Listrik Rp 320.000 berhasil.",
  },
  {
    label: 'Maybank MAE Bayar RM (-)',
    type: 'expense',
    text: 'Maybank MAE: You paid RM 28.50 via QRIS to GrabFood.',
  },
];
