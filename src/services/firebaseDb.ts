import { IDatabase } from './db';
import { 
  User, Wallet, Category, Transaction, Budget, SavingGoal, 
  RecurringTransaction, AppNotification 
} from '../types';
import { 
  collection, doc, getDocs, getDoc, setDoc, addDoc, 
  updateDoc, deleteDoc, query, where, orderBy, writeBatch, runTransaction
} from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { db, auth } from './firebase';

// Helper to recursively remove undefined values from Firestore payloads
const cleanData = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  
  if (Array.isArray(obj)) {
    return obj.map(item => cleanData(item));
  }
  
  if (typeof obj === 'object') {
    const clean: any = {};
    Object.keys(obj).forEach(key => {
      const val = obj[key];
      if (val !== undefined) {
        clean[key] = cleanData(val);
      }
    });
    return clean;
  }
  
  return obj;
};

export class FirebaseDb implements IDatabase {
  // Auth
  async getCurrentUser(): Promise<User | null> {
    const fbUser = auth.currentUser;
    if (!fbUser) return null;
    
    const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      return {
        id: fbUser.uid,
        name: data.name || fbUser.displayName || 'User',
        email: data.email || fbUser.email || '',
        username: data.username || '',
        photoURL: data.photoURL || fbUser.photoURL || '',
        createdAt: data.createdAt || new Date().toISOString()
      };
    }
    
