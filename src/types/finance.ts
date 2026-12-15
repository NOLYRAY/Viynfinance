export type ExpenseCategory =
  | 'Food'
  | 'Transportation'
  | 'Shopping'
  | 'Entertainment'
  | 'Education'
  | 'Bills'
  | 'Others';

export type IncomeCategory = 'Salary' | 'Freelance' | 'Investment' | 'Savings' | 'Others';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export type TransactionType = 'income' | 'expense';

export type NavSection =
  | 'overview'
  | 'transactions'
  | 'savings'
  | 'calendar'
  | 'analytics'
  | 'autosync'
  | 'settings'
  | 'privacy';

export type CurrencyCode = 'IDR' | 'MYR';
export type ThemeMode = 'dark' | 'light';
export type TimeFilter = 'weekly' | 'monthly' | 'yearly';
export type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface ExchangeRateState {
  idrPerMyr: number;
  previousIdrPerMyr: number;
  changePct: number;
  lastUpdated: string;
  source: string;
  loading: boolean;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Education',
  'Bills',
  'Others',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Investment',
  'Savings',
  'Others',
];

export const ALL_CATEGORIES: TransactionCategory[] = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Education',
  'Bills',
  'Salary',
  'Freelance',
  'Investment',
  'Savings',
  'Others',
];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#32E6A0',
  Transportation: '#7189FF',
  Shopping: '#F59E0B',
  Entertainment: '#EC4899',
  Education: '#38BDF8',
  Bills: '#FF647C',
  Salary: '#32E6A0',
  Freelance: '#7189FF',
  Investment: '#2DD4BF',
  Savings: '#60A5FA',
  Others: '#8998A8',
};

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  baseBalance: number; // stored in canonical MYR
  cardHolder: string;
  cardLast4: string;
  cardExpiry: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  monthlyBudget: number; // stored in canonical MYR
  connectedServices: string[];
  seededDemo: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number; // stored in canonical MYR
  category: TransactionCategory;
  description: string;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
}

export interface SavingsContribution {
  id: string;
  userId: string;
  goalId: string;
  amount: number; // stored in canonical MYR
  note: string;
  date: string; // YYYY-MM-DD
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number; // stored in canonical MYR
  currentAmount: number; // stored in canonical MYR
  deadline: string; // YYYY-MM-DD
  color: string;
  contributions?: SavingsContribution[];
}

export interface MonthlyPayment {
  id: string;
  userId: string;
  title: string;
  amount: number; // stored in canonical MYR
  dueDay: number;
  dueDateLabel: string;
  category: ExpenseCategory;
  iconKey: string;
  isPaid: boolean;
  lastPaidMonth: string; // YYYY-MM or ''
}

export interface ConnectedMarketplaceService {
  id: string;
  name: string;
  category: string;
  accentColor: string;
  shortCode: string;
}

export interface AutomaticInsight {
  topCategory: { name: string; amount: number; sharePct: number } | null;
  currentMonthSpending: number;
  previousMonthSpending: number;
  spendingChangePct: number;
  currentMonthIncome: number;
  previousMonthIncome: number;
  incomeChangePct: number;
  fastestGrowingCategory: { name: string; deltaAmount: number; deltaPct: number } | null;
  remainingBalance: number;
  savingsRatePct: number;
  budgetUsedPct: number;
  healthStatus: 'Healthy' | 'Watch' | 'Alert';
  summaryText: string;
}

export interface NotificationCaptureEntry {
  id: string;
  rawText: string;
  sourceApp: string;
  type: TransactionType;
  detectedCurrency: CurrencyCode;
  detectedAmount: number;
  amountMyr: number;
  category: TransactionCategory;
  description: string;
  capturedAt: string;
  channel: 'manual-paste' | 'clipboard' | 'share-target' | 'webhook-url';
  transactionId?: string;
}
