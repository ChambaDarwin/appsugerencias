import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyANdYqqk7Bksd9fiJkwUBZJo4GvPdNpwAw",
  authDomain: "buzonsugerencias-13a8e.firebaseapp.com",
  projectId: "buzonsugerencias-13a8e",
  storageBucket: "buzonsugerencias-13a8e.firebasestorage.app",
  messagingSenderId: "423152317425",
  appId: "1:423152317425:web:d9c6af54ab11e156a84a50",
  measurementId: "G-JDEHPSBZDC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
