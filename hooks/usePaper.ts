"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createCachedResourceStore } from "@/lib/cachedResourceStore";
import { getPaperById } from "@/lib/getPapers";
import type { Paper } from "@/types/paper";

const paperStore = createCachedResourceStore<Paper | null>({
  fallbackErrorMessage: "Could not load paper.",
  fetcher: (id) => getPaperById(id),
  getInitialData: () => null,
});

export function usePaper(id: string) {
  const snapshot = useSyncExternalStore(
    (listener) => paperStore.subscribe(id, listener),
    () => paperStore.getSnapshot(id),
    () => paperStore.getSnapshot(id),
  );

  useEffect(() => {
    if (!id) {
      return;
    }

    void paperStore.load(id).catch(() => {});
  }, [id]);

  return {
    error: snapshot.error,
    loading: snapshot.loading || (!snapshot.loaded && snapshot.error === null),
    paper: snapshot.data,
  };
}

export function primePaperInCache(paper: Paper) {
  paperStore.mutate(paper.id, () => paper);
}

export function updatePaperInCache(
  paperId: string,
  updater: (paper: Paper) => Paper,
) {
  paperStore.mutate(paperId, (paper) => (paper ? updater(paper) : paper));
}

export function removePaperFromSingleCache(paperId: string) {
  paperStore.mutate(paperId, () => null);
}
