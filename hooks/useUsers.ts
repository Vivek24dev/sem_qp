"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createCachedResourceStore } from "@/lib/cachedResourceStore";
import { getManagedUsers, sortManagedUsers } from "@/lib/users";
import type { ManagedUser } from "@/types/user";

const USERS_KEY = "all";

const usersStore = createCachedResourceStore<ManagedUser[]>({
  fallbackErrorMessage: "Could not load users.",
  fetcher: () => getManagedUsers(),
  getInitialData: () => [],
});

export function useUsers() {
  const snapshot = useSyncExternalStore(
    (listener) => usersStore.subscribe(USERS_KEY, listener),
    () => usersStore.getSnapshot(USERS_KEY),
    () => usersStore.getSnapshot(USERS_KEY),
  );

  useEffect(() => {
    void usersStore.load(USERS_KEY).catch(() => {});
  }, []);

  return {
    error: snapshot.error,
    loading: snapshot.loading || (!snapshot.loaded && snapshot.error === null),
    users: snapshot.data,
  };
}

export function updateManagedUserInCache(
  uid: string,
  updater: (user: ManagedUser) => ManagedUser,
) {
  usersStore.mutate(USERS_KEY, (users) =>
    sortManagedUsers(users.map((user) => (user.uid === uid ? updater(user) : user))),
  );
}

export function refreshUsers() {
  return usersStore.load(USERS_KEY, { force: true });
}
