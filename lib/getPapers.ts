import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { deleteObject, ref } from "firebase/storage";
import { db } from "@/firebase/firestore";
import { getFirebaseErrorMessage } from "@/lib/firebaseError";
import { storage } from "@/firebase/storage";
import type { Paper } from "@/types/paper";

export function paperFromDoc(
  document: QueryDocumentSnapshot<DocumentData>,
): Paper {
  const data = document.data();

  return {
    id: data.id ?? document.id,
    subjectId: data.subjectId ?? "",
    title: data.title ?? "Untitled paper",
    pdfUrl: data.pdfUrl ?? "",
    uploadedAt: data.uploadedAt ?? null,
    downloadCount: data.downloadCount ?? 0,
    storagePath: data.storagePath ?? undefined,
  };
}

export async function getPapers(subjectId?: string) {
  const firestore = db;

  if (!firestore) {
    return [];
  }

  try {
    const papersQuery = subjectId
      ? query(collection(firestore, "papers"), where("subjectId", "==", subjectId))
      : query(collection(firestore, "papers"), orderBy("uploadedAt", "desc"));
    const snapshot = await getDocs(papersQuery);

    return sortPapersByUploadedAt(snapshot.docs.map(paperFromDoc));
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not load papers."));
  }
}

export async function getPaperById(id: string) {
  const firestore = db;

  if (!firestore) {
    return null;
  }

  try {
    const paperSnapshot = await getDoc(doc(firestore, "papers", id));

    if (!paperSnapshot.exists()) {
      return null;
    }

    const data = paperSnapshot.data();

    return {
      id: data.id ?? paperSnapshot.id,
      subjectId: data.subjectId ?? "",
      title: data.title ?? "Untitled paper",
      pdfUrl: data.pdfUrl ?? "",
      uploadedAt: data.uploadedAt ?? null,
      downloadCount: data.downloadCount ?? 0,
      storagePath: data.storagePath ?? undefined,
    } satisfies Paper;
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not load paper."));
  }
}

export async function updatePaperTitle(id: string, title: string) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before editing papers.");
  }

  const cleanTitle = title.trim();

  if (!cleanTitle) {
    throw new Error("Paper title is required.");
  }

  try {
    await updateDoc(doc(firestore, "papers", id), {
      title: cleanTitle,
    });
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not update paper."));
  }
}

export async function deletePaper(paper: Paper) {
  const firestore = db;

  if (!firestore) {
    throw new Error("Add Firebase environment variables before deleting papers.");
  }

  try {
    if (storage && paper.storagePath) {
      try {
        await deleteObject(ref(storage, paper.storagePath));
      } catch {
        // The Firestore record should still be removable if the storage file is gone.
      }
    }

    await deleteDoc(doc(firestore, "papers", paper.id));
  } catch (error) {
    throw new Error(getFirebaseErrorMessage(error, "Could not delete paper."));
  }
}

export function sortPapersByUploadedAt(papers: Paper[]) {
  return [...papers].sort((left, right) => {
    return getComparableTime(right.uploadedAt) - getComparableTime(left.uploadedAt);
  });
}

function getComparableTime(value: Paper["uploadedAt"]) {
  if (!value) {
    return 0;
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "string") {
    const parsed = Date.parse(value);

    return Number.isNaN(parsed) ? 0 : parsed;
  }

  if ("toMillis" in value && typeof value.toMillis === "function") {
    return value.toMillis();
  }

  return 0;
}
