"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import EmptyState from "@/components/EmptyState";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { useAuth } from "@/hooks/useAuth";
import { ADMIN_EMAIL } from "@/lib/adminCheck";

type ProtectedRouteProps = {
  children: ReactNode;
  requireAdmin?: boolean;
};

export default function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isAdmin, isBanned, isFirebaseConfigured } = useAuth();

  useEffect(() => {
    if (loading || !isFirebaseConfigured) {
      return;
    }

    if (!user) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
      return;
    }

    if (isBanned) {
      router.replace("/login?banned=1");
      return;
    }

    if (requireAdmin && !isAdmin) {
      router.replace("/login?admin=1");
    }
  }, [isAdmin, isBanned, isFirebaseConfigured, loading, pathname, requireAdmin, router, user]);

  if (loading) {
    return <LoadingSkeleton count={3} />;
  }

  if (!isFirebaseConfigured) {
    return (
      <EmptyState
        title="Firebase is not configured"
        description="Add your Firebase values in .env.local, restart the dev server, then sign in with Google."
      />
    );
  }

  if (!user) {
    return (
      <EmptyState
        title="Login required"
        description="Sign in with Google before opening this page."
      />
    );
  }

  if (isBanned) {
    return (
      <EmptyState
        title="Access blocked"
        description="This account has been banned by an admin and cannot access papers or dashboard pages."
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <EmptyState
        title="Admin access required"
        description={`Only approved admins can open this page. The owner account is ${ADMIN_EMAIL}.`}
      />
    );
  }

  return <>{children}</>;
}
