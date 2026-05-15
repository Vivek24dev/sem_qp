"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/firebase/auth";
import { isFirebaseConfigured } from "@/firebase/config";
import { db } from "@/firebase/firestore";
import { adminCheck } from "@/lib/adminCheck";
import { getFirebaseErrorMessage } from "@/lib/firebaseError";
import { syncCurrentUserAccess, userProfileFromDoc } from "@/lib/users";
import type { UserProfile } from "@/types/user";

type AuthContextValue = {
  error: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  isFirebaseConfigured: boolean;
  loading: boolean;
  profile: UserProfile | null;
  user: User | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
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
      setError(null);
      return;
    }

    let cancelled = false;

    setAccessLoading(true);
    setError(null);

    void (async () => {
      try {
        await syncCurrentUserAccess(user);

        const [profileSnapshot, adminSnapshot] = await Promise.all([
          getDoc(doc(firestore, "users", user.uid)),
          getDoc(doc(firestore, "admins", user.uid)),
        ]);

        if (cancelled) {
          return;
        }

        setProfile(profileSnapshot.exists() ? userProfileFromDoc(profileSnapshot) : null);
        setHasAdminRecord(adminSnapshot.exists());
      } catch (currentError) {
        if (cancelled) {
          return;
        }

        setError(getFirebaseErrorMessage(currentError, "Could not load access."));
      } finally {
        if (!cancelled) {
          setAccessLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    setLoading(!authResolved || accessLoading);
  }, [accessLoading, authResolved]);

  const value = useMemo(
    () => ({
      error,
      isAdmin: adminCheck(user?.email, hasAdminRecord),
      isBanned: profile?.isBanned === true,
      isFirebaseConfigured,
      loading,
      profile,
      user,
    }),
    [error, hasAdminRecord, loading, profile, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used inside AuthProvider.");
  }

  return context;
}
