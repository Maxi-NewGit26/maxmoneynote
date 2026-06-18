import { IDatabase } from './db';
import { 
  User, Wallet, Category, Transaction, Budget, SavingGoal, 
  RecurringTransaction, AppNotification 
} from '../types';

// Helper to generate unique ID
const genId = () => Math.random().toString(36).substring(2, 11);

// Keys for LocalStorage
const KEYS = {
  USER: 'mmn_user',
  WALLETS: 'mmn_wallets',
  CATEGORIES: 'mmn_categories',
  TRANSACTIONS: 'mmn_transactions',
  BUDGETS: 'mmn_budgets',
  SAVING_GOALS: 'mmn_saving_goals',
  RECURRING: 'mmn_recurring',
  NOTIFICATIONS: 'mmn_notifications',
};

// Default Categories list
const DEFAULT_CATEGORIES = (userId: string): Category[] => [
  { id: 'cat_food', userId, name: 'อาหาร', type: 'expense', icon: 'Utensils', color: '#f43f5e', createdAt: new Date().toISOString() },
  { id: 'cat_food_bf', userId, name: 'มื้อเช้า', type: 'expense', parentId: 'cat_food', icon: 'Coffee', color: '#fb7185', createdAt: new Date().toISOString() },
  { id: 'cat_food_lh', userId, name: 'มื้อกลางวัน', type: 'expense', parentId: 'cat_food', icon: 'Soup', color: '#f43f5e', createdAt: new Date().toISOString() },
  { id: 'cat_food_dn', userId, name: 'มื้อเย็น', type: 'expense', parentId: 'cat_food', icon: 'Flame', color: '#e11d48', createdAt: new Date().toISOString() },
  { id: 'cat_food_cf', userId, name: 'กาแฟ', type: 'expense', parentId: 'cat_food', icon: 'CupSoda', color: '#b45309', createdAt: new Date().toISOString() },
  { id: 'cat_food_sn', userId, name: 'ขนม', type: 'expense', parentId: 'cat_food', icon: 'Cookie', color: '#f59e0b', createdAt: new Date().toISOString() },
  
  { id: 'cat_travel', userId, name: 'เดินทาง', type: 'expense', icon: 'Car', color: '#3b82f6', createdAt: new Date().toISOString() },
  { id: 'cat_housing', userId, name: 'ที่พัก', type: 'expense', icon: 'Home', color: '#6366f1', createdAt: new Date().toISOString() },
  { id: 'cat_shopping', userId, name: 'ช้อปปิ้ง', type: 'expense', icon: 'ShoppingBag', color: '#ec4899', createdAt: new Date().toISOString() },
  { id: 'cat_health', userId, name: 'สุขภาพ', type: 'expense', icon: 'HeartPulse', color: '#10b981', createdAt: new Date().toISOString() },
  { id: 'cat_ent', userId, name: 'บันเทิง', type: 'expense', icon: 'Film', color: '#f59e0b', createdAt: new Date().toISOString() },
  { id: 'cat_edu', userId, name: 'การศึกษา', type: 'expense', icon: 'GraduationCap', color: '#14b8a6', createdAt: new Date().toISOString() },
  { id: 'cat_family', userId, name: 'ครอบครัว', type: 'expense', icon: 'Users', color: '#8b5cf6', createdAt: new Date().toISOString() },
  
  { id: 'cat_salary', userId, name: 'เงินเดือน', type: 'income', icon: 'Wallet', color: '#10b981', createdAt: new Date().toISOString() },
  { id: 'cat_side_inc', userId, name: 'รายได้เสริม', type: 'income', icon: 'Briefcase', color: '#34d399', createdAt: new Date().toISOString() },
  { id: 'cat_invest', userId, name: 'การลงทุน', type: 'savings', icon: 'TrendingUp', color: '#2563eb', createdAt: new Date().toISOString() },
  { id: 'cat_savings', userId, name: 'การออม', type: 'savings', icon: 'PiggyBank', color: '#8b5cf6', createdAt: new Date().toISOString() },
];

