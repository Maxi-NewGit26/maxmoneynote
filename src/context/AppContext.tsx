'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { dbProvider } from '../services/db';
import { 
  User, Wallet, Category, Transaction, Budget, SavingGoal, 
  RecurringTransaction, AppNotification, TransactionType 
} from '../types';
import Swal from 'sweetalert2';

interface AppContextType {
  user: User | null;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingGoals: SavingGoal[];
  recurringTransactions: RecurringTransaction[];
  notifications: AppNotification[];
  isLoading: boolean;
  isDbLocal: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  signIn: (email: string, name: string) => Promise<void>;
  signUp: (email: string, password?: string, name?: string, username?: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  
  // CRUD Actions
  addWallet: (wallet: Omit<Wallet, 'id' | 'currentBalance' | 'createdAt' | 'userId'>) => Promise<void>;
  updateWallet: (id: string, updates: Partial<Wallet>) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  
  addCategory: (category: Omit<Category, 'id' | 'createdAt' | 'userId'>) => Promise<void>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  
  saveBudget: (amount: number, categoryId?: string, id?: string) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  
  addSavingGoal: (goal: Omit<SavingGoal, 'id' | 'createdAt' | 'currentAmount' | 'userId'>) => Promise<void>;
  updateSavingGoal: (id: string, updates: Partial<SavingGoal>) => Promise<void>;
  deleteSavingGoal: (id: string) => Promise<void>;
  depositSavingGoal: (goalId: string, amount: number, walletId: string) => Promise<void>;
  
  addRecurringTransaction: (rec: Omit<RecurringTransaction, 'id' | 'userId' | 'nextRunDate' | 'isActive'>) => Promise<void>;
  updateRecurringTransaction: (id: string, updates: Partial<RecurringTransaction>) => Promise<void>;
  deleteRecurringTransaction: (id: string) => Promise<void>;
  
  markNotificationRead: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  
  exportLocalData: () => string;
  importLocalData: (jsonStr: string) => boolean;
  syncLocalToFirebase: () => Promise<void>;
  updateUserProfile: (updates: Partial<User>) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [savingGoals, setSavingGoals] = useState<SavingGoal[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDbLocal, setIsDbLocal] = useState<boolean>(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Load theme and user session on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('mmn_theme') as 'light' | 'dark';
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', prefersDark);
    }

    let unsubscribe: (() => void) | undefined;

    const initDb = async () => {
      try {
        const isFirebaseConfigured = 
          !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
          !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
        setIsDbLocal(!isFirebaseConfigured);

        const dbInstance = await dbProvider.getDb();

        if (isFirebaseConfigured) {
          const { onAuthStateChanged } = await import('firebase/auth');
          const { auth: fbAuth } = await import('../services/firebase');
          
          unsubscribe = onAuthStateChanged(fbAuth, async (fbUser) => {
            if (fbUser) {
              const currentUser = await dbInstance.getCurrentUser();
              setUser(currentUser);
            } else {
              setUser(null);
            }
            setIsLoading(false);
          });
        } else {
          // Local storage session check
          const currentUser = await dbInstance.getCurrentUser();
          if (currentUser) {
            setUser(currentUser);
          }
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to initialize database provider', err);
        setIsLoading(false);
      }
    };

    initDb();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Fetch all user data whenever user logs in or out
  const refreshData = async (u: User | null) => {
    if (!u) {
      setWallets([]);
      setCategories([]);
      setTransactions([]);
      setBudgets([]);
      setSavingGoals([]);
      setRecurringTransactions([]);
      setNotifications([]);
      return;
    }

    try {
      setIsLoading(true);
      const db = await dbProvider.getDb();
      const [w, c, t, b, sg, rt, n] = await Promise.all([
        db.getWallets(u.id),
        db.getCategories(u.id),
        db.getTransactions(u.id),
        db.getBudgets(u.id),
        db.getSavingGoals(u.id),
        db.getRecurringTransactions(u.id),
        db.getNotifications(u.id),
      ]);

      setWallets(w);
      setCategories(c);
      setTransactions(t);
      setBudgets(b);
      setSavingGoals(sg);
      setRecurringTransactions(rt);
      setNotifications(n);

      // Trigger automatic checks
      await checkRecurring(u.id, rt, w);
      await checkBudgets(u.id, t, b, c);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      refreshData(user);
    } else {
      refreshData(null);
    }
  }, [user]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('mmn_theme', nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
  };

  // Auth Operations
  const signIn = async (email: string, name: string) => {
    try {
      setIsLoading(true);
      const db = await dbProvider.getDb();
      // For local db it returns mock, for Firebase it requires real auth (which we will handle in UI)
      if (isDbLocal) {
        const u = await db.signInMockUser(email, name);
        setUser(u);
        Swal.fire({
          icon: 'success',
          title: 'เข้าสู่ระบบสำเร็จ',
          text: `ยินดีต้อนรับคุณ ${u.name}!`,
          timer: 1500,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'ล้มเหลว',
        text: err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ',
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (email: string, password?: string, name?: string, username?: string) => {
    try {
      setIsLoading(true);
      const dbInstance = await dbProvider.getDb();
      if (isDbLocal) {
        const u = await dbInstance.signInMockUser(email, name || username || email.split('@')[0]);
        setUser(u);
        Swal.fire({
          icon: 'success',
          title: 'เข้าสู่ระบบทดสอบสำเร็จ',
          text: `ยินดีต้อนรับคุณ ${u.name}!`,
          timer: 1500,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
      } else {
        if (!password || !name || !username) {
          throw new Error('กรุณากรอกข้อมูลสมัครสมาชิกให้ครบถ้วน');
        }
        const { createUserWithEmailAndPassword } = await import('firebase/auth');
        const { auth: fbAuth, db: fbDb } = await import('../services/firebase');
        const { doc, setDoc } = await import('firebase/firestore');

        // Create Firebase Auth user
        const userCred = await createUserWithEmailAndPassword(fbAuth, email, password);

        // Create user document profile in Cloud Firestore
        const profile: User = {
          id: userCred.user.uid,
          name,
          username: username.toLowerCase().trim(),
          email,
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(fbDb, 'users', userCred.user.uid), profile);

        // Manually update user state immediately to prevent race conditions
        setUser(profile);

        Swal.fire({
          icon: 'success',
          title: 'สมัครสมาชิกสำเร็จ!',
          text: 'ยินดีต้อนรับสู่ MaxMoneyNote',
          timer: 1500,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = err.message || 'เกิดข้อผิดพลาดในการสมัครสมาชิก';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'อีเมลนี้ถูกใช้งานไปแล้ว';
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
      }
      Swal.fire({
        icon: 'error',
        title: 'สมัครสมาชิกล้มเหลว',
        text: errMsg,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signOutUser = async () => {
    const db = await dbProvider.getDb();
    await db.signOut();
    setUser(null);
    Swal.fire({
      icon: 'success',
      title: 'ออกจากระบบเรียบร้อย',
      timer: 1000,
      showConfirmButton: false,
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    });
  };

  const updateUserProfile = async (updates: Partial<User>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const updated = await db.updateUser(user.id, updates);
    setUser(updated);
  };

  // Wallets CRUD
  const addWallet = async (wallet: Omit<Wallet, 'id' | 'currentBalance' | 'createdAt' | 'userId'>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const created = await db.createWallet({ ...wallet, userId: user.id });
    setWallets(prev => [...prev, created]);
  };

  const updateWallet = async (id: string, updates: Partial<Wallet>) => {
    const db = await dbProvider.getDb();
    const updated = await db.updateWallet(id, updates);
    setWallets(prev => prev.map(w => w.id === id ? updated : w));
  };

  const deleteWallet = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.deleteWallet(id);
    setWallets(prev => prev.filter(w => w.id !== id));
  };

  // Categories CRUD
  const addCategory = async (category: Omit<Category, 'id' | 'createdAt' | 'userId'>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const created = await db.createCategory({ ...category, userId: user.id });
    setCategories(prev => [...prev, created]);
  };

  const updateCategory = async (id: string, updates: Partial<Category>) => {
    const db = await dbProvider.getDb();
    const updated = await db.updateCategory(id, updates);
    setCategories(prev => prev.map(c => c.id === id ? updated : c));
  };

  const deleteCategory = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.deleteCategory(id);
    setCategories(prev => prev.filter(c => c.id !== id));
  };

  // Transactions CRUD
  const addTransaction = async (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const created = await db.createTransaction({ ...tx, userId: user.id });
    
    // Refresh wallets because balance is calculated in DB service
    const w = await db.getWallets(user.id);
    setWallets(w);
    setTransactions(prev => [created, ...prev]);

    // Recalculate and verify budget
    const allTx = [created, ...transactions];
    await checkBudgets(user.id, allTx, budgets, categories);
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const updated = await db.updateTransaction(id, updates);
    
    // Refresh wallets
    const w = await db.getWallets(user.id);
    setWallets(w);
    setTransactions(prev => prev.map(t => t.id === id ? updated : t));

    const allTx = transactions.map(t => t.id === id ? updated : t);
    await checkBudgets(user.id, allTx, budgets, categories);
  };

  const deleteTransaction = async (id: string) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    await db.deleteTransaction(id);
    
    // Refresh wallets
    const w = await db.getWallets(user.id);
    setWallets(w);
    setTransactions(prev => prev.filter(t => t.id !== id));

    const allTx = transactions.filter(t => t.id !== id);
    await checkBudgets(user.id, allTx, budgets, categories);
  };

  // Budgets CRUD
  const saveBudget = async (amount: number, categoryId?: string, id?: string) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const now = new Date();
    const saved = await db.saveBudget({
      id,
      userId: user.id,
      categoryId,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      amount
    });
    setBudgets(prev => {
      const filtered = prev.filter(b => b.id !== saved.id);
      return [...filtered, saved];
    });
    
    // Check budgets
    const tempBudgets = budgets.filter(b => b.id !== saved.id).concat(saved);
    await checkBudgets(user.id, transactions, tempBudgets, categories);
  };

  const deleteBudget = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.deleteBudget(id);
    setBudgets(prev => prev.filter(b => b.id !== id));
  };

  // Saving Goals CRUD
  const addSavingGoal = async (goal: Omit<SavingGoal, 'id' | 'createdAt' | 'currentAmount' | 'userId'>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const created = await db.createSavingGoal({
      ...goal,
      currentAmount: 0,
      userId: user.id
    });
    setSavingGoals(prev => [...prev, created]);
  };

  const updateSavingGoal = async (id: string, updates: Partial<SavingGoal>) => {
    const db = await dbProvider.getDb();
    const updated = await db.updateSavingGoal(id, updates);
    setSavingGoals(prev => prev.map(g => g.id === id ? updated : g));
  };

  const deleteSavingGoal = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.deleteSavingGoal(id);
    setSavingGoals(prev => prev.filter(g => g.id !== id));
  };

  const depositSavingGoal = async (goalId: string, amount: number, walletId: string) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    const goal = savingGoals.find(g => g.id === goalId);
    if (!goal) return;

    // 1. Update Saving Goal current amount
    const updatedGoalAmount = goal.currentAmount + amount;
    const updatedGoal = await db.updateSavingGoal(goalId, { currentAmount: updatedGoalAmount });
    setSavingGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));

    // 2. Add as transaction type 'savings' (which decreases wallet balance)
    const newTx = await db.createTransaction({
      userId: user.id,
      type: 'savings',
      amount,
      walletId,
      note: `ออมเงินเข้าเป้าหมาย: ${goal.name}`,
      transactionDate: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })
    });

    // 3. Refresh wallets and update transactions state
    const w = await db.getWallets(user.id);
    setWallets(w);
    setTransactions(prev => [newTx, ...prev]);

    // Check if goal completed
    if (updatedGoalAmount >= goal.targetAmount) {
      // Create congratulatory notification
      const notif = await db.createNotification({
        userId: user.id,
        title: 'เป้าหมายสำเร็จแล้ว! 🎉',
        message: `ยินดีด้วย! คุณสามารถออมเงินครบเป้าหมาย "${goal.name}" จำนวน ${goal.targetAmount.toLocaleString()} บาท เรียบร้อยแล้ว!`,
        type: 'success',
        isRead: false
      });
      setNotifications(prev => [notif, ...prev]);

      Swal.fire({
        icon: 'success',
        title: 'เป้าหมายสำเร็จ! 🎉',
        text: `คุณได้ออมเงินครบเป้าหมาย "${goal.name}" แล้ว! เก่งมาก ๆ ครับ`,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
    }
  };

  // Recurring Transactions CRUD
  const addRecurringTransaction = async (rec: Omit<RecurringTransaction, 'id' | 'userId' | 'nextRunDate' | 'isActive'>) => {
    if (!user) return;
    const db = await dbProvider.getDb();
    
    // Calculate first nextRunDate (e.g. today or from startDate)
    let nextRun = rec.startDate;
    const todayStr = new Date().toISOString().split('T')[0];
    if (nextRun < todayStr) {
      nextRun = todayStr;
    }

    const created = await db.createRecurringTransaction({
      ...rec,
      userId: user.id,
      nextRunDate: nextRun,
      isActive: true
    });
    setRecurringTransactions(prev => [...prev, created]);
    
    // Check immediately
    await checkRecurring(user.id, [...recurringTransactions, created], wallets);
  };

  const updateRecurringTransaction = async (id: string, updates: Partial<RecurringTransaction>) => {
    const db = await dbProvider.getDb();
    const updated = await db.updateRecurringTransaction(id, updates);
    setRecurringTransactions(prev => prev.map(r => r.id === id ? updated : r));
  };

  const deleteRecurringTransaction = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.deleteRecurringTransaction(id);
    setRecurringTransactions(prev => prev.filter(r => r.id !== id));
  };

  // Notifications
  const markNotificationRead = async (id: string) => {
    const db = await dbProvider.getDb();
    await db.markNotificationAsRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const clearAllNotifications = async () => {
    if (!user) return;
    const db = await dbProvider.getDb();
    await db.clearNotifications(user.id);
    setNotifications([]);
  };

  // LocalStorage JSON Backups
  const exportLocalData = () => {
    const data = {
      wallets,
      categories,
      transactions,
      budgets,
      savingGoals,
      recurringTransactions,
      notifications
    };
    return JSON.stringify(data, null, 2);
  };

  const importLocalData = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (typeof window === 'undefined') return false;

      // Validate minimally
      if (!parsed.wallets || !parsed.categories || !parsed.transactions) {
        throw new Error('โครงสร้างข้อมูลไม่ถูกต้อง');
      }

      // Write to LocalStorage
      localStorage.setItem('mmn_wallets', JSON.stringify(parsed.wallets));
      localStorage.setItem('mmn_categories', JSON.stringify(parsed.categories));
      localStorage.setItem('mmn_transactions', JSON.stringify(parsed.transactions));
      if (parsed.budgets) localStorage.setItem('mmn_budgets', JSON.stringify(parsed.budgets));
      if (parsed.savingGoals) localStorage.setItem('mmn_saving_goals', JSON.stringify(parsed.savingGoals));
      if (parsed.recurringTransactions) localStorage.setItem('mmn_recurring', JSON.stringify(parsed.recurringTransactions));
      if (parsed.notifications) localStorage.setItem('mmn_notifications', JSON.stringify(parsed.notifications));

      if (user) {
        refreshData(user);
      }
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const syncLocalToFirebase = async () => {
    // Structural method for setting up sync in the future
    Swal.fire({
      icon: 'info',
      title: 'เตรียมการเชื่อมโยง Firebase',
      text: 'ระบบรองรับการเชื่อมข้อมูลแล้ว! กรุณาเพิ่มคีย์ Firebase ในไฟล์ Config เพื่อเชื่อมต่อเซิร์ฟเวอร์คลาวด์',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    });
  };

  // Internal Checkers
  const checkRecurring = async (userId: string, recs: RecurringTransaction[], currentWallets: Wallet[]) => {
    if (recs.length === 0) return;
    const db = await dbProvider.getDb();
    const todayStr = new Date().toISOString().split('T')[0];
    let hasCreated = false;

    const activeRecs = recs.filter(r => r.isActive && r.nextRunDate <= todayStr);
    
    for (const rec of activeRecs) {
      // Make sure we don't go past endDate
      if (rec.endDate && todayStr > rec.endDate) {
        await db.updateRecurringTransaction(rec.id, { isActive: false });
        continue;
      }

      // 1. Create Transaction
      await db.createTransaction({
        userId,
        type: rec.type,
        amount: rec.amount,
        walletId: rec.walletId,
        toWalletId: rec.toWalletId,
        categoryId: rec.categoryId,
        note: `[รายการประจำ] ${rec.note || ''}`,
        transactionDate: todayStr,
        time: '08:00',
        tags: ['รายการประจำ']
      });

      // 2. Calculate next run date
      const nextDate = new Date(rec.nextRunDate);
      if (rec.frequency === 'daily') {
        nextDate.setDate(nextDate.getDate() + 1);
      } else if (rec.frequency === 'weekly') {
        nextDate.setDate(nextDate.getDate() + 7);
      } else if (rec.frequency === 'monthly') {
        nextDate.setMonth(nextDate.getMonth() + 1);
      } else if (rec.frequency === 'yearly') {
        nextDate.setFullYear(nextDate.getFullYear() + 1);
      }
      const nextRunDateStr = nextDate.toISOString().split('T')[0];

      // 3. Update next run date in DB
      await db.updateRecurringTransaction(rec.id, { nextRunDate: nextRunDateStr });
      hasCreated = true;

      // Create Notification for the user
      await db.createNotification({
        userId,
        title: 'บันทึกรายการประจำอัตโนมัติ 🗓️',
        message: `บันทึก "${rec.note || 'ธุรกรรมตามกำหนด'}" จำนวน ${rec.amount.toLocaleString()} บาท เรียบร้อยแล้ว`,
        type: 'info',
        isRead: false
      });
    }

    if (hasCreated) {
      // Reload everything
      const [w, t, rt, n] = await Promise.all([
        db.getWallets(userId),
        db.getTransactions(userId),
        db.getRecurringTransactions(userId),
        db.getNotifications(userId),
      ]);
      setWallets(w);
      setTransactions(t);
      setRecurringTransactions(rt);
      setNotifications(n);
    }
  };

  const checkBudgets = async (userId: string, txs: Transaction[], curBudgets: Budget[], cats: Category[]) => {
    if (curBudgets.length === 0) return;
    const db = await dbProvider.getDb();
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Filter transactions for this month/year that are expenses
    const thisMonthExpenses = txs.filter(t => {
      if (t.type !== 'expense') return false;
      const txDate = new Date(t.transactionDate);
      return (txDate.getMonth() + 1) === currentMonth && txDate.getFullYear() === currentYear;
    });

    for (const budget of curBudgets) {
      // Skip budgets that are for different months
      if (budget.month !== currentMonth || budget.year !== currentYear) continue;

      let spent = 0;
      let targetName = 'งบประมาณรวม';

      if (budget.categoryId) {
        // Budget by category. Include subcategories!
        const cat = cats.find(c => c.id === budget.categoryId);
        if (!cat) continue;
        targetName = `งบหมวด ${cat.name}`;

        // Get subcategory IDs
        const subCatIds = cats.filter(c => c.parentId === budget.categoryId).map(c => c.id);
        const targetCatIds = [budget.categoryId, ...subCatIds];

        spent = thisMonthExpenses
          .filter(t => t.categoryId && targetCatIds.includes(t.categoryId))
          .reduce((sum, t) => sum + t.amount, 0);
      } else {
        // Global budget
        spent = thisMonthExpenses.reduce((sum, t) => sum + t.amount, 0);
      }

      const ratio = spent / budget.amount;

      // Notification rules
      let warningType: 'info' | 'warning' | 'alert' | null = null;
      let title = '';
      let msg = '';

      if (ratio >= 1.0) {
        warningType = 'alert';
        title = `เกินงบประมาณแล้ว! 🔴`;
        msg = `คุณใช้จ่ายสำหรับ "${targetName}" ไปแล้ว ${spent.toLocaleString()} บาท ซึ่งเกินงบที่ตั้งไว้ที่ ${budget.amount.toLocaleString()} บาท`;
      } else if (ratio >= 0.90) {
        warningType = 'warning';
        title = `ใกล้เกินงบประมาณ (90%+) ⚠️`;
        msg = `คุณใช้จ่ายสำหรับ "${targetName}" ไปแล้ว ${spent.toLocaleString()} บาท (คิดเป็น ${(ratio * 100).toFixed(0)}%) ใกล้เกินงบ ${budget.amount.toLocaleString()} บาท`;
      }

      if (warningType) {
        // Avoid writing duplicate notifications in the same hour
        const hourlyNotifs = notifications.filter(n => {
          const hoursAgo = (new Date().getTime() - new Date(n.createdAt).getTime()) / (1000 * 60 * 60);
          return n.title === title && hoursAgo < 24; // Limit to 1 alert per 24 hours
        });

        if (hourlyNotifs.length === 0) {
          const newNotif = await db.createNotification({
            userId,
            title,
            message: msg,
            type: warningType === 'alert' ? 'alert' : 'warning',
            isRead: false
          });
          setNotifications(prev => [newNotif, ...prev]);
        }
      }
    }
  };

  return (
    <AppContext.Provider value={{
      user, wallets, categories, transactions, budgets, savingGoals,
      recurringTransactions, notifications, isLoading, isDbLocal, theme,
      toggleTheme, signIn, signUp, signOutUser,
      addWallet, updateWallet, deleteWallet,
      addCategory, updateCategory, deleteCategory,
      addTransaction, updateTransaction, deleteTransaction,
      saveBudget, deleteBudget,
      addSavingGoal, updateSavingGoal, deleteSavingGoal, depositSavingGoal,
      addRecurringTransaction, updateRecurringTransaction, deleteRecurringTransaction,
      markNotificationRead, clearAllNotifications,
      exportLocalData, importLocalData, syncLocalToFirebase, updateUserProfile
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
