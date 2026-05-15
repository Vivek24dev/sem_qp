"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { BookOpenCheck } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import SearchBar from "@/components/SearchBar";
import SubjectCard from "@/components/SubjectCard";
import { useSubjects } from "@/hooks/useSubjects";

export default function HomePage() {
  const { subjects, loading, error } = useSubjects();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const filteredSubjects = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();

    if (!term) {
      return subjects;
    }

    return subjects.filter((subject) =>
      subject.name.toLowerCase().includes(term),
    );
  }, [deferredSearch, subjects]);
  const hasVisibleSubjects = filteredSubjects.length > 0;

  return (
    <main className="page-shell">
      <section className="fade-in-up mb-8 grid gap-5 lg:grid-cols-[1fr_360px] lg:items-end">
        <div>
          <p className="section-kicker">Question Papers</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight text-stone-50 sm:text-5xl">
            Study Library
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-stone-300">
            Browse subjects here, then sign in with Google before opening papers,
            viewing PDFs, or downloading files from the library.
          </p>
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search subjects"
        />
      </section>

      <section>
        <div className="section-heading">
          <div>
            <p className="section-kicker">Subjects</p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-50">
              Semester collection
            </h2>
          </div>
          <div className="flex items-center gap-2 text-sm text-stone-300">
            <BookOpenCheck className="h-4 w-4 text-teal-200" aria-hidden="true" />
            {subjects.length} subjects
          </div>
        </div>

        {error && !hasVisibleSubjects ? (
          <EmptyState title="Could not load subjects" description={error} />
        ) : hasVisibleSubjects ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} />
            ))}
          </div>
        ) : loading ? (
          <LoadingSkeleton />
        ) : (
          <EmptyState
            title="No matching subjects"
            description="Try another search or add subjects from the admin dashboard."
          />
        )}
      </section>
    </main>
  );
}
