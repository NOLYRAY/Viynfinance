import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  createDemoMonthlyPayments,
  createDemoSavingsGoals,
  createDemoTransactions,
} from './demoData';
import type {
  MonthlyPayment,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../types/finance';

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName?: string | null,
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || uid),
        displayName: String(data.displayName || displayName || 'Wiyn Member'),
        email: String(data.email || email),
        baseBalance: Number(data.baseBalance ?? 0),
        cardHolder: String(data.cardHolder || (displayName || 'WIYN MEMBER').toUpperCase()),
        cardLast4: String(data.cardLast4 || '1890'),
        cardExpiry: String(data.cardExpiry || '05/26'),
        currency: data.currency === 'MYR' ? 'MYR' : 'IDR',
        theme: data.theme === 'light' ? 'light' : 'dark',
        monthlyBudget: Number(data.monthlyBudget ?? 6500),
        connectedServices: Array.isArray(data.connectedServices)
          ? data.connectedServices.slice(0, 10).map(String)
          : ['Tokopedia', 'Blibli', 'Amazon'],
        seededDemo: Boolean(data.seededDemo),
      };
    }

    const safeName = (displayName || email.split('@')[0] || 'Wiyn Member').slice(0, 80);
    const newProfile: UserProfile = {
      uid,
      displayName: safeName,
      email: email.slice(0, 120),
      baseBalance: 0,
      cardHolder: safeName.toUpperCase().slice(0, 60),
      cardLast4: '1890',
      cardExpiry: '05/26',
      currency: 'IDR',
      theme: 'dark',
      monthlyBudget: 6500,
      connectedServices: ['Tokopedia', 'Blibli', 'Amazon'],
      seededDemo: false,
    };

    await setDoc(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Omit<UserProfile, 'uid'>>,
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function loadUserFinanceData(uid: string): Promise<{
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  monthlyPayments: MonthlyPayment[];
}> {
  try {
    const txQuery = query(collection(db, 'transactions'), where('userId', '==', uid), limit(250));
    const goalsQuery = query(collection(db, 'savingsGoals'), where('userId', '==', uid), limit(50));
    const mpQuery = query(collection(db, 'monthlyPayments'), where('userId', '==', uid), limit(50));

    const [txSnap, goalsSnap, mpSnap] = await Promise.all([
      getDocs(txQuery),
      getDocs(goalsQuery),
      getDocs(mpQuery),
    ]);

    const transactions: Transaction[] = txSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          type: data.type === 'income' ? 'income' : 'expense',
          amount: Number(data.amount),
          category: data.category,
          description: String(data.description || ''),
          date: String(data.date || ''),
          paymentMethod: String(data.paymentMethod || 'Visa •••• 1890'),
        } as Transaction;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const savingsGoals: SavingsGoal[] = await Promise.all(
      goalsSnap.docs.map(async (d) => {
        const data = d.data();
        const contribRef = collection(db, 'savingsGoals', d.id, 'contributions');
        const contribQuery = query(contribRef, where('userId', '==', uid), limit(40));
        const contribSnap = await getDocs(contribQuery);
        const contributions: SavingsContribution[] = contribSnap.docs
          .map((c) => {
            const cd = c.data();
            return {
              id: c.id,
              userId: String(cd.userId),
              goalId: String(cd.goalId),
              amount: Number(cd.amount),
              note: String(cd.note || ''),
              date: String(cd.date || ''),
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));

        return {
          id: d.id,
          userId: String(data.userId),
          name: String(data.name),
          targetAmount: Number(data.targetAmount),
          currentAmount: Number(data.currentAmount),
          deadline: String(data.deadline),
          color: String(data.color || '#32E6A0'),
          contributions,
        };
      }),
    );

    const monthlyPayments: MonthlyPayment[] = mpSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          title: String(data.title),
          amount: Number(data.amount),
          dueDay: Number(data.dueDay),
          dueDateLabel: String(data.dueDateLabel),
          category: data.category,
          iconKey: String(data.iconKey || 'zap'),
          isPaid: Boolean(data.isPaid),
          lastPaidMonth: String(data.lastPaidMonth || ''),
        } as MonthlyPayment;
      })
      .sort((a, b) => a.dueDay - b.dueDay);

    return { transactions, savingsGoals, monthlyPayments };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `user_finance/${uid}`);
  }
}

