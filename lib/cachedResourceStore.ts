import { getFirebaseErrorMessage } from "@/lib/firebaseError";

type Listener = () => void;

export type CachedResourceSnapshot<T> = Readonly<{
  data: T;
  error: string | null;
  loaded: boolean;
  loading: boolean;
  refreshing: boolean;
}>;

type StoreEntry<T> = {
  listeners: Set<Listener>;
  promise: Promise<T> | null;
  snapshot: CachedResourceSnapshot<T>;
};

type CreateCachedResourceStoreOptions<T> = {
  fallbackErrorMessage: string;
  fetcher: (key: string) => Promise<T>;
  getInitialData: (key: string) => T;
};

type LoadOptions = {
  force?: boolean;
};

export function createCachedResourceStore<T>({
  fallbackErrorMessage,
  fetcher,
  getInitialData,
}: CreateCachedResourceStoreOptions<T>) {
  const entries = new Map<string, StoreEntry<T>>();

  function ensureEntry(key: string) {
    let entry = entries.get(key);

    if (!entry) {
      entry = {
        listeners: new Set(),
        promise: null,
        snapshot: {
          data: getInitialData(key),
          error: null,
          loaded: false,
          loading: false,
          refreshing: false,
        },
      };
      entries.set(key, entry);
    }

    return entry;
  }

  function emit(entry: StoreEntry<T>) {
    entry.listeners.forEach((listener) => listener());
  }

  function setSnapshot(
    entry: StoreEntry<T>,
    nextSnapshot: CachedResourceSnapshot<T>,
  ) {
    entry.snapshot = nextSnapshot;
    emit(entry);
  }

  function subscribe(key: string, listener: Listener) {
    const entry = ensureEntry(key);

    entry.listeners.add(listener);

    return () => {
      entry.listeners.delete(listener);
    };
  }

  function getSnapshot(key: string) {
    return ensureEntry(key).snapshot;
  }

  async function load(key: string, options: LoadOptions = {}) {
    const entry = ensureEntry(key);

    if (entry.promise) {
      return entry.promise;
    }

    if (entry.snapshot.loaded && !options.force) {
      return entry.snapshot.data;
    }

    setSnapshot(entry, {
      ...entry.snapshot,
      error: null,
      loading: !entry.snapshot.loaded,
      refreshing: entry.snapshot.loaded,
    });

    entry.promise = fetcher(key)
      .then((data) => {
        setSnapshot(entry, {
          data,
          error: null,
          loaded: true,
          loading: false,
          refreshing: false,
        });

        return data;
      })
      .catch((error: unknown) => {
        setSnapshot(entry, {
          ...entry.snapshot,
          error: getFirebaseErrorMessage(error, fallbackErrorMessage),
          loading: false,
          refreshing: false,
        });

        throw error;
      })
      .finally(() => {
        entry.promise = null;
      });

    return entry.promise;
  }

  function mutate(key: string, updater: (currentData: T) => T) {
    const entry = ensureEntry(key);

    setSnapshot(entry, {
      ...entry.snapshot,
      data: updater(entry.snapshot.data),
      error: null,
      loaded: true,
    });
  }

  function mutateMatching(
    predicate: (key: string) => boolean,
    updater: (currentData: T, key: string) => T,
  ) {
    entries.forEach((entry, key) => {
      if (!predicate(key)) {
        return;
      }

      setSnapshot(entry, {
        ...entry.snapshot,
        data: updater(entry.snapshot.data, key),
        error: null,
        loaded: true,
      });
    });
  }

  function invalidate(predicate: (key: string) => boolean = () => true) {
    entries.forEach((entry, key) => {
      if (!predicate(key)) {
        return;
      }

      setSnapshot(entry, {
        ...entry.snapshot,
        error: null,
        loaded: false,
      });
    });
  }

  return {
    getSnapshot,
    invalidate,
    load,
    mutate,
    mutateMatching,
    subscribe,
  };
}
