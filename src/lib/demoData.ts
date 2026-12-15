import type {
  ConnectedMarketplaceService,
  MonthlyPayment,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../types/finance';

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysAgo(n: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - n);
  return formatIsoDate(dt);
}

export function monthsFromNow(n: number): string {
  const dt = new Date();
  dt.setMonth(dt.getMonth() + n);
  return formatIsoDate(dt);
}

export function currentMonthIso(day: number): string {
  const dt = new Date();
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, day), maxDay);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function prevMonthIso(day: number): string {
  const dt = new Date();
  dt.setMonth(dt.getMonth() - 1);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, day), maxDay);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function twoMonthsAgoIso(day: number): string {
  const dt = new Date();
  dt.setMonth(dt.getMonth() - 2);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, day), maxDay);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export const MARKETPLACE_SERVICES: ConnectedMarketplaceService[] = [
  { id: 'tokopedia', name: 'Tokopedia', category: 'E-Commerce', accentColor: '#22C55E', shortCode: 'TK' },
  { id: 'blibli', name: 'Blibli', category: 'Marketplace', accentColor: '#38BDF8', shortCode: 'BL' },
  { id: 'amazon', name: 'Amazon', category: 'Global Retail', accentColor: '#F59E0B', shortCode: 'AM' },
  { id: 'spotify', name: 'Spotify', category: 'Subscription', accentColor: '#32E6A0', shortCode: 'SP' },
  { id: 'grab', name: 'GrabPay', category: 'Mobility', accentColor: '#10B981', shortCode: 'GR' },
];

export const DEFAULT_DEMO_PROFILE: UserProfile = {
  uid: 'demo-user',
  displayName: 'Alex Wijaya',
  email: 'alex.wijaya@wiyn.finance',
  baseBalance: 0,
  cardHolder: 'ALEX WIJAYA',
  cardLast4: '1890',
  cardExpiry: '05/26',
  currency: 'IDR',
  theme: 'dark',
  monthlyBudget: 6500,
  connectedServices: ['Tokopedia', 'Blibli', 'Amazon'],
  seededDemo: false,
};

export function createDemoTransactions(userId = 'demo-user'): Transaction[] {
  return [
    {
      id: 'tx-1',
      userId,
      type: 'income',
      amount: 16500,
      category: 'Salary',
      description: 'Monthly Executive Tech Salary',
      date: currentMonthIso(1),
      paymentMethod: 'Direct Deposit',
    },
    {
      id: 'tx-2',
      userId,
      type: 'income',
      amount: 5000,
      category: 'Freelance',
      description: 'Product Design Architecture Retainer',
      date: currentMonthIso(5),
      paymentMethod: 'Wire Transfer',
    },
    {
      id: 'tx-3',
      userId,
      type: 'expense',
      amount: 1420,
      category: 'Bills',
      description: 'Residence Lease & Utilities Bundle',
      date: currentMonthIso(3),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-4',
      userId,
      type: 'expense',
      amount: 840,
      category: 'Shopping',
      description: 'Tokopedia Workspace Ergonomics',
      date: daysAgo(5),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-5',
      userId,
      type: 'expense',
      amount: 620,
      category: 'Food',
      description: 'Organic Groceries & Dining Out',
      date: daysAgo(4),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-6',
      userId,
      type: 'expense',
      amount: 390,
      category: 'Transportation',
      description: 'EV Charging & Express Commute Pass',
      date: daysAgo(3),
      paymentMethod: 'GrabPay',
    },
    {
      id: 'tx-7',
      userId,
      type: 'expense',
      amount: 52.3,
      category: 'Food',
      description: 'Artisan Coffee & Team Lunch',
      date: daysAgo(2),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-8',
      userId,
      type: 'expense',
      amount: 1180,
      category: 'Education',
      description: 'Cloud Systems Certification & Books',
      date: daysAgo(1),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-9',
      userId,
      type: 'expense',
      amount: 460,
      category: 'Entertainment',
      description: 'Concert Tickets & Streaming Bundle',
      date: daysAgo(1),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-10',
      userId,
      type: 'expense',
      amount: 429.7,
      category: 'Others',
      description: 'Wellness Club & Insurance Co-Pay',
      date: daysAgo(0),
      paymentMethod: 'Visa •••• 1890',
    },
    // Previous month transactions for realistic MoM comparisons
    {
      id: 'tx-11',
      userId,
      type: 'income',
      amount: 15800,
      category: 'Salary',
      description: 'Prior Month Salary Deposit',
      date: prevMonthIso(1),
      paymentMethod: 'Direct Deposit',
    },
    {
      id: 'tx-12',
      userId,
      type: 'income',
      amount: 3396,
      category: 'Investment',
      description: 'Quarterly ETF Dividend Payout',
      date: prevMonthIso(14),
      paymentMethod: 'Brokerage',
    },
    {
      id: 'tx-13',
      userId,
      type: 'expense',
      amount: 1380,
      category: 'Bills',
      description: 'Prior Month Utilities & Rent',
      date: prevMonthIso(4),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-14',
      userId,
      type: 'expense',
      amount: 710,
      category: 'Food',
      description: 'Monthly Dining & Groceries',
      date: prevMonthIso(11),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-15',
      userId,
      type: 'expense',
      amount: 1250,
      category: 'Shopping',
      description: 'Electronics & Apparel',
      date: prevMonthIso(18),
      paymentMethod: 'Amazon',
    },
    {
      id: 'tx-16',
      userId,
      type: 'expense',
      amount: 920,
      category: 'Transportation',
      description: 'Flight Booking & Fuel',
      date: prevMonthIso(22),
      paymentMethod: 'Visa •••• 1890',
    },
    {
      id: 'tx-17',
      userId,
      type: 'expense',
      amount: 732,
      category: 'Entertainment',
      description: 'Weekend Retreat & Cinema',
      date: prevMonthIso(24),
      paymentMethod: 'Visa •••• 1890',
    },
    // Two months ago for Last Year chart continuity
    {
      id: 'tx-18',
      userId,
      type: 'income',
      amount: 17400,
      category: 'Salary',
      description: 'Salary & Consulting Bonus',
      date: twoMonthsAgoIso(2),
      paymentMethod: 'Direct Deposit',
    },
    {
      id: 'tx-19',
      userId,
      type: 'expense',
      amount: 4520,
      category: 'Bills',
      description: 'Living Expenses & Travel',
      date: twoMonthsAgoIso(15),
      paymentMethod: 'Visa •••• 1890',
    },
  ];
}

