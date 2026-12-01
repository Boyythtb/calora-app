import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import {
  ExerciseLog,
  FastingSession,
  FoodItem,
  FoodLogEntry,
  UserProfile,
  WaterLog,
  WeightLog,
} from '../types/nutrition';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDXSrGOSmfCzNFNj2jGnz7oLosk4IKZ7xE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'calora-app-2026.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'calora-app-2026',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'calora-app-2026.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '690524718092',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:690524718092:web:3d676dc812bddf9f909a29',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export const subscribeAuth = (cb: (user: User | null) => void) => onAuthStateChanged(auth, cb);
export const loginWithEmail = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const registerWithEmail = (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password);
export const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
export const resetPasswordEmail = (email: string) => sendPasswordResetEmail(auth, email);
export const logoutUser = () => signOut(auth);

// === FIRESTORE REAL-TIME SYNC ===

export async function saveUserRootDoc(
  uid: string,
  data: {
    profile: UserProfile;
    fasting: FastingSession;
    favoriteIds: string[];
    customFoods: FoodItem[];
  }
) {
  await setDoc(
    doc(db, 'users', uid),
    {
      ...data,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export async function saveDayDoc(
  uid: string,
  date: string,
  data: {
    waterMl: number;
    foodLogs: FoodLogEntry[];
    exerciseLogs: ExerciseLog[];
  }
) {
  await setDoc(
    doc(db, 'users', uid, 'days', date),
    {
      date,
      waterMl: data.waterMl,
      foodLogs: data.foodLogs,
      exerciseLogs: data.exerciseLogs,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export async function saveWeightDoc(uid: string, entry: WeightLog) {
  await setDoc(
    doc(db, 'users', uid, 'weights', entry.date),
    {
      date: entry.date,
      weightKg: entry.weightKg,
      ...(entry.note ? { note: entry.note } : {}),
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export function subscribeUserCloudData(
  uid: string,
  callbacks: {
    onRoot: (data: {
      profile?: UserProfile;
      fasting?: FastingSession;
      favoriteIds?: string[];
      customFoods?: FoodItem[];
    }) => void;
    onDays: (days: { date: string; waterMl: number; foodLogs: FoodLogEntry[]; exerciseLogs: ExerciseLog[] }[]) => void;
    onWeights: (weights: WeightLog[]) => void;
    onError?: (err: Error) => void;
  }
): () => void {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          callbacks.onRoot(snap.data() as {
            profile?: UserProfile;
            fasting?: FastingSession;
            favoriteIds?: string[];
            customFoods?: FoodItem[];
          });
        }
      },
      (err) => callbacks.onError?.(err)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'users', uid, 'days'),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            date: String(data.date || d.id),
            waterMl: Number(data.waterMl) || 0,
            foodLogs: Array.isArray(data.foodLogs) ? (data.foodLogs as FoodLogEntry[]) : [],
            exerciseLogs: Array.isArray(data.exerciseLogs) ? (data.exerciseLogs as ExerciseLog[]) : [],
          };
        });
        callbacks.onDays(list);
      },
      (err) => callbacks.onError?.(err)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'users', uid, 'weights'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              date: String(data.date || d.id),
              weightKg: Number(data.weightKg) || 0,
              note: data.note ? String(data.note) : undefined,
            };
          })
          .filter((w) => w.weightKg > 0)
          .sort((a, b) => a.date.localeCompare(b.date));
        callbacks.onWeights(list);
      },
      (err) => callbacks.onError?.(err)
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}
