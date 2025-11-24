// app.js - Firebase initialization and exports
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Replace with your actual config (already provided earlier)
const firebaseConfig = {
  apiKey: "AIzaSyB-6wWTkVQkZaI-0GjJ2ygYtKeqCir_Mfs",
  authDomain: "white-hat-e5d3a.firebaseapp.com",
  projectId: "white-hat-e5d3a",
  storageBucket: "white-hat-e5d3a.firebasestorage.app",
  messagingSenderId: "56154256544",
  appId: "1:56154256544:web:fd471a3093b58acf3085c5",
  measurementId: "G-NSM0FBW6H0"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
