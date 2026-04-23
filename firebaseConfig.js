import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, getFirestore, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCnj6UYg8h77mpGvnwnNjUtMcQWQhIasqU",
  authDomain: "negev4-c89c0.firebaseapp.com",
  projectId: "negev4-c89c0",
  storageBucket: "negev4-c89c0.firebasestorage.app",
  messagingSenderId: "751184606796",
  appId: "1:751184606796:web:a692687a2cb2774c9866e9"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, collection, db, doc, getDoc, getDocs, sendPasswordResetEmail, signInWithEmailAndPassword, updateDoc };