    return {
      id: fbUser.uid,
      name: fbUser.displayName || 'User',
      email: fbUser.email || '',
      username: '',
      photoURL: fbUser.photoURL || '',
      createdAt: new Date().toISOString()
    };
  }

  async signInMockUser(email: string, name: string): Promise<User> {
    throw new Error('Please use Firebase Authentication methods in Firebase mode.');
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const docRef = doc(db, 'users', id);
    await setDoc(docRef, cleanData(updates), { merge: true });
    
    // Update Firebase Auth profile if the active user matches
    const fbUser = auth.currentUser;
    if (fbUser && fbUser.uid === id) {
      try {
        const { updateProfile } = await import('firebase/auth');
        const authUpdates: { displayName?: string; photoURL?: string } = {};
        if (updates.name) authUpdates.displayName = updates.name;
        
        // Firebase Auth only accepts URLs <= 2048 chars. Avoid sending Base64 strings.
        if (updates.photoURL && !updates.photoURL.startsWith('data:')) {
          authUpdates.photoURL = updates.photoURL;
        } else if (updates.photoURL === '') {
          authUpdates.photoURL = ''; // Reset photoURL
        }

        if (Object.keys(authUpdates).length > 0) {
          await updateProfile(fbUser, authUpdates);
        }
      } catch (authError) {
        console.warn('Failed to sync changes to Firebase Auth profile:', authError);
        // Do not throw this error; Firestore was already updated successfully.
      }
    }

    const snap = await getDoc(docRef);
    const data = snap.data();
    return {
      id: snap.id,
      name: data?.name || '',
      email: data?.email || '',
      username: data?.username || '',
      photoURL: data?.photoURL || '',
      createdAt: data?.createdAt || new Date().toISOString()
    } as User;
  }

  async signOut(): Promise<void> {
    await fbSignOut(auth);
  }

  // Wallets
  async getWallets(userId: string): Promise<Wallet[]> {
    const q = query(collection(db, 'wallets'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Wallet));
  }

  async createWallet(wallet: Omit<Wallet, 'id' | 'currentBalance' | 'createdAt'>): Promise<Wallet> {
    const newWalletRef = doc(collection(db, 'wallets'));
    const newWallet: Wallet = {
      ...wallet,
      id: newWalletRef.id,
      currentBalance: wallet.initialBalance,
      createdAt: new Date().toISOString(),
    };
    await setDoc(newWalletRef, cleanData(newWallet));
    return newWallet;
  }

  async updateWallet(id: string, updates: Partial<Wallet>): Promise<Wallet> {
    const docRef = doc(db, 'wallets', id);
    await updateDoc(docRef, cleanData(updates));
    const snap = await getDoc(docRef);
    return { id: snap.id, ...snap.data() } as Wallet;
  }

  async deleteWallet(id: string): Promise<void> {
    await deleteDoc(doc(db, 'wallets', id));
  }

  // Categories
  async getCategories(userId: string): Promise<Category[]> {
    const q = query(collection(db, 'categories'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
  }

  async createCategory(category: Omit<Category, 'id' | 'createdAt'>): Promise<Category> {
    const docRef = doc(collection(db, 'categories'));
    const newCat: Category = {
      ...category,
      id: docRef.id,
      createdAt: new Date().toISOString()
    };
    await setDoc(docRef, cleanData(newCat));
    return newCat;
  }

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category> {
    const docRef = doc(db, 'categories', id);
    await updateDoc(docRef, cleanData(updates));
    const snap = await getDoc(docRef);
    return { id: snap.id, ...snap.data() } as Category;
  }

  async deleteCategory(id: string): Promise<void> {
    await deleteDoc(doc(db, 'categories', id));
  }

  // Transactions
  async getTransactions(userId: string): Promise<Transaction[]> {
    const q = query(
      collection(db, 'transactions'), 
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Transaction))
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate) || (b.time || '').localeCompare(a.time || ''));
  }

  async createTransaction(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> {
    const txRef = doc(collection(db, 'transactions'));
    const newTx: Transaction = {
      ...transaction,
      id: txRef.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Run as Firestore Transaction to maintain consistency
    await runTransaction(db, async (firestoreTx) => {
      // 1. READ ALL FIRST
      const wRef = doc(db, 'wallets', newTx.walletId);
      const wSnap = await firestoreTx.get(wRef);
      
      let toWSnap = null;
      let toWRef = null;
      if (newTx.type === 'transfer' && newTx.toWalletId) {
        toWRef = doc(db, 'wallets', newTx.toWalletId);
        toWSnap = await firestoreTx.get(toWRef);
      }

      // 2. WRITE ALL AFTER
      // Create transaction doc with cleaned payload
      firestoreTx.set(txRef, cleanData(newTx));
      
      // Adjust Source Wallet Balance
      if (wSnap.exists()) {
        const walletData = wSnap.data();
        let balance = walletData.currentBalance || 0;
        
        if (newTx.type === 'income') {
          balance += newTx.amount;
        } else if (newTx.type === 'expense' || newTx.type === 'transfer' || newTx.type === 'savings') {
          balance -= newTx.amount;
        }
        firestoreTx.update(wRef, { currentBalance: balance });
      }

      // Adjust Target Wallet Balance if transfer
      if (toWSnap && toWSnap.exists() && toWRef) {
        const toWData = toWSnap.data();
        let toBalance = toWData.currentBalance || 0;
        toBalance += newTx.amount;
        firestoreTx.update(toWRef, { currentBalance: toBalance });
      }
    });

    return newTx;
  }

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    const txRef = doc(db, 'transactions', id);
    
    await runTransaction(db, async (firestoreTx) => {
      // 1. READ ALL FIRST
      const txSnap = await firestoreTx.get(txRef);
      if (!txSnap.exists()) throw new Error('Transaction does not exist');
      
      const oldTx = txSnap.data() as Transaction;
      const updatedTx = { ...oldTx, ...updates, updatedAt: new Date().toISOString() } as Transaction;
      
      // Collect all unique wallet IDs to read
      const walletIdsToRead = new Set<string>();
      walletIdsToRead.add(oldTx.walletId);
      if (oldTx.type === 'transfer' && oldTx.toWalletId) {
        walletIdsToRead.add(oldTx.toWalletId);
      }
      walletIdsToRead.add(updatedTx.walletId);
      if (updatedTx.type === 'transfer' && updatedTx.toWalletId) {
        walletIdsToRead.add(updatedTx.toWalletId);
      }

      // Perform all gets in a batch
      const walletSnaps: { [id: string]: { ref: any; data: any } } = {};
      for (const walletId of walletIdsToRead) {
        const wRef = doc(db, 'wallets', walletId);
        const wSnap = await firestoreTx.get(wRef);
        if (wSnap.exists()) {
          walletSnaps[walletId] = {
            ref: wRef,
            data: wSnap.data()
          };
        }
      }

      // 2. COMPUTE MATHEMATICAL BALANCES
      const walletBalances: { [id: string]: number } = {};
      Object.keys(walletSnaps).forEach(wId => {
        walletBalances[wId] = walletSnaps[wId].data.currentBalance || 0;
      });

      // Reverse old transaction effect on balances
      if (walletBalances[oldTx.walletId] !== undefined) {
        if (oldTx.type === 'income') {
          walletBalances[oldTx.walletId] -= oldTx.amount;
        } else if (oldTx.type === 'expense' || oldTx.type === 'transfer' || oldTx.type === 'savings') {
          walletBalances[oldTx.walletId] += oldTx.amount;
        }
      }
      if (oldTx.type === 'transfer' && oldTx.toWalletId && walletBalances[oldTx.toWalletId] !== undefined) {
        walletBalances[oldTx.toWalletId] -= oldTx.amount;
      }

      // Apply new transaction effect on balances
      if (walletBalances[updatedTx.walletId] !== undefined) {
        if (updatedTx.type === 'income') {
          walletBalances[updatedTx.walletId] += updatedTx.amount;
        } else if (updatedTx.type === 'expense' || updatedTx.type === 'transfer' || updatedTx.type === 'savings') {
          walletBalances[updatedTx.walletId] -= updatedTx.amount;
        }
      }
      if (updatedTx.type === 'transfer' && updatedTx.toWalletId && walletBalances[updatedTx.toWalletId] !== undefined) {
        walletBalances[updatedTx.toWalletId] += updatedTx.amount;
      }

      // 3. WRITE ALL AFTER
      // Update wallet documents
      Object.keys(walletBalances).forEach(wId => {
        const wRef = walletSnaps[wId].ref;
        firestoreTx.update(wRef, { currentBalance: walletBalances[wId] });
      });

      // Update transaction document
      firestoreTx.set(txRef, cleanData(updatedTx));
    });

    const snap = await getDoc(txRef);
    return { id: snap.id, ...snap.data() } as Transaction;
  }

  async deleteTransaction(id: string): Promise<void> {
    const txRef = doc(db, 'transactions', id);
    
    await runTransaction(db, async (firestoreTx) => {
      // 1. READ ALL FIRST
      const txSnap = await firestoreTx.get(txRef);
      if (!txSnap.exists()) return;
      
      const oldTx = txSnap.data() as Transaction;
      
      const wRef = doc(db, 'wallets', oldTx.walletId);
      const wSnap = await firestoreTx.get(wRef);
      
      let toWSnap = null;
      let toWRef = null;
      if (oldTx.type === 'transfer' && oldTx.toWalletId) {
        toWRef = doc(db, 'wallets', oldTx.toWalletId);
        toWSnap = await firestoreTx.get(toWRef);
      }

      // 2. WRITE ALL AFTER
      // Reverse balance in source wallet
      if (wSnap.exists()) {
        const data = wSnap.data();
        let bal = data.currentBalance || 0;
        if (oldTx.type === 'income') bal -= oldTx.amount;
        else if (oldTx.type === 'expense' || oldTx.type === 'transfer' || oldTx.type === 'savings') bal += oldTx.amount;
        firestoreTx.update(wRef, { currentBalance: bal });
      }
      
      // Reverse balance in target wallet if transfer
      if (toWSnap && toWSnap.exists() && toWRef) {
        const data = toWSnap.data();
        let bal = data.currentBalance || 0;
        bal -= oldTx.amount;
        firestoreTx.update(toWRef, { currentBalance: bal });
      }
      
      // Delete document
      firestoreTx.delete(txRef);
    });
  }

  // Budgets
  async getBudgets(userId: string): Promise<Budget[]> {
    const q = query(collection(db, 'budgets'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Budget));
  }

  async saveBudget(budget: Omit<Budget, 'id' | 'createdAt'> & { id?: string }): Promise<Budget> {
    let docRef;
    if (budget.id) {
      docRef = doc(db, 'budgets', budget.id);
      await updateDoc(docRef, cleanData({ amount: budget.amount }));
    } else {
      const q = query(
        collection(db, 'budgets'),
        where('userId', '==', budget.userId),
        where('categoryId', '==', budget.categoryId || null),
        where('month', '==', budget.month),
        where('year', '==', budget.year)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        docRef = doc(db, 'budgets', snap.docs[0].id);
        await updateDoc(docRef, cleanData({ amount: budget.amount }));
      } else {
        docRef = doc(collection(db, 'budgets'));
        const newBudget: Budget = {
          ...budget,
          id: docRef.id,
          createdAt: new Date().toISOString()
        } as Budget;
        await setDoc(docRef, cleanData(newBudget));
      }
    }
    
    const res = await getDoc(docRef);
    return { id: res.id, ...res.data() } as Budget;
  }

  async deleteBudget(id: string): Promise<void> {
    await deleteDoc(doc(db, 'budgets', id));
  }

  // Saving Goals
  async getSavingGoals(userId: string): Promise<SavingGoal[]> {
    const q = query(collection(db, 'saving_goals'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavingGoal));
  }

  async createSavingGoal(goal: Omit<SavingGoal, 'id' | 'createdAt'>): Promise<SavingGoal> {
    const docRef = doc(collection(db, 'saving_goals'));
    const newGoal: SavingGoal = {
      ...goal,
      id: docRef.id,
      createdAt: new Date().toISOString()
    };
    await setDoc(docRef, cleanData(newGoal));
    return newGoal;
  }

  async updateSavingGoal(id: string, updates: Partial<SavingGoal>): Promise<SavingGoal> {
    const docRef = doc(db, 'saving_goals', id);
    await updateDoc(docRef, cleanData(updates));
    const snap = await getDoc(docRef);
    return { id: snap.id, ...snap.data() } as SavingGoal;
  }

  async deleteSavingGoal(id: string): Promise<void> {
    await deleteDoc(doc(db, 'saving_goals', id));
  }

  // Recurring
  async getRecurringTransactions(userId: string): Promise<RecurringTransaction[]> {
    const q = query(collection(db, 'recurring_transactions'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RecurringTransaction));
  }

  async createRecurringTransaction(recurring: Omit<RecurringTransaction, 'id'>): Promise<RecurringTransaction> {
    const docRef = doc(collection(db, 'recurring_transactions'));
    const newRec: RecurringTransaction = {
      ...recurring,
      id: docRef.id
    };
    await setDoc(docRef, cleanData(newRec));
    return newRec;
  }

  async updateRecurringTransaction(id: string, updates: Partial<RecurringTransaction>): Promise<RecurringTransaction> {
    const docRef = doc(db, 'recurring_transactions', id);
    await updateDoc(docRef, cleanData(updates));
    const snap = await getDoc(docRef);
    return { id: snap.id, ...snap.data() } as RecurringTransaction;
  }

  async deleteRecurringTransaction(id: string): Promise<void> {
    await deleteDoc(doc(db, 'recurring_transactions', id));
  }

  // Notifications
  async getNotifications(userId: string): Promise<AppNotification[]> {
    const q = query(
      collection(db, 'notifications'), 
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as AppNotification))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createNotification(notif: Omit<AppNotification, 'id' | 'createdAt'>): Promise<AppNotification> {
    const docRef = doc(collection(db, 'notifications'));
    const newNotif: AppNotification = {
      ...notif,
      id: docRef.id,
      createdAt: new Date().toISOString()
    };
    await setDoc(docRef, cleanData(newNotif));
    return newNotif;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    const docRef = doc(db, 'notifications', id);
    await updateDoc(docRef, { isRead: true });
  }

  async clearNotifications(userId: string): Promise<void> {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();
  }
}
