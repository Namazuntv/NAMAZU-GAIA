import { publicUserSchema, type PublicUser, type UpdateProfileInput } from "@namazu/shared";
import { apiRequest, sendRequest } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";

export function getProfile(): Promise<PublicUser> {
  return apiRequest("/profile", publicUserSchema);
}

export function updateProfile(input: UpdateProfileInput): Promise<PublicUser> {
  return apiRequest("/profile", publicUserSchema, { method: "PATCH", body: input });
}

export async function deleteAccount(password: string): Promise<void> {
  await apiRequest("/profile", null, { method: "DELETE", body: { password } });
  useAuthStore.getState().clearSession();
}

/** Descarga los datos de la cuenta como archivo JSON. */
export async function downloadAccountData(): Promise<void> {
  const res = await sendRequest("/profile/export");
  if (!res.ok) throw new Error(`Exportación fallida (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "namazu-gaia-datos.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
