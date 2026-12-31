import { useEffect, useState } from "react";

/**
 * Devuelve true si una operación dura más de `delayMs`.
 * Sirve para avisar del arranque en frío del API gratuito (plan del proyecto, sección 4).
 */
export function useSlowNotice(pending: boolean, delayMs = 4000): boolean {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) {
      setSlow(false);
      return;
    }
    const id = window.setTimeout(() => setSlow(true), delayMs);
    return () => window.clearTimeout(id);
  }, [pending, delayMs]);

  return slow;
}
