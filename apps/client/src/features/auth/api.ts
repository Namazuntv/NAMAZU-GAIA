import {
  authSessionSchema,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "@namazu/shared";
import { apiRequest } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";

export async function register(input: RegisterInput): Promise<void> {
  const session = await apiRequest("/auth/register", authSessionSchema, {
    method: "POST",
    body: input,
    auth: false,
  });
  useAuthStore.getState().setSession(session);
}

export async function login(input: LoginInput): Promise<void> {
  const session = await apiRequest("/auth/login", authSessionSchema, {
    method: "POST",
    body: input,
    auth: false,
  });
  useAuthStore.getState().setSession(session);
}

export async function logout(): Promise<void> {
  try {
    await apiRequest("/auth/logout", null, { method: "POST", auth: false });
  } finally {
    useAuthStore.getState().clearSession();
  }
}

/** Siempre resuelve igual: el servidor no revela si el correo existe. */
export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest("/auth/forgot-password", null, {
    method: "POST",
    body: { email },
    auth: false,
  });
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await apiRequest("/auth/reset-password", null, {
    method: "POST",
    body: input,
    auth: false,
  });
}
