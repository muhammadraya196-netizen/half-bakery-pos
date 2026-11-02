import { useSessionStore } from "@/stores/session-store";

/** Header autentikasi dari sesi (Bearer + fallback X-User-*). */
export function getAuthHeaders(): Record<string, string> {
  const user =
    typeof window === "undefined" ? null : useSessionStore.getState().user;
  if (!user?.id) return {};
  const headers: Record<string, string> = {
    "X-User-Id": user.id,
    "X-User-Role": user.role,
  };
  if (user.token) {
    headers.Authorization = `Bearer ${user.token}`;
  }
  return headers;
}
