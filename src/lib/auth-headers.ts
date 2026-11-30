import { useSessionStore } from "@/stores/session-store";

/** Header autentikasi dari sesi (Bearer wajib + X-User-* sebagai pelengkap). */
export function getAuthHeaders(): Record<string, string> {
  const user =
    typeof window === "undefined" ? null : useSessionStore.getState().user;
  if (!user?.id || !user.token) return {};
  return {
    Authorization: `Bearer ${user.token}`,
    "X-User-Id": user.id,
    "X-User-Role": user.role,
  };
}

/** True jika sesi punya token yang bisa dipakai API stok. */
export function hasValidAuthSession(): boolean {
  const user =
    typeof window === "undefined" ? null : useSessionStore.getState().user;
  return Boolean(user?.id && user.token && user.id !== "user-1");
}
