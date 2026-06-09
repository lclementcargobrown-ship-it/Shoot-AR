import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json'; // The file is at the root

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

export const provider = new GoogleAuthProvider();

export const signIn = async () => {
   try {
      await signInWithPopup(auth, provider);
   } catch(e) {
      console.error(e);
   }
};

export const signOut = async () => {
   await firebaseSignOut(auth);
};
