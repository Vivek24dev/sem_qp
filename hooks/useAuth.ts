"use client";

import {
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { useAuthContext } from "@/components/AuthProvider";
import { auth, googleProvider } from "@/firebase/auth";
import { getFirebaseErrorMessage } from "@/lib/firebaseError";

export function useAuth() {
  return useAuthContext();
}

export async function signInWithGoogle() {
  if (!auth) {
    throw new Error("Add Firebase environment variables before signing in.");
  }

  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not sign in."));
  }
}

export async function logout() {
  if (!auth) {
    return;
  }

  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not sign out."));
  }
}
