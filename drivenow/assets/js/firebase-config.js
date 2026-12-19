// DriveNow Firebase Web App configuration
// Firebase Web API key is public configuration; protect the project with Auth, Firestore Rules,
// authorized domains, and API restrictions in Google Cloud.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getFunctions } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js';

const firebaseConfig = {
  apiKey: "AIzaSyDkgNei6ddWfkvUrSTK4pUmYathPUyXF5s",
  authDomain: "drivenow-part1.firebaseapp.com",
  databaseURL: "https://drivenow-part1-default-rtdb.firebaseio.com",
  projectId: "drivenow-part1",
  storageBucket: "drivenow-part1.firebasestorage.app",
  messagingSenderId: "895040883918",
  appId: "1:895040883918:web:bb361704bc17cc8a8f149f",
  measurementId: "G-HG6P36385P"
};

export const demoMode = false;
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const storage = getStorage(app);
