// firebase-config.js - FIXED version
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyA64fz3DnTjWZpoAE0dCa8uhQWqhBs_9Rg",
  authDomain: "mira-bhayandar-heritage.firebaseapp.com",
  projectId: "mira-bhayandar-heritage",
  storageBucket: "mira-bhayandar-heritage.firebasestorage.app",
  messagingSenderId: "829253189414",
  appId: "1:829253189414:web:3a05760d538a52d0778be7",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const auth = getAuth(app);
const db = getFirestore(app);

// Make them globally available
window.auth = auth;
window.db = db;
window.firebaseApp = app;

console.log('Firebase initialized successfully');