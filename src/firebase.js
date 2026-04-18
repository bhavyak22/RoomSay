import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// TODO: Replace these with your actual Firebase Project config from the Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyCnHnZUyH7yhGUuI28UgnBQW2ni2QRbdIA",
  authDomain: "anonymous-vidchat1.firebaseapp.com",
  projectId: "anonymous-vidchat1",
  storageBucket: "anonymous-vidchat1.firebasestorage.app",
  messagingSenderId: "37126162168",
  appId: "1:37126162168:web:da89a21c38b8ed31a29d0d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