// Default Wallets list
const DEFAULT_WALLETS = (userId: string): Wallet[] => [
  { id: 'w_cash', userId, name: 'เงินสด', type: 'cash', initialBalance: 1000, currentBalance: 1000, icon: 'Coins', color: '#f59e0b', createdAt: new Date().toISOString() },
  { id: 'w_kbank', userId, name: 'ธนาคารกสิกร', type: 'bank', initialBalance: 15000, currentBalance: 15000, icon: 'CreditCard', color: '#10b981', createdAt: new Date().toISOString() },
  { id: 'w_scb', userId, name: 'ธนาคารไทยพาณิชย์', type: 'bank', initialBalance: 5000, currentBalance: 5000, icon: 'CreditCard', color: '#8b5cf6', createdAt: new Date().toISOString() },
  { id: 'w_truemoney', userId, name: 'TrueMoney', type: 'wallet', initialBalance: 500, currentBalance: 500, icon: 'Smartphone', color: '#ff5722', createdAt: new Date().toISOString() },
];

export class LocalDb implements IDatabase {
  private get<T>(key: string, defaultVal: T): T {
    if (typeof window === 'undefined') return defaultVal;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultVal;
  }

  private set<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  }

  // Auth Methods
  async getCurrentUser(): Promise<User | null> {
    return this.get<User | null>(KEYS.USER, null);
  }

  async signInMockUser(email: string, name: string): Promise<User> {
    const user: User = {
      id: 'mock_user_1',
      name: name || 'User',
      email,
      createdAt: new Date().toISOString(),
    };
    this.set(KEYS.USER, user);
    
    // Initialize default wallets and categories for this user if not already set
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    if (wallets.length === 0) {
      this.set(KEYS.WALLETS, DEFAULT_WALLETS(user.id));
    }
    const categories = this.get<Category[]>(KEYS.CATEGORIES, []);
    if (categories.length === 0) {
      this.set(KEYS.CATEGORIES, DEFAULT_CATEGORIES(user.id));
    }

    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = this.get<User | null>(KEYS.USER, null);
    if (!user || user.id !== id) throw new Error('User not found');
    const updated = { ...user, ...updates };
    this.set(KEYS.USER, updated);
    return updated;
  }

  async signOut(): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(KEYS.USER);
    }
  }

  // Wallets
  async getWallets(userId: string): Promise<Wallet[]> {
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    return wallets.filter(w => w.userId === userId);
  }

  async createWallet(wallet: Omit<Wallet, 'id' | 'currentBalance' | 'createdAt'>): Promise<Wallet> {
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    const newWallet: Wallet = {
      ...wallet,
      id: 'w_' + genId(),
      currentBalance: wallet.initialBalance,
      createdAt: new Date().toISOString(),
    };
    wallets.push(newWallet);
    this.set(KEYS.WALLETS, wallets);
    return newWallet;
  }

  async updateWallet(id: string, updates: Partial<Wallet>): Promise<Wallet> {
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    const index = wallets.findIndex(w => w.id === id);
    if (index === -1) throw new Error('Wallet not found');
    
    const updated = { ...wallets[index], ...updates };
    wallets[index] = updated;
    this.set(KEYS.WALLETS, wallets);
    return updated;
  }

  async deleteWallet(id: string): Promise<void> {
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    const filtered = wallets.filter(w => w.id !== id);
    this.set(KEYS.WALLETS, filtered);
  }

  // Categories
  async getCategories(userId: string): Promise<Category[]> {
    const categories = this.get<Category[]>(KEYS.CATEGORIES, []);
    return categories.filter(c => c.userId === userId);
  }

  async createCategory(category: Omit<Category, 'id' | 'createdAt'>): Promise<Category> {
    const categories = this.get<Category[]>(KEYS.CATEGORIES, []);
    const newCategory: Category = {
      ...category,
      id: 'cat_' + genId(),
      createdAt: new Date().toISOString(),
    };
    categories.push(newCategory);
    this.set(KEYS.CATEGORIES, categories);
    return newCategory;
  }

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const categories = this.get<Category[]>(KEYS.CATEGORIES, []);
    const index = categories.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Category not found');
    
    const updated = { ...categories[index], ...updates };
    categories[index] = updated;
    this.set(KEYS.CATEGORIES, categories);
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    const categories = this.get<Category[]>(KEYS.CATEGORIES, []);
    const filtered = categories.filter(c => c.id !== id);
    this.set(KEYS.CATEGORIES, filtered);
  }

  // Transactions
  async getTransactions(userId: string): Promise<Transaction[]> {
    const transactions = this.get<Transaction[]>(KEYS.TRANSACTIONS, []);
    return transactions
      .filter(t => t.userId === userId)
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate) || (b.time || '').localeCompare(a.time || ''));
  }

  async createTransaction(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const transactions = this.get<Transaction[]>(KEYS.TRANSACTIONS, []);
    const newTx: Transaction = {
      ...transaction,
      id: 'tx_' + genId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    transactions.push(newTx);
    this.set(KEYS.TRANSACTIONS, transactions);

    // Update Wallet Balances
    await this.applyTransactionBalance(newTx, 'add');

    return newTx;
  }

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    const transactions = this.get<Transaction[]>(KEYS.TRANSACTIONS, []);
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Transaction not found');
    
    const oldTx = transactions[index];
    
    // Reverse old transaction effect on wallets
    await this.applyTransactionBalance(oldTx, 'remove');
    
    const updatedTx = { 
      ...oldTx, 
      ...updates, 
      updatedAt: new Date().toISOString() 
    } as Transaction;
    
    transactions[index] = updatedTx;
    this.set(KEYS.TRANSACTIONS, transactions);
    
    // Apply new transaction effect on wallets
    await this.applyTransactionBalance(updatedTx, 'add');
    
    return updatedTx;
  }

  async deleteTransaction(id: string): Promise<void> {
    const transactions = this.get<Transaction[]>(KEYS.TRANSACTIONS, []);
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) throw new Error('Transaction not found');
    
    const oldTx = transactions[index];
    
    // Reverse wallet balances
    await this.applyTransactionBalance(oldTx, 'remove');
    
    const filtered = transactions.filter(t => t.id !== id);
    this.set(KEYS.TRANSACTIONS, filtered);
  }

  private async applyTransactionBalance(tx: Transaction, direction: 'add' | 'remove'): Promise<void> {
    const wallets = this.get<Wallet[]>(KEYS.WALLETS, []);
    const factor = direction === 'add' ? 1 : -1;
    
    const wIndex = wallets.findIndex(w => w.id === tx.walletId);
    
    if (tx.type === 'income') {
      if (wIndex !== -1) {
        wallets[wIndex].currentBalance += tx.amount * factor;
      }
    } else if (tx.type === 'expense') {
      if (wIndex !== -1) {
        wallets[wIndex].currentBalance -= tx.amount * factor;
      }
    } else if (tx.type === 'transfer') {
      if (wIndex !== -1) {
        wallets[wIndex].currentBalance -= tx.amount * factor;
      }
      if (tx.toWalletId) {
        const toWIndex = wallets.findIndex(w => w.id === tx.toWalletId);
        if (toWIndex !== -1) {
          wallets[toWIndex].currentBalance += tx.amount * factor;
        }
      }
    } else if (tx.type === 'savings') {
      // Savings reduce money in source wallet and add to goal
      if (wIndex !== -1) {
        wallets[wIndex].currentBalance -= tx.amount * factor;
      }
    }
    
    this.set(KEYS.WALLETS, wallets);
  }

  // Budgets
  async getBudgets(userId: string): Promise<Budget[]> {
    const budgets = this.get<Budget[]>(KEYS.BUDGETS, []);
    return budgets.filter(b => b.userId === userId);
  }

  async saveBudget(budget: Omit<Budget, 'id' | 'createdAt'> & { id?: string }): Promise<Budget> {
    const budgets = this.get<Budget[]>(KEYS.BUDGETS, []);
    
    if (budget.id) {
      const index = budgets.findIndex(b => b.id === budget.id);
      if (index !== -1) {
        const updated = { ...budgets[index], amount: budget.amount };
        budgets[index] = updated;
        this.set(KEYS.BUDGETS, budgets);
        return updated;
      }
    }
    
    // Check if duplicate for category + month + year
    const dupIndex = budgets.findIndex(
      b => b.userId === budget.userId && 
      b.categoryId === budget.categoryId && 
      b.month === budget.month && 
      b.year === budget.year
    );
    
    if (dupIndex !== -1) {
      budgets[dupIndex].amount = budget.amount;
      this.set(KEYS.BUDGETS, budgets);
      return budgets[dupIndex];
    }
    
    const newBudget: Budget = {
      ...budget,
      id: 'b_' + genId(),
      createdAt: new Date().toISOString(),
    } as Budget;
    
    budgets.push(newBudget);
    this.set(KEYS.BUDGETS, budgets);
    return newBudget;
  }

  async deleteBudget(id: string): Promise<void> {
    const budgets = this.get<Budget[]>(KEYS.BUDGETS, []);
    const filtered = budgets.filter(b => b.id !== id);
    this.set(KEYS.BUDGETS, filtered);
  }

  // Saving Goals
  async getSavingGoals(userId: string): Promise<SavingGoal[]> {
    const goals = this.get<SavingGoal[]>(KEYS.SAVING_GOALS, []);
    return goals.filter(g => g.userId === userId);
  }

  async createSavingGoal(goal: Omit<SavingGoal, 'id' | 'createdAt'>): Promise<SavingGoal> {
    const goals = this.get<SavingGoal[]>(KEYS.SAVING_GOALS, []);
    const newGoal: SavingGoal = {
      ...goal,
      id: 'g_' + genId(),
      createdAt: new Date().toISOString(),
    };
    goals.push(newGoal);
    this.set(KEYS.SAVING_GOALS, goals);
    return newGoal;
  }

  async updateSavingGoal(id: string, updates: Partial<SavingGoal>): Promise<SavingGoal> {
    const goals = this.get<SavingGoal[]>(KEYS.SAVING_GOALS, []);
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Saving Goal not found');
    
    const updated = { ...goals[index], ...updates };
    goals[index] = updated;
    this.set(KEYS.SAVING_GOALS, goals);
    return updated;
  }

  async deleteSavingGoal(id: string): Promise<void> {
    const goals = this.get<SavingGoal[]>(KEYS.SAVING_GOALS, []);
    const filtered = goals.filter(g => g.id !== id);
    this.set(KEYS.SAVING_GOALS, filtered);
  }

  // Recurring Transactions
  async getRecurringTransactions(userId: string): Promise<RecurringTransaction[]> {
    const items = this.get<RecurringTransaction[]>(KEYS.RECURRING, []);
    return items.filter(r => r.userId === userId);
  }

  async createRecurringTransaction(recurring: Omit<RecurringTransaction, 'id'>): Promise<RecurringTransaction> {
    const items = this.get<RecurringTransaction[]>(KEYS.RECURRING, []);
    const newItem: RecurringTransaction = {
      ...recurring,
      id: 'rec_' + genId(),
    };
    items.push(newItem);
    this.set(KEYS.RECURRING, items);
    return newItem;
  }

  async updateRecurringTransaction(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction> {
    const items = this.get<RecurringTransaction[]>(KEYS.RECURRING, []);
    const index = items.findIndex(r => r.id === id);
    if (index === -1) throw new Error('Recurring item not found');
    
    const updated = { ...items[index], ...updates };
    items[index] = updated;
    this.set(KEYS.RECURRING, items);
    return updated;
  }

  async deleteRecurringTransaction(id: string): Promise<void> {
    const items = this.get<RecurringTransaction[]>(KEYS.RECURRING, []);
    const filtered = items.filter(r => r.id !== id);
    this.set(KEYS.RECURRING, filtered);
  }

  // Notifications
  async getNotifications(userId: string): Promise<AppNotification[]> {
    const notifs = this.get<AppNotification[]>(KEYS.NOTIFICATIONS, []);
    return notifs
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createNotification(notif: Omit<AppNotification, 'id' | 'createdAt'>): Promise<AppNotification> {
    const notifs = this.get<AppNotification[]>(KEYS.NOTIFICATIONS, []);
    const newNotif: AppNotification = {
      ...notif,
      id: 'n_' + genId(),
      createdAt: new Date().toISOString(),
    };
    notifs.push(newNotif);
    this.set(KEYS.NOTIFICATIONS, notifs);
    return newNotif;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    const notifs = this.get<AppNotification[]>(KEYS.NOTIFICATIONS, []);
    const index = notifs.findIndex(n => n.id === id);
    if (index !== -1) {
      notifs[index].isRead = true;
      this.set(KEYS.NOTIFICATIONS, notifs);
    }
  }

  async clearNotifications(userId: string): Promise<void> {
    const notifs = this.get<AppNotification[]>(KEYS.NOTIFICATIONS, []);
    const filtered = notifs.filter(n => n.userId !== userId);
    this.set(KEYS.NOTIFICATIONS, filtered);
  }
}
