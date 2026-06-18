export type TransactionType = 'income' | 'expense' | 'transfer' | 'savings';

export interface User {
  id: string;
  name: string;
  email: string;
  username?: string;
  photoURL?: string;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  name: string;
  type: string; // 'cash' | 'bank' | 'credit' | 'wallet'
  initialBalance: number;
  currentBalance: number;
  icon: string;
  color: string;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: 'income' | 'expense' | 'savings';
  parentId?: string; // For subcategories
  icon: string;
  color: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  walletId: string; // Source wallet (or main wallet)
  toWalletId?: string; // Destination wallet for transfer
  categoryId?: string; // Nullable for transfers
  transactionDate: string; // YYYY-MM-DD
  time?: string; // HH:MM
  note?: string;
  receiptImage?: string; // base64 or URL
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId?: string; // If undefined/null, it's the global monthly budget
  month: number; // 1 - 12
  year: number;
  amount: number;
  createdAt: string;
}

export interface SavingGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  icon: string;
  image?: string; // base64 or URL
  note?: string;
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  userId: string;
  type: 'income' | 'expense' | 'savings' | 'transfer';
  amount: number;
  walletId: string;
  toWalletId?: string; // For transfers
  categoryId?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate?: string;
  nextRunDate: string;
  note?: string;
  isActive: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'alert' | 'success';
  isRead: boolean;
  createdAt: string;
}
