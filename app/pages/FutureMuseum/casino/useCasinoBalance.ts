import { useCallback, useEffect, useState } from "react";
import { BALANCE_STORAGE_KEY, CASINO } from "./casinoConstants";

/** Fictional credit balance shared by every casino game, persisted in localStorage */
export function useCasinoBalance() {
  const [balance, setBalance] = useState<number>(CASINO.startingBalance);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(BALANCE_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 0 && window.localStorage.getItem(BALANCE_STORAGE_KEY) !== null) {
        setBalance(saved);
      }
    } catch {
      // Storage unavailable (private mode): keep the in-memory balance
    }
  }, []);

  const update = useCallback((delta: number) => {
    setBalance((prev) => {
      const next = Math.max(0, prev + delta);
      try {
        window.localStorage.setItem(BALANCE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setBalance(CASINO.startingBalance);
    try {
      window.localStorage.setItem(BALANCE_STORAGE_KEY, String(CASINO.startingBalance));
    } catch {
      // Ignore storage failures
    }
  }, []);

  return { balance, update, reset };
}
