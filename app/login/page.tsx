"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { LogIn } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import GlassCard from "@/components/GlassCard";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { logout, signInWithGoogle, useAuth } from "@/hooks/useAuth";
import { ADMIN_EMAIL } from "@/lib/adminCheck";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="page-shell">
          <div className="mx-auto max-w-xl">
            <LoadingSkeleton count={2} />
          </div>
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, isAdmin, isBanned, isFirebaseConfigured } = useAuth();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const next = searchParams.get("next");
  const requestedAdminPage = searchParams.get("admin") === "1";
  const bannedNotice = searchParams.get("banned") === "1" || isBanned;

  useEffect(() => {
    if (!loading && user && !isBanned) {
      const safeNext =
        next && next.startsWith("/") && (!next.startsWith("/admin") || isAdmin)
          ? next
          : null;

      router.replace(safeNext ?? (isAdmin ? "/admin" : "/"));
    }
  }, [isAdmin, isBanned, loading, next, router, user]);

  async function handleGoogleLogin() {
    setIsSigningIn(true);

    try {
      await signInWithGoogle();
      toast.success("Signed in");
    } catch (error) {
      toast.error(getLoginErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  }

  if (loading) {
    return (
      <main className="page-shell">
        <LoadingSkeleton count={2} />
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="mx-auto max-w-xl">
        {!isFirebaseConfigured ? (
          <EmptyState
            title="Firebase is not configured"
            description="Add the NEXT_PUBLIC_FIREBASE values in .env.local, restart the dev server, then sign in with Google."
          />
        ) : (
          <GlassCard className="p-6">
            <p className="section-kicker">Login</p>
            <h1 className="mt-3 text-3xl font-semibold text-stone-50">
              Sign in with Google
            </h1>
            {user && bannedNotice ? (
              <>
                <p className="mt-3 text-sm leading-6 text-rose-200">
                  This account has been banned by an admin. Sign out and use a
                  different approved Google account if you still need access.
                </p>
                <button
                  type="button"
                  className="button-danger mt-6 w-full"
                  onClick={() => void logout()}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm leading-6 text-stone-300">
                  {ADMIN_EMAIL} is the owner account. Approved admins can manage
                  the dashboard, and every user must sign in before viewing or
                  downloading PDFs.
                </p>

                {requestedAdminPage ? (
                  <p className="mt-4 rounded-lg border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
                    You tried to open an admin page. Sign in with an approved
                    admin account to continue.
                  </p>
                ) : null}

                {bannedNotice ? (
                  <p className="mt-4 rounded-lg border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
                    This account has been blocked by an admin.
                  </p>
                ) : null}

                <button
                  type="button"
                  className="button-primary mt-6 w-full"
                  onClick={handleGoogleLogin}
                  disabled={isSigningIn}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  {isSigningIn ? "Signing in..." : "Continue with Google"}
                </button>
              </>
            )}
          </GlassCard>
        )}
      </div>
    </main>
  );
}

function getLoginErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";

  if (message.includes("auth/configuration-not-found")) {
    return "Enable Firebase Authentication and the Google sign-in provider in Firebase Console.";
  }

  if (message.includes("auth/unauthorized-domain")) {
    return "Add this site domain to Firebase Authentication authorized domains.";
  }

  return message || "Sign in failed";
}
