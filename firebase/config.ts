import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";

const firebaseDefaults = {
  apiKey: "AIzaSyAFSFNqF_GnluwX2hRYySEm6KwM2GsFkCo",
  authDomain: "client-qp-portal.firebaseapp.com",
  projectId: "client-qp-portal",
  storageBucket: "client-qp-portal.firebasestorage.app",
  messagingSenderId: "839969137953",
  appId: "1:839969137953:web:e4e5d37f217e4076a50a60",
};

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || firebaseDefaults.apiKey,
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ||
    firebaseDefaults.authDomain,
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    firebaseDefaults.projectId,
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
    firebaseDefaults.storageBucket,
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    firebaseDefaults.messagingSenderId,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || firebaseDefaults.appId,
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (value) => value.trim().length > 0,
);

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;
