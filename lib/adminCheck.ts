export const ADMIN_EMAIL = "xabcd7896@gmail.com";

export function normalizeEmail(email?: string | null) {
  return email?.trim().toLowerCase() ?? "";
}

export function adminCheck(email?: string | null, hasAdminRecord = false) {
  return hasAdminRecord || normalizeEmail(email) === ADMIN_EMAIL;
}
