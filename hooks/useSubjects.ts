"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createCachedResourceStore } from "@/lib/cachedResourceStore";
import {
  DEFAULT_SUBJECTS,
  getSubjectPaperCounts,
  getSubjects,
} from "@/lib/getSubjects";
import { useAuth } from "@/hooks/useAuth";
import type { Subject } from "@/types/subject";

const SUBJECTS_KEY = "all";

const subjectsStore = createCachedResourceStore<Subject[]>({
  fallbackErrorMessage: "Could not load subjects.",
  fetcher: () => getSubjects(),
  getInitialData: () => DEFAULT_SUBJECTS,
});

let countRefreshPromise: Promise<void> | null = null;
let countsLoadedForSubjectIds = "";

export function useSubjects() {
  const { user, isBanned } = useAuth();
  const snapshot = useSyncExternalStore(
    (listener) => subjectsStore.subscribe(SUBJECTS_KEY, listener),
    () => subjectsStore.getSnapshot(SUBJECTS_KEY),
    () => subjectsStore.getSnapshot(SUBJECTS_KEY),
  );

  useEffect(() => {
    void subjectsStore.load(SUBJECTS_KEY).catch(() => {});
  }, []);

  useEffect(() => {
    if (!snapshot.loaded || !user || isBanned) {
      return;
    }

    void refreshSubjectCounts(snapshot.data).catch(() => {});
  }, [isBanned, snapshot.data, snapshot.loaded, user]);

  return {
    error: snapshot.error,
    loading: snapshot.loading || (!snapshot.loaded && snapshot.error === null),
    subjects: snapshot.data,
  };
}

export function addSubjectToCache(subject: Subject) {
  subjectsStore.mutate(SUBJECTS_KEY, (subjects) => {
    if (subjects.some((existingSubject) => existingSubject.id === subject.id)) {
      return subjects;
    }

    return [...subjects, subject];
  });
}

export function removeSubjectFromCache(subjectId: string) {
  subjectsStore.mutate(SUBJECTS_KEY, (subjects) =>
    subjects.filter((subject) => subject.id !== subjectId),
  );
}

export function changeSubjectPaperCount(subjectId: string, change: number) {
  subjectsStore.mutate(SUBJECTS_KEY, (subjects) =>
    subjects.map((subject) =>
      subject.id === subjectId
        ? {
            ...subject,
            paperCount: Math.max(0, (subject.paperCount ?? 0) + change),
          }
        : subject,
    ),
  );
}

export function refreshSubjects() {
  countsLoadedForSubjectIds = "";

  return subjectsStore.load(SUBJECTS_KEY, { force: true }).then((subjects) => {
    void refreshSubjectCounts(subjects, { force: true }).catch(() => {});

    return subjects;
  });
}

function refreshSubjectCounts(
  subjects: Subject[],
  options: { force?: boolean } = {},
) {
  const subjectIds = subjects.map((subject) => subject.id);
  const subjectIdsKey = subjectIds.join("|");

  if (subjectIds.length === 0) {
    countsLoadedForSubjectIds = "";
    return Promise.resolve();
  }

  if (!options.force && countsLoadedForSubjectIds === subjectIdsKey) {
    return Promise.resolve();
  }

  if (countRefreshPromise) {
    return countRefreshPromise;
  }

  countRefreshPromise = getSubjectPaperCounts(subjectIds)
    .then((countsBySubjectId) => {
      countsLoadedForSubjectIds = subjectIdsKey;
      subjectsStore.mutate(SUBJECTS_KEY, (currentSubjects) =>
        currentSubjects.map((subject) => ({
          ...subject,
          paperCount: countsBySubjectId.get(subject.id) ?? 0,
        })),
      );
    })
    .finally(() => {
      countRefreshPromise = null;
    });

  return countRefreshPromise;
}
