import { create } from "zustand";
import type { PublicUser } from "@namazu/shared";

export type SessionStatus = "loading" | "authenticated" | "anonymous";

interface AuthState {
  status: SessionStatus;
  user: PublicUser | null;
  accessToken: string | null;
  setSession: (session: { user: PublicUser; accessToken: string }) => void;
  clearSession: () => void;
}

/** Estado de sesión en memoria. El access token nunca se guarda en localStorage. */
export const useAuthStore = create<AuthState>()((set) => ({
  status: "loading",
  user: null,
  accessToken: null,
  setSession: ({ user, accessToken }) => set({ status: "authenticated", user, accessToken }),
  clearSession: () => set({ status: "anonymous", user: null, accessToken: null }),
}));
