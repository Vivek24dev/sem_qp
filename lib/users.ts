import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/firebase/firestore";
import { adminCheck, normalizeEmail } from "@/lib/adminCheck";
import { getFirebaseErrorMessage, isMissingDocumentError } from "@/lib/firebaseError";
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

export function sortManagedUsers(users: ManagedUser[]) {
  return [...users].sort((left, right) => {
    if (left.isOwner !== right.isOwner) {
      return left.isOwner ? -1 : 1;
    }

    if (left.isAdmin !== right.isAdmin) {
      return left.isAdmin ? -1 : 1;
    }

    return left.email.localeCompare(right.email);
  });
}

export async function getManagedUsers() {
  const firestore = db;

  if (!firestore) {
    return [];
  }

  try {
    const [usersSnapshot, adminsSnapshot] = await Promise.all([
      getDocs(query(collection(firestore, "users"), orderBy("email"))),
      getDocs(collection(firestore, "admins")),
    ]);
    const adminIds = new Set(adminsSnapshot.docs.map((adminDoc) => adminDoc.id));

    return sortManagedUsers(
      usersSnapshot.docs.map((userDoc) => {
        const user = userProfileFromDoc(userDoc);
        const isOwner = adminCheck(user.email);

        return {
          ...user,
          isAdmin: isOwner || adminIds.has(user.uid),
          isOwner,
        } satisfies ManagedUser;
      }),
    );
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not load users."));
  }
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

  try {
    const userRef = doc(firestore, "users", user.uid);

    try {
      await updateDoc(userRef, {
        uid: user.uid,
        email,
        displayName: user.displayName ?? "",
        photoURL: user.photoURL ?? "",
        lastLoginAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } catch (error) {
      if (!isMissingDocumentError(error)) {
        throw error;
      }

      await setDoc(
        userRef,
        {
          uid: user.uid,
          email,
          displayName: user.displayName ?? "",
          photoURL: user.photoURL ?? "",
          createdAt: serverTimestamp(),
          isBanned: false,
          lastLoginAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
        },
        { merge: true },
      );
    }

    if (adminCheck(email)) {
      const adminRef = doc(firestore, "admins", user.uid);

      try {
        await updateDoc(adminRef, {
          uid: user.uid,
          email,
          displayName: user.displayName ?? "",
        });
      } catch (error) {
        if (!isMissingDocumentError(error)) {
          throw error;
        }

        await setDoc(
          adminRef,
          {
            uid: user.uid,
            email,
            displayName: user.displayName ?? "",
            addedAt: serverTimestamp(),
            addedByUid: user.uid,
            addedByEmail: email,
          },
          { merge: true },
        );
      }
    }
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not sync user access."));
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

  try {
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
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not update admin."));
  }
}

export async function removeAdminAccess(uid: string) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before managing admins.");
  }

  try {
    await deleteDoc(doc(firestore, "admins", uid));
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not update admin."));
  }
}

export async function setUserBanStatus(user: ManagedUser, isBanned: boolean) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before managing users.");
  }

  try {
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
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not update user."));
  }
}
