import { doc, increment, updateDoc } from "firebase/firestore";
import { db } from "@/firebase/firestore";
import { getFirebaseErrorMessage } from "@/lib/firebaseError";

export async function trackDownload(paperId: string) {
  const firestore = db;

  if (!firestore) {
    return;
  }

  try {
    await updateDoc(doc(firestore, "papers", paperId), {
      downloadCount: increment(1),
    });
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not track download."));
  }
}
