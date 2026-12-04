"use client";

import { useEffect, useState } from "react";
import type { BillingData } from "./billing";

type Result = { data: BillingData | null; error: number | null; pending: boolean };
const initial: Result = { data: null, error: null, pending: true };

export default function useSubscription() {
  const [state, setState] = useState(initial);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    fetch("/api/subscription", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) {
          if (mounted) setState({ data: null, error: response.status, pending: false });
          return;
        }
        const data: BillingData = await response.json();
        if (mounted) setState({ data, error: null, pending: false });
      })
      .catch(() => { if (mounted) setState({ data: null, error: 0, pending: false }); });
    return () => { mounted = false; controller.abort(); };
  }, [attempt]);

  return {
    ...state,
    refresh() { setState(initial); setAttempt(attempt => attempt + 1); },
  };
}
