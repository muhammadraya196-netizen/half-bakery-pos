import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";

/** Sesi lama (mock/local) yang tidak valid di API Go/Railway. */
function isStaleSessionUser(user: User | null | undefined): boolean {
  if (!user?.id) return true;
  if (!user.token) return true;
  // Mock lama di mock-data.ts — tidak ada di database stok.
  if (user.id === "user-1") return true;
  return false;
}

interface SessionState {
  user: User | null;
  isAuthenticated: boolean;
  /** True setelah session dari localStorage selesai dimuat. */
  hasHydrated: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
  setHasHydrated: (value: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      hasHydrated: false,
      login: (user) => {
        if (isStaleSessionUser(user)) {
          set({ user: null, isAuthenticated: false });
          return;
        }
        set({ user, isAuthenticated: true });
      },
      logout: () => set({ user: null, isAuthenticated: false }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "half-pos-session",
      onRehydrateStorage: () => (state) => {
        if (state && isStaleSessionUser(state.user)) {
          state.logout();
        }
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
