"use client";

import Link from "next/link";
import { BookOpen, FileText, ShieldCheck, UploadCloud, Users } from "lucide-react";
import AdminPapersManager from "@/components/AdminPapersManager";
import GlassCard from "@/components/GlassCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import UserAccessManager from "@/components/UserAccessManager";
import { usePapers } from "@/hooks/usePapers";
import { useSubjects } from "@/hooks/useSubjects";
import { useUsers } from "@/hooks/useUsers";

export default function AdminDashboardPage() {
  return (
    <main className="page-shell">
      <ProtectedRoute requireAdmin>
        <AdminDashboardContent />
      </ProtectedRoute>
    </main>
  );
}

function AdminDashboardContent() {
  const { subjects } = useSubjects();
  const { papers } = usePapers();
  const { users, loading: usersLoading } = useUsers();
  const adminCount = users.filter((user) => user.isAdmin).length;

  return (
    <>
      <section className="mb-8">
        <p className="section-kicker">Admin</p>
        <h1 className="mt-3 text-3xl font-semibold text-stone-50">Dashboard</h1>
      </section>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5">
          <BookOpen className="h-5 w-5 text-teal-200" aria-hidden="true" />
          <p className="mt-4 text-3xl font-semibold text-stone-50">{subjects.length}</p>
          <p className="mt-1 text-sm text-stone-300">Subjects</p>
        </GlassCard>
        <GlassCard className="p-5">
          <FileText className="h-5 w-5 text-amber-200" aria-hidden="true" />
          <p className="mt-4 text-3xl font-semibold text-stone-50">{papers.length}</p>
          <p className="mt-1 text-sm text-stone-300">Papers</p>
        </GlassCard>
        <GlassCard className="p-5">
          <Users className="h-5 w-5 text-sky-200" aria-hidden="true" />
          <p className="mt-4 text-3xl font-semibold text-stone-50">
            {usersLoading ? "--" : users.length}
          </p>
          <p className="mt-1 text-sm text-stone-300">Users</p>
        </GlassCard>
        <GlassCard className="p-5">
          <ShieldCheck className="h-5 w-5 text-emerald-200" aria-hidden="true" />
          <p className="mt-4 text-3xl font-semibold text-stone-50">
            {usersLoading ? "--" : adminCount}
          </p>
          <p className="mt-1 text-sm text-stone-300">Admins</p>
        </GlassCard>
      </section>

      <section className="mb-8 grid gap-4 sm:grid-cols-2">
        <Link href="/admin/upload" className="glass-panel p-5 transition hover:bg-white/10">
          <UploadCloud className="h-5 w-5 text-teal-200" aria-hidden="true" />
          <p className="mt-4 font-semibold text-stone-50">Upload PDF</p>
          <p className="mt-1 text-sm text-stone-300">Add a new paper</p>
        </Link>
        <Link href="/admin/subjects" className="glass-panel p-5 transition hover:bg-white/10">
          <BookOpen className="h-5 w-5 text-amber-200" aria-hidden="true" />
          <p className="mt-4 font-semibold text-stone-50">Subjects</p>
          <p className="mt-1 text-sm text-stone-300">Add or delete subjects</p>
        </Link>
      </section>

      <section className="mb-8">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Users</p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-50">
              User access and admin control
            </h2>
          </div>
        </div>
        <UserAccessManager />
      </section>

      <section>
        <div className="section-heading">
          <div>
            <p className="section-kicker">Papers</p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-50">
              Manage uploads
            </h2>
          </div>
        </div>
        <AdminPapersManager />
      </section>
    </>
  );
}