export async function seedStarterDataForUser(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const demoTx = createDemoTransactions(uid).slice(0, 10);
    for (const tx of demoTx) {
      const ref = doc(collection(db, 'transactions'));
      batch.set(ref, {
        userId: uid,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description.slice(0, 160),
        date: tx.date,
        paymentMethod: tx.paymentMethod.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const { goals, contributions } = createDemoSavingsGoals(uid);
    for (const g of goals) {
      const gRef = doc(collection(db, 'savingsGoals'));
      batch.set(gRef, {
        userId: uid,
        name: g.name.slice(0, 80),
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount,
        deadline: g.deadline,
        color: g.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const list = contributions[g.id] || [];
      for (const c of list) {
        const cRef = doc(collection(db, 'savingsGoals', gRef.id, 'contributions'));
        batch.set(cRef, {
          userId: uid,
          goalId: gRef.id,
          amount: c.amount,
          note: c.note.slice(0, 120),
          date: c.date,
          createdAt: serverTimestamp(),
        });
      }
    }

    const payments = createDemoMonthlyPayments(uid);
    for (const mp of payments) {
      const pRef = doc(collection(db, 'monthlyPayments'));
      batch.set(pRef, {
        userId: uid,
        title: mp.title.slice(0, 80),
        amount: mp.amount,
        dueDay: mp.dueDay,
        dueDateLabel: mp.dueDateLabel.slice(0, 40),
        category: mp.category,
        iconKey: mp.iconKey.slice(0, 30),
        isPaid: mp.isPaid,
        lastPaidMonth: mp.lastPaidMonth,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid), {
      seededDemo: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seed/${uid}`);
  }
}

export async function createTransactionDoc(
  uid: string,
  payload: Omit<Transaction, 'id' | 'userId'>,
): Promise<string> {
  const ref = doc(collection(db, 'transactions'));
  try {
    await setDoc(ref, {
      userId: uid,
      type: payload.type,
      amount: Number(payload.amount),
      category: payload.category,
      description: payload.description.trim().slice(0, 160),
      date: payload.date,
      paymentMethod: payload.paymentMethod.trim().slice(0, 40) || 'Visa •••• 1890',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${ref.id}`);
  }
}

export async function updateTransactionDoc(
  txId: string,
  payload: Omit<Transaction, 'id' | 'userId'>,
): Promise<void> {
  const ref = doc(db, 'transactions', txId);
  try {
    await updateDoc(ref, {
      type: payload.type,
      amount: Number(payload.amount),
      category: payload.category,
      description: payload.description.trim().slice(0, 160),
      date: payload.date,
      paymentMethod: payload.paymentMethod.trim().slice(0, 40) || 'Visa •••• 1890',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `transactions/${txId}`);
  }
}

export async function deleteTransactionDoc(txId: string): Promise<void> {
  const ref = doc(db, 'transactions', txId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `transactions/${txId}`);
  }
}

export async function createSavingsGoalDoc(
  uid: string,
  payload: Omit<SavingsGoal, 'id' | 'userId' | 'contributions'>,
): Promise<string> {
  const ref = doc(collection(db, 'savingsGoals'));
  try {
    await setDoc(ref, {
      userId: uid,
      name: payload.name.trim().slice(0, 80),
      targetAmount: Number(payload.targetAmount),
      currentAmount: Number(payload.currentAmount),
      deadline: payload.deadline,
      color: payload.color || '#32E6A0',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `savingsGoals/${ref.id}`);
  }
}

export async function deleteSavingsGoalDoc(goalId: string): Promise<void> {
  try {
    const contribSnap = await getDocs(collection(db, 'savingsGoals', goalId, 'contributions'));
    const batch = writeBatch(db);
    contribSnap.docs.forEach((c) => batch.delete(c.ref));
    batch.delete(doc(db, 'savingsGoals', goalId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `savingsGoals/${goalId}`);
  }
}

export async function addContributionToGoal(
  uid: string,
  goalId: string,
  amount: number,
  note: string,
  date: string,
): Promise<string> {
  const goalRef = doc(db, 'savingsGoals', goalId);
  const contribRef = doc(collection(db, 'savingsGoals', goalId, 'contributions'));
  try {
    const batch = writeBatch(db);
    batch.set(contribRef, {
      userId: uid,
      goalId,
      amount: Number(amount),
      note: note.trim().slice(0, 120),
      date,
      createdAt: serverTimestamp(),
    });
    batch.update(goalRef, {
      currentAmount: increment(Number(amount)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return contribRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `savingsGoals/${goalId}/contributions/${contribRef.id}`);
  }
}

export async function createMonthlyPaymentDoc(
  uid: string,
  payload: Omit<MonthlyPayment, 'id' | 'userId'>,
): Promise<string> {
  const ref = doc(collection(db, 'monthlyPayments'));
  try {
    await setDoc(ref, {
      userId: uid,
      title: payload.title.trim().slice(0, 80),
      amount: Number(payload.amount),
      dueDay: Number(payload.dueDay),
      dueDateLabel: payload.dueDateLabel.trim().slice(0, 40),
      category: payload.category,
      iconKey: payload.iconKey.slice(0, 30),
      isPaid: Boolean(payload.isPaid),
      lastPaidMonth: payload.lastPaidMonth,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `monthlyPayments/${ref.id}`);
  }
}

export async function updateMonthlyPaymentDoc(
  paymentId: string,
  patch: Partial<Omit<MonthlyPayment, 'id' | 'userId'>>,
): Promise<void> {
  const ref = doc(db, 'monthlyPayments', paymentId);
  try {
    await updateDoc(ref, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `monthlyPayments/${paymentId}`);
  }
}

export async function deleteMonthlyPaymentDoc(paymentId: string): Promise<void> {
  const ref = doc(db, 'monthlyPayments', paymentId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `monthlyPayments/${paymentId}`);
  }
}

export async function clearAllUserHistory(
  uid: string,
  includeSavingsAndBills = false,
): Promise<void> {
  try {
    const refsToDelete = [];

    const txSnap = await getDocs(
      query(collection(db, 'transactions'), where('userId', '==', uid), limit(500)),
    );
    for (const d of txSnap.docs) {
      refsToDelete.push(d.ref);
    }

    if (includeSavingsAndBills) {
      const goalsSnap = await getDocs(
        query(collection(db, 'savingsGoals'), where('userId', '==', uid), limit(100)),
      );
      for (const g of goalsSnap.docs) {
        const contribSnap = await getDocs(
          query(
            collection(db, 'savingsGoals', g.id, 'contributions'),
            where('userId', '==', uid),
            limit(200),
          ),
        );
        for (const c of contribSnap.docs) {
          refsToDelete.push(c.ref);
        }
        refsToDelete.push(g.ref);
      }

      const mpSnap = await getDocs(
        query(collection(db, 'monthlyPayments'), where('userId', '==', uid), limit(100)),
      );
      for (const p of mpSnap.docs) {
        refsToDelete.push(p.ref);
      }
    }

    const CHUNK_SIZE = 400;
    for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const ref of refsToDelete.slice(i, i + CHUNK_SIZE)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'users', uid), {
      baseBalance: 0,
      seededDemo: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `clearHistory/${uid}`);
  }
}
