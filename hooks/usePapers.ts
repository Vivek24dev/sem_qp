"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createCachedResourceStore } from "@/lib/cachedResourceStore";
import { getPapers, sortPapersByUploadedAt } from "@/lib/getPapers";
import type { Paper } from "@/types/paper";

const ALL_PAPERS_KEY = "all";

const papersStore = createCachedResourceStore<Paper[]>({
  fallbackErrorMessage: "Could not load papers.",
  fetcher: (key) =>
    getPapers(key === ALL_PAPERS_KEY ? undefined : key.replace("subject:", "")),
  getInitialData: () => [],
});

export function usePapers(subjectId?: string) {
  const key = useMemo(
    () => (subjectId ? `subject:${subjectId}` : ALL_PAPERS_KEY),
    [subjectId],
  );
  const snapshot = useSyncExternalStore(
    (listener) => papersStore.subscribe(key, listener),
    () => papersStore.getSnapshot(key),
    () => papersStore.getSnapshot(key),
  );

  useEffect(() => {
    void papersStore.load(key).catch(() => {});
  }, [key]);

  return {
    error: snapshot.error,
    loading: snapshot.loading || (!snapshot.loaded && snapshot.error === null),
    papers: snapshot.data,
  };
}

export function addPaperToCache(paper: Paper) {
  papersStore.mutateMatching(
    (key) => key === ALL_PAPERS_KEY || key === `subject:${paper.subjectId}`,
    (papers) => {
      if (papers.some((existingPaper) => existingPaper.id === paper.id)) {
        return papers;
      }

      return sortPapersByUploadedAt([paper, ...papers]);
    },
  );
}

export function updatePaperInLists(
  paperId: string,
  updater: (paper: Paper) => Paper,
) {
  papersStore.mutateMatching(
    () => true,
    (papers) =>
      sortPapersByUploadedAt(
        papers.map((paper) => (paper.id === paperId ? updater(paper) : paper)),
      ),
  );
}

export function removePaperFromCache(paper: Pick<Paper, "id" | "subjectId">) {
  papersStore.mutateMatching(
    (key) => key === ALL_PAPERS_KEY || key === `subject:${paper.subjectId}`,
    (papers) => papers.filter((existingPaper) => existingPaper.id !== paper.id),
  );
}

export function refreshPapers(subjectId?: string) {
  const key = subjectId ? `subject:${subjectId}` : ALL_PAPERS_KEY;

  return papersStore.load(key, { force: true });
}
