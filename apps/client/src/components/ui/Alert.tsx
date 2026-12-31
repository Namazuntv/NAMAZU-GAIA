import type { ReactNode } from "react";

type Tone = "error" | "success" | "info";

const tones: Record<Tone, string> = {
  error: "border-tierra bg-surface text-fg",
  success: "border-bosque bg-surface text-fg",
  info: "border-agua bg-surface text-fg",
};

/** Mensaje de estado. Los errores usan role="alert" para que los lectores de pantalla los anuncien. */
export function Alert({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border-l-4 px-4 py-3 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  );
}
