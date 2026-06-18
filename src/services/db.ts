import { 
  User, Wallet, Category, Transaction, Budget, SavingGoal, 
  RecurringTransaction, AppNotification 
} from '../types';

export interface IDatabase {
  // Authentication check/mock
  getCurrentUser(): Promise<User | null>;
  signInMockUser(email: string, name: string): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  signOut(): Promise<void>;

  // Wallets
  getWallets(userId: string): Promise<Wallet[]>;
  createWallet(wallet: Omit<Wallet, 'id' | 'currentBalance' | 'createdAt'>): Promise<Wallet>;
  updateWallet(id: string, updates: Partial<Wallet>): Promise<Wallet>;
  deleteWallet(id: string): Promise<void>;

  // Categories
  getCategories(userId: string): Promise<Category[]>;
  createCategory(category: Omit<Category, 'id' | 'createdAt'>): Promise<Category>;
  updateCategory(id: string, updates: Partial<Category>): Promise<Category>;
  deleteCategory(id: string): Promise<void>;

  // Transactions
  getTransactions(userId: string): Promise<Transaction[]>;
  createTransaction(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction>;
  updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;

  // Budgets
  getBudgets(userId: string): Promise<Budget[]>;
  saveBudget(budget: Omit<Budget, 'id' | 'createdAt'> & { id?: string }): Promise<Budget>;
  deleteBudget(id: string): Promise<void>;

  // Saving Goals
  getSavingGoals(userId: string): Promise<SavingGoal[]>;
  createSavingGoal(goal: Omit<SavingGoal, 'id' | 'createdAt'>): Promise<SavingGoal>;
  updateSavingGoal(id: string, updates: Partial<SavingGoal>): Promise<SavingGoal>;
  deleteSavingGoal(id: string): Promise<void>;

  // Recurring Transactions
  getRecurringTransactions(userId: string): Promise<RecurringTransaction[]>;
  createRecurringTransaction(recurring: Omit<RecurringTransaction, 'id'>): Promise<RecurringTransaction>;
  updateRecurringTransaction(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction>;
  deleteRecurringTransaction(id: string): Promise<void>;

  // Notifications
  getNotifications(userId: string): Promise<AppNotification[]>;
  createNotification(notif: Omit<AppNotification, 'id' | 'createdAt'>): Promise<AppNotification>;
  markNotificationAsRead(id: string): Promise<void>;
  clearNotifications(userId: string): Promise<void>;
}

// Database Provider Selector
class DbProvider {
  private instance: IDatabase | null = null;

  async getDb(): Promise<IDatabase> {
    if (this.instance) return this.instance;

    // Check if Firebase configs are provided in env
    const isFirebaseConfigured = 
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

    if (isFirebaseConfigured) {
      const { FirebaseDb } = await import('./firebaseDb');
      this.instance = new FirebaseDb();
    } else {
      const { LocalDb } = await import('./localDb');
      this.instance = new LocalDb();
    }

    return this.instance;
  }
}

export const dbProvider = new DbProvider();
