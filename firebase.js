// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDke08_U9ZQYqMgZQcZuGVSIHyT6WK9OlA",
  authDomain: "smartbudget-a3255.firebaseapp.com",
  projectId: "smartbudget-a3255",
  storageBucket: "smartbudget-a3255.appspot.com",
  messagingSenderId: "653637194851",
  appId: "1:653637194851:web:a9dc253c4612a819f61456",
  measurementId: "G-YB2YNCJRWY"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
