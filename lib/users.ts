import type { User } from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/firebase/firestore";
import { adminCheck, normalizeEmail } from "@/lib/adminCheck";
import type { AdminProfile, ManagedUser, UserProfile } from "@/types/user";

type UserDoc =
  | QueryDocumentSnapshot<DocumentData>
  | DocumentSnapshot<DocumentData>;

export function userProfileFromDoc(document: UserDoc): UserProfile {
  const data = document.data() ?? {};

  return {
    uid: data.uid ?? document.id,
    email: data.email ?? "",
    displayName: data.displayName ?? "",
    photoURL: data.photoURL ?? "",
    createdAt: data.createdAt ?? null,
    lastLoginAt: data.lastLoginAt ?? null,
    lastSeenAt: data.lastSeenAt ?? null,
    isBanned: data.isBanned === true,
  };
}

export function adminProfileFromDoc(document: UserDoc): AdminProfile {
  const data = document.data() ?? {};

  return {
    uid: data.uid ?? document.id,
    email: data.email ?? "",
    displayName: data.displayName ?? "",
    addedAt: data.addedAt ?? null,
    addedByUid: data.addedByUid ?? "",
    addedByEmail: data.addedByEmail ?? "",
  };
}

export async function syncCurrentUserAccess(user: User) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before signing in.");
  }

  const normalizedEmail = normalizeEmail(user.email);
  const email = user.email?.trim() ?? "";

  if (!normalizedEmail) {
    throw new Error("This Google account does not expose an email address.");
  }

  const userRef = doc(firestore, "users", user.uid);
  const existingUser = await getDoc(userRef);

  await setDoc(
    userRef,
    {
      uid: user.uid,
      email,
      displayName: user.displayName ?? "",
      photoURL: user.photoURL ?? "",
      lastLoginAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
      ...(existingUser.exists()
        ? {}
        : {
            createdAt: serverTimestamp(),
            isBanned: false,
          }),
    },
    { merge: true },
  );

  if (adminCheck(email)) {
    const adminRef = doc(firestore, "admins", user.uid);
    const existingAdmin = await getDoc(adminRef);

    await setDoc(
      adminRef,
      {
        uid: user.uid,
        email,
        displayName: user.displayName ?? "",
        ...(existingAdmin.exists()
          ? {}
          : {
              addedAt: serverTimestamp(),
              addedByUid: user.uid,
              addedByEmail: email,
            }),
      },
      { merge: true },
    );
  }
}

export async function grantAdminAccess(
  user: ManagedUser,
  actor: Pick<User, "uid" | "email">,
) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before managing admins.");
  }

  await setDoc(
    doc(firestore, "admins", user.uid),
    {
      uid: user.uid,
      email: user.email.trim(),
      displayName: user.displayName,
      addedAt: serverTimestamp(),
      addedByUid: actor.uid,
      addedByEmail: actor.email?.trim() ?? "",
    },
    { merge: true },
  );
}

export async function removeAdminAccess(uid: string) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before managing admins.");
  }

  await deleteDoc(doc(firestore, "admins", uid));
}

export async function setUserBanStatus(user: ManagedUser, isBanned: boolean) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before managing users.");
  }

  await setDoc(
    doc(firestore, "users", user.uid),
    {
      uid: user.uid,
      email: user.email.trim(),
      displayName: user.displayName,
      photoURL: user.photoURL,
      isBanned,
    },
    { merge: true },
  );
}
