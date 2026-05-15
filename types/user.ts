import type { FireDate } from "@/types/subject";

export type UserProfile = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  createdAt?: FireDate;
  lastLoginAt?: FireDate;
  lastSeenAt?: FireDate;
  isBanned: boolean;
};

export type AdminProfile = {
  uid: string;
  email: string;
  displayName: string;
  addedAt?: FireDate;
  addedByUid?: string;
  addedByEmail?: string;
};

export type ManagedUser = UserProfile & {
  isAdmin: boolean;
  isOwner: boolean;
};
