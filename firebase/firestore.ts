import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
} from "firebase/firestore";
import { firebaseApp } from "@/firebase/config";

export const db = firebaseApp
  ? (() => {
      try {
        return initializeFirestore(firebaseApp, {
          experimentalAutoDetectLongPolling: true,
          localCache: memoryLocalCache(),
        });
      } catch {
        return getFirestore(firebaseApp);
      }
    })()
  : null;
