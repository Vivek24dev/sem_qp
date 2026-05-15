"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/firebase/auth";
import { isFirebaseConfigured } from "@/firebase/config";
import { db } from "@/firebase/firestore";
import { adminCheck } from "@/lib/adminCheck";
import { syncCurrentUserAccess, userProfileFromDoc } from "@/lib/users";
import type { UserProfile } from "@/types/user";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authResolved, setAuthResolved] = useState(false);
  const [accessLoading, setAccessLoading] = useState(false);
  const [hasAdminRecord, setHasAdminRecord] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      setAuthResolved(true);
      setLoading(false);
      return;
    }

    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthResolved(true);
    });
  }, []);

  useEffect(() => {
    const firestore = db;

    if (!user || !firestore) {
      setProfile(null);
      setHasAdminRecord(false);
      setAccessLoading(false);
      return;
    }

    let cancelled = false;
    let hasProfileLoaded = false;
    let hasAdminLoaded = false;

    setAccessLoading(true);
    setError(null);

    void syncCurrentUserAccess(user).catch((syncError) => {
      if (!cancelled) {
        setError(syncError instanceof Error ? syncError.message : "Could not load access");
      }
    });

    function finish() {
      if (!cancelled && hasProfileLoaded && hasAdminLoaded) {
        setAccessLoading(false);
      }
    }

    const unsubscribeProfile = onSnapshot(
      doc(firestore, "users", user.uid),
      (snapshot) => {
        if (cancelled) {
          return;
        }

        setProfile(snapshot.exists() ? userProfileFromDoc(snapshot) : null);
        hasProfileLoaded = true;
        finish();
      },
      (snapshotError) => {
        if (cancelled) {
          return;
        }

        setError(snapshotError.message);
        hasProfileLoaded = true;
        finish();
      },
    );

    const unsubscribeAdmin = onSnapshot(
      doc(firestore, "admins", user.uid),
      (snapshot) => {
        if (cancelled) {
          return;
        }

        setHasAdminRecord(snapshot.exists());
        hasAdminLoaded = true;
        finish();
      },
      (snapshotError) => {
        if (cancelled) {
          return;
        }

        setError(snapshotError.message);
        hasAdminLoaded = true;
        finish();
      },
    );

    return () => {
      cancelled = true;
      unsubscribeProfile();
      unsubscribeAdmin();
    };
  }, [user]);

  useEffect(() => {
    setLoading(!authResolved || accessLoading);
  }, [accessLoading, authResolved]);

  return {
    user,
    profile,
    loading,
    error,
    isAdmin: adminCheck(user?.email, hasAdminRecord),
    isBanned: profile?.isBanned === true,
    isFirebaseConfigured,
  };
}

export async function signInWithGoogle() {
  if (!auth) {
    throw new Error("Add Firebase environment variables before signing in.");
  }

  return signInWithPopup(auth, googleProvider);
}

export async function logout() {
  if (!auth) {
    return;
  }

  await signOut(auth);
}
