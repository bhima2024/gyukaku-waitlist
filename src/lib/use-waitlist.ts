"use client";

import { useEffect, useState } from "react";
import {
  getLocalDateKey,
  readWaitlist,
  WAITLIST_UPDATED_EVENT,
  type WaitlistEntry,
} from "@/lib/waitlist";

export function useWaitlist() {
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [todayDateKey, setTodayDateKey] = useState("");
  const [todayDateLabel, setTodayDateLabel] = useState("");

  useEffect(() => {
    function refresh() {
      const now = new Date();
      setTodayDateKey(getLocalDateKey(now));
      setTodayDateLabel(now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }));
      try {
        setEntries(readWaitlist());
        setError(null);
      } catch {
        setError("Tidak dapat membaca data antrean di browser ini.");
      } finally {
        setReady(true);
      }
    }

    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(WAITLIST_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(WAITLIST_UPDATED_EVENT, refresh);
    };
  }, []);

  return { entries, ready, error, todayDateKey, todayDateLabel };
}
