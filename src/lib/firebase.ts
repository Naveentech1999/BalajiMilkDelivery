import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserSessionPersistence, getAuth, GoogleAuthProvider, onAuthStateChanged, RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult, sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { addDoc, collection, doc, getDocs, initializeFirestore, onSnapshot, orderBy, persistentLocalCache, persistentMultipleTabManager, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type DocumentReference, type Query } from 'firebase/firestore';
import type { Store } from './store';
import type { MonthlyRegister } from './types';

const env = import.meta.env;
export function firebaseStore(): Store {
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyAcT0cHmRxA3AKG0Vp23bPJ3thkYfhQy94',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'milk-home-delivery-6b075.firebaseapp.com',
    projectId: env.VITE_FIREBASE_PROJECT_ID || 'milk-home-delivery-6b075',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'milk-home-delivery-6b075.firebasestorage.app',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '915021633486',
    appId: env.VITE_FIREBASE_APP_ID || '1:915021633486:web:e11c3fae418b98c9433d9f',
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-QWJJ0XB4JW',
  });
  const auth = getAuth(app);
  // Keeps a copy on the phone, so the app opens with the saved data and then fetches only the changes.
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  function watch<T>(q: Query, next: (rows: T[]) => void, fail: (e: Error) => void) {
    return onSnapshot(q, s => next(s.docs.map(d => ({ id: d.id, ...d.data() }) as T)), fail);
  }
  const persist = (remember: boolean) => setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  let confirmation: ConfirmationResult | null = null, verifier: RecaptchaVerifier | null = null;
  return {
    demo: false,
    onUser: cb => onAuthStateChanged(auth, u => cb(u ? { email: u.email || u.phoneNumber || '' } : null)),
    login: async (email, password, remember) => { await persist(remember); await signInWithEmailAndPassword(auth, email, password); },
    loginGoogle: async remember => { await persist(remember); await signInWithPopup(auth, new GoogleAuthProvider()); },
    async sendOtp(phone, remember, holderId) {
      await persist(remember);
      verifier?.clear();
      const holder = document.getElementById(holderId);
      if (holder) holder.innerHTML = '';
      verifier = new RecaptchaVerifier(auth, holderId, { size: 'invisible' });
      try { confirmation = await signInWithPhoneNumber(auth, phone, verifier); }
      catch (e) { verifier.clear(); verifier = null; throw e; }
    },
    async verifyOtp(code) {
      if (!confirmation) throw { code: 'auth/missing-verification-code' };
      await confirmation.confirm(code);
    },
    resetPassword: email => sendPasswordResetEmail(auth, email),
    logout: () => signOut(auth),
    customers: (n, f) => watch(query(collection(db, 'customers'), orderBy('name')), n, f),
    payments: (n, f) => watch(query(collection(db, 'payments')), n, f),
    registers: (month, n, f) => watch(query(collection(db, 'monthlyRegisters'), where('month', '==', month)), n, f),
    registersOnce: async month => (await getDocs(query(collection(db, 'monthlyRegisters'), where('month', '==', month)))).docs.map(d => ({ id: d.id, ...d.data() }) as MonthlyRegister),
    async saveCustomer(data, id) {
      if (id) await updateDoc(doc(db, 'customers', id), { ...data, updatedAt: serverTimestamp() });
      else await addDoc(collection(db, 'customers'), { ...data, createdAt: serverTimestamp() });
    },
    async setDeliveryRates(rates) {
      const list = Object.entries(rates);
      for (let i = 0; i < list.length; i += 450) {
        const batch = writeBatch(db);
        list.slice(i, i + 450).forEach(([id, deliveryChargeRate]) => batch.update(doc(db, 'customers', id), { deliveryChargeRate, rateSet: true, updatedAt: serverTimestamp() }));
        await batch.commit();
      }
    },
    async deleteCustomer(id) {
      const refs: DocumentReference[] = [];
      for (const name of ['monthlyRegisters', 'monthlyBills', 'payments']) {
        (await getDocs(query(collection(db, name), where('customerId', '==', id)))).docs.forEach(d => refs.push(d.ref));
      }
      refs.push(doc(db, 'customers', id));
      for (let i = 0; i < refs.length; i += 450) {
        const batch = writeBatch(db);
        refs.slice(i, i + 450).forEach(r => batch.delete(r));
        await batch.commit();
      }
    },
    setDay: (customerId, month, day, entry) => setDoc(doc(db, 'monthlyRegisters', `${customerId}_${month}`), { customerId, month, days: { [day]: entry }, updatedAt: serverTimestamp() }, { merge: true }),
    async trashPayments(ids, trash) {
      const deletedAt = trash ? new Date().toISOString() : null;
      for (let i = 0; i < ids.length; i += 450) {
        const batch = writeBatch(db);
        ids.slice(i, i + 450).forEach(id => batch.update(doc(db, 'payments', id), { deletedAt }));
        await batch.commit();
      }
    },
    async addPayment(p) { await addDoc(collection(db, 'payments'), { ...p, createdAt: serverTimestamp() }); },
    async saveBill(bill) {
      const old = await getDocs(query(collection(db, 'monthlyBills'), where('customerId', '==', bill.customerId), where('month', '==', bill.month)));
      if (!old.empty) return false;
      await addDoc(collection(db, 'monthlyBills'), { ...bill, status: 'draft', createdAt: serverTimestamp() });
      return true;
    },
  };
}
