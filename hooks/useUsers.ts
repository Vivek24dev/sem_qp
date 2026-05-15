"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/firebase/firestore";
import { adminCheck } from "@/lib/adminCheck";
import { userProfileFromDoc } from "@/lib/users";
import type { ManagedUser, UserProfile } from "@/types/user";

export function useUsers() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const firestore = db;

    if (!firestore) {
      setUsers([]);
      setLoading(false);
      return;
    }

    let latestUsers: UserProfile[] = [];
    let adminIds = new Set<string>();
    let hasUsers = false;
    let hasAdmins = false;

    function publish() {
      if (!hasUsers || !hasAdmins) {
        return;
      }

      const nextUsers = latestUsers
        .map((user) => {
          const isOwner = adminCheck(user.email);

          return {
            ...user,
            isAdmin: isOwner || adminIds.has(user.uid),
            isOwner,
          } satisfies ManagedUser;
        })
        .sort((left, right) => {
          if (left.isOwner !== right.isOwner) {
            return left.isOwner ? -1 : 1;
          }

          if (left.isAdmin !== right.isAdmin) {
            return left.isAdmin ? -1 : 1;
          }

          return left.email.localeCompare(right.email);
        });

      setUsers(nextUsers);
      setLoading(false);
    }

    const unsubscribeUsers = onSnapshot(
      query(collection(firestore, "users"), orderBy("email")),
      (snapshot) => {
        latestUsers = snapshot.docs.map(userProfileFromDoc);
        hasUsers = true;
        publish();
      },
      (snapshotError) => {
        setError(snapshotError.message);
        setLoading(false);
      },
    );

    const unsubscribeAdmins = onSnapshot(
      collection(firestore, "admins"),
      (snapshot) => {
        adminIds = new Set(snapshot.docs.map((adminDoc) => adminDoc.id));
        hasAdmins = true;
        publish();
      },
      (snapshotError) => {
        setError(snapshotError.message);
        setLoading(false);
      },
    );

    return () => {
      unsubscribeUsers();
      unsubscribeAdmins();
    };
  }, []);

  return { users, loading, error };
}
