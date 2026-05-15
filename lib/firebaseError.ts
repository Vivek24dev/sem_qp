import { FirebaseError } from "firebase/app";

export function getFirebaseErrorMessage(
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof FirebaseError) {
    const normalizedMessage = error.message.toLowerCase();

    if (
      error.code === "unavailable" ||
      normalizedMessage.includes("client is offline") ||
      normalizedMessage.includes("offline")
    ) {
      return "Firestore is temporarily offline. Check your connection and try again.";
    }

    if (error.code === "deadline-exceeded") {
      return "Firestore took too long to respond. Please try again.";
    }

    if (error.code === "permission-denied") {
      return "You do not have permission to do that.";
    }

    if (error.code === "unauthenticated") {
      return "Please sign in again and try once more.";
    }

    if (error.code === "not-found") {
      return "The requested record could not be found.";
    }

    if (error.message.trim()) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallbackMessage;
}

export function isMissingDocumentError(error: unknown) {
  return error instanceof FirebaseError && error.code === "not-found";
}