export function createDemoSavingsGoals(userId = 'demo-user'): {
  goals: SavingsGoal[];
  contributions: Record<string, SavingsContribution[]>;
} {
  const goals: SavingsGoal[] = [
    {
      id: 'goal-1',
      userId,
      name: 'Emergency Reserve Fund',
      targetAmount: 25000,
      currentAmount: 18500,
      deadline: monthsFromNow(8),
      color: '#32E6A0',
    },
    {
      id: 'goal-2',
      userId,
      name: 'Kyoto Autumn Retreat',
      targetAmount: 6500,
      currentAmount: 4250,
      deadline: monthsFromNow(5),
      color: '#7189FF',
    },
    {
      id: 'goal-3',
      userId,
      name: 'Mac Studio Workstation',
      targetAmount: 4200,
      currentAmount: 2940,
      deadline: monthsFromNow(3),
      color: '#38BDF8',
    },
  ];

  const contributions: Record<string, SavingsContribution[]> = {
    'goal-1': [
      { id: 'c-1', userId, goalId: 'goal-1', amount: 2500, note: 'December salary allocation', date: daysAgo(6) },
      { id: 'c-2', userId, goalId: 'goal-1', amount: 1500, note: 'Freelance milestone transfer', date: prevMonthIso(15) },
    ],
    'goal-2': [
      { id: 'c-3', userId, goalId: 'goal-2', amount: 850, note: 'Travel auto-save', date: daysAgo(3) },
    ],
    'goal-3': [
      { id: 'c-4', userId, goalId: 'goal-3', amount: 640, note: 'Side project payout', date: daysAgo(9) },
    ],
  };

  return { goals, contributions };
}

export function createDemoMonthlyPayments(userId = 'demo-user'): MonthlyPayment[] {
  return [
    {
      id: 'mp-1',
      userId,
      title: 'Electricity',
      amount: 20.3,
      dueDay: 8,
      dueDateLabel: 'Pay before 8th',
      category: 'Bills',
      iconKey: 'zap',
      isPaid: false,
      lastPaidMonth: '',
    },
    {
      id: 'mp-2',
      userId,
      title: 'Internet',
      amount: 30.1,
      dueDay: 12,
      dueDateLabel: 'Pay before 12th',
      category: 'Bills',
      iconKey: 'wifi',
      isPaid: false,
      lastPaidMonth: '',
    },
    {
      id: 'mp-3',
      userId,
      title: 'Netflix',
      amount: 19.99,
      dueDay: 18,
      dueDateLabel: 'Pay before 18th',
      category: 'Entertainment',
      iconKey: 'tv',
      isPaid: false,
      lastPaidMonth: '',
    },
    {
      id: 'mp-4',
      userId,
      title: 'Cloud Storage',
      amount: 9.99,
      dueDay: 24,
      dueDateLabel: 'Pay before 24th',
      category: 'Others',
      iconKey: 'cloud',
      isPaid: true,
      lastPaidMonth: formatIsoDate(new Date()).slice(0, 7),
    },
  ];
}
