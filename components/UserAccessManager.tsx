"use client";

import { useDeferredValue, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  ShieldPlus,
  ShieldX,
  UserCheck,
  UserX,
} from "lucide-react";
import EmptyState from "@/components/EmptyState";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { useAuth } from "@/hooks/useAuth";
import { updateManagedUserInCache, useUsers } from "@/hooks/useUsers";
import { formatDate } from "@/lib/formatDate";
import {
  grantAdminAccess,
  removeAdminAccess,
  setUserBanStatus,
} from "@/lib/users";
import type { ManagedUser } from "@/types/user";

export default function UserAccessManager() {
  const { user: currentUser } = useAuth();
  const { users, loading, error } = useUsers();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();

    if (!term) {
      return users;
    }

    return users.filter((user) => {
      return (
        user.email.toLowerCase().includes(term) ||
        user.displayName.toLowerCase().includes(term)
      );
    });
  }, [deferredSearch, users]);

  const adminUsers = filteredUsers.filter((user) => user.isAdmin);

  async function handlePromote(targetUser: ManagedUser) {
    if (!currentUser) {
      toast.error("Sign in again before managing admins.");
      return;
    }

    setPendingAction(`promote:${targetUser.uid}`);

    try {
      await grantAdminAccess(targetUser, currentUser);
      updateManagedUserInCache(targetUser.uid, (user) => ({
        ...user,
        isAdmin: true,
      }));
      toast.success(`${targetUser.email} is now an admin`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update admin");
    } finally {
      setPendingAction(null);
    }
  }

  async function handleDemote(targetUser: ManagedUser) {
    if (
      !window.confirm(`Remove admin access for ${targetUser.email}?`)
    ) {
      return;
    }

    setPendingAction(`demote:${targetUser.uid}`);

    try {
      await removeAdminAccess(targetUser.uid);
      updateManagedUserInCache(targetUser.uid, (user) => ({
        ...user,
        isAdmin: false,
      }));
      toast.success(`${targetUser.email} is no longer an admin`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update admin");
    } finally {
      setPendingAction(null);
    }
  }

  async function handleBanToggle(targetUser: ManagedUser, nextBannedState: boolean) {
    const actionLabel = nextBannedState ? "ban" : "unban";

    if (
      !window.confirm(
        `${nextBannedState ? "Block" : "Restore"} access for ${targetUser.email}?`,
      )
    ) {
      return;
    }

    setPendingAction(`${actionLabel}:${targetUser.uid}`);

    try {
      await setUserBanStatus(targetUser, nextBannedState);

      if (nextBannedState && targetUser.isAdmin && !targetUser.isOwner) {
        await removeAdminAccess(targetUser.uid);
      }

      updateManagedUserInCache(targetUser.uid, (user) => ({
        ...user,
        isAdmin:
          nextBannedState && user.isAdmin && !user.isOwner ? false : user.isAdmin,
        isBanned: nextBannedState,
      }));

      toast.success(
        nextBannedState
          ? `${targetUser.email} has been banned`
          : `${targetUser.email} has been unbanned`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update user");
    } finally {
      setPendingAction(null);
    }
  }

  if (loading) {
    return <LoadingSkeleton count={4} />;
  }

  if (error) {
    return <EmptyState title="Could not load users" description={error} />;
  }

  if (users.length === 0) {
    return (
      <EmptyState
        title="No users yet"
        description="User accounts will appear here after they sign in with Google."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="glass-panel p-5">
          <p className="section-kicker">Admins</p>
          <h3 className="mt-2 text-xl font-semibold text-stone-50">
            {adminUsers.length} active admins
          </h3>
          <div className="mt-4 grid gap-2">
            {adminUsers.map((adminUser) => (
              <div
                key={adminUser.uid}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-stone-200"
              >
                <p className="font-medium text-stone-50">
                  {adminUser.displayName || adminUser.email}
                </p>
                <p className="mt-1 text-xs text-stone-400">{adminUser.email}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-5">
          <div className="section-heading mb-0">
            <div>
              <p className="section-kicker">Users</p>
              <h3 className="mt-2 text-xl font-semibold text-stone-50">
                Access directory
              </h3>
            </div>
            <div className="text-sm text-stone-300">
              {filteredUsers.length} of {users.length} users
            </div>
          </div>

          <input
            className="field mt-4"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3">
        {filteredUsers.map((managedUser) => {
          const isCurrentUser = currentUser?.uid === managedUser.uid;
          const canManageAdmin = !managedUser.isOwner && !isCurrentUser;
          const canManageBan = !managedUser.isOwner && !isCurrentUser;

          return (
            <article
              key={managedUser.uid}
              className="glass-panel flex flex-col gap-4 p-4 xl:flex-row xl:items-center xl:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="truncate text-base font-semibold text-stone-50">
                    {managedUser.displayName || managedUser.email}
                  </h4>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                      managedUser.isOwner
                        ? "border-amber-300/30 bg-amber-300/10 text-amber-100"
                        : managedUser.isAdmin
                          ? "border-teal-300/30 bg-teal-300/10 text-teal-100"
                          : "border-white/10 bg-white/10 text-stone-200"
                    }`}
                  >
                    {managedUser.isOwner
                      ? "Owner"
                      : managedUser.isAdmin
                        ? "Admin"
                        : "User"}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                      managedUser.isBanned
                        ? "border-rose-300/30 bg-rose-300/10 text-rose-100"
                        : "border-emerald-300/30 bg-emerald-300/10 text-emerald-100"
                    }`}
                  >
                    {managedUser.isBanned ? "Banned" : "Active"}
                  </span>
                </div>

                <p className="mt-2 text-sm text-stone-300">{managedUser.email}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-400">
                  <span>Joined {formatDate(managedUser.createdAt)}</span>
                  <span>Last login {formatDate(managedUser.lastLoginAt)}</span>
                  <span>Last seen {formatDate(managedUser.lastSeenAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {managedUser.isAdmin ? (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => handleDemote(managedUser)}
                    disabled={!canManageAdmin || pendingAction === `demote:${managedUser.uid}`}
                    title={
                      canManageAdmin
                        ? "Remove admin access"
                        : "Owner and current session admin cannot be changed here"
                    }
                  >
                    <ShieldX className="h-4 w-4" aria-hidden="true" />
                    Remove admin
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => handlePromote(managedUser)}
                    disabled={
                      !canManageAdmin ||
                      managedUser.isBanned ||
                      pendingAction === `promote:${managedUser.uid}`
                    }
                    title={
                      canManageAdmin
                        ? "Grant admin access"
                        : "Owner and current session admin cannot be changed here"
                    }
                  >
                    <ShieldPlus className="h-4 w-4" aria-hidden="true" />
                    Make admin
                  </button>
                )}

                <button
                  type="button"
                  className={managedUser.isBanned ? "button-secondary" : "button-danger"}
                  onClick={() => handleBanToggle(managedUser, !managedUser.isBanned)}
                  disabled={
                    !canManageBan ||
                    pendingAction === `${managedUser.isBanned ? "unban" : "ban"}:${managedUser.uid}`
                  }
                  title={
                    canManageBan
                      ? managedUser.isBanned
                        ? "Restore user access"
                        : "Block user access"
                      : "Owner and current session admin cannot be changed here"
                  }
                >
                  {managedUser.isBanned ? (
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <UserX className="h-4 w-4" aria-hidden="true" />
                  )}
                  {managedUser.isBanned ? "Unban user" : "Ban user"}
                </button>

                <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-stone-300">
                  <ShieldCheck className="h-4 w-4 text-teal-200" aria-hidden="true" />
                  UID: {managedUser.uid.slice(0, 8)}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
